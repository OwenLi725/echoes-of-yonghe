import {describe,it,expect} from "vitest";
import {TeaService,type TeaTone} from "../../src/rituals/teaService";
import {RitualClock} from "../../src/rituals/ritualClock";
import {Offering} from "../../src/rituals/offering";

describe("time at the tea table and the incense burner",()=>{
  it("counts a foreground gesture without charging it for a hidden or suspended tab",()=>{
    const clock=new RitualClock();
    let now=performance.now()+30;
    clock.read(now);
    expect(clock.read(now+=240)).toBeCloseTo(.24,7);
    expect(clock.read(now+=150,true)).toBe(0);
    expect(clock.read(now+=226,true)).toBe(0);
    expect(clock.read(now+=86)).toBeCloseTo(.086,7);
    expect(clock.read(now+=7100)).toBe(0);
    expect(clock.read(now-2)).toBe(0);
    expect(clock.read(NaN)).toBe(0);
    expect(clock.read(now+=27)).toBeCloseTo(.027,7);
    expect(clock.read(now+=556)).toBe(.32);
  });
  it("keeps the water visible for the same interval and releases a single reward",()=>{
    for(const hz of [4,5,7,10,15,24,30,60,90,120,144]){
      const tones:TeaTone[]=[];
      const tea=new TeaService(0,false,t=>tones.push(t));
      const dt=1/hz;
      let credited=0;
      const frame=()=>{
        const at=tones.length;
        credited+=Number(tea.tick(dt));
        expect(tones.slice(at).filter(t=>t==="water").length).toBeLessThanOrEqual(1);
      };
      tea.tap();tea.tap();tea.tap();
      let n=0;
      while(!tea.canAct&&n/hz<13){frame();n++}
      expect(tea.step).toBe("sip");
      expect(n/hz).toBeGreaterThan(4.5);
      expect(n/hz).toBeLessThan(4.9);
      expect(credited).toBe(0);
      for(let sip=1;sip<=3;sip++){
        tea.tap();
        for(let i=0;i<2*hz&&tea.state.breathsCompleted<sip;i++)frame();
        expect(tea.state.breathsCompleted).toBe(sip);
        expect(credited).toBe(Number(sip===3));
      }
      frame();
      expect(credited).toBe(1);
      expect(tones.filter(t=>t==="rest")).toHaveLength(1);
    }
  });
  it("keeps one press per incense gesture through an interruption",()=>{
    const task=new Offering(),clock=new RitualClock();
    let at=performance.now()+1;
    clock.read(at);
    let returned=0;
    for(let i=0;i<6;i++){
      expect(task.start()).toBe(true);
      for(let j=0;j<21&&task.moving;j++){
        expect(task.start()).toBe(false);
        const phase=task.tick;
        expect(task.update(clock.read(at+=150,true))).toBe(false);
        expect(task.tick).toBe(phase);
        returned+=Number(task.update(clock.read(at+=242)));
      }
      expect(task.moving).toBe(false);
      expect(returned).toBe(Number(i===5));
    }
    expect(task.start()).toBe(false);
    expect(task.done).toBe(true);
  });
});
