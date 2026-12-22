import {expect,it} from "vitest";
import {Vector4} from "three";
import {SevenSilks} from "../../src/scene/atelier/qin";

function stage(){
  const waves=()=>Array.from({length:7},()=>new Vector4());
  const silk=Object.assign(Object.create(SevenSilks.prototype),{waves:waves(),tails:waves()}) as SevenSilks;
  silk.clear();return silk;
}

it("preserves the sheen of an interrupted note and forgets it on leaving the bench",()=>{
  const silk=stage();
  silk.strike(3,.621,.862);
  silk.update(.082);
  const old=silk.waves[3].w;
  expect(old).toBeGreaterThan(.46);
  silk.strike(3,.245,.691);
  expect(silk.waves[3].w).toBe(old);
  expect(silk.waves[3].y).toBe(.245);
  silk.clear();
  expect(silk.waves.every(w=>w.w===0)).toBe(true);
});

it("uses the same light curve at different frame cadences including short re-attacks",()=>{
  const response=(hz:number)=>{
    const silk=stage(),curve:number[]=[];
    for(const [which,dt] of [[3,.068],[3,.327],[5,.112],[3,.192],[2,.843],[4,2.4]]){
      silk.strike(which,.74,.934);
      for(let t=0;t<dt;t+=1/hz)silk.update(Math.min(dt-t,1/hz));
      curve.push(...silk.waves.map(v=>v.w));
    }
    return curve;
  };
  const expected=response(1);
  for(const f of [15,24,30,60,90,120,144]){
    const received=response(f);
    expect(Math.max(...received.map((k,i)=>Math.abs(k-expected[i])))).toBeLessThan(1e-10);
  }
});
