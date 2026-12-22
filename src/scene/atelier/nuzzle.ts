import {fitLeg} from "./foothold";
import {Matrix4,Quaternion,Vector3,type Bone,type Vector4} from "three";
import {mix,smooth} from "./carver";
import {flex} from "./fingers";
import type {CatId} from "../../types/sanctuary";
import type {TempleCatRig} from "./cat";
import type {HumanAvatarRig} from "./walker";

const offered=new Quaternion(-.5,-.5,.5,.5);
const up=new Vector3(0,1,0);
const pad=new Vector3(.0385,-.05,.014);
const startYaw=-.192,endYaw=-.711;
const reachZ=.235;
const grip=new Vector3(0,-.106,.016).sub(pad);

// The palm comes up under the chin. Contact is defined in the moving
// head frame. Turning the photograph therefore never pulls them apart.
export class Nuzzle {
  private phase=0;
  private reachX=.006;
  private clock=0;
  private tip=new Vector3();
  private point=new Vector3();
  private palm=new Quaternion();
  private angle=new Quaternion();
  private frame=new Matrix4();
  private x=new Vector3();
  private y=new Vector3();
  private z=new Vector3();
  private sway=0;
  private rock=0;
  private cat:CatId="suyou";
  private age=0;
  private cheek=1;
  private strokeAge=10;
  private pressure=0;
  private sideAtTouch=0;
  private rockAtTouch=0;
  private leftEar=0;
  private rightEar=0;
  private still=false;
  meet(id:CatId){this.cat=id}
  // A second touch can come from either ear and in the middle of a rub.
  // Keep the current head angle until the new movement takes its weight.
  reply(side=0){
    if(!this.ready||this.strokeAge<.32)return false;
    this.sideAtTouch=this.sway;
    this.rockAtTouch=this.rock;
    this.cheek=side||-this.cheek;
    this.strokeAge=0;
    this.age=0;
    return true;
  }
  get pleasure(){
    return this.touch*(this.still?.91:
      .029+.783*(1-smooth(1.53,2.226,this.age))+.046*(1+Math.sin(2.214*this.clock)));
  }
  get active(){return this.phase>0}
  get turn(){return smooth(0,.66,this.phase)}
  get lean(){return smooth(.42,1.08,this.phase)}
  get touch(){return smooth(.895,1.174,this.phase)}
  get hold(){return smooth(.193,.743,this.phase)}
  get ready(){return this.phase>=1.17}
  get smile(){return this.lean}
  get dip(){return .012+.039*smooth(.036,.281,this.phase)*(1-smooth(.401,.674,this.phase))}
  get weight(){
    const t=this.phase;
    return -.037*smooth(0,.134,t)+.079*smooth(.169,.422,t)-.042*smooth(.486,.708,t);
  }
  // Start and finish on two fixed marks on the floor. Swing one shoe
  // at a time, keeping the other on its mark even as the pelvis turns.
  placeFeet(b:Bone[],scale:Vector3,cloth:Vector4[]){
    const t=this.phase,a=this.turn,yaw=mix(startYaw,endYaw,a);
    const hip=b[0],inverse=this.angle.copy(hip.quaternion).invert();
    for(let i=0;i<2;i++){
      const side=i?1:-1,k=i?11:14;
      const clock=i?t:t-.367;
      const lift=smooth(.027,.172,clock)*(1-smooth(.173,.346,clock));
      const f=smooth(.073,.293,clock);
      const x=.159*side*scale.x,z=.039*side*scale.z;
      const ankle=this.tip.set(x,0,z).applyAxisAngle(up,startYaw);
      const end=this.point.set(x,0,z).applyAxisAngle(up,endYaw);
      ankle.lerp(end,f);
      ankle.x+=(f-a)*this.reachX+lift*lift*side*.029;
      ankle.z+=(f-a)*reachZ;
      ankle.applyAxisAngle(up,-yaw).divide(scale);
      ankle.y=.1002+lift*(i?.075:.057);
      ankle.sub(hip.position).applyQuaternion(inverse).sub(b[k].position);
      const q=this.palm.setFromAxisAngle(up,(f-a)*(endYaw-startYaw)+side*.069).premultiply(inverse);
      fitLeg(b[k],b[k+1],b[k+2],cloth[i],ankle,q);
    }
  }
  clear(){
    this.phase=this.clock=this.sway=this.rock=this.age=this.leftEar=this.rightEar=this.pressure=0;
    this.strokeAge=10;this.cheek=1;
  }
  advance(active:boolean,dt:number,reduced:boolean){
    if(reduced)this.phase=active?1.31:0;
    else this.phase=active?Math.min(1.31,this.phase+dt):Math.max(0,this.phase-dt*1.136);
    this.still=reduced;
    if(!this.phase){this.clear();return}
    this.strokeAge+=dt;
    if(reduced){this.sway=this.rock=this.leftEar=this.rightEar=this.pressure=0;return}
    this.clock+=dt;
    this.age=this.ready?this.age+dt:0;
    const t=this.clock,b=this.touch;
    // Calico leans her cheek into the palm. Ginger lifts his nose twice.
    // The black cat takes a breath, then tilts its ear more slowly.
    const ginger=this.cat==="yinxing",ink=this.cat==="xuanmo";
    const quiet=smooth(1.334,2.771,this.age);
    const lively=1-.698*quiet;
    const yaw=ink?2.206:ginger?3.53:3.018,rate=ink?3.887:ginger?5.8:4.622;
    const swing=b*lively*Math.sin(t*yaw+(ink?.571:0));
    const pitch=b*lively*Math.sin(t*rate);
    const u=this.strokeAge/(ink?1.638:ginger?.943:1.291);
    const start=smooth(0,.241,u),end=smooth(.618,1,u);
    const rub=this.cheek*(ginger?.706:ink?.882:.99);
    this.sway=mix(mix(this.sideAtTouch,rub,start),swing,end);
    this.rock=mix(mix(this.rockAtTouch,ginger?-Math.cos(3.18*Math.PI*u):.958,start),pitch,end);
    const press=start*(1-end);
    this.pressure=mix(this.pressure,press,-Math.expm1(-14*dt));
    const twitch=press*(.41+.58*Math.sin(Math.PI*(ginger?4.1:ink?2.24:3.58)*u));
    const twitchRate=-Math.expm1(-23*dt);
    this.leftEar=mix(this.leftEar,twitch*(this.cheek>0?.363:.167),twitchRate);
    this.rightEar=mix(this.rightEar,twitch*(this.cheek<0?.363:.167),twitchRate);
  }
  // Turn as one small group, including the stool and the paws.
  position(actor:TempleCatRig|HumanAvatarRig,cat:boolean,angle:number){
    const g=actor.group,a=this.turn;
    if("robeHeight" in actor)this.reachX=.006-.057*smooth(.979,.907,actor.robeHeight);
    g.position.x=cat?-.547:.519+this.reachX*a;
    g.position.z=cat?.094:reachZ*a;
    g.position.applyAxisAngle(up,angle);
    g.rotation.y=angle+(cat?1.187:mix(startYaw,endYaw,a));
  }
  stroke(person:HumanAvatarRig,cat:TempleCatRig){
    const a=this.turn,b=this.touch,l=this.lean;
    const face=cat.body.skeleton.bones[1];
    const head=person.body.skeleton.bones;
    const level=person.robeHeight-1;
    face.rotation.set(
      mix(face.rotation.x,-.036-.216*l-.087*b-.045*this.rock-.365*level,a),
      mix(face.rotation.y,.078+.069*l+.118*this.sway,a),
      mix(face.rotation.z,-.047+.124*this.sway,a));
    const ears=cat.body.skeleton.bones;
    ears[15].rotation.x+=this.leftEar*b;
    ears[16].rotation.x+=this.rightEar*b;
    ears[2].rotation.z+=b*.097*this.pressure;
    head[3].rotation.z-=b*.027*this.sway;
    head[1].rotation.x+=.023*a+.009*b;
    head[3].rotation.x+=.024*l;
    if(!this.hold)return 0;
    const scale=person.body.parent!.scale;
    // In the head's rest frame the smooth chin and the two small
    // whisker pads meet a common tangent just below the mouth.
    const tilt=0.65+.012*this.rock;
    const c=Math.cos(tilt),s=Math.sin(tilt);
    const jaw=.478*c-.28*s-Math.hypot(.191*c,.182*s);
    const cheek=.42*c-.439*s-Math.hypot(.046*c,.039*s);
    const z=0.406+.003*this.rock,y=(Math.min(jaw,cheek)+s*z-0.00155)/c;
    const point=this.tip.set(-0.01+.011*this.sway,y-.38,z-.202);
    face.localToWorld(point);
    person.group.worldToLocal(point);
    face.getWorldQuaternion(this.angle);
    person.group.getWorldQuaternion(this.palm).invert();
    this.angle.premultiply(this.palm);
    // Transform the surface normal and the finger direction separately.
    // Avatar height and sleeve width are independent.
    this.x.set(0,c,-s).applyQuaternion(this.angle).multiply(scale).normalize();
    const u=Math.cos(0.85);
    this.y.set(Math.sin(0.85),u*s,u*c).applyQuaternion(this.angle).divide(scale).normalize();
    this.z.crossVectors(this.x,this.y).normalize();
    this.palm.setFromRotationMatrix(this.frame.makeBasis(this.x,this.y,this.z));
    // Open the palm before tipping the wrist to meet the whisker pads.
    this.palm.slerp(offered,1-smooth(.659,1.057,this.phase));
    this.point.copy(grip).applyQuaternion(this.palm).multiply(scale).add(point);
    const gap=1-smooth(.626,1.122,this.phase);
    const reach=this.point;
    reach.x=mix(reach.x,-.309*scale.x,gap);
    reach.y=mix(reach.y,1.237*scale.y,gap);
    reach.z=mix(reach.z,.354*scale.z,gap);
    flex(head,-1,0,0,this.hold*(.835+.144*this.rock),this.sway);
    const missed=person.grasp(-1,reach.x,reach.y,reach.z,0,this.hold,0,this.palm);
    return Math.max(0,missed);
  }
}
