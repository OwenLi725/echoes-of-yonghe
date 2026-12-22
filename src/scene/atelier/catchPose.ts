import {sat,smooth,mix} from "./carver";
import {Quaternion,Vector3,type PerspectiveCamera} from "three";
import type {HumanAvatarRig} from "./walker";

// The elbow solver uses the palm's bind frame. Map the inner surface
// (-X) to up and the fingers (-Y) to forward, away from the face.
const open=new Quaternion(-.5,.5,-.5,.5);
const tau=2*Math.PI;
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
const pulse=(t:number,a:number,b:number)=>Math.sin(Math.PI*sat((t-a)/(b-a)))**2;
const land=2.18;
const pivotTime=1.14;

// The object keeps its own phase while light, weather and season may
// change around it. The arm is the same arm in every exposure.
export class CatchPose {
  private reach=new Quaternion();
  private view=new Quaternion();
  private tilt=0;
  background=0;
  readonly palm=new Vector3();
  private twist=new Vector3(1,0,0);
  private arc=0;
  private detached=false;
  private pivot=0;
  private pan=0;
  get sidestep(){return this.pan}
  private time=0;
  private age=0;
  private lift=0;
  private fast=false;
  private distance=0;
  private requested=false;
  get on(){return this.requested}
  get live(){return this.requested||this.time>0}
  get ready(){return this.requested&&this.time>=land+.29&&this.lift<=0&&this.pivot>=pivotTime}
  get handle(){return smooth(.684,1.591,this.time)}
  get approach(){return smooth(.918,land,this.age)}
  get shown(){return smooth(.84,1.014,this.time)*(1-smooth(.59,1,this.lift))}
  get settling(){return pulse(this.age,land,land+.409)}
  get focus(){return smooth(0,1.341,this.time)}
  get spin(){return smooth(0,pivotTime,this.pivot)}
  get travel(){return this.arc*this.spin}
  get turn(){return this.arc}
  get rise(){return this.age}

  private get rate(){return this.fast?mix(2.846,1.332,smooth(.13,1.1,Math.abs(this.pan))):1.288}
  future(t:number){return smooth(0,1.341,this.time+(this.requested?t:-t*this.rate))}
  get orbit(){return this.focus*this.pan}
  open(face:number,toward:number,pan=0){
    if(!this.live||this.detached){
      this.arc=wrap(toward-face+.048);
      this.pan=pan;
      // A second picture can start before the wrist is back down. Turn
      // from the new facing without resetting the hand or replaying a nod.
      this.pivot=0;
      this.detached=false;
      if(!this.live)this.age=this.lift=0;
    }
    this.fast=false;
    this.requested=true;
  }
  // Take the partial turn exactly once. The hand, shoulder and framing
  // finish their release while the ordinary walking controller steers.
  walkAway(){
    if(this.requested||!this.live)return 0;
    this.detached=true;
    const bearing=this.travel;
    this.arc=0;
    return bearing;
  }
  release(){
    this.requested=false;
    // Close the pose without rewinding the wrist or the little nod.
    // The full turn and lift share a plateau above 1.60 seconds.
    this.time=Math.min(this.time,1.642);
    this.pivot=Math.min(this.pivot,this.time);
  }
  reset(){
    this.requested=false;
    this.time=this.pivot=this.pan=this.arc=this.background=0;
    this.detached=false;
    this.age=this.lift=0;
    this.fast=false;
  }
  advance(dt:number,reduced:boolean,hurrying=false){
    if(reduced){
      this.pivot=this.time=this.age=this.requested?land+.591:0;
      this.lift=this.requested?0:1;
      return;
    }
    const step=Math.min(.083,Math.max(0,dt));
    this.age+=step;
    if(this.requested){
      this.time+=step;
      this.pivot+=step;
      this.lift=Math.max(0,this.lift-step*2.35);
    }else{
      this.fast||=hurrying;
      this.time=Math.max(0,this.time-step*this.rate);
      this.pivot=Math.max(0,this.pivot-step*this.rate);
      this.lift=Math.min(1,this.lift+step*(this.fast?4.672:2.08));
    }
  }

  // Each leg follows the arc one small step at a time. Between steps
  // counterturn the ankle to keep the embroidered shoe on the stone.
  heel(side:number){
    const arc=this.arc,m=Math.abs(arc);
    if(this.pivot>=pivotTime||m<.001||!this.pivot)return;
    const steps=2*Math.max(1,Math.ceil(m/1.68));
    const first=side*arc>0?0:1;
    const t=this.pivot/pivotTime,step=t*steps;
    let a=0,lift=0;
    for(let i=first;i<steps;i+=2){
      const f=sat(step-i);
      if(f<=0)break;
      const to=i>=steps-2?1:smooth(0,1,(i+1.49)/steps);
      a=mix(a,to,smooth(0,1,f));
      lift=Math.sin(f*Math.PI)**2;
    }
    const u=smooth(.03,.86,m);
    // The full yaw error would fold the long front of a shoe across
    // its partner. Release at the ball of the foot before that point.
    const swing=(a-this.spin)*arc*u*side;
    const free=swing<0?.176:.475;
    const diff=free*Math.tanh(swing/free)*side;
    const dz=.039*side*(Math.cos(diff)-1)-.132*side*Math.sin(diff);
    return {dz,lift:.052*u*lift,angle:diff};
  }

