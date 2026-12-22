import {it,expect} from "vitest";
import {Vector3} from "three";
import {CourtyardAttention} from "../../src/world/attention";
import {TempleCatRig} from "../../src/scene/atelier/cat";
import {HumanAvatarRig} from "../../src/scene/atelier/walker";
import {createSharedAtmosphereUniforms} from "../../src/scene/celShaders";
import {createDefaultPublicLook} from "../../src/state/avatarStudio";
import {WORLD_CATS} from "../../src/world/worldLayout";

const visible={hasLineOfSight:()=>true};
const rates=[15,24,30,60,90,120,144];
const close=(rig:HumanAvatarRig)=>(rig as unknown as {expression:{value:{x:number}}}).expression.value.x;

it("answers a quiet look once, after the visitor reopens their eyes",()=>{
  const who=WORLD_CATS[0];
  const human=new HumanAvatarRig(createDefaultPublicLook());
  for(const hz of rates){
    const rig=new TempleCatRig(who.id,who.coatKind,createSharedAtmosphereUniforms());
    const attention=new CourtyardAttention();
    const dt=1/hz,b=rig.body.skeleton.bones;
    let first=0,second=0,count=0,warm=0,small=0,reopen=1,following=0;
    for(let i=0;i<5.6*hz;i++){
      const t=i/hz;
      attention.step(dt,0,47.5,Math.PI,0,1.52,visible,[],[who],true);
      human.meetInPassing(attention);
      human.animate("still",0,t,false,dt,0,.91);
      const signal=attention.following===who?attention.catReply:0;
      rig.animate(t,0,false,dt,false,.28,.466,signal);
      if(attention.following===who)following+=dt;
      if(attention.softBlink>.74){
        if(!first){first=t;count++}
        warm=Math.max(warm,close(human));
      }
      if(signal>.8){
        if(!second)second=t;
        if(t-second<.083)reopen=Math.min(reopen,close(human));
        small=Math.max(small,1-b[13].scale.y);
      }
      if(t>2.65&&(signal>.003||attention.softBlink>.003))throw Error("Repeated a greeting");
      if(Math.abs(b[13].scale.y-b[14].scale.y)>.0001)throw Error("One eyelid drifted");
    }
    expect(following).toBeGreaterThan(1.76);
    expect(count).toBe(1);
    expect(first).toBeGreaterThan(.78);
    expect(second-first).toBeGreaterThan(.35);
    expect(second-first).toBeLessThan(.64);
    expect(warm).toBeGreaterThan(.784);
    expect(reopen).toBeLessThan(.139);
    expect(small).toBeGreaterThan(.724);
    rig.dispose();
  }
  human.dispose();
});

it("leaves a moving walker or a blocked line of sight alone and clears an interrupted visit",()=>{
  const who=WORLD_CATS[0];
  for(const active of [false,true]){
    const a=new CourtyardAttention();
    let high=0;
    const run=(open:boolean,speed:number,n:number)=>{
      for(let f=0;f<n;f++){
        a.step(1/60,0,47.5,Math.PI,speed,1.52,{hasLineOfSight:()=>open},[],[who],true);
        high=Math.max(high,a.softBlink,a.catReply);
      }
    };
    run(active,active?2.45:0,332);
    expect(high).toBe(0);
    a.clear();a.notice(who);run(true,0,87);
    expect(a.catReply).toBeGreaterThan(.66);
    a.clear();
    expect([a.softBlink,a.catReply,a.following]).toEqual([0,0,undefined]);
  }
});

for(const cat of WORLD_CATS){
  it("keeps the feet planted and follows either cheek of "+cat.id+" without moving on the next visit",()=>{
    const rig=new TempleCatRig(cat.id,cat.coatKind,createSharedAtmosphereUniforms());
    const fresh=new TempleCatRig(cat.id,cat.coatKind,createSharedAtmosphereUniforms());
    const b=rig.body.skeleton.bones;
    const pad=[6,8,10,12].map(i=>({i,at:new Vector3()}));
    const point=new Vector3(),tip=new Vector3(),prev=new Vector3();
    let slip=0,swing=0,pitch=0,tilt=0,pressure=0,angle=0;
    for(const hz of rates){
      rig.settleForPortrait();
      const dt=1/hz;
      for(let segment=0;segment<4;segment++){
        const side=[0,-1,1,0][segment];rig.press(side,.741);
        for(let i=0;i<hz;i++){
          rig.animate(1.313+segment+i*dt,side?1:0,false,dt);
          rig.group.updateMatrixWorld(true);
          b[1].localToWorld(tip.set(0,.098,.244));
          if(i||segment)angle=Math.max(angle,prev.distanceTo(tip)*hz);
          prev.copy(tip);
          for(const {i:k,at} of pad){
            b[k].getWorldPosition(point);
            if(!segment&&!i)at.copy(point);
            slip=Math.max(slip,point.distanceTo(at));
          }
          swing=Math.max(swing,Math.abs(b[21].rotation.z));
          tilt=Math.max(tilt,Math.abs(b[22].rotation.y),Math.abs(b[23].rotation.y));
          pressure=Math.max(pressure,Math.abs(b[1].position.x));
          pitch=Math.max(pitch,Math.abs(b[1].rotation.z));
          if(i===Math.floor(.8*hz)){
            if(side){
              expect(b[1].position.x*side).toBeGreaterThan(.032);
              expect((b[side===1?16:15].rotation.z)*side).toBeLessThan(-.25);
            }else expect(Math.abs(b[1].position.x)).toBeLessThan(.002);
          }
          const eyelid=b[13].scale.y;
          const undo=rig.openForPhoto();
          const shut=b[13].scale.y;
          if(shut<.999&&shut>.102)throw Error("Caught the blink between exposures");
          undo();
          if(b[13].scale.y!==eyelid)throw Error("Print changed the live eyelid");
        }
      }
      rig.press(1,-1);rig.animate(4.41,1,false,dt,true);
      expect(b[1].position.x).toBe(0);
      expect(b[21].rotation.z).toBe(0);
      // Ginger and calico blink at different instants. Compare with
      // the same cat on a first visit at the exact same animation time.
      rig.settleForPortrait();
      fresh.settleForPortrait();
      expect(b[13].scale.y).toBe(1);
      for(let f=0;f<hz;f++){
        for(const actor of [rig,fresh])actor.animate(1.11+f*dt,0,false,dt);
        if(b[13].scale.y!==fresh.body.skeleton.bones[13].scale.y)throw Error("Held a previous blink");
      }
      expect(b[1].position.x).toBe(0);
    }
    fresh.dispose();
    expect(angle).toBeLessThan(2.42);
    expect(slip).toBeLessThan(.00001);
    expect(pressure).toBeLessThan(.04);
    expect(swing).toBeGreaterThan(.08);
    expect(swing).toBeLessThan(.304);
    expect(tilt).toBeGreaterThan(.18);
    expect(pitch).toBeLessThan(.49);
    rig.dispose();
  });
}
