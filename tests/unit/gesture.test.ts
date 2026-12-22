import {describe,expect,it} from "vitest";
import {Matrix4,Vector3} from "three";
import {HumanAvatarRig} from "../../src/scene/atelier/walker";
import {digitOf,firstFinger} from "../../src/scene/atelier/fingers";
import {makeWalker} from "../../src/scene/atelier/figure";
import {BROCADE,ENAMEL,EMBROIDERY,SKIN} from "../../src/scene/atelier/wardrobe";
import {createDefaultPublicLook,OUTFIT_STYLE_OPTIONS,OUTFIT_COLOR_OPTIONS} from "../../src/state/avatarStudio";

describe("at arm's length",()=>{
  it("meets all ten finger pads without crossing the midline in either mesh",()=>{
    const v=new Vector3(),toChest=new Matrix4();
    for(const simple of [false,true]){
      for(const action of ["bowing","offering","chanting"] as const){
        const actor=new HumanAvatarRig(createDefaultPublicLook(),undefined,simple,
          action==="chanting"?"chorister":undefined);
        const body=actor.body;
        const {position,skinIndex,skinWeight,surface}=body.geometry.attributes;
        for(let j=0;j<90;j++){
          actor.animate(action,0,3+j/60,false,1/60);
          if(j<54||j%9)continue;
          actor.group.updateMatrixWorld(true);
          toChest.copy(body.skeleton.bones[2].matrixWorld).invert().multiply(body.matrixWorld);
          for(const s of [-1,1]){
            const gap=[1,1,1,1,1];
            for(let i=0;i<position.count;i++){
              const x=digitOf(s,skinIndex.getX(i)),y=digitOf(s,skinIndex.getY(i));
              const k=x>=0?x:skinWeight.getY(i)>=.2?y:-1;
              if(k<0||surface.getZ(i)!==SKIN)continue;
              body.applyBoneTransform(i,v.fromBufferAttribute(position,i)).applyMatrix4(toChest);
              gap[k]=Math.min(gap[k],s*v.x);
            }
            expect(Math.max(...gap)).toBeLessThan(.001);
            expect(Math.min(...gap)).toBeGreaterThan(-.0001);
          }
        }
        actor.dispose();
      }
    }
  });

  it("spreads four fingers and opens the thumb when waving, then settles each joint",()=>{
    const actor=new HumanAvatarRig(createDefaultPublicLook());
    const hand=actor.body.skeleton.bones.slice(firstFinger(-1),firstFinger(-1)+5);
    for(let i=0;i<100;i++)actor.animate("still",0,i/60,true);
    const before=hand.map(b=>b.quaternion.clone());
    for(let i=0;i<60;i++)actor.animate("greeting",0,2+i/60,false);
    const gap=hand.map((b,i)=>b.quaternion.angleTo(before[i]));
    expect(Math.min(...gap)).toBeGreaterThan(.12);
    expect(hand[0].rotation.x*hand[3].rotation.x).toBeLessThan(0);
    for(let i=0;i<100;i++)actor.animate("still",0,i/60,true);
    expect(hand.every((b,i)=>b.quaternion.angleTo(before[i])<1e-5)).toBe(true);
    actor.dispose();
  });

  it("keeps each embroidered motif out of the twelve mounted accessory slots",()=>{
    expect(ENAMEL).toBeGreaterThanOrEqual(BROCADE+6);
    expect(EMBROIDERY).toBeGreaterThanOrEqual(ENAMEL+6);
    for(const {id:outfit} of OUTFIT_STYLE_OPTIONS)for(const {id:outfitColor} of OUTFIT_COLOR_OPTIONS){
      const shape=makeWalker({...createDefaultPublicLook(),outfit,outfitColor,pouchColor:"",talismanColor:""},true);
      const a=shape.getAttribute("surface");
      let mounted=0,stitched=0;
      for(let i=0;i<a.count;i++){
        const k=Math.floor(a.getZ(i));
        if(k>=BROCADE&&k<ENAMEL+6)mounted++;
        if(k>=EMBROIDERY)stitched++;
      }
      expect(mounted).toBe(0);
      expect(stitched>60).toBe(outfit!=="trenchCoat");
      shape.dispose();
    }
  });
});
