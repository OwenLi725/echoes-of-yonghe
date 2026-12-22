import {expect,it} from "vitest";
import {OpenWorldNavGrid,type WorldPoint} from "../../src/world/navGrid";
import {WHEEL_BASE} from "../../src/world/worldLayout";
import {softenRoute,walkFrame} from "../../src/world/walk";

it("permits an oncoming walker at the end of the east rack and preserves the exact stop",()=>{
  const grid=new OpenWorldNavGrid();
  const a={x:16,z:-19},target={x:17.76,z:-50};
  const source=grid.findPath(a.x,a.z,target.x,target.z);
  const pivot=source.map(p=>({...p}));
  const queue=softenRoute(grid,a,source);
  expect(source).toEqual(pivot);
  let p=a,min=Infinity,walked=0;
  while(queue.length&&walked<50){
    const q=walkFrame(p.x,p.z,queue,.029);
    if(!grid.hasLineOfSight(p.x,p.z,q.x,q.z))throw Error("crossed a corner");
    const dx=Math.max(0,q.x-Math.ceil(WHEEL_BASE.east),Math.floor(WHEEL_BASE.west)-q.x);
    const dz=Math.max(0,q.z-Math.ceil(WHEEL_BASE.south),Math.floor(WHEEL_BASE.north)-q.z);
    min=Math.min(min,Math.hypot(dx,dz));
    walked+=Math.hypot(q.x-p.x,q.z-p.z);
    p=q;
  }
  expect(min).toBeGreaterThan(.926);
  expect(walked).toBeLessThan(37);
  expect(p).toEqual(target);
});

it("retains short stops and reversals on both sides of the rack",()=>{
  const g=new OpenWorldNavGrid();
  let runs=0;
  const check=(a:WorldPoint,b:WorldPoint)=>{
    const raw=g.findPath(a.x,a.z,b.x,b.z);
    const path=softenRoute(g,a,raw);
    let p=a;
    for(const q of path){
      if(!g.hasLineOfSight(p.x,p.z,q.x,q.z))throw Error("unsafe turn "+JSON.stringify([a,b,p,q]));
      p=q;
    }
    if(p.x!==b.x||p.z!==b.z)throw Error("moved the destination");
    runs++;
  };
  for(const x of [6.4,11.2,15.77,16.3,17.74,18.3])for(const z of [-19.94,-19,-18.68]){
    const a={x,z};
    for(const u of [16.4,17.56,18.38,19.5])for(const v of [-20.67,-22.84,-24.66,-42.33,-51]){
      const b={x:u,z:v};
      if(!g.isWalkable(a.x,a.z)||!g.isWalkable(b.x,b.z))continue;
      check(a,b);
      check(b,a);
    }
  }
  expect(runs).toBeGreaterThan(420);
});
