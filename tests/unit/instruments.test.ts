import {expect,test} from "vitest";
import {FishStrike,BowlStrike} from "../../src/rituals/instrumentMotion";
import * as c from "../../src/rituals/chantingRitual";
import {RitualView} from "../../src/scene/ritualView";
import * as T from "three";

test("late and early timers return to the same 900ms phase and never play missed notes",()=>{
  const t=92085996;
  expect(c.cueAfterWake(t,t+899,1)).toEqual({play:null,next:1,wait:1});
  expect(c.cueAfterWake(t,t+900,1)).toEqual({play:1,next:2,wait:900});
  expect(c.cueAfterWake(t,t+1821,2)).toEqual({play:2,next:3,wait:879});
  expect(c.cueAfterWake(t,t+1821,3)).toEqual({play:null,next:3,wait:879});
  expect(c.cueAfterWake(t,t+73899,3)).toEqual({play:82,next:83,wait:801});
  expect(c.cueAfterWake(t,t+73959,3)).toEqual({play:null,next:83,wait:741});
  for(let i=1,due=1;i<2000;i++){
    const now=t+i*900+(i%15===0?781:22);
    const cue=c.cueAfterWake(t,now,due);
    expect(cue.play).toEqual(i%15===0?null:i);
    expect(now+cue.wait).toEqual(t+(i+1)*900);
    due=cue.next;
  }
});

test("a corrected early tap may complete a beat, a second instrument cannot double the score",()=>{
  const t=480221,rt=c.startChantingSession(c.createChantingRuntime(),t);
  const early=c.tapChantingInstrument(rt,"woodfish",t+615);
  expect(early.beatInfo.onBeat).toBe(false);
  const good=c.tapChantingInstrument(early.runtime,"woodfish",t+774);
  expect(good.beatInfo.streak).toBe(1);
  const copy=c.tapChantingInstrument(good.runtime,"bowl",t+964);
  expect(copy.fresh).toBe(false);
  expect(copy.runtime.bowlStrikes).toBe(1);
  expect(copy.runtime.onBeatCount).toBe(1);
  expect(early.beatInfo.meritEarned+good.beatInfo.meritEarned+copy.beatInfo.meritEarned).toBe(c.ON_BEAT_MERIT);
  const two=c.tapChantingInstrument(copy.runtime,"woodfish",t+1818);
  expect(c.getChantingSnapshot(two.runtime,t+2879).resonanceStreak).toBe(2);
  expect(c.getChantingSnapshot(two.runtime,t+2881).resonanceStreak).toBe(0);
  const four=c.tapChantingInstrument(two.runtime,"bowl",t+3600);
  expect(four.beatInfo.streak).toBe(1);
  expect(four.runtime.bestStreak).toBe(2);
  expect(c.leaveChantingSession(four.runtime).resonanceStreak).toBe(0);
});

test("both striker tips meet the instrument at contact and rebound without crossing the surface",()=>{
  for(const K of [FishStrike,BowlStrike]){
    const rod=new K();
    rod.hit();rod.update(.031,false);
    const theta=rod.angle+(rod.upright?Math.PI/2:0);
    const x=rod.origin[0]+rod.length*Math.cos(theta),y=rod.origin[1]+rod.length*Math.sin(theta);
    if(rod.upright){
      expect(x-rod.radius).toBeCloseTo(.526+.377,4);
      expect(y).toBeCloseTo(.607+.373,4);
    }else{
      expect(x).toBeCloseTo(-.407,4);
      expect(y-rod.radius).toBeCloseTo(.856+.319,4);
    }
    for(const fps of [24,30,60,90,120]){
      const arm=new K();
      arm.hit();
      for(let n=0;n<fps;n++){
        arm.update(1/fps,false);
        expect((arm.angle-arm.contact)/arm.rest).toBeGreaterThanOrEqual(-1e-6);
        if(n===Math.round(fps*.1)){
          const a=arm.angle;arm.hit();arm.update(0,false);
          expect(arm.angle).toBeCloseTo(a);
        }
      }
      expect(arm.angle).toBe(arm.home);
      expect(arm.pulse).toBe(0);
      arm.hit();arm.update(.031,true);expect(arm.angle).toBe(arm.home);
    }
  }
});

test("remote instrument study cuts over the walls and restores the original camera in one frame",()=>{
  const view=new RitualView(),camera=new T.PerspectiveCamera(50,1.7,.25,150);
  camera.position.set(0,2.84,-21.71);
  const before=camera.clone();
  view.open("chant",false,true);
  view.frame(55,124,610);
  view.apply(camera,.016,false);
  expect(camera.position.z).toBeCloseTo(-31.816);
  expect(view.masksActors).toBe(true);
  view.open(null);
  camera.copy(before);
  view.apply(camera,.016,false);
  expect(view.masksActors).toBe(false);
  expect(camera.position.distanceTo(before.position)).toBeLessThan(.0001);
  expect(camera.projectionMatrix.equals(before.projectionMatrix)).toBe(true);
});
