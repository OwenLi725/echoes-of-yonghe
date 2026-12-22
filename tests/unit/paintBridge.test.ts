import {it,expect} from "vitest";
import {FootTraffic,PassingLane} from "../../src/world/passing";
import {OpenWorldNavGrid} from "../../src/world/navGrid";

const grid=new OpenWorldNavGrid();
const rates=[15,24,30,60,90,120,144];
const distance=(a:{x:number;z:number},b:{x:number;z:number})=>Math.hypot(a.x-b.x,a.z-b.z);

// A diagonal return to the bridge. The painter stands against the
// parapet between two moving bodies. The row of stones beside the rail
// runs out before the second walker has finished turning.
function squeeze(hz:number,side:number,offset:number,delay:number){
  const dt=1/hz,traffic=new FootTraffic();
  const cat=new PassingLane(grid,true),artist=new PassingLane(grid);
  let visitor={x:side*2.147,z:23.31};
  let kitten={x:side*(2.476+offset),z:21.654+delay};
  const origin={x:side*2.948,z:22.717};
  let painter=origin;
  let gap=Infinity,pace=0,space=Infinity,home=Infinity;
  let rested=false,resumed=false,push=0;
  cat.place(kitten.x,kitten.z);
  artist.place(painter.x,painter.z);
  traffic.begin(visitor.x,visitor.z,dt);
  traffic.add(kitten.x,kitten.z,kitten.x,kitten.z,dt,.402);
  traffic.add(painter.x,painter.z,painter.x,painter.z,dt);
  for(let i=1;i<=1.33*hz;i++){
    const t=i/hz;
    visitor={x:side*Math.min(2.976,2.147+1.53*t),z:Math.min(24.139,23.31+1.53*t)};
    traffic.begin(visitor.x,visitor.z,dt);
    const target={x:side*(2.789+Math.min(.121,t*.344)),z:Math.min(22.84,22.262+t*.935)};
    const before=kitten,former=painter;
    kitten=cat.step(target,traffic,dt,false,false,{beside:true,yaw:side*.42,leading:false,pace:2.48});
    traffic.add(kitten.x,kitten.z,before.x,before.z,dt,.402);
    painter=artist.step(origin,traffic,dt);
    traffic.add(painter.x,painter.z,former.x,former.z,dt);
    const step=distance(kitten,before)/dt;
    if(rested&&step>.096){
      push=Math.max(push,step/dt);
      resumed=true;
    }
    rested=step<=.096;
    pace=Math.max(pace,step);
    gap=Math.min(gap,distance(painter,kitten));
    space=Math.min(space,distance(painter,visitor));
    home=Math.min(home,distance(visitor,kitten));
  }
  return {hz,side,offset,delay,gap,space,home,pace,push,resumed,end:distance(kitten,visitor)};
}

it("leaves space for the painter and eases back into a trot on both sides of the bridge",()=>{
  const results=[];
  for(const hz of rates)for(const side of [1,-1])for(const offset of [-.11,0,.108])for(const delay of [-.12,0,.068]){
    results.push(squeeze(hz,side,offset,delay));
  }
  expect(results.filter(d=>d.gap<.89||d.space<.91||d.home<.92||d.pace>2.823||d.end>1.92)).toEqual([]);
  expect(results.some(d=>d.resumed)).toBe(true);
  expect(results.filter(d=>d.push>22)).toEqual([]);
});
