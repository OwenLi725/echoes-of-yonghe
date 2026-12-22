import {describe,it,expect} from "vitest";
import {OpenWorldNavGrid,axialHeading} from "../../src/world/navGrid";
import {Stride,walkTime,walkSlices} from "../../src/world/walk";
import {GATE,ZHAOTAI,gateFloor,zhaotaiFloor,passageLens,throughGate,gateLens} from "../../src/world/gatePlan";
import {lensLimit,portalClearance} from "../../src/world/sightline";
import {paving,incline} from "../../src/world/footing";
import {carveBudai} from "../../src/scene/gateSculpture";

const grid=new OpenWorldNavGrid();
const obstacles=[...gateLens,...portalClearance,[0,-12.6,1.6,1.6] as const];
const hz=[15,24,30,60,120];

describe("the three doorways of both gates",()=>{
  it("carries feet over the red runner and the polished tiles to either side",()=>{
    for(const z of [-28.901,-30.51,-34.86,-37.72,-43.27,-46.99]){
      for(const x of [-11.972,-4.75,-1.172,0,1.31,7.236,12.19])expect(paving(x,z)).toBeCloseTo(1.158,5);
    }
    expect(paving(0,-28.813)).toBeCloseTo(1.15,5);
    expect(paving(-12.235,-37.874)).toBeCloseTo(1.15,5);
    expect(paving(8.82,-47.083)).toBeCloseTo(1.15,5);
  });

  it("stands on the dressed floor all the way through either passage",()=>{
    for(const s of [-1,1])for(const x of [3.42,4.5,5.317]){
      const across=x*s;
      for(let j=-35;j<=35;j++){
        const z=GATE.z+j*.1;
        expect(gateFloor(across,z)).toBeCloseTo(.432,5);
        // Slates in the original model are centred at .433, thickness 13 mm.
        expect(paving(across,z)).toBeCloseTo(.4395,5);
      }
      for(const end of [-1,1]){
        expect(paving(across,GATE.z+end*3.579)).toBeCloseTo(.4395,5);
        expect(paving(across,GATE.z+end*3.607)).toBeCloseTo(.432,5);
      }
    }
  });

  it("opens the five through routes and keeps people outside both side altars",()=>{
    for(const x of [0,ZHAOTAI.side,-ZHAOTAI.side]){
      expect(grid.hasLineOfSight(x,10.37,x,4.46)).toBeTruthy();
      expect(zhaotaiFloor(x,7.5)).toBeCloseTo(.196);
    }
    for(const s of [1,-1]){
      expect(grid.hasLineOfSight(s*GATE.side,.53,s*GATE.side,-10.2)).toBeTruthy();
      expect(grid.isWalkable(s*6.61,-4.51)).toBeFalsy();
      expect(grid.isWalkable(s*2.33,GATE.front)).toBeFalsy();
      expect(grid.isWalkable(s*7.51,.45)).toBeFalsy();
      expect(gateFloor(s*GATE.side,GATE.z)).toBeCloseTo(.432);
    }
    expect(grid.isWalkable(0,-4)).toBeFalsy();
    expect(grid.isWalkable(0,-2.3)).toBeTruthy();
    expect(throughGate(0,4,1,-1)).toBeUndefined();
    expect(throughGate(4,-3,.46,0)).toBeUndefined();
    expect(throughGate(9,1,0,2)).toBeUndefined();
  });
  it("passes both gates going out and back, on both sides, at a walk or run",()=>{
    for(const fps of hz)for(const speed of [4.12,6.32])for(const reduced of [true,false])
      for(const direction of [-1,1])for(const start of [-1,0,1]){
        const stride=new Stride(),step=1/fps;
        let x=direction===-1?.81*start:2.5*(start||1),z=-17*direction;
        let near=20,jump=0,before=0;
        for(let i=0;i<fps*13&&z*direction<15;i++){
          const [vx,vz]=axialHeading(x,z,0,speed*direction);
          const [a,b]=stride.step(vx,vz,step,reduced);
          const q=grid.moveWithSlide(x,z,a*step,b*step);
          x=q.x;z=q.z;
          if(z>=-8&&z<= -.523)near=Math.min(near,Math.abs(x));
          if(!grid.isWalkable(x,z))throw Error("through solid stone "+[x,z]);
          for(const yaw of [0,Math.PI]){
            const v=passageLens(x,z,yaw,.155,10.6,start||1);
            const l=lensLimit(obstacles,v.length,x,1.52+paving(x,z),z,v.swing*Math.cos(v.pitch),.041,Math.cos(yaw)*Math.cos(v.pitch));
            if(l<4)throw Error("lamp or column in the frame "+[fps,speed,direction,yaw,x,z,v.swing,l]);
            if(yaw===0){
              if(before)jump=Math.max(jump,Math.abs(l-before));
              before=l;
            }
          }
        }
        expect(z*direction,[fps,speed,direction,start].join("/")).toBeGreaterThanOrEqual(15);
        expect(near).toBeGreaterThan(3.18);
        expect(jump).toBeLessThan(.61);
      }
  });
  it("pitches the soles and contact shadow with the crown of the bridge",()=>{
    expect(paving(0,17)).toBeCloseTo(1.693,3);
    expect(paving(.5,47.5)).toBeCloseTo(.055);
    expect(incline(.5,17,0).forward).toBeCloseTo(0);
    expect(incline(.25,11,Math.PI).forward).toBeLessThan(-.3);
    expect(incline(.25,11,Math.PI/2).side).toBeLessThan(-.3);
    for(const [top,bottom] of [[.63,-.96],[-7.9,-9.73],[4.8,6.26],[9.78,8.77]]){
      let last=paving(1,top);
      for(let i=1;i<=60;i++){
        const y=paving(1,top+(bottom-top)*i/60);
        expect(Math.abs(last-y)).toBeLessThan(.059);last=y;
      }
    }
  });
  it("maintains a detailed seated casting and a smaller distant silhouette",()=>{
    const high=carveBudai(1),low=carveBudai(.39);
    high.computeBoundingBox();low.computeBoundingBox();
    expect(high.attributes.position.count).toBeGreaterThan(72000);
    expect(low.attributes.position.count).toBeLessThan(high.attributes.position.count*.32);
    for(const geo of [low,high]){
      expect(geo.boundingBox!.min.y).toBeCloseTo(0);
      expect(geo.boundingBox!.max.y).toBeCloseTo(1185);
      for(const attr of ["position","normal","patina"])expect(geo.attributes[attr].array.every(Number.isFinite)).toBeTruthy();
      geo.dispose();
    }
  });
});

