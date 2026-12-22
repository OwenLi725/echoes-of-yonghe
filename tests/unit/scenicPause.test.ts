import {describe,it,expect} from "vitest";
import {createCoPresenceSim,lookingAround,returningGreeting} from "../../src/state/coPresenceSim";
import {OpenWorldNavGrid} from "../../src/world/navGrid";
import {SCENIC_WAYPOINTS,ScenicPause} from "../../src/world/scenicPause";
import {COURT_DING,WISHPOND_COVE} from "../../src/world/worldLayout";

import {NORTH,northFloor,prayerMat} from "../../src/world/northPlan";
import {residents} from "../../src/world/residents";

const wrap=(angle:number)=>Math.atan2(Math.sin(angle),Math.cos(angle));
const grid=new OpenWorldNavGrid();

describe("visitors and their surroundings",()=>{
  it("faces the altar or water before a single bow, from either side of the standing stone",()=>{
    const landmarks=[
      [6,WISHPOND_COVE.centerX,WISHPOND_COVE.centerZ],[7,COURT_DING.x,COURT_DING.z],
      [21,0,-115.283],[22,-3.363,-77.287],[23,0,-161.661],
    ];
    let examined=0;
    for(const seed of [20261207,17,113,139,220,322,722,2145,2711,3531,4001,5673]){
      const sim=createCoPresenceSim(grid,"festive",seed);
      const crowd=sim.getTravelers();
      const onset=new Map<number,number>();
      const duration=new Map<number,number>();
      for(let f=0;f<66;f++){
        sim.step(.05,5000+f*50,0,47.5);
        for(const [id,x,z] of landmarks){
          const visitor=crowd[id];
          if(visitor.action!=="bowing")continue;
          if(!onset.has(id))onset.set(id,f);
          const n=duration.get(id)??0;
          if(f!==onset.get(id)!+n)throw Error("repeated bow");
          duration.set(id,n+1);
          const angle=Math.atan2(x-visitor.x,z-visitor.z);
          if(Math.abs(wrap(visitor.yaw-angle))>.006)throw Error("bow to wrong object "+visitor.label);
          examined++;
        }
      }
      expect(duration.size).toBe(5);
      expect(new Set(onset.values()).size).toBeGreaterThan(1);
      expect([...duration.values()].every(n=>n>=29&&n<=35)).toBe(true);
    }
    expect(examined).toBeGreaterThan(1700);
  });

  it("places the boots on the correct woven mats and keeps the central aisle open",()=>{
    const people=residents.filter(v=>v.task==="prayer");
    expect(people).toHaveLength(2);
    const sim=createCoPresenceSim(grid,"festive");
    const cases=[...sim.getTravelers().slice(21),...people];
    const centres=[[2.86,-109.741],[-3.33,-72.558],[2.86,-154.918],[3.33,-72.558],[-2.86,-154.918]];
    for(const [i,guest] of cases.entries()){
      const [x,z]=centres[i];
      expect(Math.hypot(guest.x-x,guest.z-z)).toBeLessThan(.0001);
      expect(grid.isWalkable(x,z)).toBe(true);
      const h=NORTH.find(v=>Math.abs(v.z-z)<6)!;
      const mat=prayerMat(h,x<0?-1:1);
      const yaw="yaw" in guest?guest.yaw:guest.face!;
      expect(Math.abs(wrap(yaw-mat.face))).toBeLessThan(.006);
      for(const side of [-1,1])for(const offset of [-.14,.074,.218]){
        const a=x+Math.sin(yaw)*offset+Math.cos(yaw)*.173*side;
        const b=z+Math.cos(yaw)*offset-Math.sin(yaw)*.173*side;
        expect(northFloor(a,b)).toBeCloseTo(h.floor+.018,5);
      }
      expect(northFloor(x+.92,z)).toBe(h.floor);
    }
  });

  it("turns through the shorter arc on planted feet before looking up or down",()=>{
    let stops=0;
    for(const stop of SCENIC_WAYPOINTS){
      const standing={x:stop.x+.486,z:stop.z-.227};
      for(const az of [-5.47,-2.56,-.1,.29,1.67,4.52])for(const fps of [5,24,60,144]){
        const gaze=new ScenicPause(stop,standing,.412,.781,az);
        let last=az,travel=0,steps=0;
        while(!gaze.ready){
          gaze.step(1/fps);
          const change=Math.abs(wrap(gaze.yaw-last));
          if(change*fps>3.64||!Number.isFinite(change))throw Error("abrupt turn");
          travel+=change;last=gaze.yaw;steps++;
          if(steps>fps*3)throw Error("late arrival");
        }
        if(Math.abs(travel-Math.abs(gaze.sweep))>.00001||Math.abs(wrap(gaze.yaw-gaze.bearing(standing.x,standing.z)))>.00001)
          throw Error("wrong way around "+stop.tag);
        if(Math.sign(gaze.pitch)!==Math.sign(stop.pitch))throw Error("eyes do not follow the object");
        stops++;
      }
    }
    expect(stops).toBe(24*6*4);
  });

  it("continues a paused turn after a greeting and holds its gaze on the next visit",()=>{
    const sim=createCoPresenceSim(grid,"festive",17);
    const crowd=sim.getTravelers();
    const seen=new Set<ScenicPause>(),interrupted=new Set<ScenicPause>();
    let replies=0,arrivals=0,actions=0;
    for(let i=0;i<3200;i++){
      sim.step(.05,5000+50*i,0,47.5);
      for(const guest of crowd){
        if(returningGreeting(guest))continue;
        const pause=lookingAround(guest);
        if(!pause)continue;
        if(!seen.has(pause)){
          seen.add(pause);
          if(pause.duration>0)arrivals++;
        }
        if(guest.action==="bowing"||guest.action==="chanting"){
          if(!pause.ready||Math.abs(wrap(guest.yaw-pause.bearing(guest.x,guest.z)))>.006)
            throw Error("hands raised before the turn ended");
          actions++;
        }
        if(pause.duration>.54&&pause.age>=.267&&pause.age<.317&&replies<4){
          interrupted.add(pause);
          sim.receiveBlessingTarget(guest.x+1.6,guest.z+1.83,guest.id);
          replies++;
        }
      }
    }
    expect(arrivals).toBeGreaterThan(32);
    expect(replies).toBe(4);
    expect(interrupted.size).toBe(4);
    for(const pause of interrupted)expect(pause.ready).toBe(true);
    expect(actions).toBeGreaterThan(300);
  });
});
