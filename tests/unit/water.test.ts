import {describe,it,expect} from "vitest";
import {cast,flight,floatSlots,slotPoint,swipe,SEAT,RIM,WELL} from "../../src/rituals/water";
import {WISHPOND_COVE as c} from "../../src/world/worldLayout";
import {Course,WATER_LEVEL} from "../../src/world/shoal";
import {carp} from "../../src/scene/atelier/koi";
import {cash} from "../../src/scene/atelier/basin";
import {Model} from "../../src/scene/atelier/studio";

describe("The illuminated pool",()=>{
  it("lands the assisted coin, tracks the screen direction, and accepts a straight sweep on narrow touch screens",()=>{
    expect(cast(0,1).hit).toBe(true);
    for(const [w,h,y] of [[320,568,184],[391,844,220],[844,390,164],[1260,795,250]]){
      const cue=swipe(1,-y,w,h),off=swipe(130,-y,w,h);
      expect(cast(cue.dx,cue.power).hit).toBe(true);
      const miss=cast(off.dx,off.power);
      expect(miss.hit).toBe(false);
      expect(miss.x).toBeLessThan(c.centerX);
      expect(flight(miss,1).y).toBeCloseTo(WATER_LEVEL);
    }
  });
  it("meets the real rim, well and waterline at the same points at any playback rate",()=>{
    let outside=10,inside=0,err=0;
    for(let i=-25;i<=25;i++)for(let k=0;k<=38;k++){
      const plan=cast(i/25,k/22);
      for(let tick=0;tick<=128;tick++){
        const p=flight(plan,tick/128),d=Math.hypot(p.x-c.centerX,p.z-c.centerZ);
        if(tick>64&&p.y<=RIM+.096){
          if(plan.hit)inside=Math.max(inside,d);
          else outside=Math.min(outside,d);
        }
        if(tick===128)err=Math.max(err,Math.abs(p.y-(plan.hit?SEAT+.016:WATER_LEVEL)));
      }
    }
    expect(outside).toBeGreaterThan(1.284);
    expect(inside).toBeLessThan(WELL-.084);
    expect(err).toBeLessThan(1e-7);
  });
  it("keeps all twelve lights separated and within the bank",()=>{
    let d=20,r=20;
    for(let j=0;j<1200;j++){
      const lights=floatSlots.map((_,i)=>slotPoint(i,j*.1));
      for(const [idx,p] of lights.entries()){
        r=Math.min(r,p.z-11.5,22.5-p.z,Math.hypot(p.x-c.centerX,p.z-c.centerZ)-1.184);
        for(const pt of lights.slice(idx+1))d=Math.min(d,Math.hypot(p.x-pt.x,p.z-pt.z));
      }
    }
    expect(r).toBeGreaterThan(.335);
    expect(d).toBeGreaterThan(.651);
  });
  it("keeps noses and tails off the bank and the stone foot when lured to a corner or behind it",()=>{
    for(const hz of [15,30,60,120]){
      const school=Array.from({length:9},(_,i)=>({course:new Course(i,0)}));
      let max=0,rate=0,r=20,near=0,front=0;
      for(let step=0;step<62*hz;step++){
        const t=step/hz;
        let grouped=0,inView=0;
        for(const {course:k} of school){
          if(step===3*hz)k.call(c.centerX,c.centerZ-2.58,9);
          if(step===12*hz)k.call(c.centerX,c.centerZ,9);
          if(step===20*hz)k.call(c.centerX+12,1,9);
          if(step===28*hz)k.call(c.centerX-11,30,9);
          if(step===37*hz)k.call(c.centerX,c.centerZ+4,9);
          const {x,z,yaw}=k;
          k.tick(1/hz,t,school);
          const da=k.yaw-yaw;
          max=Math.max(max,Math.hypot(k.x-x,k.z-z)*hz);
          rate=Math.max(rate,Math.abs(Math.atan2(Math.sin(da),Math.cos(da)))*hz);
          r=Math.min(r,k.z-11.5,22.5-k.z,Math.hypot(k.x-c.centerX,k.z-c.centerZ)-1.168);
          if(t>6&&t<9&&Math.hypot(k.x-c.centerX,k.z-c.centerZ+2.58)<1.59)grouped++;
          if(t>45&&k.z<c.centerZ-1.37&&Math.abs(k.x-c.centerX)<2.2)inView++;
        }
        if(inView)front++;
        near=Math.max(near,grouped);
      }
      expect(r).toBeGreaterThan(.73);
      expect(max).toBeLessThan(1.815);
      expect(rate).toBeLessThan(2.35);
      expect(near).toBeGreaterThanOrEqual(3);
      expect(front).toBeGreaterThan(12*hz);
    }
  });
  it("gives the coin a square eye, the koi a bifurcated tail, and every vertex a finite normal",()=>{
    const a=cash(new Model()).geometry(),b=carp();
    const pos=a.getAttribute("position");
    let gap=2;
    for(let i=0;i<pos.count;i++)gap=Math.min(gap,Math.max(Math.abs(pos.getX(i)),Math.abs(pos.getZ(i))));
    expect(gap).toBeGreaterThan(.24);
    const fin=b.getAttribute("position");
    let bottom=0,top=0;
    for(let i=0;i<fin.count;i++)if(fin.getZ(i)<-.54){if(fin.getY(i)<-.04)bottom++;if(fin.getY(i)>.04)top++}
    expect(Math.min(top,bottom)).toBeGreaterThan(8);
    for(const g of [a,b]){
      for(const attr of Object.values(g.attributes))expect(attr.array.every(Number.isFinite)).toBe(true);
      g.dispose();
    }
  });
});
