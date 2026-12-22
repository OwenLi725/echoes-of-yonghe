import {describe,it,expect} from "vitest";
import {Group,Vector3} from "three";
import type {Studio} from "../../src/scene/atelier/studio";
import {FloorLight} from "../../src/scene/atelier/patina";
import {footprints} from "../../src/scene/atelier/footprints";
import {paving} from "../../src/world/footing";
import {LIGHT_AVENUE as lane} from "../../src/world/lightHall";
import {northPaths,NORTH_PAVING_HEIGHT} from "../../src/world/northPlan";
import {HumanAvatarRig} from "../../src/scene/atelier/walker";
import {createDefaultPublicLook} from "../../src/state/avatarStudio";

const pavingMarks=()=>{
  const floor=new FloorLight();
  const parents=new Group();
  const marks=footprints({root:parents,workshop:{afterglow:.05},track:<V>(v:V)=>v,floor} as unknown as Studio);
  const {foot,heading,slope}=marks.ink.geometry.attributes;
  return {...marks,floor,foot,heading,slope};
};

describe("walking on wet paving",()=>{
  it("samples the same cover and paving heights as the courtyard material",()=>{
    const f=new FloorLight();
    f.mark(0,-36,28,19,1.8,.6,1);
    const a=f.map.image;
    const height=(x:number,z:number)=>a.data![(Math.floor((x-f.rect.x)*6)+Math.floor((z-f.rect.y)*6)*a.width)*4+3];
    expect(f.shelter(0,-36)).toBe(1);
    expect(f.shelter(0,40)).toBe(0);
    expect(f.shelter(1e6,-36)).toBe(0);
    let last=1;
    for(let i=0;i<48;i++){
      const x=13.965+i*.044;
      const shade=f.shelter(x,-36);
      expect(shade).toBeLessThanOrEqual(last);last=shade;
    }
    expect(last).toBe(0);
    f.paving(lane.x,lane.z,lane.w,lane.d,lane.y);
    expect(height(lane.x,lane.z)).toBe(15);
    expect(paving(lane.x,lane.z)).toBe(.015);
    for(const {x,z,w,d} of northPaths){
      f.paving(x,z,w,d,NORTH_PAVING_HEIGHT);
      expect(height(x,z)).toBe(22);
      expect(paving(x,z)).toBe(.022);
      expect(paving(x-w/2-.41,z)).toBe(0);
      // The east side of the northernmost walk meets the light hall.
      const next=Math.abs(z-lane.z)<lane.d/2?.015:0;
      expect(paving(x+w/2+.41,z)).toBe(next);
      expect(height(x+w/2+.41,z)).toBe(next*1000);
      expect(f.shelter(x,z)).toBe(0);
    }
    f.paving(0,-36,6,5,.073);
    f.paving(0,-36,3,5,.055);
    expect(f.shelter(0,-36)).toBe(1);
    expect(height(0,-36)).toBe(73);
  });
  it("presses each half stride once from the moving shoe on the rig",()=>{
    const {frame,touch,ink,foot,heading}=pavingMarks();
    const v=new HumanAvatarRig(createDefaultPublicLook());
    const stride=.748;
    for(const yaw of [0,Math.PI/2,Math.PI,-.39]){
      frame(0,"sunny",false);
      for(let k=0;k<12;k++){
        const phase=k/6,z=46+Math.cos(yaw)*phase*stride,x=Math.sin(yaw)*phase*stride;
        frame(k/20,"snow",false);
        v.group.position.set(x,paving(x,z),z);v.group.rotation.y=yaw;
        v.onPaving();
        v.animate("walking",phase*Math.PI,k/20,false,.05,2.61);
        touch(v,2.61);touch(v,2.61);
        expect(ink.geometry.instanceCount).toBe(Math.floor(phase)+1);
        if(k%6)continue;
        const i=k/6,sign=i?-1:1;
        const sole=v.body.skeleton.getBoneByName(sign>0?"ankleL":"ankleR")!;
        const at=sole.localToWorld(new Vector3(0,-.104,.049));
        expect(foot.getX(i)).toBeCloseTo(at.x,4);expect(foot.getZ(i)).toBeCloseTo(at.z,4);
        expect(foot.getY(i)).toBeCloseTo(.061);
        expect(heading.getZ(i)).toBe(sign);
        expect(heading.getX(i)*Math.sin(yaw)+heading.getY(i)*Math.cos(yaw)).toBeGreaterThan(.92);
      }
      frame(10,"snow",false);expect(ink.visible).toBe(true);
      frame(20,"snow",false);expect(ink.visible).toBe(false);
    }
    v.dispose();
  });
  it("leaves the indoor floor and river alone and follows the bridge camber",()=>{
    const {frame,touch,ink,floor,foot,slope}=pavingMarks();
    floor.mark(0,-36,28,19,1.8,.6,1);
    const actor={soleCycle:0,soleContact:(_s:number,c:Vector3,t:Vector3)=>{
      c.set(x,0,z);t.set(x,0,z+.118);
    }};
    let x=0,z=-36;
    const land=()=>{
      frame(actor.soleCycle*.12,"rain",false);
      touch(actor,3.2);actor.soleCycle++;
    };
    land();
    expect(ink.geometry.instanceCount).toBe(0);
    x=14;z=17;land();
    expect(ink.geometry.instanceCount).toBe(0);
    x=0;z=12;land();
    expect(foot.getY(0)).toBeGreaterThan(.67);
    expect(slope.getY(0)).toBeGreaterThan(.2);
    frame(.893,"rain",false);expect(ink.visible).toBe(false);
    z=46;
    for(let i=0;i<300;i++)land();
    expect(ink.geometry.instanceCount).toBe(196);
    frame(60,"snow",false);expect(ink.geometry.instanceCount).toBe(0);
    touch(actor,1.2);expect(ink.visible).toBe(true);
    frame(61,"snow",true);touch(actor,3);
    expect(ink.visible).toBe(false);
    expect(ink.geometry.instanceCount).toBe(0);
  });
});
