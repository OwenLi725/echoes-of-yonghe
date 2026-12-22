import {expect,it} from "vitest";
import {OpenWorldNavGrid} from "../../src/world/navGrid";
import {foregroundLift} from "../../src/world/sightline";
import {paving} from "../../src/world/footing";
import {MAIN_HALL_TERRACE as mt} from "../../src/world/worldLayout";
import {Model} from "../../src/scene/atelier/studio";
import {castWheel} from "../../src/scene/atelier/mani";
import {crown} from "../../src/scene/atelier/canopy";
import {createCurvedRoofGeometry} from "../../src/scene/palaceRoof";
import type {BufferGeometry} from "three";

it("keeps the open threshold clear beside the main doors",()=>{
  const grid=new OpenWorldNavGrid();
  for(const s of [-1,1]){
    expect(grid.hasLineOfSight(s*2.483,-19.78,s*2.483,-32.84)).toBe(true);
    expect(grid.isWalkable(s*4.838,-28.91)).toBe(false);
    expect(grid.isWalkable(s*5.52,-25.84)).toBe(false);
  }
  for(let j=0;j<=48;j++){
    const t=j/48;
    const z=mt.stepSouthZ+(mt.maxZ-mt.stepSouthZ)*t;
    expect(paving(0,z)).toBeCloseTo(mt.elevation*t+.056,4);
    expect(paving(2.4,z)).toBeCloseTo(mt.elevation*t+.073,4);
  }
});

it("encloses the eaves without capping the coffered ceiling",()=>{
  const trim:BufferGeometry[]=[],gilt:BufferGeometry[]=[];
  const roof=createCurvedRoofGeometry(29.2,22.4,2.08,.85,24,12,6.8,trim,gilt,true,.813);
  const p=trim[0].attributes.position;
  let clear=100;
  for(let i=0;i<p.count;i++)clear=Math.min(clear,Math.hypot(p.getX(i),p.getZ(i)));
  expect(clear).toBeGreaterThan(8.83);
  for(const g of [roof,...trim,...gilt])g.dispose();
});

it("lifts the view over the sanctuary threshold and the wood block, easing off by the yard",()=>{
  const f=foregroundLift;
  expect(f(3.367,-9.707,4.49,-2.34,.21)).toBeGreaterThan(.7);
  expect(f(0,-31.89,0,-38.6,.15)).toBeGreaterThan(.88);
  expect(f(1,-24.323,1,-33,.152)).toBeGreaterThan(1.28);
  expect(f(0,-31.89,0,-38.6,.5)).toBe(0);
  expect(f(0,-31.89,0,-29.03,.18)).toBe(0);
  expect(f(0,-16.381,0,-8.545,.213)).toBe(0);
  for(const k of [-1,1])for(const x of [-3.414,0,2.532]){
    let y=0,dy=0;
    for(let i=0;i<5600;i++){
      const z=-44+i*.01;
      const lift=f(x,z,x+.56,z+7.356*k,.216);
      dy=Math.max(dy,Math.abs(lift-y));y=lift;
    }
    expect(dy).toBeLessThan(.027);
  }
});

it("preserves the silhouettes of the roofs and wheels in the far field",()=>{
  for(const make of [(g:Model)=>castWheel(g,!g.simple),(g:Model)=>crown(g,[0,0,0],11,9,3,{flare:.74})]){
    const outlines=[false,true].map(simple=>{
      const g=new Model(false,simple);make(g);
      const shape=g.geometry();
      shape.computeBoundingBox();
      const {min,max}=shape.boundingBox!;
      const size=g.index.length;
      expect(g.positions.every(Number.isFinite)).toBe(true);
      shape.dispose();
      return {size,limits:[...min.toArray(),...max.toArray()]};
    });
    const [near,far]=outlines;
    expect(far.size).toBeLessThan(.56*near.size);
    for(const [i,x]of near.limits.entries())expect(Math.abs(far.limits[i]-x)).toBeLessThan(.17);
  }
});