  glance(){
    const a=this.handle;
    return a*(.42+.188*(1-this.approach)-.46*smooth(2.81,3.713,this.age));
  }
  pitch(){
    return this.handle*(mix(-.172,.342,this.approach)+.047*this.settling-(.317+this.tilt)*smooth(2.86,3.736,this.age));
  }
  get smile(){return smooth(1.47,2.407,this.age)*this.handle}
  get eyeline(){return (1-.882*smooth(2.596,3.185,this.age))*this.handle}

  // The target is expressed in the sculptor's units. With the palm
  // turned up the little hollow just above the wrist supports the stem.
  arm(who:HumanAvatarRig,reduced:boolean){
    const a=this.handle;
    if(!a)return 0;
    const breath=reduced?0:Math.sin(2.127*this.age);
    const y=1.474+.075*pulse(this.age,1.349,2.181)-.031*this.settling
      +.021*breath+.042*smooth(2.784,3.513,this.age);
    const x=.619+.033*breath-.049*smooth(2.427,3.017,this.age);
    this.reach.setFromAxisAngle(this.twist,-.067+.043*breath-.064*this.settling).multiply(open);
    const scale=who.body.parent!.scale;
    const excess=who.grasp(1,x*scale.x,y*scale.y,.493*scale.z,0,a,0,this.reach);
    const bone=who.body.skeleton.bones[7];
    // Centre of the concave part of the actual skinned palm.
    bone.localToWorld(this.palm.set(-.0385,-.053,.014));
    who.group.worldToLocal(this.palm);
    return excess;
  }

  // An arc in the visitor's frame. Ease out horizontally before landing.
  // Never simulate a new particle origin when the season changes.
  flight(out:Vector3,reduced:boolean){
    const u=1-this.approach;
    const depart=smooth(0,1,this.lift);
    const flutter=reduced?0:Math.sin(this.age*13.77)*.043*u;
    out.copy(this.palm);
    out.x+=u*(.735+.247*Math.sin(u*tau))-.347*depart;
    out.y+=u*1.586+flutter+1.31*depart;
    out.z+=u*.38*Math.cos(4.713*u)+.972*depart;
    return Math.max(u,depart);
  }

  blocks(depth:number,side:number,hidden:boolean){
    if(this.focus<(hidden?.331:.546)||depth<=0||!this.distance)return false;
    const relative=depth/this.distance;
    return depth<this.distance*1.35+2.754 &&
      Math.abs(side-.079*relative)<.984*relative+.519+(hidden?.269:0);
  }

  // Descend on the same collision-tested orbit used for walking. Aerial
  // views through the paper never see the face. Keep the chosen pitch
  // intact so walking resumes at precisely the visitor's old angle.
  lowPitch(pitch:number,aim=this.focus){return pitch-Math.max(0,pitch-.192)*aim}
  private shelter=0;
  get wide(){return this.shelter>.35}
  cover(amount:number,dt:number,reduced:boolean){
    // Leave room for the furled parasol until the hand has lowered.
    const wet=amount>.28?1:0;
    this.shelter=reduced||this.time<.14?wet:
      this.shelter+Math.max(-2.41*dt,Math.min(3.02*dt,wet-this.shelter));
  }

  private priorNear=0;
  restoreLens(lens:PerspectiveCamera){
    if(!this.priorNear)return;
    lens.near=this.priorNear;
    this.priorNear=0;
    lens.updateProjectionMatrix();
  }
  // A fixed envelope, independent of breathing, cloth or tassel phase.
  // Offset the optical axis toward the umbrella without rotating the
  // subject. Only the vertical offset for controls is removed in print.
  compose(lens:PerspectiveCamera,who:HumanAvatarRig,rail:number){
    const a=this.focus;if(!a)return;
    const wet=smooth(0,1,this.shelter);
    const p=who.group.position,size=who.robeHeight,h=mix(2.277,2.704,wet)*size;
    const dx=lens.position.x-p.x,dz=lens.position.z-p.z,dy=lens.position.y-p.y-.5*h;
    const distance=this.distance=Math.hypot(dx,dy,dz);
    const close=1-smooth(2.42,6.42,distance);
    const dryHeight=Math.min(.73,.827-rail,1.23552*lens.aspect);
    const wetHeight=Math.min(.791,.856-rail,1.014*lens.aspect);
    const tall=mix(dryHeight,wetHeight,wet)*(1-close*(.056+.197*wet));
    const radius=.542*h/Math.max(.194,tall);
    const fov=360/Math.PI*Math.atan(radius/Math.max(1.1,distance));
    const current=this.view.copy(lens.quaternion);
    this.tilt=Math.max(-.271,Math.min(.479,Math.atan2(lens.position.y-p.y-who.standingEyes,Math.hypot(dx,dz))));
    this.background=a<.021?0:distance*mix(5.2,.982,smooth(.018,.888,a));
    lens.lookAt(p.x,p.y+.507*h,p.z);
    lens.quaternion.slerp(current,1-a);
    lens.fov=mix(lens.fov,fov,a);
    // Keep a foreground finial or the near edge of a doorway off the
    // plate. Reserve both the foremost rib and the stone underfoot.
    this.priorNear||=lens.near;
    const floor=(lens.position.y-p.y)*distance/(radius+Math.max(0,dy));
    const gap=Math.min(2.174,distance*.36,distance-2.283*size,floor*.746);
    lens.near=mix(this.priorNear,Math.max(this.priorNear,gap),a);
    lens.updateProjectionMatrix();
    lens.projectionMatrix.elements[8]=-a*wet*(.491+.088*close)*size/(radius*lens.aspect);
    lens.projectionMatrix.elements[9]=-a*Math.min(.258,rail*.865);
    lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert();
  }
}
