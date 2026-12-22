import {describe,expect,it} from "vitest";
import {TeaService,type TeaTone} from "../../src/rituals/teaService";

function wait(t:TeaService,hz:number,until=()=>t.canAct){
  let served=0;
  for(let k=0;k<7*hz&&!until();k++)served+=Number(t.tick(1/hz));
  expect(until()).toBe(true);
  return served;
}

describe("tea at the counter",()=>{
  it("turns off the spout on release and locks in one serving only on its return",()=>{
    for(const hz of [24,30,60,120]){
      const sounds:TeaTone[]=[];
      const visit=new TeaService(7,false,t=>sounds.push(t));
      visit.select(1);
      visit.tap();
      visit.press();
      wait(visit,hz,()=>visit.level>.206);
      visit.release();
      const partial=visit.level;
      expect(partial).toBeLessThan(.24);
      for(let k=0;k<hz;k++)visit.tick(1/hz);
      expect(visit.level).toBe(partial);
      expect(visit.stream).toBe(0);
      visit.select(2);
      expect(visit.blend).toBe(1);
      visit.press();
      wait(visit,hz,()=>visit.step==="sip");
      expect(visit.pouring).toBe(false);
      expect(visit.level).toBe(1);
      expect(visit.canAct).toBe(false);
      wait(visit,hz);
      expect(visit.lift).toBe(0);
      for(let i=0;i<3;i++){
        expect(visit.liquid).toBeCloseTo(1-i/3,6);
        for(let j=0;j<7;j++)visit.tap();
        const n=wait(visit,hz,()=>visit.state.breathsCompleted===i+1);
        expect(n).toBe(Number(i===2));
      }
      expect(visit.liquid).toBe(0);
      expect(visit.state.completedCount).toBe(8);
      expect(sounds.filter(t=>t==="sip")).toHaveLength(3);
      expect(sounds.filter(t=>t==="rest")).toHaveLength(1);
      for(let k=0;k<hz;k++)expect(visit.tick(1/hz)).toBe(false);
      expect(visit.finish).toBe(1);
    }
  });

  it("keeps tap-only and reduced-motion visits operable and does not count interrupted tea",()=>{
    for(const quiet of [true,false]){
      for(const stop of ["warm","steep",0,1,2,3]){
        const tea=new TeaService(0,quiet);
        tea.select(2);tea.select(-1);
        expect(tea.blend).toBe(2);
        if(stop!=="warm"){
          tea.tap();tea.tap();
          wait(tea,30,()=>tea.level>=.5);
          expect(tea.level).toBe(.5);
        }
        if(typeof stop==="number"){
          tea.tap();
          wait(tea,30);
          for(let i=0;i<stop;i++){
            tea.tap();
            wait(tea,30,()=>tea.state.breathsCompleted===i+1);
          }
          tea.tap();
        }
        tea.close();
        tea.press();tea.tap();
        for(let k=0;k<260;k++)expect(tea.tick(k%2?.022:NaN)).toBe(false);
        expect(tea.state.completedCount).toBe(Number(stop===3));
      }
    }
  });
});
