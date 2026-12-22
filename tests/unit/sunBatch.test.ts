import {expect,it} from "vitest";
import * as T from "three";
import {SunBatch} from "../../src/scene/atelier/sunBatch";
import {SKYLINE_SHADOW} from "../../src/scene/groveVisibility";

function room(){
  const root=new T.Group(),sun=new T.DirectionalLight();
  sun.position.set(6,8,10);
  sun.shadow.camera.layers.enable(SKYLINE_SHADOW);
  sun.updateMatrixWorld(true);sun.target.updateMatrixWorld(true);
  sun.shadow.updateMatrices(sun);
  const object=new T.Group();
  const mat=new T.MeshStandardMaterial({side:T.DoubleSide});
  const box=new T.BoxGeometry(.78,1.138,1.14);
  const add=(x:number,g:T.BufferGeometry=box)=>{
    const mesh=new T.Mesh(g,mat);
    mesh.castShadow=true;
    mesh.position.x=x;
    object.add(mesh);
    return mesh;
  };
  const assets:{dispose:()=>void}[]=[box,mat];
  const track=<A extends {dispose:()=>void}>(a:A)=>{assets.push(a);return a};
  const dispose=()=>{for(const a of assets)a.dispose()};
  return {sun,root,object,add,track,dispose,view:sun.shadow.getFrustum()};
}

it("only replaces the submitted light pass, preserves point order and updates each local transform",()=>{
  const {sun,root,object,add,track,dispose,view}=room();
  const a=add(.86),b=add(-.72,track(new T.PlaneGeometry(1,1).toNonIndexed()));
  object.position.set(.9,1.53,.174);
  object.rotation.y=.587;
  object.updateMatrixWorld(true);
  const lighting=new SunBatch(root,sun,[a,b],T.DoubleSide,32,track);
  lighting.draw(true);
  const mesh=root.children[0] as T.Mesh;
  expect(mesh.castShadow&&mesh.visible&&!mesh.layers.isEnabled(0)).toBe(true);
  expect(mesh.customDepthMaterial).toBeInstanceOf(T.MeshDepthMaterial);
  const eye=new T.Frustum().copy(view);
  expect(a.intersectsFrustum(eye)&&b.intersectsFrustum(eye)).toBe(true);
  expect(a.intersectsFrustum(view)||b.intersectsFrustum(view)).toBe(false);
  const g=mesh.geometry,xy=g.attributes.position,id=g.attributes.form;
  expect(g.drawRange.count).toBe(42);
  const expected=new T.Vector3(),actual=new T.Vector3();
  for(let i=0;i<42;i++){
    const source=i<6?b.geometry:a.geometry,j=g.index!.getX(i);
    const k=i<6?i:source.index!.getX(i-6);
    expected.fromBufferAttribute(source.attributes.position,k);
    actual.fromBufferAttribute(xy,j);
    expect(actual.equals(expected)&&id.getX(j)===(i<6?0:1)).toBe(true);
  }
  const m=mesh.customDepthMaterial!;
  const shader={uniforms:{} as {forms:{value:Float32Array}},vertexShader:"#include <project_vertex>"};
  m.onBeforeCompile(shader as unknown as Parameters<typeof m.onBeforeCompile>[0],{} as T.WebGLRenderer);
  const check=(o:T.Mesh,slot:number)=>{
    const matrix=new T.Matrix4().multiplyMatrices(sun.shadow.camera.matrixWorldInverse,o.matrixWorld);
    expect(shader.uniforms.forms.value.slice(16*slot,16*(slot+1))).toEqual(new Float32Array(matrix.elements));
  };
  check(b,0);check(a,1);
  const version=g.index!.version;
  b.position.x+=.716;object.updateMatrixWorld(true);
  lighting.draw(true);
  check(b,0);check(a,1);
  expect(g.index!.version).toBe(version);
  b.geometry=track(b.geometry.clone().translate(0,.154,-.231));
  lighting.draw(true);
  expect(g.index!.version).toBeGreaterThan(version);
  expect(g.attributes.position.getY(2)).toBe(b.geometry.attributes.position.getY(2));
  b.visible=false;lighting.draw(true);
  expect(mesh.visible).toBe(false);
  expect(a.intersectsFrustum(view)).toBe(true);
  b.visible=true;lighting.draw(true);
  expect(mesh.visible).toBe(true);
  lighting.draw(false);
  expect(!mesh.visible&&a.intersectsFrustum(view)&&b.intersectsFrustum(view)).toBe(true);
  dispose();
});

it("keeps oversized pieces, partial ranges, live depth shaders and other sides on their own path",()=>{
  const {sun,root,object,add,track,dispose,view}=room();
  const a=add(.86),b=add(-.72),extra=add(.12);
  const cut=add(.2,track(a.geometry.clone())),live=add(.1),front=add(-.4),faded=add(.2);
  const shutter=add(.3),out=add(40);
  cut.geometry.setDrawRange(3,6);
  live.customDepthMaterial=track(new T.MeshDepthMaterial());
  front.material=track(new T.MeshStandardMaterial({side:T.FrontSide}));
  faded.material=track(new T.MeshStandardMaterial({side:T.DoubleSide,alphaTest:.5}));
  shutter.material=track(shutter.material.clone());
  shutter.material.visible=false;
  object.updateMatrixWorld(true);
  const all=[a,b,extra,cut,live,front,faded,shutter,out];
  const lighting=new SunBatch(root,sun,all,T.DoubleSide,48,track);
  lighting.draw(true);
  const batch=root.children[0] as T.Mesh;
  expect(batch.geometry.drawRange.count).toBe(72);
  for(const old of [extra,cut,live,front,faded])expect(old.intersectsFrustum(view)).toBe(true);
  expect(out.intersectsFrustum(view)).toBe(false);
  b.castShadow=false;lighting.draw(true);
  expect(b.intersectsFrustum(view)).toBe(true);
  expect(extra.intersectsFrustum(view)).toBe(false);
  extra.material=front.material;lighting.draw(true);
  expect(batch.visible).toBe(false);
  b.castShadow=true;object.visible=false;lighting.draw(true);
  expect(batch.visible).toBe(false);
  object.visible=true;
  a.position.x=30;object.updateMatrixWorld(true);lighting.draw(true);
  expect(batch.visible).toBe(false);
  dispose();
});
