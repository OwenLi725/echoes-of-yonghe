import {expect,it} from "vitest";
import {HumanAvatarRig,outfitOf} from "../../src/scene/avatarRig";
import {residents} from "../../src/world/residents";
import {createDefaultPublicLook} from "../../src/state/avatarStudio";
import {Vector3} from "three";

it("changes tessellation without a new pose, skin, facial drawing or memory allocation on approach",()=>{
  let detailed=0,far=0,bytes=0;
  for(const who of residents){
    const {look,role}=outfitOf(who);
    const person=new HumanAvatarRig(look,undefined,false,role);
    const portrait=new HumanAvatarRig(look,undefined,false,role);
    const {body}=person;
    const close=body.geometry;
    const bones=body.skeleton.bones;
    person.animate("walking",2.71,4,false);
    person.group.updateMatrixWorld(true);
    const finger=bones[28].getWorldPosition(new Vector3());
    person.frameHeight(92);
    const across=body.geometry;
    expect(across).not.toBe(close);
    expect(portrait.body.geometry).toBe(close);
    expect(bones[28].getWorldPosition(new Vector3()).distanceTo(finger)).toBe(0);
    const {skinIndex,skinWeight,position}=across.attributes;
    expect(skinIndex.array).toBeInstanceOf(Uint8Array);
    expect(skinWeight.normalized).toBe(true);
    for(const name in close.attributes){
      const a=close.attributes[name];
      expect(across.attributes[name]).toBe(a);
      bytes+=a.array.byteLength;
    }
    const nearIndex=close.index!,farIndex=across.index!;
    detailed+=nearIndex.count;
    far+=farIndex.count;
    bytes+=nearIndex.array.byteLength+farIndex.array.byteLength;
    expect(farIndex.count%3).toBe(0);
    expect(farIndex.count).toBeLessThan(nearIndex.count);
    expect(farIndex.array.every(i=>i>=0&&i<position.count)).toBe(true);
    // A change of direction within the blend interval should not chatter.
    for(const px of [167,179,199,166]){
      person.frameHeight(px);
      expect(body.geometry).toBe(across);
    }
    person.frameHeight(264);
    expect(body.geometry).toBe(close);
    person.frameHeight(176);
    expect(body.geometry).toBe(close);
    let disposed=0;
    for(const model of [close,across])model.addEventListener("dispose",()=>disposed++);
    person.dispose();
    expect(disposed).toBe(0);
    portrait.dispose();
    expect(disposed).toBe(2);
  }
  expect(far/detailed).toBeLessThan(.47);
  expect(bytes/detailed).toBeLessThan(13);
});

it("does not age or dispose a companion’s costume when another changes clothes",()=>{
  const look=createDefaultPublicLook("peer");
  const a=new HumanAvatarRig(look),b=new HumanAvatarRig(look);
  a.frameHeight(72);b.frameHeight(72);
  const before=a.body.geometry;
  let closed=0;
  before.addEventListener("dispose",()=>closed++);
  a.applyLook({...look,body:"tall"});
  a.frameHeight(72);
  expect(closed).toBe(0);
  expect(b.body.geometry).toBe(before);
  expect(a.body.geometry).not.toBe(before);
  b.dispose();
  expect(closed).toBe(1);
  a.dispose();
});
