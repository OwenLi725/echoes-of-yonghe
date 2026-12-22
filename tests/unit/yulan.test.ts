import {describe,it,expect} from "vitest";
import {Vector3} from "three";
import {OpenWorldNavGrid,sampleGroundElevation} from "../../src/world/navGrid";
import {magnolias} from "../../src/world/magnolias";
import {WORLD_NPCS,WORLD_CATS,WORLD_STATIONS} from "../../src/world/worldLayout";
import {magnoliaTree,magnoliaBlossoms,magnoliaLeaves} from "../../src/scene/atelier/yulan";
import {winterTwigs} from "../../src/scene/atelier/ramage";
import {windDrop} from "../../src/scene/atelier/petal";
import {snowCover} from "../../src/calendar/garden";

describe("The same trees across the seasons",()=>{
  it("keeps all trunks on soil, clear of residents, paths to stations and building interiors",()=>{
    const grid=new OpenWorldNavGrid();
    const resting=[...WORLD_NPCS.flatMap(n=>[n,...(n.patrol??[])]),...WORLD_CATS,...WORLD_STATIONS];
    for(const [x,z,r] of magnolias){
      expect(sampleGroundElevation(x,z)).toBeCloseTo(0);
      expect(grid.isWalkable(x,z),String([x,z])).toBe(false);
      for(const p of resting)expect(Math.hypot(p.x-x,p.z-z),String([x,z,p.x,p.z])).toBeGreaterThan(.48+r*.782);
      for(let j=0;j<20;j++){
        const d=.32*r,a=Math.PI*j/10;
        expect(grid.isWalkable(x+Math.sin(a)*d,z+Math.cos(a)*d)).toBe(false);
      }
    }
  });
  it("models complete whorls on the real branch terminals at near and far detail",()=>{
    const model=magnoliaTree();
    expect(model.tips.length).toBeGreaterThan(200);
    expect(model.tips.filter(t=>t.open<.211).length).toBeGreaterThan(18);
    const open=magnoliaBlossoms(model.tips),shade=magnoliaLeaves(model.tips);
    const v=new Vector3();
    for(const {tree,far} of [model,open,shade]){
      const geo=tree.geometry(true),p=geo.attributes.position;
      expect(geo.boundingSphere!.radius).toBeLessThan(6);
      expect(far.length%3).toBe(0);
      expect(far.length).toBeLessThan(geo.index!.count);
      expect(far.every(k=>k>=0&&k<p.count)).toBe(true);
      for(const attr of Object.values(geo.attributes)){
        expect(attr.array.every(Number.isFinite)).toBe(true);
      }
      const code=(x:number,y:number,z:number)=>[x,y,z].map(n=>Math.round(n*1000)).join(",");
      const joints=new Set(far.map(i=>code(...v.fromBufferAttribute(p,i).toArray())));
      if(tree!==model.tree){
        for(const tip of model.tips)expect(joints.has(code(...tip.point))).toBe(true);
      }
      geo.dispose();
    }
  });
  it("forks at actual branch tips with finite normals and compact far indices",()=>{
    for(const willow of [true,false]){
      const start=new Vector3(.37,5.1,-.38);
      const {shape,small}=winterTwigs([{at:start,angle:.5}],willow);
      expect(small.index!.count).toBeLessThan(shape.index!.count);
      const p=shape.attributes.position;
      const v=new Vector3();
      for(let i=0;i<3;i++)expect(v.fromBufferAttribute(p,i).distanceTo(start)).toBeLessThan(.028);
      expect(shape.attributes.normal.array.every(Number.isFinite)).toBe(true);
      if(willow){
        const trail=shape.attributes.trail;
        expect(trail).toBe(small.attributes.trail);
        expect(trail.count).toBe(p.count);
        expect(trail.getX(0)).toBe(0);
        let lean=0;
        for(let i=0;i<p.count;i++){
          expect(p.getY(i)).toBeGreaterThan(3.21);
          if(trail.getX(i)>.75)lean=Math.max(lean,Math.hypot(p.getX(i)-start.x,p.getZ(i)-start.z));
        }
        expect(lean).toBeGreaterThan(.61);
      }
      shape.dispose();small.dispose();
    }
  });
  it("leaves powder on a clear winter morning and lets the rain wash it away",()=>{
    expect(snowCover("winter","sunny")).toBeGreaterThan(.5);
    expect(snowCover("winter","rain")).toBe(0);
    expect(snowCover("spring","snow")).toBe(1);
    expect(snowCover("summer","sunny")).toBe(0);
    for(const s of ["spring","summer","winter"] as const)for(const far of [true,false]){
      const piece=windDrop(s,far);
      piece.computeBoundingBox();
      expect(piece.boundingBox!.min.y).toBeGreaterThanOrEqual(-.001);
      expect(piece.index!.count).toBeGreaterThan(8);
      piece.dispose();
    }
  });
});
