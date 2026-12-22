import {describe,it,expect} from "vitest";
import {BEAD_RADIUS as radius,MASTER_RADIUS,master,strand,liftBead,nextBead,BeadStroke} from "../../src/rituals/thread";
import {advancePrayerBead,BEAD_MATERIALS,createPrayerBeadsRuntime} from "../../src/rituals/prayerBeads";
import {OpenWorldNavGrid} from "../../src/world/navGrid";
import {COUNTING_DESK,HALL_COLUMNS,MAIN_HALL_TERRACE as mt,WORLD_STATIONS} from "../../src/world/worldLayout";
import {behindPillar,chamberView,portalClearance,lensLimit} from "../../src/world/sightline";
import {choose} from "../../src/scene/atelier/countingDesk";
import {stone} from "../../src/scene/atelier/gem";

const arc=(p:number[],q:number[])=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);
describe("By the east window",()=>{
  it("reserves the cabinet and reaches the string from all three desks and the entrance",()=>{
    const grid=new OpenWorldNavGrid(),table=WORLD_STATIONS.find(v=>v.kind==="beads")!;
    expect(table).toBeDefined();
    expect(grid.isWalkable(COUNTING_DESK.x,COUNTING_DESK.z)).toBe(false);
    expect(grid.isWalkable(table.x,table.z)).toBe(true);
    for(const s of [...WORLD_STATIONS.filter(v=>v.kind==="fortune"),{x:0,z:47.5}]){
      expect(grid.findPath(s.x,s.z,table.x,table.z).at(-1)).toMatchObject({x:table.x,z:table.z});
    }
  });
  it("has four different materials, 108 stones, three divisions and a three-hole connector",()=>{
    expect(new Set(BEAD_MATERIALS.map(m=>choose(m.id,3).cut))).toHaveLength(4);
    expect(choose("sandalwood",5).cut).toBe(stone.sandal);
    expect(strand).toHaveLength(108);
    for(const m of BEAD_MATERIALS){
      expect(strand.filter((_,i)=>choose(m.id,i).rim===1)).toHaveLength(3);
      expect(choose(m.id,108).rim).toBe(1);
      expect(nextBead(107)).toBe(nextBead(-1));
      expect(nextBead(108)).toBe(strand[0]);
      let rt=createPrayerBeadsRuntime(0,0,m.id);
      const rings=[];let earned=0;
      for(let i=0;i<108;i++){
        const step=advancePrayerBead(rt);
        rt=step.runtime;earned+=step.meritDelta;
        if(step.quarterMilestone)rings.push(i+1);
      }
      expect(rings).toEqual([27,54,81,108]);
      expect(rt.material).toBe(m.id);
      expect(rt.count).toBe(0);
      expect(rt.rounds).toBe(1);
      expect(earned).toBe(125);
    }
  });
  it("keeps both turns separated even as a high bead, lower bead or adjacent pair is pulled",()=>{
    let clearance=1,silk=1,min=1;
    for(let i=0;i<108;i++)for(let j=0;j<=22;j++){
      const f=j/22,p=liftBead(i,f);
      silk=Math.min(silk,p[1]-radius);
      min=Math.min(min,arc(p,master)-MASTER_RADIUS-radius);
      for(let other=0;other<108;other++){
        if(i===other)continue;
        const home=arc(p,strand[other]);
        clearance=Math.min(clearance,home-2*radius);
        if((i+107)%108===other)clearance=Math.min(clearance,arc(p,liftBead(other,f*.182))-2*radius);
      }
    }
    expect(clearance).toBeGreaterThan(.0003);
    expect(min).toBeGreaterThan(.0009);
    expect(silk).toBeGreaterThanOrEqual(0);
    expect(Math.max(...strand.map(p=>p[1]))).toBeGreaterThan(.036);
  });
  it("tallies taps, short drags and cancelled strokes once, irrespective of frame rate",()=>{
    const d=new BeadStroke();
    d.start(68,73,400);expect(d.stop(true)).toBe(0);expect(d.stop()).toBe(0);
    d.start(68,73,400);expect(d.pull(69,74)).toBe(0);expect(d.stop()).toBe(1);
    for(const samples of [1,4,8,60,120,240]){
      d.start(0,0,400);
      let count=0;
      for(let i=0;i<=samples;i++)count+=d.pull(0,256*i/samples);
      expect(count+d.stop()).toBe(10);
      expect(d.pull(0,29)).toBe(0);
      expect(d.fraction).toBe(0);
    }
  });
});

describe("column, doorway and close cabinet",()=>{
  it("lets the player tap past the corner of the square camera clearance, while rejecting the shaft",()=>{
    const desk=COUNTING_DESK;
    expect(behindPillar(9.161,3.237,-29.929,desk.x,desk.y+desk.top,desk.z)).toBe(false);
    const x=9.8;
    expect(behindPillar(x,3,-29.929,desk.x,desk.y+desk.top,desk.z)).toBe(true);
    expect(behindPillar(x+.49,mt.elevation+.088,-29.9,x+.49,mt.elevation+.088,-31.6)).toBe(true);
    expect(behindPillar(x+.49,mt.elevation+.72,-29.9,x+.49,mt.elevation+.72,-31.6)).toBe(false);
    expect(behindPillar(x,12,-29.9,x,12,-31.6)).toBe(false);
    expect(behindPillar(x,12,-30.5,x,1.17,-30.5)).toBe(true);
  });
  it("keeps the view off the player, below the beams, and continuous during a sidestep",()=>{
    const nav=new OpenWorldNavGrid();
    const boxes=[...portalClearance,[0,-43.19,6.28,2.38],[-12.2,-37,.42,9.6],[12.2,-37,.42,9.6],
      [0,-46.8,12.45,.4],...HALL_COLUMNS.map(([x,z])=>[x,z,.375,.375] as const)] as const;
    let shortest=Infinity,high=0,jump=0,blocked=0,poses=0;
    for(const z of [-31.75,-32.25,-32.5,-32.75,-33,-34,-35.5,-37,-38,-40,-44]){
      for(const yaw of [0,.143,.25,.601,-.865,-.157,3.17,1.42,-1.562]){
        let last:number[]|undefined;
        for(let i=200;i<=1111;i++){
          const x=i*.01;
          if(!nav.isWalkable(x,z)){last=undefined;continue}
          const pitch=.154,h=Math.cos(pitch),dx=Math.sin(yaw),dz=Math.cos(yaw);
          const limit=lensLimit(boxes,7,x,2.67,z,dx*h,.041,dz*h);
          const {pitch:tilt,length:d}=chamberView(x,z,yaw,pitch,limit,7);
          const p=[x+dx*Math.cos(tilt)*d,Math.sin(tilt)*d+1.52,z+dz*Math.cos(tilt)*d];
          if(behindPillar(x,2.67,z,p[0],p[1]+mt.elevation,p[2]))blocked++;
          shortest=Math.min(shortest,d);high=Math.max(high,p[1]);poses++;
          if(last)jump=Math.max(jump,arc(p,last));
          last=p;
        }
      }
    }
    expect(poses).toBeGreaterThan(54000);
    expect(blocked).toBe(0);
    expect(shortest).toBeGreaterThan(2.9);
    expect(high).toBeLessThan(5);
    expect(jump).toBeLessThan(.068);
  });
});
