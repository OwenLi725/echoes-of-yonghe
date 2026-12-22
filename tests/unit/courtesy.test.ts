import {expect,it} from "vitest";
import {createCoPresenceSim,returningGreeting} from "../../src/state/coPresenceSim";
import {Courtesy,stagger,withinSight} from "../../src/world/courtesy";
import {OpenWorldNavGrid} from "../../src/world/navGrid";
import {ResidentWalk} from "../../src/world/procession";
import {WORLD_NPCS} from "../../src/world/worldLayout";

const wrap=(v:number)=>Math.atan2(Math.sin(v),Math.cos(v));
const grid=new OpenWorldNavGrid();

it("can greet through the open gates and above Shen's counter, never through the wall or a pillar",()=>{
  for(const [x,z,u,w,clear]of [[19,0,23,0,false],[0,9.5,0,5,true],
    [-6.3,-30.5,-4.55,-30.5,false],[-3.13,-30.5,1.3,-30.5,true],
    [32.852,-17.352,33.18,-14.53,true],[0,37,0,44,true],
    [21,-21,23,-21,true],[-2.8,46.6,-2.8,46.6,true]] as const){
    expect(withinSight(x,z,u,w)).toBe(clear);
    expect(withinSight(u,w,x,z)).toBe(clear);
  }
  const sim=createCoPresenceSim(grid,"sparse",99);
  sim.step(0,1000,19,0);
  const a=sim.getTravelers()[0];
  Object.assign(a,{x:23,z:0,yaw:-Math.PI/2,action:"still"});
  expect(sim.triggerReciprocalBow(19,0,4.03)).toBe(0);
  expect(returningGreeting(a)).toBeUndefined();
  Object.assign(a,{x:23,z:-21,action:"chanting"});
  sim.triggerReciprocalBow(21,-21,2.145);
  expect(returningGreeting(a)).toBeUndefined();
  a.action="still";
  expect(sim.triggerReciprocalBow(21,-21,2.145)).toBe(1);
  expect(returningGreeting(a)).toBeDefined();
});

it("finishes paused exchanges when visitors leave the courtyard",()=>{
  const sim=createCoPresenceSim(grid,"festive",99);
  sim.step(0,1000,0,45);
  const a=sim.getTravelers().at(-1)!;
  const {x,z,yaw}=a;
  sim.receiveBlessingTarget(x+1.5,z+.4,a.id);
  for(let n=1;n<30;n++)sim.step(1/60,1000+n*1000/60,0,45);
  expect(returningGreeting(a)).toBeDefined();
  sim.setMode("sparse");
  expect(returningGreeting(a)).toBeUndefined();
  sim.setMode("festive");
  expect(a.yaw).toBe(yaw);
  expect(a.action).toBe("still");
});

it("first looks over, turns smoothly, then bows at an individual pace",()=>{
  for(const hz of [15,24,30,60,120]){
    const replies=Array.from({length:5},(_,i)=>new Courtesy(-1.32,1.79,1.65,1.318+i*.014));
    stagger(replies);
    let last=0;
    for(const reply of replies){
      let pre=0,age=0,onset=0,held=0;
      const home=reply.yaw;
      for(let f=0;f<=hz*6;f++){
        const was=reply.yaw;
        const active=reply.step(1/hz);
        if(!active)break;
        age+=1/hz;
        if(age<reply.lead)pre=Math.max(pre,reply.glance);
        if(Math.abs(reply.yaw-was)*hz>4.18)throw Error("turned too fast");
        if(reply.action==="bowing"){
          if(!onset)onset=age;
          held+=1/hz;
          if(held>.25&&Math.abs(wrap(reply.yaw-1.79))>.02)throw Error("missed the visitor");
        }
      }
      expect(pre).toBeGreaterThan(.048);
      expect(onset-last).toBeGreaterThan(.096);
      expect(held).toBeGreaterThan(1.33);
      expect(held).toBeLessThan(1.73);
      expect(reply.yaw).toBeCloseTo(home,6);
      expect(reply.action).toBe("still");
      last=onset;
    }
  }
});

