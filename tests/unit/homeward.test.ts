import {it,expect} from "vitest";
import {gateWalkers,passageSeconds,throughDoors} from "../../src/scene/atelier/homeward";
import {OpenWorldNavGrid} from "../../src/world/navGrid";

it("returns through the two aisles without walking into the portals, bronze tripod or one another",()=>{
  const floor=new OpenWorldNavGrid();
  const bad=new Set<string>();
  let min=99,motion=0,slip=0;
  const count=7168,step=passageSeconds/count;
  for(let i=0;i<count;i++){
    const points=gateWalkers.map((_,j)=>throughDoors(j,i*step));
    for(const [j,p] of points.entries()){
      if(!floor.isWalkable(p.x,p.z))bad.add([j,Math.floor(p.x),Math.floor(p.z)].join(","));
      for(let k=0;k<j;k++)min=Math.min(min,Math.hypot(points[k].x-p.x,points[k].z-p.z));
      const q=throughDoors(j,(i+1)*step);
      const v=Math.hypot(q.x-p.x,q.z-p.z)/step;
      motion=Math.max(motion,Math.abs(Math.atan2(Math.sin(q.yaw-p.yaw),Math.cos(q.yaw-p.yaw)))/step);
      if(p.speed===q.speed)slip=Math.max(slip,Math.abs(v-p.speed));
      if(!(q.phase>p.phase))throw Error("Reverse step on route "+j+" at "+i);
    }
  }
  expect([...bad]).toEqual([]);
  expect(min).toBeGreaterThan(1.27);
  expect(motion).toBeLessThan(.25);
  expect(slip).toBeLessThan(.001);
});
