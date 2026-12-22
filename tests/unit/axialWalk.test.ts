import { test, expect } from "vitest";
import { OpenWorldNavGrid, axialHeading, GroveLine } from "../../src/world/navGrid";
import { Stride, WalkTurn, walkSlices } from "../../src/world/walk";

const grid = new OpenWorldNavGrid();
test.each([24, 30, 60, 120])("uninterrupted axial walk at %i frames per second", hz=>{
  let p={x:0,z:47.5};
  let minDistance=100;
  for(let f=0;f<hz*17;f++){
    const [vx,vz]=axialHeading(p.x,p.z,0,-6.15);
    p=grid.moveWithSlide(p.x,p.z,vx/hz,vz/hz);
    minDistance=Math.min(minDistance, Math.hypot(p.x,p.z+12.6));
  }
  expect(minDistance).toBeGreaterThan(2);
  expect(p.z).toBeLessThan(-37);
  expect(p.z).toBeGreaterThan(-40);
  expect(grid.isWalkable(p.x,p.z)).toBe(true);
  expect(grid.isWalkable(p.x,-41.3)).toBe(false);
});
test("manual steering overrides assistance", ()=>{
  expect(axialHeading(0,-9,2,-5)).toEqual([2,-5]);
  expect(axialHeading(0,-9,5,0)).toEqual([5,0]);
});

test("takes the side passages in both directions",()=>{
 let bad=0,trips=0,worst=999,worstTurn=0;
 for(const side of [-1,1])for(const forward of [-1,1])for(const speed of [2.76,4.12,6.32])
 for(const fps of [12,22,30,60,90,120])for(const offset of [15.01,15.28,15.86,16.33,16.59,16.8,17,17.4,17.76,18.19,18.56,19.132,19.46,19.84,19.991]){
  const north=forward<0;
  let x=side*offset,z=north?-26.17:-56.87;
  if(!grid.isWalkable(x,z))continue;
  const lane=new GroveLine(),stride=new Stride(),body=new WalkTurn();
  let yaw=forward===1?0:Math.PI,min=1,last=yaw,turn=0;
  const dt=1/(fps*(1/fps>.047?Math.ceil(1/fps/.017):walkSlices(1/fps)));
  for(let t=0;t<42/speed;t+=dt){
    const [a,b]=axialHeading(x,z,0,forward*speed);
    const [u,v]=grid.skirtTree(x,z,a,b,lane);
    const aim=Math.atan2(u,v);
    if(t>0)turn=Math.max(turn,Math.abs(Math.atan2(Math.sin(aim-last),Math.cos(aim-last))));
    last=aim;
    const pressure=body.pressure(aim-yaw);
    const [vx,vz]=stride.step(u*pressure,v*pressure,dt,false);
    yaw=body.step(yaw,aim,dt,false);
    const p=grid.moveWithSlide(x,z,vx*dt,vz*dt);
    const pace=Math.hypot(p.x-x,p.z-z)/(speed*dt);
    if(t>.174)min=Math.min(pace,min);
    if(!grid.hasLineOfSight(x,z,p.x,p.z))throw Error("Crossing a corner");
    x=p.x;z=p.z;
    if(north?z< -55:z> -19)break;
  }
  worst=Math.min(min,worst);worstTurn=Math.max(turn,worstTurn);
  trips++;
  if(north?z> -55:z< -19)bad++;
 }
 expect(trips).toBe(1080);
 expect(worst).toBeGreaterThan(.95);
 expect(worstTurn).toBeLessThan(.4);
 expect(bad).toBe(0);
},25000);
