import {describe,it,expect} from "vitest";
import * as T from "three";
import {gatherings} from "../../src/world/companions";
import {ResidentWalk} from "../../src/world/procession";
import {offering,promenades,strollFor,type Promenade} from "../../src/data/promenades";
import {OpenWorldNavGrid} from "../../src/world/navGrid";
import {WORLD_NPCS} from "../../src/world/worldLayout";
import {canPass,FootTraffic} from "../../src/world/passing";
import {sanitizeWorldState,createDefaultWorldState} from "../../src/state/sanctuaryStore";
import {HumanAvatarRig,outfitOf} from "../../src/scene/avatarRig";
import {flowerOffering} from "../../src/scene/atelier/flower";
import {Studio} from "../../src/scene/atelier/studio";
import {NORTH} from "../../src/world/northPlan";

const grid=new OpenWorldNavGrid();
const newCast=()=>WORLD_NPCS.map((n,i)=>new ResidentWalk(n,grid,i));
const lines=(s:Promenade)=>s.stages.flatMap(leg=>[...leg.enRoute??[],...leg.lines??[]].map(c=>c[2]));
const pose=(p:ResidentWalk)=>[p.x,p.z,p.yaw];

describe("Six people share three paths",()=>{
  it("keeps both sets of footprints and the observer off obstacles",()=>{
    const ids=promenades.flatMap(s=>s.cast);
    expect(new Set(ids).size).toBe(6);
    for(const story of promenades){
      for(const id of story.cast)expect(strollFor(id)).toBe(story);
      for(const leg of story.stages){
        for(const [x,z] of [...leg.couple,leg.observer])expect(grid.isWalkable(x,z)).toBe(true);
        const [x,z]=leg.observer;
        for(const [u,v] of leg.couple)expect(grid.hasLineOfSight(x,z,u,v)).toBe(true);
        for(const [t,,,len] of leg.lines??[])expect(t+len).toBeLessThan(leg.pause);
      }
    }
  });

  it("lets an ordinary walker come across a conversation without opening a story or saving a visit",()=>{
    const pairs=gatherings(newCast());
    for(const s of pairs.values()){
      const {x,z}=s.actors[0];
      for(let i=0;i<160;i++)s.update(.1,x,z,i<80,i>=80);
      expect(s.active).toBe(false);
      for(let i=0;i<80;i++)s.update(.1,x,z,false,false);
      expect(s.playing,s.story.key).toBe(true);
      expect(s.observer).toBe(false);
      expect(s.complete).toBe(false);
    }
  });

  it("holds a quiet page until asked, then restores both patrols, including on cancellation",()=>{
    for(const s of gatherings(newCast()).values()){
      const before=s.actors.map(pose);
      s.start(true,true);
      s.advancePage();s.leave();
      expect(s.actors.map(pose)).toEqual(before);
      expect(s.complete).toBe(false);
      s.start(true,true);
      const words=lines(s.story);
      for(const phrase of words){
        expect(s.line?.[2]).toBe(phrase);
        const at=s.actors.map(pose);
        s.update(40,0,0,false,true);
        expect(s.actors.map(pose)).toEqual(at);
        expect(s.line?.[2]).toBe(phrase);
        s.advancePage();
      }
      expect(s.complete).toBe(true);
      expect(s.line).toBeUndefined();
      s.leave();
      expect(s.actors.map(pose)).toEqual(before);
      expect(s.active||s.actors.some(a=>a.visiting)).toBe(false);
    }
  });

  for(const rate of [24,60]){
    it("keeps the cast together through doors, returns each patrol and speaks once at "+rate+" fps",()=>{
      const dt=1/rate,people=newCast(),pairs=Array.from(gatherings(people).values());
      const traffic=new FootTraffic();
      const spoken=pairs.map(()=>[] as string[]);
      const px=15,pz=45;
      let min=99,breach=0,fastest=0,ready=0;
      for(const pair of pairs)pair.start(true,false,rate===60);
      for(let t=0;t<111&&pairs.some(pair=>pair.active);t+=dt){
        for(const [i,s] of pairs.entries()){
          if(!s.active)continue;
          const [a,b]=s.actors;
          s.update(dt,px,pz,false,false,true);
          if(s.line&&spoken[i].at(-1)!==s.line[2])spoken[i].push(s.line[2]);
          min=Math.min(min,Math.hypot(a.x-b.x,a.z-b.z));
          if(s.complete&&s.observer){
            ready++;
            if(s.story.key==="magnolia")expect(s.blossom).toBe(true);
            s.leave();
          }
        }
        traffic.begin(px,pz,dt);
        for(const a of people){
          const {x,z}=a;
          a.step(dt,t,px,pz,false,false,traffic);
          traffic.add(a.x,a.z,x,z,dt);
          if(a.visiting){
            if(!canPass(grid,a.x,a.z,x,z,false))breach++;
            fastest=Math.max(fastest,a.speed);
          }
        }
      }
      expect(ready).toBe(pairs.length);
      expect(min).toBeGreaterThan(.969);
      expect(fastest).toBeLessThan(4.1);
      expect(breach).toBe(0);
      for(const [i,pair] of pairs.entries()){
        expect(spoken[i]).toEqual(lines(pair.story));
        expect(pair.actors.some(p=>p.visiting)||pair.active).toBe(false);
      }
    });
  }

  it("does not skip the start of a conversation when someone joins halfway or reopens a leaf",()=>{
    for(const pair of gatherings(newCast()).values()){
      pair.start(true,false,true);
      for(let i=0;i<480&&pair.index===0;i++)pair.update(1/30,0,0,false,false,true);
      expect(pair.index).toBe(1);
      pair.pause(true);
      const before=pair.performanceTime(14.1);
      const t=pair.clock;
      for(let i=0;i<240;i++)pair.update(1/30,0,0,false,false,true);
      expect(pair.clock).toBe(t);
      expect(pair.performanceTime(22.1)).toBeCloseTo(before,6);
      pair.leave();pair.start(true,false,true);
      expect(pair.index).toBe(0);
      for(let i=0;i<20;i++)pair.update(1/30,0,0,false,false,true);
      expect(pair.line?.[2]).toBe(lines(pair.story)[0]);
      expect(pair.still||pair.complete).toBe(false);
    }
  });

  it("restores only the three known leaves and preserves an independent personal arrangement",()=>{
    const t=Date.now(),initial=createDefaultWorldState("2026-12-15",t);
    const vase={ware:"rouge",stems:["lotus","plum"],turn:7};
    const sharedWalks=["willow",null,"home","willow","toString","magnolia","<p>",{name:"home"}];
    const w=sanitizeWorldState({...initial,sharedWalks,vase},t);
    expect(w.sharedWalks).toEqual(["willow","home","magnolia"]);
    expect(w.vase).toEqual(vase);
    expect(w.merit).toBe(initial.merit);
    expect(sanitizeWorldState({...initial,sharedWalks:"home"},t).sharedWalks).toEqual([]);
  });
});

