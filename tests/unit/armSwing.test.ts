import {describe,expect,it} from "vitest";
import {Vector3} from "three";
import {HumanAvatarRig} from "../../src/scene/atelier/walker";
import {createDefaultPublicLook,OUTFIT_STYLE_OPTIONS} from "../../src/state/avatarStudio";
import {digitOf} from "../../src/scene/atelier/fingers";
import {strideArc} from "../../src/world/walk";

// Watch the posed fingertip itself. A rigid wrist can follow a pleasant
// path even as individual fingers snap open at the reversal of a swing.
function tip(rig:HumanAvatarRig,s:number){
  const {skinIndex,position,skinWeight}=rig.body.geometry.attributes;
  const centre=new Vector3(.279*s,.658,.099),p=new Vector3();
  let ix=-1,best=Infinity;
  for(let i=0;i<position.count;i++){
    const bone=skinWeight.getY(i)>.5?skinIndex.getY(i):skinIndex.getX(i);
    if(digitOf(s,bone)!==2)continue;
    const d=p.fromBufferAttribute(position,i).distanceToSquared(centre);
    if(d<best){best=d;ix=i}
  }
  expect(best).toBeLessThan(.0001);
  return ix;
}

describe("a free hand at the edge of a sleeve",()=>{
  it("uses separate knuckles in the walking figure and leaves the musician's grip alone",()=>{
    for(const simple of [false,true]){
      const rig=new HumanAvatarRig(createDefaultPublicLook(),undefined,simple);
      const {geometry:g,skeleton:{bones:b}}=rig.body;
      const {skinIndex:j,skinWeight:w}=g.attributes;
      const seen=new Set<number>();
      for(let i=0;i<j.count;i++){
        if(w.getX(i)>.2)seen.add(j.getX(i));
        if(w.getY(i)>.2)seen.add(j.getY(i));
      }
      rig.animate("still",0,2,true);
      for(const s of [-1,1])for(let i=0;i<4;i++){
        const root=b[(s>0?25:30)+i],middle=root.children[0],end=middle.children[0];
        expect(seen.has(b.indexOf(middle as typeof root))).toBe(true);
        expect(seen.has(b.indexOf(end as typeof root))).toBe(true);
        expect(-s*middle.rotation.z).toBeGreaterThan(.21);
        expect(end.rotation.z/middle.rotation.z).toBeCloseTo(.532,4);
      }
      rig.animate("bowing",0,3,true);
      for(const bone of b.slice(41))expect(bone.rotation.z).toBeCloseTo(0,6);
      rig.dispose();
      const piper=new HumanAvatarRig(createDefaultPublicLook(),undefined,simple,"flute");
      piper.animate("still",0,2,true);
      expect(piper.body.skeleton.bones.slice(41).map(b=>b.name)).toEqual(["knot","fringe"]);
      piper.dispose();
    }
  });

  it("keeps the relaxed arm near the hip and rounds both ends of a stride",()=>{
    const dt=1/120;
    const p=new Vector3(),v=new Vector3(),a=new Vector3();
    const before=new Vector3(),last=new Vector3(),acc=new Vector3();
    for(const {id:outfit} of OUTFIT_STYLE_OPTIONS)for(const simple of [false,true]){
      const rig=new HumanAvatarRig({...createDefaultPublicLook(),outfit},undefined,simple);
      if(!simple)rig.turning(0);
      for(const s of [1,-1]){
        const index=tip(rig,s);
        for(const speed of [2.52,6.32]){
          const arc=strideArc(speed*dt,dt),n=Math.ceil(2*Math.PI/arc);
          let side=0,back=1,front=0,peak=0,jolt=0;
          for(let i=-n;i<=n;i++){
            rig.group.position.z=dt*i*speed;
            rig.animate("walking",arc*i,3+dt*i,i===-n,dt,speed,0);
            rig.group.updateMatrixWorld(true);
            rig.body.getVertexPosition(index,p).applyMatrix4(rig.body.matrixWorld).sub(rig.group.position);
            v.copy(p).sub(before).multiplyScalar(1/dt);
            a.copy(v).sub(last).multiplyScalar(1/dt);
            if(i>=0){
              side=Math.max(side,s*p.x);
              front=Math.max(front,p.z);
              back=Math.min(back,p.z);
              peak=Math.max(peak,Math.abs(a.x));
              jolt=Math.max(jolt,a.distanceTo(acc)/dt);
            }
            before.copy(p);last.copy(v);acc.copy(a);
          }
          expect(side).toBeLessThan(.49);
          expect(front-back).toBeGreaterThan(.45);
          expect(peak).toBeLessThan(speed<3?17:40);
          expect(jolt).toBeLessThan(speed<3?355:1150);
        }
      }
      rig.dispose();
    }
  },30000);
});
