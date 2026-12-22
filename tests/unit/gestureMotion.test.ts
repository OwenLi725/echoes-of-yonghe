import {describe,expect,it} from "vitest";
import {Matrix4,Vector3} from "three";
import {createDefaultPublicLook,OUTFIT_STYLE_OPTIONS} from "../../src/state/avatarStudio";
import {digitOf} from "../../src/scene/atelier/fingers";
import {GestureMotion} from "../../src/scene/atelier/gestureMotion";
import {HumanAvatarRig} from "../../src/scene/atelier/walker";
import {SKIN} from "../../src/scene/atelier/wardrobe";
import type {AvatarAction} from "../../src/types/sanctuary";

describe("hands in motion",()=>{
  it("raises the hands before the head dips and straightens before opening the fingers",()=>{
    const motion=new GestureMotion();
    for(let i=0;i<60;i++){
      motion.advance("bowing",1/60,false);
      if(i===8){expect(motion.hands).toBeGreaterThan(.1);expect(motion.lean).toBe(0)}
    }
    expect(motion.lean).toBeCloseTo(.88,6);
    for(let i=0;i<9;i++)motion.advance("still",1/60,false);
    expect(motion.lean).toBeLessThan(.77);
    expect(motion.hands).toBe(1);
    // A change of intent mid-bow must not replace an extended pair of
    // hands with a fully raised wave. The arms pass through rest first.
    for(let i=0;i<85;i++){
      const before=motion.hands;
      motion.advance("greeting",1/60,false);
      expect(Math.abs(motion.hands-before)).toBeLessThan(.055);
      if(i===0)expect(motion.action).toBe("bowing");
    }
    expect(motion.action).toBe("greeting");
    expect(motion.hands).toBe(1);
    motion.advance("offering",1/60,true);
    expect(motion.lean).toBe(.41);
    motion.advance("still",1/60,true);
    expect(motion.hands).toBe(0);
  });

  it("keeps every finger on its own side throughout a stride, half-bow, reversal and full bow",()=>{
    const v=new Vector3(),chest=new Matrix4();
    let worst=1,count=0;
    for(const {id:outfit}of OUTFIT_STYLE_OPTIONS)for(const simple of [false,true]){
      const rig=new HumanAvatarRig({...createDefaultPublicLook(),outfit},undefined,simple);
      const body=rig.body;
      const {position,skinIndex,skinWeight,surface}=body.geometry.attributes;
      const points:{s:number;i:number}[]=[];
      for(const s of [-1,1])for(let i=0;i<position.count;i++){
        const x=skinIndex.getX(i),y=skinIndex.getY(i);
        const finger=digitOf(s,x)>=0||digitOf(s,y)>=0&&skinWeight.getY(i)>.2;
        if(surface.getZ(i)===SKIN&&(finger||x===(s<0?10:7)))
          points.push({s,i});
      }
      expect(points.length).toBeGreaterThan(1100);
      for(const [hz,stop,angle] of [[60,1.28,0],[30,.395,1.444],[24,.78,-1.815]]){
        let phase=.153;
        rig.stepSideways(angle);
        for(let i=-hz;i<hz*(stop+.687);i++){
          const t=i/hz;
          const walk=i<0||t>=stop;
          if(walk)phase+=10.24/hz;
          rig.animate(walk?"walking":"bowing",phase,t+5,false,1/hz,walk?4.25:0);
          if(i<0)continue;
          rig.group.updateMatrixWorld(true);
          chest.copy(body.skeleton.bones[2].matrixWorld).invert().multiply(body.matrixWorld);
          for(const {s,i} of points){
            body.applyBoneTransform(i,v.fromBufferAttribute(position,i)).applyMatrix4(chest);
            worst=Math.min(worst,s*v.x);
            count++;
          }
        }
      }
      rig.dispose();
    }
    expect(count).toBeGreaterThan(3_500_000);
    expect(worst).toBeGreaterThan(-.0001);
  },30000);

  it("limits world-space head, hand and wrist speeds through changes of ritual at four refresh rates",()=>{
    const path:[AvatarAction,number][]=[["still",1],["greeting",1.3],["still",1],["offering",1.2],["bowing",1.2],
      ["chanting",.938],["greeting",1.4],["bowing",.242],["offering",1.22],["still",1]];
    const rig=new HumanAvatarRig(createDefaultPublicLook());
    const b=rig.body.skeleton.bones;
    const points=[3,7,10].map(k=>({bone:b[k],face:k===3,p:new Vector3(),
      axes:[new Vector3(),new Vector3(),new Vector3()]}));
    const v=new Vector3(),axis=new Vector3();
    for(const hz of [24,30,60,120]){
      let t=0,face=0,palm=0,turn=0;
      for(const [action,time] of path)for(let f=0;f<hz*time;f++){
        t+=1/hz;
        rig.animate(action,0,t,false,1/hz,0,.643);
        rig.group.updateMatrixWorld(true);
        for(const m of points){
          v.set(0,m.face?.296:-.116,m.face?.308:.016).applyMatrix4(m.bone.matrixWorld);
          if(t>.83){
            const speed=v.distanceTo(m.p)*hz;
            if(m.face)face=Math.max(face,speed);
            else palm=Math.max(palm,speed);
          }
          m.p.copy(v);
          // The model has a different scale along each axis. Decomposing
          // this matrix into a quaternion introduces a false jump at the
          // branch cut. Track the actual world directions of the wrist.
          for(let i=0;i<3;i++){
            axis.set(0,0,0).setComponent(i,1).transformDirection(m.bone.matrixWorld);
            if(t>.83&&!m.face)turn=Math.max(turn,m.axes[i].angleTo(axis)*hz);
            m.axes[i].copy(axis);
          }
        }
      }
      expect(face).toBeLessThan(2);
      expect(palm).toBeLessThan(3.75);
      expect(turn).toBeLessThan(12);
    }
    rig.dispose();
  });
});
