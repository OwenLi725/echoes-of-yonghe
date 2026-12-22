import {describe,expect,it} from "vitest";
import {GroveLine,OpenWorldNavGrid} from "../../src/world/navGrid";
import {WORLD_PROPS} from "../../src/world/worldLayout";
import {Stride,WalkTurn,walkSlices} from "../../src/world/walk";

const grid=new OpenWorldNavGrid();
const pines=WORLD_PROPS.filter(b=>b.kind==="ancient_pine");
const exhaustive=process.env.YONGHE_STRESS==="extended";

// A route qualifies if three independently tested straight segments
// make a passage on the intended side. Never require crossing a wall.
function directions(shifted:boolean){
  const lanes=shifted?[-2.694,-2.16,-1.835,-1.492,-1.033,-.921,.921,1.033,1.492,1.835,2.16,2.694]:
    [-2.46,-1.96,-1.51,-1.19,-.95,.95,1.19,1.51,1.96,2.46];
  const count=shifted?71:20;
  const paths=[];
  for(const [i,t]of pines.entries())for(let j=0;j<count;j++)for(const r of lanes){
    const phi=(j+(shifted?.39:0))*Math.PI*2/count;
    const ux=Math.sin(phi),uz=-Math.cos(phi);
    const sx=t.x-ux*4.12+uz*r,sz=t.z-uz*4.12-ux*r;
    const ex=sx+ux*8.24,ez=sz+uz*8.24;
    if(!grid.isWalkable(sx,sz)||!grid.isWalkable(ex,ez))continue;
    if(![2.19,2.34,2.52,2.68,2.887].some(radius=>{
      const h=Math.sign(r)*(radius-Math.abs(r)),x=sx+uz*h,z=sz-ux*h;
      return grid.hasLineOfSight(sx,sz,x+2.118*ux,z+2.118*uz)&&
        grid.hasLineOfSight(x+2.118*ux,z+2.118*uz,x+6.165*ux,z+6.165*uz)&&
        grid.hasLineOfSight(x+6.165*ux,z+6.165*uz,ex,ez);
    }))continue;
    paths.push({i,j,r,sx,sz,ux,uz,straight:grid.hasLineOfSight(sx,sz,ex,ez)});
  }
  return paths;
}

function walk(paths:ReturnType<typeof directions>,speed:number,fps:number,instant:boolean){
  const slices=instant?1:1/fps>.047?Math.ceil(1/fps/.017):walkSlices(1/fps);
  const hz=slices*fps,duration=8.24/speed+(instant?0:1/21);
  const n=Math.ceil(hz*duration);
  let min=Infinity,largestTurn=0,slows=0;
  for(const {i,j,r,sx,sz,ux,uz,straight}of paths){
    const lane=new GroveLine(),stride=new Stride(),body=new WalkTurn();
    let x=sx,z=sz,yaw=Math.atan2(ux,uz),last=0,slow=false;
    for(let k=0;k<n;k++){
      const dt=Math.min(1/hz,duration-k/hz);
      if(dt<1e-7)break;
      const [a,b]=grid.skirtTree(x,z,ux*speed,uz*speed,lane);
      const arc=Math.atan2(ux*b-uz*a,ux*a+uz*b);
      if(k)largestTurn=Math.max(largestTurn,Math.abs(arc-last));
      last=arc;
      const direction=Math.atan2(a,b);
      const pressure=instant?1:body.pressure(direction-yaw);
      const [vx,vz]=stride.step(a*pressure,b*pressure,dt,instant);
      yaw=body.step(yaw,direction,dt,instant);
      const next=grid.moveWithSlide(x,z,vx*dt,vz*dt);
      if(!grid.hasLineOfSight(x,z,next.x,next.z))throw Error("Crossing a corner at "+[i,j,r,k]);
      if((instant||k>.166*hz)&&Math.hypot(next.x-x,next.z-z)<.87*speed*dt)slow=true;
      x=next.x;z=next.z;
    }
    const progress=(x-sx)*ux+(z-sz)*uz;
    if(straight&&slow)throw Error("Unnecessary side step at "+[i,j,r]);
    if(slow)slows++;
    min=Math.min(min,progress);
  }
  expect(min).toBeGreaterThan(6.56);
  expect(largestTurn).toBeLessThan(.238);
  return slows;
}

describe("Direct walking under the old pines",()=>{
  it("keeps the intended side, speed and a clear chord across grid corners",()=>{
    const paths=directions(false);
    expect(paths.length).toBeGreaterThan(4600);
    for(const hz of exhaustive?[12,15,20,24,30,45,54,60,72,90,120]:[12,60])
      expect(walk(paths,4.12,hz,true)).toBe(0);
    for(const pace of exhaustive?[2.76,4.12,6.32]:[6.32])
      for(const hz of exhaustive?[12,22,30,60,90,120]:[30])
        expect(walk(paths,pace,hz,false)).toBe(0);
  },120000);
  it("passes the narrowest corners even at a run with a delayed first step",()=>{
    const paths=directions(true);
    expect(paths.length).toBeGreaterThan(19600);
    for(const pace of exhaustive?[2.76,4.12,6.32]:[6.32])
      for(const hz of exhaustive?[30,73]:[30]){
        const sample=exhaustive?paths:paths.filter(path=>path.i===15||path.i===30);
        const slows=walk(sample,pace,hz,false);
        if(!exhaustive)expect(slows).toBe(0);
        expect(slows).toBeLessThan(sample.length*.002);
      }
  },120000);
  it("allows approaching the bark and releases the previous sideways lean after turning",()=>{
    const t=pines[0],x=t.x,z=t.z-4;
    const line=new GroveLine();
    expect(grid.skirtTree(x,z,0,4,line)).toEqual([0,4]);
    const start=grid.skirtTree(x-1,z,0,4,line);
    expect(start[0]).toBeLessThan(0);
    const other=grid.skirtTree(x-1,z,-4,0,line);
    expect(other).toEqual(grid.skirtTree(x-1,z,-4,0,new GroveLine()));
    line.clear();
    expect(grid.skirtTree(x,z,0,4,line)).toEqual([0,4]);
  });
});
