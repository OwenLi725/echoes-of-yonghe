import {describe,expect,it} from "vitest";
import {Passer,PassingLooks} from "../../src/world/passingLooks";

const clear={hasLineOfSight:()=>true};
const wall={hasLineOfSight:()=>false};
const slot=()=>({passer:new Passer()});
describe("passing glances",()=>{
  for(const hz of [15,30,60,90,144])it("answers a passing visitor once, at "+hz+" Hz",()=>{
    const watch=new PassingLooks(),guest=slot(),other=guest.passer,host=watch.player;
    const dt=1/hz;
    let eyes=10,chin=10,answer=10,first=10,end=0,peak=0,slope=0,speed=0,prior=0;
    for(let i=0;i<6*hz;i++){
      const t=i/hz;
      host.place(0,0,1.42,Math.PI,0,true);
      other.place(.941,-5.27+1.86*t,1.64,0,1.86,true);
      watch.step(dt,clear,[guest],true);
      if(other.engaged){
        first=Math.min(first,t);end=t;
        expect(host.engaged).toBe(true);
        if(other.eyes<-.08)eyes=Math.min(eyes,t);
        if(other.yaw<-.033)chin=Math.min(chin,t);
        // Facing north the visitor's left is west. Both turn by a
        // negative angle in their own frames to look across the lane.
        if(host.eyes<-.08)answer=Math.min(answer,t);
        peak=Math.max(peak,host.warmth);
        slope=Math.max(slope,other.down-host.down);
      }
      speed=Math.max(speed,Math.abs(other.yaw-prior)*hz);
      prior=other.yaw;
    }
    expect(first).toBeGreaterThan(.29);
    expect(eyes).toBeLessThan(chin);
    expect(answer-eyes).toBeGreaterThan(.055);
    expect(answer-eyes).toBeLessThan(.21);
    expect(peak).toBeGreaterThan(.4);
    expect(slope).toBeGreaterThan(.128);
    expect(end-first).toBeLessThan(1.48);
    expect(speed).toBeLessThan(2.42);
    expect(host.engaged||other.engaged).toBe(false);
    expect(host.yaw+other.eyes).toBe(0);
  });

  it("keeps the first pair and leaves an uninvolved walker alone",()=>{
    const watch=new PassingLooks();
    const [a,b,c]=[slot(),slot(),slot()];
    watch.player.place(0,6,1.42,0,0,false);
    a.passer.place(0,0,1.55,0,1.42,true);
    b.passer.place(1.01,3.8,1.53,Math.PI,1.42,true);
    for(let i=0;i<34;i++)watch.step(1/60,clear,[a,b,c],true);
    expect(a.passer.engaged&&b.passer.engaged).toBe(true);
    c.passer.place(.6,2.7,1.51,Math.PI,1.8,true);
    for(let i=0;i<18;i++)watch.step(1/60,clear,[a,c,b],true);
    expect(c.passer.engaged||watch.player.engaged).toBe(false);
    expect(b.passer.eyes).toBeGreaterThan(.064);
    watch.forget(b.passer);
    expect(a.passer.engaged||b.passer.engaged).toBe(false);
    expect(b.passer.warmth+b.passer.down+b.passer.pitch).toBe(0);
    expect(b.passer.after).toBe(0);
  });

  it("requires a clear mutual approach and yields to a task or motion preference",()=>{
    const watch=new PassingLooks(),guest=slot(),other=guest.passer;
    watch.player.place(0,0,1.51,Math.PI,1.53,true);
    for(const [yaw,speed,open,busy] of [[Math.PI,1.4,1,0],[0,6.32,1,0],[0,1.4,0,0],[0,1.4,1,1]]){
      other.place(.9,-3.84,1.52,yaw,speed,!busy);
      for(let i=0;i<108;i++){
        watch.step(1/60,open?clear:wall,[guest],true);
        expect(other.engaged||watch.player.engaged).toBe(false);
      }
    }
    other.place(.9,-3.84,1.52,0,1.4,true);
    for(let i=0;i<23;i++)watch.step(1/60,clear,[guest],true);
    expect(other.engaged).toBe(true);
    watch.step(1/60,clear,[guest],false);
    expect(other.engaged||watch.player.engaged).toBe(false);
    expect(other.eyes+watch.player.eyes).toBe(0);
    for(let i=0;i<415;i++)watch.step(1/60,clear,[guest],true);
    expect(other.engaged||watch.player.engaged).toBe(false);
  });
});
