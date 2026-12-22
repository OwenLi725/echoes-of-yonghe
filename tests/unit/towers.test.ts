import {expect,test} from "vitest";
import * as T from "three";
import {EAST_BELL as east,WEST_DRUM as west,belfries,drumHeight,faceZ,headRadius} from "../../src/world/towerPlan";
import {OpenWorldNavGrid} from "../../src/world/navGrid";
import {WORLD_PROPS,WORLD_STATIONS} from "../../src/world/worldLayout";
import {RitualView} from "../../src/scene/ritualView";
import {BellSwing,contactDelay,DrumRound,drumCalls,targetStroke,idleGap,travel} from "../../src/rituals/towerMusic";
import {createCoPresenceSim} from "../../src/state/coPresenceSim";
const nav=new OpenWorldNavGrid();

test("east bell, west drum, both with a reachable threshold outside the stone foundations",()=>{
  expect(east.x).toBeGreaterThan(0);expect(west.x).toBeLessThan(0);
  for(const t of belfries){
    const spot=WORLD_STATIONS.find(v=>v.kind===t.kind)!;
    expect(WORLD_PROPS.find(v=>v.id===t.kind+"_tower")?.x).toBe(t.x);
    expect(spot.x).toBe(t.doorstep.x);
    expect(spot.z).toBe(t.doorstep.z);
    expect(nav.isWalkable(t.x,t.z)).toBe(false);
    expect(nav.isWalkable(spot.x,spot.z)).toBe(true);
    expect(nav.findPath(0,17,spot.x,spot.z).length).toBeGreaterThan(0);
    const [x,y,z]=t.local(t.place([.537,5.1,2.043]));
    expect(x).toBeCloseTo(.537);expect(y).toBeCloseTo(5.1);expect(z).toBeCloseTo(2.043);
  }
});

test.each([24,60,120])("the striker releases, makes contact once and never travels through the casting at %i fps",hz=>{
  const s=new BellSwing();
  s.draw(1);s.update(.512);
  expect(s.gap).toBeCloseTo(idleGap+travel,3);
  expect(s.strike(1)).toBe(contactDelay);
  const taps:number[]=[];
  let previous=s.gap;
  for(let i=1;i<=3*hz;i++){
    const before=s.age;
    if(s.update(1/hz)){
      taps.push(i/hz);expect(before).toBeLessThan(0);
      expect(s.age).toBeGreaterThanOrEqual(0);
    }
    expect(s.gap).toBeGreaterThanOrEqual(0);
    expect(s.gap).toBeLessThan(.74);
    if(s.age<0)expect(s.gap).toBeLessThan(previous);
    previous=s.gap;
  }
  expect(taps).toHaveLength(1);
  expect(taps[0]).toBeLessThanOrEqual(contactDelay+1/hz);
  expect(s.gap).toBeCloseTo(idleGap,3);
  expect(s.strike(.7,true)).toBe(0);
  s.update(.13,true);
  expect(s.tilt).toBe(0);
});

test.each([[320,678],[844,390],[1440,900]])("the bell and drum stay within the reachable area at %i x %i",(w,h)=>{
  const view=new RitualView(),eye=new T.PerspectiveCamera(44,w/h,.25,260);
  const top=56,bottom=h<470?99:131;
  for(const b of belfries){
    view.open(b.kind);
    view.frame(top,bottom,h);
    const reset=()=>{
      eye.position.set(b.sign*2.44,2.944,1.2);
      eye.lookAt(b.x,1.61,b.z);eye.updateProjectionMatrix();eye.updateMatrixWorld();
    };
    for(let j=0;j<42;j++){
      reset();
      view.apply(eye,1/60,false);
      const [x,y,z]=b.local(eye.position.toArray());
      if(z<4.08){
        expect(y).toBeGreaterThan(5.22);expect(y).toBeLessThan(6.92);expect(Math.abs(x)).toBeLessThan(1.95);
      }
    }
    const points=b===east?[[-1.31,4.663,0],[1.09,4.96,0],[2.176,5.137,.105],[-.641,6.86,0],[-.641,4.64,0]]:
      [[0,drumHeight-headRadius,faceZ],[0,drumHeight+headRadius,faceZ],[headRadius,drumHeight,faceZ],[-headRadius,drumHeight,faceZ]];
    for(const [x,y,z] of points){
      const pos=new T.Vector3(...b.place([x,y,z])).project(eye);
      expect(Math.abs(pos.x)).toBeLessThan(1);
      expect((1-pos.y)*h*.5).toBeGreaterThan(top);
      expect((1-pos.y)*h*.5).toBeLessThan(h-bottom);
    }
    view.open(null);reset();view.apply(eye,.41,true);
  }
});

test("strokes outside the rim do nothing and overlapping calls can recover",()=>{
  expect(targetStroke(NaN,0)).toBeUndefined();
  expect(targetStroke(0,.994)).toBeUndefined();
  expect(targetStroke(.021,.031)?.rim).toBe(false);
  expect(targetStroke(0,.798)?.rim).toBe(true);
  const round=new DrumRound();
  expect(round.answer(true)).toBe("retry");
  round.answer(false);round.answer(false);
  expect(round.step).toBe(1);
  for(const phrase of drumCalls){
    for(let i=round.step;i<phrase.length;i++)
      expect(round.answer(phrase[i])).toBe(i===phrase.length-1?"complete":"continue");
  }
  expect(round.turns).toBe(3);
});

test("a directed blessing reaches only its named visitor and recovery never leaves someone bowing for an entire pause",()=>{
  const sim=createCoPresenceSim(nav,"festive",99);
  sim.step(0,10_000,0,17);
  const guests=sim.getTravelers();
  const selected=guests[7];
  expect(sim.receiveBlessingTarget(guests[0].x,guests[0].z,selected.id)).toBe(selected);
  expect(sim.receiveBlessingTarget(0,0,"absent")).toBeNull();
  sim.step(.1,10_100,0,17);
  expect(selected.action).toBe("greeting");
  expect(guests[0].action).not.toBe("greeting");
  expect(sim.triggerReciprocalBow(selected.x,selected.z,.01)).toBeGreaterThan(0);
  const runs=guests.map(()=>0);
  const positions=guests.map(t=>[t.x,t.z]);
  for(let n=1;n<=1100;n++){
    sim.step(.1,10_100+n*100,0,17);
    for(let i=0;i<guests.length;i++){
      const t=guests[i];
      if(!nav.isWalkable(t.x,t.z)||Math.hypot(t.x-positions[i][0],t.z-positions[i][1])>.27)throw Error("invalid stride "+t.id);
      positions[i]=[t.x,t.z];
      runs[i]=t.action==="bowing"?runs[i]+1:0;
      if(runs[i]>19)throw Error("overlong bow "+t.id);
    }
  }
});
