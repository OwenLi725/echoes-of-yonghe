import {describe,expect,it} from "vitest";
import {OpenWorldNavGrid} from "../../src/world/navGrid";
import {FootTraffic,PassingLane} from "../../src/world/passing";
import {passingClearance,PassingView,WalkingHorizon} from "../../src/world/sightline";
import {createDefaultPublicLook} from "../../src/state/avatarStudio";
import {HumanAvatarRig} from "../../src/scene/avatarRig";

const grid=new OpenWorldNavGrid();
const rates=[15,24,30,60,90,120,144];

describe("crossing the photographer's field of view",()=>{
  it("keeps a passing head solid until it has left the frame",()=>{
    for(const aspect of [320/568,391/844,568/320,16/9,2.4])for(const hidden of [true,false]){
      for(let d=1.3;d<12;d+=.3)for(const edge of [0,.5,1,1.08,-1.08]){
        const width=d*aspect*.41;
        const x=Math.sign(edge)*Math.min(Math.abs(edge)*width,width+.28);
        expect(passingClearance(d,-d*.41-.252,x,.41,hidden)).toBe(1);
      }
      expect(passingClearance(6,.12,-4.053,.41,hidden)).toBe(1);
      expect(passingClearance(.661,0,0,.41,hidden)).toBe(-1);
      expect(passingClearance(4.23,-3.42,0,.41,hidden)).toBe(-1);
    }
  });

  it("keeps a nearby shoulder out of a narrow, low lens without removing the next passer",()=>{
    for(const hidden of [false,true]){
      for(const field of [27,32,39,44,54]){
        const half=Math.tan(field*Math.PI/360);
        expect(passingClearance(.709,.4,-.012,half,hidden)).toBe(-1);
        const admitsShoulder=field>=44||field===39&&!hidden;
        expect(passingClearance(1.235,.95,.023,half,hidden)).toBe(admitsShoulder?1:-1);
        expect(passingClearance(2.047,.58,-.16,half,hidden)).toBe(1);
        expect(passingClearance(.95,.12,.765,half,hidden)).toBe(1);
      }
    }
  });

  it("keeps one continuous arc past a still visitor on the bridge",()=>{
    for(const hz of rates)for(const sign of [-1,1]){
      const traffic=new FootTraffic(),lane=new PassingLane(grid),eye={x:0,z:24.11};
      let before={x:sign*.183,z:11.2},min=Infinity,turns=0,steps=0,prior=0;
      const dt=1/hz;
      for(let i=0;i<8.39*hz;i++){
        const ahead=-5.7+i*dt*1.871;
        const goal={x:sign*.183,z:16.9+ahead};
        traffic.begin(0,16.9,dt);
        const point=lane.step(goal,traffic,dt,!i,false,undefined,eye);
        const dx=point.x-before.x,dz=point.z-before.z;
        if(!grid.hasLineOfSight(before.x,before.z,point.x,point.z)||
          Math.hypot(dx,dz)>3.84*dt||dz<-.001)throw Error("broken stride "+[hz,i,dx,dz]);
        if(ahead>-.83&&ahead<4.2){
          min=Math.min(min,sign*point.x);
          if(prior*dx<-.087*dt*dt)turns++;
          steps++;
        }
        prior=dx;before=point;
      }
      expect(steps).toBeGreaterThan(35);
      expect(min).toBeGreaterThan(1.055);
      expect(turns).toBe(0);
      expect(Math.abs(before.x-sign*.183)).toBeLessThan(.061);
    }
  });

  it("preserves remote footsteps under any local camera",()=>{
    for(const hz of rates){
      const traffic=new FootTraffic(),a=new PassingLane(grid),b=new PassingLane(grid);
      for(let i=0;i<6*hz;i++){
        const dt=1/hz,t=i*dt,goal={x:.29,z:12+t*1.792};
        traffic.begin(0,17,dt);
        const one=a.step(goal,traffic,dt,i===0,true,undefined,{x:Math.sin(t)*5,z:26});
        const two=b.step(goal,traffic,dt,i===0,true);
        if(one.x!==two.x||one.z!==two.z)throw Error("shared footsteps affected "+[hz,t]);
      }
    }
  });

  it("moves smoothly above a passing head and leaves an empty street alone",()=>{
    for(const hz of rates){
      const lift=new PassingView(),dt=1/hz;
      let high=0;
      for(let i=0;i<11*hz;i++){
        lift.begin(0,16.7,0,1,7.23);
        lift.include(3,19);
        lift.include(-.6,13+i*dt*1.92);
        const old=lift.level;
        lift.step(dt,0);
        if(Math.abs(lift.level-old)>1.091*dt)throw Error("jump "+[hz,i]);
        high=Math.max(high,lift.level);
      }
      expect(high).toBeGreaterThan(.93);
      expect(lift.level).toBe(0);
    }
  });

  it("holds the actual framing through a portrait and yields to a step or a drag",()=>{
    for(const hz of rates)for(const drag of [false,true]){
      const dt=1/hz,lift=new PassingView(),motion=new WalkingHorizon();
      const street={eye:2.245,target:1.75,fov:44},stopped={eye:3.076,target:1.57,fov:53};
      motion.frame({...street},9.4,9.4,0,1.38,4,true);
      for(let i=0;i<.33*hz;i++){
        lift.begin(0,0,0,1,7.23);
        lift.include(0,5);
        lift.step(dt,0);
      }
      motion.advance(dt);
      const snap={...stopped};
      motion.frame(snap,9.4,9.4,0,1.38,4,true);
      const last=lift.level;
      expect(last).toBeGreaterThan(.21);
      expect(snap.eye).toBeLessThan(stopped.eye);
      lift.hold();
      // The visitor has moved beyond the camera before we return.
      for(let i=0;i<7*hz;i++){
        lift.begin(0,0,0,1,7.23);lift.include(.1,13);lift.step(dt,0);
        motion.clear(true);
      }
      expect(lift.level).toBe(last);
      const inside={...street},back={...stopped};
      motion.compose(inside,4,1);
      expect(inside).toEqual(street);
      motion.compose(back,9.4,0);
      expect(back).toEqual(snap);
      lift.step(dt,drag?0:1,drag);
      expect(lift.framed).toBe(false);
      expect(lift.level).toBeLessThan(last);
      expect(last-lift.level).toBeLessThan(1.075*dt);
      motion.clear();lift.clear();
      const relocated={...street};
      motion.compose(relocated,9.4,0);
      expect(relocated).toEqual(street);
      expect(lift.level).toBe(0);
    }
  });

  it("does not smear a lens change into a new station or an explicit camera angle",()=>{
    const motion=new WalkingHorizon();
    const start={eye:2.115,target:1.75,fov:44},corner={eye:2.88,target:1.32,fov:64};
    motion.frame({...start},9.4,9.4,0,1.38,4,true);
    motion.advance(1/60);
    const step={...corner};
    motion.frame(step,5,5,0,1.38,3.257,false);
    expect(step.eye).toBeGreaterThan(start.eye);
    expect(step.eye).toBeLessThan(start.eye+.09);
    expect(step.fov).toBeLessThan(46);
    motion.clear();
    const arrived={...corner};
    motion.frame(arrived,5,5,0,1.38,3.257,false);
    expect(arrived).toEqual(corner);
  });

  it("prints a whole person or none of their props, then restores the live view",()=>{
    const rig=new HumanAvatarRig(createDefaultPublicLook());
    try{
      for(const visible of [false,true])for(const alpha of [0,.187,.499,.5,.677,.9988,1]){
        rig.group.visible=visible;
        rig.body.material.opacity=alpha;
        const prior=rig.body.geometry,release=rig.openForPhoto();
        expect(rig.group.visible).toBe(visible&&alpha>=.5);
        expect(rig.body.material.opacity).toBe(1);
        release();
        expect(rig.body.geometry).toBe(prior);
        expect(rig.group.visible).toBe(visible);
        expect(rig.body.material.opacity).toBe(alpha);
      }
    }finally{rig.dispose()}
  });
});