it("crosses both thresholds in the same time on a long or uneven frame",()=>{
  const route=(frames:number[],speed:number)=>{
    let x=0,z=47.5,t=0,frame=0,crossing=0;
    const stride=new Stride();
    const total=speed===4.12?20.7:13.54;
    while(t<total-1e-7){
      const seconds=Math.min(total-t,walkTime(frames[frame++%frames.length]));
      const count=walkSlices(seconds),dt=seconds/count;
      for(let s=0;s<count;s++){
        const [a,b]=axialHeading(x,z,0,-speed);
        const [u,v]=stride.step(a,b,dt);
        const next=grid.moveWithSlide(x,z,u*dt,v*dt);
        expect(Math.hypot(next.x-x,next.z-z)).toBeLessThan(.22);
        expect(grid.isWalkable(next.x,next.z)).toBe(true);
        if(z>GATE.z&&next.z<=GATE.z)crossing++;
        x=next.x;z=next.z;
      }
      t+=seconds;
    }
    expect(crossing).toBe(1);
    return {x,z};
  };
  for(const speed of [4.12,6.32]){
    const base=route([1/60],speed);
    for(const pattern of [[1/12],[1/8],[.117,.167,.15,.183,.117,.235,.1,1/60,1/60,.13,1/30]]){
      const goal=route(pattern,speed);
      expect(Math.hypot(base.x-goal.x,base.z-goal.z)).toBeLessThan(.24);
    }
  }
  expect(walkTime(19)).toBeLessThan(.02);
  expect(walkTime(.194,true)).toBeLessThan(.02);
  expect(walkTime(.194)).toBe(.194);
});
