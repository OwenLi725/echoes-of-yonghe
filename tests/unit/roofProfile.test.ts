import {it,expect} from "vitest";
import {createCurvedRoofGeometry} from "../../src/scene/palaceRoof";
import {mainRoof as m,sideHeight,gableHeight,split} from "../../src/scene/roofProfile";
import type {RidgeMark} from "../../src/scene/atelier/ridgeMarks";
import {Model} from "../../src/scene/atelier/studio";
import {eaveWood} from "../../src/scene/atelier/gables";
import type {BufferGeometry} from "three";

it("meets at all four hip seams, both gables and one crown",()=>{
  const trim:BufferGeometry[]=[],gold:BufferGeometry[]=[],marks:RidgeMark[]=[];
  const shape=createCurvedRoofGeometry(m.w*2,m.d*2,m.rise,m.kick,m.across,m.steps,m.crown,
    trim,gold,true,m.aperture,marks,m.shoulder);
  const a=shape.attributes.position;
  let peak=0,gables=0,hips=0;
  const corners=new Map<string,number>();
  for(let i=0;i<a.count;i++){
    const x=Math.abs(a.getX(i)),z=Math.abs(a.getZ(i)),y=m.eave+a.getY(i);
    if(z<.001&&y>12)peak++;
    if(Math.abs(x-m.crown)<1e-4){
      const u=z/(m.d*split);
      expect(Math.min(Math.abs(y-gableHeight(u)),Math.abs(y-sideHeight(u)))).toBeLessThan(2e-6);
      gables++;
    }
    if(x>m.crown+.001&&Math.abs(z/m.d-(split+(1-split)*(x-m.crown)/(m.w-m.crown)))<.00001){
      const key=[a.getX(i),y,a.getZ(i)].join("/");
      corners.set(key,1+(corners.get(key)??0));
      hips++;
    }
  }
  expect(peak).toBe(2*(m.across+1));
  expect(hips).toBe((m.steps-m.shoulder)*8);
  expect([...corners.values()].every(n=>n===2)).toBe(true);
  expect(gables).toBeGreaterThan(83);
  expect(marks.filter(a=>a.piece==="rider").length).toBe(4);
  expect(marks.filter(a=>a.piece==="chiwen").length).toBe(2);
  for(const a of [shape,...trim,...gold])a.dispose();
});

it("keeps the hollow centre of the altar free in both drawings of the woodwork",()=>{
  for(const simple of [false,true]){
    const g=new Model(false,simple);
    eaveWood(g);
    let r=100;
    for(let i=0;i<g.positions.length;i+=3)
      r=Math.min(r,Math.hypot(g.positions[i],g.positions[i+2]-m.z));
    expect(r).toBeGreaterThan(8.81);
    expect(g.positions.every(Number.isFinite)).toBe(true);
  }
});
