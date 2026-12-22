import * as T from "three";
import {expect,it} from "vitest";
import {PaintBatch} from "../../src/scene/atelier/paintBatch";
import type {Studio} from "../../src/scene/atelier/studio";

function model(width:number){
  const g=new T.BoxGeometry(width,1,1);
  const n=g.attributes.position.count;
  g.setAttribute("color",new T.Float16BufferAttribute(n*3,3));
  g.setAttribute("surface",new T.Float16BufferAttribute(n*3,3));
  g.setAttribute("normal",new T.Int16BufferAttribute(n*3,3,true));
  g.computeBoundingSphere();
  return g;
}

it("keeps the original order at touching edges, with repeated shapes, an intervening object and a changed lens",()=>{
  const scene=new T.Scene(),eye=new T.PerspectiveCamera(54,1.5,.1,80);
  const root=new T.Group();
  scene.add(root);
  const material=new T.MeshStandardMaterial({side:T.DoubleSide});
  const all:{dispose:()=>void}[]=[material];
  const track=<A extends {dispose:()=>void}>(a:A)=>{all.push(a);return a};
  const paint=new PaintBatch({root,track,workshop:{material:()=>material,clone:()=>track(material.clone())}} as unknown as Studio);
  const geo=track(model(1)),alt=track(model(.5));
  const sources=[0,1,2,3,4,5,6].map(i=>{
    const mesh=new T.Mesh(geo,material);
    mesh.position.z=-i;
    mesh.receiveShadow=i!==3;
    root.add(mesh);return mesh;
  });
  const blocker=sources[3];
  paint.finish();
  paint.attach(scene);
  let sort:((a:T.RenderItem,b:T.RenderItem)=>number)|null=null;
  let native=false;
  const r={setOpaqueSort(f:typeof sort){sort=f},extensions:{has:()=>native}} as unknown as T.WebGLRenderer;
  const group=root.getObjectByName("Painted architecture")!;
  const ink=track(new T.MeshBasicMaterial());
  const cameraView=(z:number)=>{
    eye.position.z=z;eye.lookAt(0,0,-3);eye.updateMatrixWorld(true);
    scene.updateMatrixWorld(true);
    const projection=new T.Matrix4().multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse);
    const f=new T.Frustum().setFromProjectionMatrix(projection);
    const row=(object:T.Object3D,mat:T.Material,d:number)=>({object,material:mat,id:object.id,renderOrder:0,groupOrder:0,
      geometry:geo,materialVariant:0,group:null,z:d} satisfies T.RenderItem);
    scene.onBeforeRender(r,scene,eye,geo,material,root);
    const draws:T.RenderItem[]=[];
    for(const obj of group.children as T.Mesh[]){
      if(!obj.visible||!obj.intersectsFrustum(f))continue;
      if(obj instanceof T.BatchedMesh){
        const mats=(obj as T.Mesh).material as T.Material[];
        expect(obj.geometry.groups).toHaveLength(2);
        for(const g of obj.geometry.groups){
          const m=mats[g.materialIndex!];
          obj.onBeforeRender(r,scene,eye,obj.geometry,m,root);
          draws.push(row(obj,m,0));
        }
      }else{
        obj.onBeforeRender(r,scene,eye,obj.geometry,obj.material as T.Material,root);
        const g=obj.geometry,indices=g.index!;
        expect(g.drawRange.count).toBe(108);
        expect(g.attributes.color).toBeInstanceOf(T.Float16BufferAttribute);
        expect(g.attributes.surface).toBeInstanceOf(T.Float16BufferAttribute);
        for(let i=0;i<108;i++)expect(g.attributes.crest.getX(indices.getX(i))).toBe(Math.floor(i/36));
        draws.push(row(obj,obj.material as T.Material,0));
      }
    }
    const raw=sources.filter(o=>o.intersectsFrustum(f));
    expect(raw.length).toBe(1);
    expect(raw[0]===blocker).toBe(true);
    const point=new T.Vector4(0,0,blocker.position.z,1).applyMatrix4(projection);
    draws.push(row(blocker,material,point.z));
    expect(sort).toBeTypeOf("function");
    draws.sort(sort!);
    expect(draws.length).toBe(3);
    expect(draws[1].object===blocker).toBe(true);
    const centers:number[]=[];
    for(const d of [draws[0],draws[2]]){
      const shader={uniforms:{} as {sites:{value:Float32Array}},vertexShader:"void main() {\n}"};
      d.material.onBeforeCompile(shader as unknown as Parameters<typeof d.material.onBeforeCompile>[0],r);
      const m=shader.uniforms.sites.value;
      centers.push(m[14],m[30],m[46]);
    }
    const projected=centers.map(v=>Math.abs(v));
    expect(projected).toEqual(z>0?[0,1,2,4,5,6]:[6,5,4,2,1,0]);
    const sunlight=new T.Frustum().copy(f);
    expect(sources.every(o=>o.intersectsFrustum(sunlight))).toBe(true);
    scene.onAfterRender(r,scene,eye,geo,material,root);
    expect(sort).toBe(null);

    // Reuse the frustum, just as a renderer does across frames.
    scene.overrideMaterial=ink;
    scene.onBeforeRender(r,scene,eye,geo,ink,root);
    expect(sort).toBe(null);
    expect(group.children.some(o=>o.visible&&o.intersectsFrustum(f))).toBe(false);
    expect(sources.every(o=>o.intersectsFrustum(f))).toBe(true);
    scene.onAfterRender(r,scene,eye,geo,ink,root);
    scene.overrideMaterial=null;
  };
  for(const enabled of [false,true,true,false]){
    native=enabled;
    cameraView(9);sources[4].geometry=alt;
    cameraView(-16);sources[4].geometry=geo;
  }
  for(const a of all)a.dispose();
});