it("gives every accepted local greeting one bow, then resumes the route without an about-face",()=>{
  const sim=createCoPresenceSim(grid,"festive",99);
  let now=1000,groups=0,answered=0,largest=0;
  sim.step(0,now,0,17);
  for(let i=0;i<42;i++){
    const crowd=sim.getTravelers(),chosen=crowd[i%crowd.length];
    const x=chosen.x,z=chosen.z;
    const before=crowd.map(t=>t.yaw);
    const count=sim.triggerReciprocalBow(x,z,9);
    const active=crowd.filter(t=>returningGreeting(t));
    expect(crowd.map(t=>t.yaw)).toEqual(before);
    expect(active.length).toBe(count);
    if(count>1)groups++;
    const views=active.map(t=>({t,x:t.x,z:t.z,yaw:t.yaw,start:0,end:0}));
    // A second key press must never reset a bow already in progress.
    expect(sim.triggerReciprocalBow(x,z,9)).toBe(0);
    for(let j=1;j<=6*30;j++){
      now+=1000/30;sim.step(1/30,now,x,z);
      for(const a of views){
        const {t}=a;
        largest=Math.max(largest,Math.abs(wrap(t.yaw-a.yaw))*30);
        a.yaw=t.yaw;
        if(!returningGreeting(t))continue;
        if(a.x!==t.x||a.z!==t.z)throw Error("walked away mid-bow");
        if(t.action==="bowing"){
          if(a.end)throw Error("repeated bow");
          if(!a.start){a.start=j;answered++}
        }else if(a.start&&!a.end)a.end=j;
      }
    }
    const starts=new Set<number>();
    for(const a of views){
      expect(returningGreeting(a.t)).toBeUndefined();
      expect(a.start).toBeGreaterThan(0);
      expect(a.end-a.start).toBeGreaterThan(39);
      starts.add(a.start);
    }
    expect(starts.size).toBe(count);
  }
  expect(answered).toBeGreaterThan(47);
  expect(groups).toBeGreaterThan(4);
  expect(largest).toBeLessThan(4.17);
});

it("lets residents finish prayer and work, and releases a greeting for a direct conversation",()=>{
  const monk=new ResidentWalk(WORLD_NPCS.find(n=>n.id==="monk_mingchen")!,grid,0);
  const quiet=new ResidentWalk(WORLD_NPCS.find(n=>n.task==="prayer")!,grid,1);
  expect(quiet.greet(quiet.x,quiet.z+1)).toBeUndefined();
  const x=monk.x,z=monk.z;
  expect(monk.greet(x,z-2)).toBeDefined();
  expect(monk.greet(x,z-2)).toBeUndefined();
  let folded=0,started=false;
  for(let i=0;i<=60*9;i++){
    monk.step(1/60,i/60,x,z-2,false,false);
    if(monk.action==="bowing")folded++;
    if(monk.action==="walking")started=true;
    if(monk.reply&&(monk.x!==x||monk.z!==z))throw Error("left the marked spot");
  }
  expect(folded).toBeGreaterThan(80);
  expect(started).toBe(true);
  monk.greet(monk.x,monk.z+1,true);
  monk.step(1/60,9.01,x,z,true,false);
  expect(monk.bowTimer).toBe(0);
});

it("returns a farewell in time to bow together, without repeating the search for the speaker",()=>{
  for(const [i,def]of WORLD_NPCS.entries()){
    const host=new ResidentWalk(def,grid,i);
    const yaw=def.face??0;
    for(const delta of [-2.814,-.377,0,.298,2.973]){
      const x=host.x+2.3*Math.sin(yaw+delta),z=host.z+2.3*Math.cos(yaw+delta);
      for(let f=0;f<120;f++)host.step(1/60,f/60,x,z,true,false);
      const at=host.yaw;
      const reply=host.greet(x,z,true)!;
      expect(reply.begin).toBeLessThan(.326);
      let folded=0,drift=0;
      for(let f=0;f<90;f++){
        host.step(1/60,2+f/60,x,z,false,false);
        if(host.action==="bowing")folded++;
        drift=Math.max(drift,Math.abs(wrap(host.yaw-at)));
      }
      expect(folded).toBeGreaterThan(62);
      expect(drift).toBeLessThan(.021);
    }
  }
});

it("allows a very short conversation to finish turning before the reply",()=>{
  const arc=Math.PI-.021;
  const person=new Courtesy(0,arc,2.5,4,"bowing",true);
  let speed=0;
  while(person.action!=="bowing"&&person.age<2){
    const from=person.yaw;
    person.step(1/60);
    speed=Math.max(speed,Math.abs(wrap(person.yaw-from))*60);
  }
  expect(person.action).toBe("bowing");
  expect(person.age).toBeGreaterThan(.97);
  expect(Math.abs(person.yaw-arc)).toBeLessThan(.204);
  expect(speed).toBeLessThan(4.29);
});
