import * as T from "three";
import type {HumanAvatarRig} from "./walker";
import type {Companions} from "../../world/companions";
import {firstFinger,flex} from "./fingers";

const axis=new T.Vector3(),upper=new T.Vector3(),outer=new T.Vector3(),dir=new T.Vector3();
const point=new T.Vector3(),normal=new T.Vector3(),finger=new T.Vector3(),thumb=new T.Vector3();
const frame=new T.Matrix4(),hand=new T.Quaternion(),turn=new T.Quaternion(),hold=new T.Quaternion();

const uncurl=Array.from({length:5},()=>new T.Quaternion());
const arc=new T.Vector3(-.557,.606,.347),release=new T.Vector3(-0.365,0.518,-0.501);

// The inside hand changes when the pair turn to face the visitor.
// Keep the sign and weight together. A pause preserves the posed bones.
export function bridgeTouch(pair:Companions){
  if(!pair.current.armInArm||(!pair.playing&&!pair.parting))return 0;
  const [a,b]=pair.actors;
  const turn=pair.parting||!pair.hasNext&&pair.passage==="listening";
  const side=turn?-1:1;
  const ease=T.MathUtils.smoothstep;
  const dx=b.x-a.x,dz=b.z-a.z;
  // A visitor or a cat may pass between the two walkers. Let go before
  // a sidestep takes one hand beyond the comfortable reach of its arm.
  const close=ease(dx,.92,1.043)*(1-ease(Math.hypot(dx,dz),1.086,1.186));
  const aligned=1-ease(Math.abs(dz),.079,.246);
  const parallel=ease(Math.min(side*Math.cos(a.yaw),side*Math.cos(b.yaw)),.318,.658);
  const join=pair.parting?1-ease(pair.clock,.06,1.201):
    turn?ease(pair.resting?2:pair.clock,.408,1.662):
    ease(Math.min(a.z,b.z),9.253,10.521)*(1-ease(Math.max(a.z,b.z),15.226,16.18));
  return side*close*aligned*parallel*join;
}

// Swivel the elbow around the line from shoulder to wrist. Both hands
// on the strand stay in place, including the moving hand turning a bead.
function makeRoom(r:HumanAvatarRig,k:number,angle:number){
  const b=r.body.skeleton.bones,a=b[k],e=b[k+1],p=b[k+2];
  axis.copy(p.position).applyQuaternion(e.quaternion).add(e.position).applyQuaternion(a.quaternion).normalize();
  hold.multiplyQuaternions(a.quaternion,e.quaternion).multiply(p.quaternion);
  a.quaternion.premultiply(turn.setFromAxisAngle(axis,angle));
  p.quaternion.multiplyQuaternions(a.quaternion,e.quaternion).invert().multiply(hold);
}

// Run after both strides, when the ground height and gait are known.
// The hand rests along the outer sleeve on the way up. After turning it
// comes over the forearm, then slides slightly as they look at the camera.
export function linkSleeves(r:HumanAvatarRig,s:HumanAvatarRig,contact:number){
  if(!contact)return 0;
  const side=contact>0?1:-1,amount=Math.abs(contact);
  const turnToCamera=side<0?T.MathUtils.smoothstep(-Math.cos(r.group.rotation.y),.69,.872):0;
  const swing=side>0?.318:.371-.139*turnToCamera;
  const along=side>0?.052:.144;
  const lift=side>0?-.105:1.306-.176*turnToCamera;
  const roll=side>0?-.43:.411;
  const thick=side>0?.14028:.12835+.0117*turnToCamera;
  const bend=side>0?.235:.205+.159*turnToCamera;
  const arm=r.body.skeleton.bones,b=s.body.skeleton.bones;
  const k=side>0?8:5;
  const lean=.115*side*amount;
  arm[1].rotation.z-=lean;
  b[1].rotation.z+=lean;
  // Keep the leaning shoulders as they turn for the picture, but
  // straighten their heads so the two hair ornaments stay apart.
  const level=.058*amount*turnToCamera;
  arm[3].rotation.z-=level;
  b[3].rotation.z+=level;
  makeRoom(s,k,-swing*side*amount);
  b[k+1].getWorldPosition(point);
  b[k].getWorldPosition(upper).sub(point).normalize();
  b[k+2].getWorldPosition(dir).sub(point).normalize();
  // Resolve the outer normal in the moving elbow frame. The hand
  // follows the change of plane when the forearm tilts to roll a bead.
  upper.addScaledVector(dir,-upper.dot(dir)).normalize();
  axis.crossVectors(dir,upper).multiplyScalar(side);
  normal.copy(axis).multiplyScalar(Math.cos(roll)).addScaledVector(upper,Math.sin(roll));
  point.addScaledVector(dir,along).addScaledVector(normal,thick);
  finger.copy(dir).multiplyScalar(Math.cos(lift)).addScaledVector(upper,Math.cos(roll)*Math.sin(lift))
    .addScaledVector(axis,-Math.sin(roll)*Math.sin(lift)).normalize();
  outer.copy(normal);
  normal.multiplyScalar(Math.cos(bend)).addScaledVector(finger,Math.sin(bend));
  finger.multiplyScalar(Math.cos(bend)).addScaledVector(outer,-Math.sin(bend));
  // Lift the wrist before crossing the cuff, reversing this arc to leave.
  if(side<0){
    point.addScaledVector(arc,(1-amount)*(1-turnToCamera));
    point.addScaledVector(release,(1-amount)*turnToCamera);
  }
  r.group.worldToLocal(point);
  turn.copy(r.group.quaternion).invert();
  normal.applyQuaternion(turn).multiplyScalar(side);
  finger.applyQuaternion(turn).negate();
  thumb.crossVectors(normal,finger).normalize();
  hand.setFromRotationMatrix(frame.makeBasis(normal,finger,thumb));
  const excess=r.grasp(side,point.x,point.y,point.z,0,amount,0,hand);
  const start=firstFinger(side);
  if(amount<1)for(let i=0;i<5;i++)uncurl[i].copy(arm[start+i].quaternion);
  flex(arm,side,0,0,.37,.35);
  if(amount<1)for(let i=0;i<5;i++)arm[start+i].quaternion.slerp(uncurl[i],1-amount);
  return excess;
}
