import {expect,it} from "vitest";
import * as T from "three";
import {crown} from "../../src/scene/atelier/canopy";
import {Model,type Studio} from "../../src/scene/atelier/studio";
import {dripSources,tileRain} from "../../src/scene/atelier/tileRain";
import {rainShades,type RainWalk} from "../../src/scene/atelier/rainWalk";
import {createSharedAtmosphereUniforms} from "../../src/scene/celShaders";
import {paving} from "../../src/world/footing";

function ridge(exposed=true,simple=false){
  const root=new T.Group(),m=new Model();
  m.place([2.5,4.52,-3.77],.724,()=>{
    crown(m,[0,0,0],8,4.4,1.4,{exposed,simple,guards:false});
  },1,0,0,true);
  const r=new T.Mesh(m.geometry(true));
  r.position.set(1.18,.42,-19.641);
  root.rotation.y=-.218;
  root.add(r);
  return {root,m,r};
}

it("follows a reflected roof, locating the lowest vertex of every third pan in world space",()=>{
  const {root,m,r}=ridge();
  const points=dripSources(root),positions=r.geometry.getAttribute("position");
  const point=(j:number)=>new T.Vector3().fromBufferAttribute(positions,j).applyMatrix4(r.matrixWorld);
  expect(m.outlets.length).toBe(28);
  expect(points).toHaveLength(m.outlets.length*4);
  for(const [i,k] of m.outlets.entries()){
    const v=point(k);
    expect(points.slice(i*4,i*4+4)).toEqual([v.x,v.y,v.z,paving(v.x,v.z)+.017]);
    expect(v.y).toBeLessThan(point(k-1).y);
    expect(v.y).toBeLessThan(point(k+1).y);
    expect(v.y).toBeGreaterThan(points[4*i+3]+3);
  }
  for(const row of [ridge(false),ridge(true,true)])expect(dripSources(row.root)).toEqual([]);
});

it("uses one draw for the drop, ring and spray, sharing the actual umbrella masks",()=>{
  const {root,m}=ridge();
  let move!:(t:number,motion:number)=>void;
  const air=createSharedAtmosphereUniforms(),roofs=Array.from({length:rainShades},()=>new T.Vector4());
  tileRain({root,track:(item:unknown)=>item,onMove:(tick:typeof move)=>{move=tick}} as Studio,
    {roofs} as RainWalk,air);
  const drops=root.children.at(-1) as T.Mesh<T.InstancedBufferGeometry,T.ShaderMaterial>;
  expect(drops.visible).toBe(false);
  expect(drops.geometry.instanceCount).toBe(m.outlets.length);
  expect(drops.geometry.index!.count).toBe(30);
  expect(drops.material.forceSinglePass).toBe(true);
  expect(drops.material.uniforms.paper.value).toBe(roofs);
  expect(drops.material.uniforms.elapsed).toBe(air.uTime);
  for(const [rain,snow,speed] of [[1,0,1],[1,0,0],[0,1,1],[0,0,1],[1,0,.7]]){
    air.uClimate.value.set(rain,snow,.719);
    move(1,speed);
    expect(drops.visible).toBe(rain===1&&speed>0);
  }
});
