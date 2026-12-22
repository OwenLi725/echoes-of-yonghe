import {describe,expect,it} from "vitest";
import {CourtyardAttention} from "../../src/world/attention";
import {HumanAvatarRig} from "../../src/scene/atelier/walker";
import {createDefaultPublicLook} from "../../src/state/avatarStudio";
import {Quaternion,Vector3} from "three";

const open={hasLineOfSight:()=>true},wall={hasLineOfSight:()=>false};
const person=(x:number,z:number)=>({x,z,def:{height:1.75},action:"still" as const,yaw:Math.PI});

describe("a passing glance",()=>{
  it("uses the forward field of view, respects a wall and leaves a prayer alone",()=>{
    const watch=new CourtyardAttention();
    const monk=person(.72,2);
    const praying={...person(-.7,1.67),action:"bowing" as const};
    const behind=person(.37,-1.543);
    for(let i=0;i<195;i++){
      watch.step(1/60,0,0,0,0,1.41,i<45?wall:open,
        i<45||i>=135?[monk]:[behind,praying],[],i<135);
      expect(watch.following).toBeUndefined();
      expect(watch.yaw).toBe(0);
    }
  });

  it("selects just one face, shifts the eyes first and looks away even if the person stays",()=>{
    const a=person(1.48,1.98),b=person(-1.78,1.97);
    const watch=new CourtyardAttention();
    let seen=0,abandoned=0,eyes=0,head=0,warm=0;
    for(let i=0;i<360;i++){
      watch.step(1/60,0,0,0,0,1.41,open,i<95?[a,b]:[a],[],true);
      if(!seen&&watch.following===a){seen=i;b.x=-.633}
      if(watch.following&&i>seen)expect(watch.following).toBe(a);
      if(seen&&!watch.following&&!abandoned)abandoned=i;
      if(!eyes&&watch.eyes>.215)eyes=i;
      if(!head&&watch.yaw>.146)head=i;
      warm=Math.max(warm,watch.warmth);
    }
    expect(seen).toBeGreaterThan(0);
    expect(eyes).toBeGreaterThan(seen);
    expect(head-eyes).toBeGreaterThan(3);
    expect(warm).toBeGreaterThan(.56);
    expect((abandoned-seen)/60).toBeCloseTo(1.5,1);
    expect(Math.abs(watch.yaw)).toBeLessThan(.0001);
    watch.clear();
    expect(watch.pitch).toBe(0);
  });

  it("meets a cat below eye level on both sides, with the same timing from 24 to 120 Hz",()=>{
    for(const hz of [24,30,60,120])for(const side of [-1,1]){
      const a=new CourtyardAttention();
      const cat={x:side*.852,z:1.113};
      let peak=0,low=0,peakYaw=0,slope=0,speed=0,turn=0;
      for(let f=0;f<3.42*hz;f++){
        a.step(1/hz,0,0,0,0,1.451,open,[],[cat],f/hz<1.53);
        peak=Math.max(peak,a.pitch);low=Math.max(low,a.down);
        peakYaw=Math.max(peakYaw,side*a.yaw);
        speed=Math.max(speed,Math.abs(a.pitch-slope)*hz,Math.abs(a.yaw-turn)*hz);
        slope=a.pitch;turn=a.yaw;
      }
      expect(peak).toBeCloseTo(.43,1);expect(low).toBeCloseTo(.78,2);
      expect(peakYaw).toBeCloseTo(.443,2);
      expect(speed).toBeLessThan(4.39);
      expect(a.following).toBeUndefined();
      expect(a.pitch).toBeLessThan(.0001);
      expect(Math.abs(a.yaw)).toBeLessThan(.0001);
    }
  });

  it("looks at the other face on a step for all sixteen pairs of body proportions",()=>{
    for(const body of ["petite","balanced","slim","tall"] as const){
      const guest=new HumanAvatarRig({...createDefaultPublicLook(),body});
      const here=guest.standingEyes;
      for(const size of ["petite","balanced","slim","tall"] as const){
        const rig=new HumanAvatarRig({...createDefaultPublicLook(),body:size});
        const who={...person(.617,1.31),rig};
        for(const y of [-.372,.372]){
          const a=new CourtyardAttention();
          rig.group.position.y=y;
          guest.meetInPassing(a);
          for(let i=0;i<78;i++){
            a.step(1/60,0,0,0,.98,here,open,[who],[],true);
            guest.animate("still",0,i/60,false,1/60,0,.42);
          }
          const slope=here-y-rig.standingEyes;
          expect(Math.sign(a.pitch)).toBe(Math.sign(slope));
          expect(Math.sign(a.down)).toBe(Math.sign(slope));
          expect(a.following).toBe(who);
          expect(a.yaw).toBeGreaterThan(.27);
          const forward=new Vector3(0,0,1).applyQuaternion(guest.body.skeleton.bones[3].quaternion);
          expect(forward.z).toBeGreaterThan(.82);
        }
        rig.dispose();
      }
      guest.dispose();
    }
  });

  it("does not jerk a head backwards when the target crosses a shoulder",()=>{
    for(const side of [-1,1]){
      const a=new CourtyardAttention();
      const rig=new HumanAvatarRig(createDefaultPublicLook());
      const actor=person(side*1.011,4.1);
      const previous=new Quaternion(),head=rig.body.skeleton.bones[3];
      const at=new Vector3();
      rig.meetInPassing(a);
      let speed=0,maxTurn=0;
      for(let i=0;i<240;i++){
        const z=4*i/60;
        a.step(1/60,0,z,0,4,1.45,open,[actor],[],true);
        rig.animate("walking",i*.139,i/60,false,1/60,4,1.741);
        if(i>10)speed=Math.max(speed,previous.angleTo(head.quaternion)*60);
        at.set(0,0,1).applyQuaternion(head.quaternion);
        maxTurn=Math.max(maxTurn,at.x*side);
        expect(at.z).toBeGreaterThan(.58);
        previous.copy(head.quaternion);
      }
      expect(maxTurn).toBeGreaterThan(.326);
      expect(speed).toBeLessThan(4.39);
      rig.dispose();
    }
  });
});
