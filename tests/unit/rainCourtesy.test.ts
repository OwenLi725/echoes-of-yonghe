import {it,expect} from "vitest";
import {Vector3} from "three";
import {createDefaultPublicLook} from "../../src/state/avatarStudio";
import {createSharedAtmosphereUniforms} from "../../src/scene/celShaders";
import {HumanAvatarRig} from "../../src/scene/atelier/walker";
import {RainWalk} from "../../src/scene/atelier/rainWalk";
import type {Studio} from "../../src/scene/atelier/studio";
import type {AvatarAction} from "../../src/types/sanctuary";

it("waves with the free hand, folds before worship and keeps both wrists continuous across a door",()=>{
  const path:[AvatarAction,number,number?][]=[
    ["still",1.33],["greeting",1.21],["still",.86],["bowing",1.5],["still",1.89],
    ["offering",1.67],["still",1.82],["still",1.06,-36],["still",1.37],
    ["still",.09,-36],["still",1.14],["walking",1.23],["walking",.617,-36],["walking",1.348],
    ["still",.97],["offering",.147],["greeting",1.2],["still",1.16],["bowing",.336],["still",1.98]
  ];
  let count=0;
  for(const body of ["balanced","tall","petite","slim"] as const)for(const hz of [24,60,120]){
    const disposals:{dispose():void}[]=[];
    const court={floor:{shelter(){return 0}},track(o:{dispose():void}){disposals.push(o);return o}};
    const rain=new RainWalk(court as unknown as Studio,createSharedAtmosphereUniforms());
    const rig=new HumanAvatarRig({...createDefaultPublicLook(),body},undefined,false,undefined,true);
    rain.register(rig);
    const bones=rig.body.skeleton.bones;
    const hands=[7,10].map(i=>({i,old:new Vector3(),p:new Vector3()}));
    let t=0,phase=0,fastest=0,walking=0;
    for(const [action,duration,z=47.5] of path){
      rig.group.position.set(0,0,z);
      let opened=0;
      for(let f=0;f<duration*hz;f++){
        t+=1/hz;
        const walk=action==="walking";
        if(walk)phase+=11.32/hz;
        rig.animate(action,phase,t,false,1/hz,walk?5.61:0);
        rain.frame(true,false,1/hz,rig,action,[],false);
        rig.group.updateMatrixWorld(true);
        for(const {i,old,p} of hands){
          p.set(0,-.116,.016).applyMatrix4(bones[i].matrixWorld).sub(rig.group.position);
          if(t>.13){
            const speed=p.distanceTo(old)*hz;
            if(walk||action==="still"&&f<.25*hz)walking=Math.max(walking,speed);
            else fastest=Math.max(fastest,speed);
          }
          old.copy(p);count++;
        }
        if(action==="greeting"&&rain.paper>.91)opened=Math.max(opened,hands[0].p.y-hands[1].p.y);
      }
      if(action==="greeting")expect(opened).toBeGreaterThan(.295);
      if(z<0)expect(rain.paper).toBe(0);
      if((action==="bowing"||action==="offering")&&duration>1){
        expect(rain.paper).toBe(0);
        expect(hands[0].p.distanceTo(hands[1].p)).toBeLessThan(.092);
      }
    }
    expect(fastest).toBeLessThan(3.82);
    expect(walking).toBeLessThan(5.96);
    expect(rain.paper).toBeGreaterThan(.99);
    for(const action of ["still","walking"] as const){
      rig.animate(action,phase,t,true,1/hz);
      rain.frame(true,true,1/hz,rig,action,[],false);
      expect(rain.paper).toBeGreaterThan(.99);
    }
    rig.dispose();
    for(const o of disposals)o.dispose();
  }
  expect(count).toBeGreaterThan(32_000);
},30000);