describe("A low vase",()=>{
  it("keeps three blooms on the same stem as the hand lets go at any cadence",()=>{
    const {look,role}=outfitOf(WORLD_NPCS.find(a=>a.id==="florist_qiao")!);
    const [x,z,yaw]=promenades[2].stages.at(-1)!.couple[0];
    const brush=new T.MeshStandardMaterial();
    const studio=new Studio(new T.Group(),{material:()=>brush} as never,v=>v);
    const state=flowerOffering(studio);
    const branch=studio.root.getObjectByName("Three open flowers and a bud")!;
    const fixed=branch.localToWorld(new T.Vector3(.051,.421,.026));
    expect(branch.visible).toBe(false);
    state.placeBloom(true);
    state({ware:"celadon",stems:["plum","peony"],turn:8},true);
    expect(branch.visible).toBe(true);
    const p=new T.Vector3();
    let reach=0,miss=0,step=0,trials=0;
    for(const hz of [24,30,60,120]){
      for(let i=0;i<8;i++){
        const rig=new HumanAvatarRig(look,undefined,!!(i%2),role);
        const grasp=rig.grasp.bind(rig);
        rig.grasp=(...args)=>{
          const extra=grasp(...args);
          reach=Math.max(reach,extra);
          return extra;
        };
        rig.group.position.set(x,NORTH[0].floor,z);
        rig.address(true,"来，试试这个高度。");
        const hand=rig.body.skeleton.getBoneByName("cutting")!;
        for(let j=0;j<=4*hz;j++){
          const t=j/hz;
          rig.group.rotation.y=yaw+1.22*Math.exp(-4.31*t);
          rig.offerMagnolia(t);
          rig.lookAtLevel(.347*T.MathUtils.smoothstep(t,.323,1.586)*(1-T.MathUtils.smoothstep(t,2.883,4.027)));
          rig.animate("still",0,t+i*2.487,false,1/hz,0);
          if(t>=offering.release)continue;
          hand.localToWorld(p.set(0,-.216,0));
          if(t>1.78&&p.y<NORTH[0].floor+offering.top+.01+.602*offering.scale){
            miss=Math.max(miss,Math.hypot(p.x-offering.x,p.z-offering.z));
          }
          if(t>=offering.release-1/hz){
            hand.localToWorld(p.set(.051,.421,.026));
            step=Math.max(step,p.distanceTo(fixed));
            trials++;
          }
        }
        expect(hand.scale.x).toBeLessThan(.0001);
        rig.dispose();
      }
    }
    brush.dispose();
    expect(trials).toBe(32);
    expect(reach).toBeLessThan(.001);
    expect(miss).toBeLessThan(.002);
    expect(step).toBeLessThan(.00001);
  });
});
