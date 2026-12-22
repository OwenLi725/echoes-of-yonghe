import {expect,it} from "vitest";
import * as T from "three";
import {silhouette,SunCasts} from "../../src/scene/atelier/sunCasts";
import {HumanAvatarRig,outfitOf} from "../../src/scene/avatarRig";
import {residents} from "../../src/world/residents";
import {createDefaultPublicLook} from "../../src/state/avatarStudio";
import {SKYLINE_SHADOW} from "../../src/scene/groveVisibility";

it("preserves separated, flat eaves in the reduced depth map",()=>{
  const bars=new T.BoxGeometry(1.75,.229,4,64,22,64).translate(.17,2.71,-44);
  const result=silhouette(bars);
  expect(result.index!.count).toBeLessThan(bars.index!.count*.26);
  bars.computeBoundingBox();
  result.computeBoundingBox();
  for(const edge of ["min","max"] as const){
    expect(result.boundingBox![edge].distanceTo(bars.boundingBox![edge])).toBeLessThan(.065);
  }
  expect(result.boundingSphere!.radius).toBeGreaterThan(2);
  expect(result.boundingSphere!.radius).toBeLessThan(2.3);
  bars.dispose();
  result.dispose();
});

it("shares cast geometry and switches sunlight without removing the visible building",()=>{
  const geo=new T.BoxGeometry(2,.41,3,64,64,64);
  const mat=new T.MeshStandardMaterial({side:T.DoubleSide});
  const a=new T.Mesh(geo,mat),b=new T.Mesh(geo,mat);
  a.castShadow=b.castShadow=true;
  const maps=new SunCasts(item=>item);
  maps.add(a,geo);maps.add(b,geo);
  const proxy=a.children[0] as T.Mesh;
  expect((b.children[0] as T.Mesh).geometry).toBe(proxy.geometry);
  expect(proxy.geometry).not.toBe(geo);
  expect(proxy.layers.test(a.layers)).toBe(false);
  expect(proxy.layers.isEnabled(SKYLINE_SHADOW)).toBe(true);
  for(const width of [2048,1024,512,2048,512]){
    maps.resize(width);
    expect(a.geometry===geo&&a.visible).toBe(true);
    expect(proxy.visible&&proxy.castShadow).toBe(width<2048);
    expect(a.castShadow).toBe(!proxy.visible);
    expect(b.castShadow).toBe(a.castShadow);
  }
  geo.dispose();proxy.geometry.dispose();mat.dispose();
});

it("casts each posed visitor once, using exactly the bones and cloth of the walking mesh",()=>{
  const a=new T.Vector3(),b=new T.Vector3();
  let triangles=0,shadows=0;
  for(const who of residents){
    const {look,role}=outfitOf(who);
    const rig=new HumanAvatarRig(look,undefined,false,role);
    const maps=new SunCasts(item=>item);
    maps.follow(rig);
    const {body}=rig;
    const normal=body.geometry;
    let unused=0;
    const w=normal.attributes.skinWeight;
    for(let i=0;i<w.count;i++)unused+=Math.abs(w.getZ(i))+Math.abs(w.getW(i));
    expect(unused,who.id).toBe(0);
    expect(body.castShadow).toBe(true);
    maps.resize(512);
    const cast=body.children.find(c=>c.layers.isEnabled(SKYLINE_SHADOW)) as T.SkinnedMesh;
    expect(cast?.isSkinnedMesh).toBe(true);
    expect(cast.layers.test(body.layers)).toBe(false);
    expect(cast.skeleton).toBe(body.skeleton);
    expect(cast.customDepthMaterial).toBe(body.customDepthMaterial);
    const shadow=cast.geometry,indices=shadow.index!;
    triangles+=normal.index!.count;
    shadows+=indices.count;
    expect(indices.count).toBeGreaterThan(800);
    expect(indices.count).toBeLessThan(normal.index!.count*.27);
    for(const name of ["position","skinIndex","skinWeight","surface"]){
      expect(shadow.getAttribute(name)).toBe(normal.getAttribute(name));
    }
    for(const [j,width] of [512,1024,2048,512].entries()){
      maps.resize(width);
      expect(body.castShadow!==cast.visible).toBe(true);
      expect(cast.visible&&cast.castShadow).toBe(width<=1024);
      expect(cast.geometry).toBe(shadow);
      rig.frameHeight(j%2?272:91);
      rig.glance(j*.28-.47);
      rig.animate(j%2?"walking":"bowing",j*2.17,j*.216,false,1/24,3.26);
      rig.group.position.set(1.45,2.37,-3);
      rig.group.rotation.y=j*.437;
      rig.group.updateMatrixWorld(true);
      let deviation=0;
      for(let k=0;k<indices.count;k+=97){
        const i=indices.getX(k);
        body.getVertexPosition(i,a).applyMatrix4(body.matrixWorld);
        cast.getVertexPosition(i,b).applyMatrix4(cast.matrixWorld);
        deviation=Math.max(deviation,b.distanceTo(a));
      }
      expect(deviation).toBeLessThan(.0001);
    }
    rig.dispose();
  }
  expect(shadows/triangles).toBeLessThan(.15);
});

it("lets arrivals change clothes while a companion still wears the old pattern",()=>{
  const maps=new SunCasts(item=>item);
  maps.resize(512);
  const look=createDefaultPublicLook("peer");
  const a=new HumanAvatarRig(look),b=new HumanAvatarRig(look);
  maps.follow(a);maps.follow(b);
  const cloth=(rig:HumanAvatarRig)=>(rig.body.children.find(c=>c.layers.isEnabled(SKYLINE_SHADOW)) as T.Mesh).geometry;
  const original=cloth(a);
  expect(original).toBe(cloth(b));
  let gone=0;
  original.addEventListener("dispose",()=>gone++);
  a.applyLook({...look,body:look.body==="tall"?"petite":"tall"});
  expect(cloth(a)).not.toBe(original);
  expect(cloth(a).attributes.position).toBe(a.body.geometry.attributes.position);
  expect(cloth(b)).toBe(original);
  a.dispose();
  expect(gone).toBe(0);
  b.dispose();
  expect(gone).toBe(1);
});
