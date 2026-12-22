import {describe,it,expect} from "vitest";
import {ALTAR_Z,NICHE} from "../../src/world/altarPlan";
import {prayerPlace,StandingBow} from "../../src/world/reverence";
import {COURT_DING,WISHPOND_COVE,WORLD_PRAYER_WHEELS} from "../../src/world/worldLayout";
import {WELCOME_Z} from "../../src/world/gatePlan";
import {NORTH,prayerMat} from "../../src/world/northPlan";
import {OpenWorldNavGrid} from "../../src/world/navGrid";
import {createCoPresenceSim,returningGreeting} from "../../src/state/coPresenceSim";
import {lotusProfile} from "../../src/scene/atelier/lotusLight";

const bearings=[
  [0,.655,0,WELCOME_Z],[0,-9,COURT_DING.x,COURT_DING.z],
  [-21.2,9.3,WISHPOND_COVE.centerX,WISHPOND_COVE.centerZ],
  ...WORLD_PRAYER_WHEELS.map(w=>[w.x-.16,w.z+2,w.x,w.z]),
  ...[-1,0,1].map(n=>[n*3.47,-36,n*NICHE,ALTAR_Z]),
  ...NORTH.flatMap(h=>([-1,0,1] as const).map(s=>{
    const {x,z,focus}=prayerMat(h,s);
    return [x,z,focus.x,focus.z];
  })),
];
const delta=(a:number,b:number)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));

describe("turn, settle, fold the palms, bow",()=>{
  it("leaves standing room between the first two visitors and the garden kerb",()=>{
    const grid=new OpenWorldNavGrid();
    for(let i=0;i<80;i++){
      const guests=createCoPresenceSim(grid,"sparse",i).getTravelers();
      for(const watcher of guests.slice(0,2)){
        expect(Math.abs(watcher.x)).toBeLessThan(2.94);
        expect(grid.isWalkable(watcher.x,watcher.z)).toBe(true);
      }
    }
  });
  it("finds all 22 bearings and grounds both feet before folding the hands",()=>{
    let turns=0;
    for(const [x,z,tx,tz] of bearings){
      const site=prayerPlace(x,z);
      expect([site?.focus.x,site?.focus.z]).toEqual([tx,tz]);
      const aim=Math.atan2(tx-x,tz-z);
      for(const dt of [1/144,1/60,1/23,1/7])for(const offset of [Math.PI,-2.61,.71,.3,-.033,0]){
        let yaw=aim+offset,starts=0,receipts=0;
        const cue=new StandingBow(()=>{receipts++});
        if(cue.witness())throw Error("early");
        for(let i=0;i<3/dt;i++){
          const frame=cue.step(dt,x,z,yaw,false,false);
          if(Math.abs(delta(frame.yaw,yaw))>dt*3.528)throw Error("jerk");
          yaw=frame.yaw;
          if(frame.start){
            if(cue.aligning||Math.abs(delta(yaw,aim))>1e-5)throw Error("hands before feet");
            starts++;
          }
          if(cue.started)cue.witness();
        }
        if(starts!==1||receipts!==1)throw Error("repeat");
        turns++;
      }
    }
    expect(turns).toBe(528);
  });
  it("leaves other paths, the first-person view and reduced motion in the visitor's control",()=>{
    for(const [x,z] of [[0,47.5],[8,-35],[0,-48],[7,.714],[0,-5.7],[29,40],[0,-143],[0,-80]]){
      const free=new StandingBow(()=>{});
      expect(free.step(.016,x,z,.106,false,false)).toEqual({start:true,yaw:.106});
      expect(free.place).toBeUndefined();
    }
    const eyes=new StandingBow(()=>{});
    expect(eyes.step(.016,0,-36,.478,true,false)).toEqual({start:true,yaw:.478});
    expect(eyes.place).toBeUndefined();
    const quiet=new StandingBow(()=>{});
    const still=quiet.step(.016,0,-36,.478,false,true);
    expect(still.start).toBe(true);
    expect(Math.abs(delta(still.yaw,Math.PI))).toBeLessThan(1e-6);
  });
  it("lets a neighbouring pilgrim face their own niche and preserves a personal greeting",()=>{
    const sim=createCoPresenceSim(new OpenWorldNavGrid(),"festive",13);
    const [guest,beyond]=sim.getTravelers();
    Object.assign(guest,{x:NICHE,z:-36,yaw:-Math.PI/2,action:"still"});
    Object.assign(beyond,{x:6.714,z:-36,yaw:-Math.PI/2,action:"still"});
    const count=sim.triggerReciprocalBow(0,-36,9,prayerPlace(0,-36));
    expect(count).toBeGreaterThan(0);
    const reply=returningGreeting(guest)!;
    expect(guest.statusTag).toBe("随喜合十");
    expect(Math.abs(delta(reply.home+reply.arc,Math.PI))).toBeLessThan(1e-6);
    expect(returningGreeting(beyond)).toBeUndefined();
    expect(sim.triggerReciprocalBow(5.2,-36,3)).toBeGreaterThan(0);
    const personal=returningGreeting(beyond)!;
    expect(Math.abs(delta(personal.home+personal.arc,-Math.PI/2))).toBeLessThan(1e-6);
  });
  it("lets a trace of light appear and fade with no expansion in reduced motion",()=>{
    for(const size of [1.45,3.2,10.5]){
      const quiet=lotusProfile(0,size,true);
      expect(quiet.opacity).toBe(0);
      expect(lotusProfile(1,size,false).opacity).toBeLessThan(.0001);
      expect(lotusProfile(.31,size,false).opacity).toBeGreaterThan(.7);
      let before=0;
      for(let f=0;f<=144;f++){
        const a=lotusProfile(f/144,size,false);
        if(a.scale<before||a.opacity<0||a.opacity>1)throw Error("invalid light");
        before=a.scale;
        if(lotusProfile(f/144,size,true).scale!==quiet.scale)throw Error("motion");
      }
    }
  });
});
