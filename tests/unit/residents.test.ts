import {describe,expect,it} from "vitest";
import {WORLD_NPCS,WORLD_STATIONS,WORLD_CATS} from "../../src/world/worldLayout";
import {ResidentWalk} from "../../src/world/procession";
import {OpenWorldNavGrid,sampleGroundElevation as floor} from "../../src/world/navGrid";
import {softenRoute} from "../../src/world/walk";
import {tours,type NorthStation} from "../../src/rituals/northernArts";
import {outfitOf} from "../../src/scene/avatarRig";

const grid=new OpenWorldNavGrid();
const names=WORLD_NPCS.map(n=>n.name);
const cast=WORLD_NPCS.map(n=>n.id);
const expectClear=(from:{x:number,z:number},to:{x:number,z:number})=>{
  const legs=softenRoute(grid,from,grid.findPath(from.x,from.z,to.x,to.z));
  expect(legs.at(-1)).toEqual({x:to.x,z:to.z});
  for(const q of legs){
    expect(grid.hasLineOfSight(from.x,from.z,q.x,q.z)).toBe(true);
    const n=Math.ceil(24*Math.hypot(q.x-from.x,q.z-from.z));
    let z0=floor(from.x,from.z);
    for(let i=1;i<=n;i++){
      const h=floor(from.x+(q.x-from.x)*i/n,from.z+(q.z-from.z)*i/n);
      if(Math.abs(h-z0)>.157)throw new Error("Drop at "+JSON.stringify([from,q,z0,h]));
      z0=h;
    }
    from=q;
  }
};
describe("residents and companions",()=>{
  it("gives each speaker an individual look, a name and a reachable destination",()=>{
    expect(new Set(cast).size).toBe(cast.length);
    expect(new Set(names).size).toBe(cast.length);
    expect(new Set(WORLD_NPCS.map(n=>JSON.stringify(outfitOf(n)))).size).toBe(cast.length);
    for(const n of WORLD_NPCS){
      if(n.destination){
        const [x,z]=n.destination;
        for(const point of [n,...n.patrol??[]])expectClear(point,{x,z});
      }
      expect(!!(n.destination||n.actionKind)).toBe(!!n.actionLabel);
      if(n.actionKind&&Object.hasOwn(tours,n.actionKind)){
        const site=WORLD_STATIONS.find(s=>s.kind===n.actionKind)!;
        const studies=tours[n.actionKind as NorthStation];
        if(n.view)expect(studies).toContain(n.view);
        for(const point of [n,...n.patrol??[]])expectClear(point,site);
      }
    }
    for(const cat of WORLD_CATS){
      const [x,z]=cat.companionSpot;
      expectClear(cat,{x:cat.guideX,z:cat.guideZ});
      expectClear(cat,{x,z});
      expect(Math.hypot(x-cat.guideX,z-cat.guideZ)).toBeGreaterThan(1.18);
    }
  });
  it("leaves both sides of the arched bridge via a level bridgehead",()=>{
    for(const x of [-8.91,8.91])for(const z of [10.48,23.71]){
      const stone={x:Math.sign(x)*2.668,z:17.58},corner={x,z};
      expectClear(stone,corner);
      expectClear(corner,stone);
    }
  });
  it("keeps every visitor on stone for a full circuit even at a low frame rate",()=>{
    for(const [i,n] of WORLD_NPCS.entries()){
      if(!n.patrol?.length)continue;
      const steps=new ResidentWalk(n,grid,i);
      const seen=new Set();
      for(let j=0;j<2000;j++){
        const dt=1/20,x=steps.x,z=steps.z,yaw=steps.yaw;
        steps.step(dt,j*dt,45,53,false,false);
        if(!grid.hasLineOfSight(x,z,steps.x,steps.z)||Math.hypot(x-steps.x,z-steps.z)>.128||
          Math.abs(floor(x,z)-floor(steps.x,steps.z))>.17||
          Math.abs(yaw-steps.yaw)>1.13)throw new Error(n.id+" discontinuity at "+[x,z,steps.x,steps.z]);
        for(const q of n.patrol)if(Math.hypot(q.x-steps.x,q.z-steps.z)<.025)seen.add(q);
      }
      expect(seen.size,n.name).toBe(n.patrol.length);
    }
  });
  it("pauses to talk and respects reduced motion",()=>{
    const n=WORLD_NPCS[0],walk=new ResidentWalk(n,grid,0);
    for(let j=0;j<210;j++)walk.step(.016,j*.016,0,47,false,false);
    expect(walk.speed).toBeGreaterThan(.05);
    const {x,z}=walk;
    for(let j=0;j<300;j++)walk.step(.016,3+j*.016,0,47,j<160,j>=160);
    expect([walk.x,walk.z]).toEqual([x,z]);
    expect(walk.action).toBe("still");
  });
});

import {purr} from "../../src/audio/purr";
it("keeps three distinct soft voices audible without clicks at common audio rates",()=>{
  for(const rate of [44100,48000]){
    const levels=new Set<number>();
    for(const cat of WORLD_CATS){
      const samples=new Float32Array(Math.round(rate*1.871));
      purr(samples,rate,cat.id);
      let peak=0,sum=0;
      for(const v of samples){peak=Math.max(Math.abs(v),peak);sum+=v*v}
      expect(samples[0]).toBeCloseTo(0);
      expect(samples.at(-1)).toBeCloseTo(0,3);
      const rms=Math.sqrt(sum/samples.length);
      levels.add(rms);
      expect(rms).toBeGreaterThan(.008);
      expect(peak).toBeLessThan(.29);
    }
    expect(levels.size).toBe(3);
  }
})
