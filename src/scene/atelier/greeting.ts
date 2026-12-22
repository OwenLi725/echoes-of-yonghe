import {Euler,Quaternion,Vector3,type Bone} from "three";
import type {AvatarExpression,AvatarPublicLook} from "../../types/sanctuary";
import type {Role} from "./figure";
import {smooth} from "./carver";

const roll=new Vector3(0,0,1);
const collar=new Vector3(-.057,-.320,.018).normalize();
const sleeve=new Vector3(-.007,-.30,.049).normalize();
const mirror=(q:Quaternion)=>new Quaternion(q.x,-q.y,-q.z,q.w);

// A small lift of the elbow reads quite differently from a turn of the
// wrist. Keep them separate. Define both hands in chest space so a pair
// can raise their outside hands without crossing either person's cheek.
function manner(elbow:number,reach:number,bend:number,slant:number,
                sweep:number,pace:number,strokes:number,smile:number,tilt:number,nod:number){
  const upper=new Quaternion().setFromUnitVectors(collar,new Vector3(-reach,elbow,.192).normalize());
  const lower=new Quaternion().setFromUnitVectors(sleeve,new Vector3(-bend,.261,.143).normalize());
  const open=new Quaternion().setFromEuler(new Euler(-2.976,-1.547,0,"YXZ"));
  const palm=new Quaternion().setFromAxisAngle(roll,slant).multiply(open);
  const arms=[false,true].map(left=>{
    const arm=left?mirror(upper):upper;
    return {arm,inverse:arm.clone().invert(),forearm:left?mirror(lower):lower,palm:left?mirror(palm):palm};
  });
  return {arms,sweep,pace,strokes,smile,tilt,nod};
}
const greetings:Record<AvatarExpression,ReturnType<typeof manner>>={
  warmSmile:manner(-.116,.247,.089,.023,.331,7.77,1.52,1.633,.054,.047),
  serene:   manner(-.204,.198,.064,.023,.163,5.91, .86,1.069,-.041,.123),
  bright:   manner(-.004,.279,.087,.072,.296,9.82,2.18,1.942,.119,.034),
  aloof:    manner(-.174,.237,.108,.186,.121,5.48, .81,.748,-.068,.069),
  bold:     manner(-.061,.292,.039,-.055,.186,6.53,1.11,.913,.018,.103),
  crescent: manner(-.152,.218,.114,.184,.198,6.83,1.37,1.449,.081,.088),
  dimple:   manner(-.073,.268,.108,.173,.307,8.83,1.72,1.852,-.083,.062),
  intent:   manner(-.213,.194,.113,.139,.128,6.11,1.02,1.276,.03,.127),
};
const master=manner(-.241,.178,.085,-.067,.073,4.89,.71,.936,-.028,.168);
const novice=manner(.032,.26,.139,.235,.263,10.43,2.52,1.927,.138,.065);
const neighbour=manner(-.184,.221,.103,.071,.165,5.94,1.22,1.352,.073,.102);

export function greeting(look:AvatarPublicLook,role?:Role){
  if(role==="abbot_master")return master;
  if(role==="keeper"&&look.body==="petite")return novice;
  if(role==="neighbour")return neighbour;
  return greetings[look.expression]??greetings.warmSmile;
}

// Lead with the elbow. The wrist follows a fraction later and trails
// the last stroke as the palm comes to rest for a longer exposure.
// A still exposure uses the very same relaxed position of each hand.
export class Salutation{
  private readonly joint=new Quaternion();
  private readonly lower=new Quaternion();
  private swing=0;
  private wrist=0;
  chin=0;
  lean=0;
  lid=0;
  fingers=0;
  smile=0;
  sample(g:ReturnType<typeof greeting>,side:number,age:number,weight:number,still:boolean,seat=0){
    const t=age*(1+.064*Math.sin(seat));
    const wave=Math.max(0,t-.331)*g.pace;
    const finish=g.strokes*2*Math.PI;
    const arc=still?0:smooth(0,1.383,wave)*(1-smooth(finish*.611,finish+1.27,wave));
    const beat=wave+.522*Math.sin(seat)+.184*Math.cos(wave*1.257+seat);
    const hold=still?0:.029*Math.sin(t*2.39+seat)*smooth(1,2.2,t);
    this.swing=-side*(g.sweep*arc*Math.sin(beat)+hold);
    this.wrist=this.swing-side*g.sweep*.568*arc*Math.sin(beat-.359);
    this.fingers=arc*.43*Math.cos(beat-.646);
    const dip=still?0:smooth(.047,.398,t)*(1-smooth(.414,.956,t));
    const soft=still?0:smooth(.064,.411,t)*(1-smooth(.439,.82,t));
    this.chin=g.nod*weight*dip;
    this.lean=side*weight*(g.tilt*(.958+.21*dip)+hold*.552);
    this.lid=weight*(.032+g.nod*.45+soft*(.068+g.nod*.92));
    this.smile=g.smile+(still?0:.056*arc*Math.sin(beat*.52));
  }
  lift(b:Bone[],index:number,g:ReturnType<typeof greeting>,side:number,weight:number){
    const hand=g.arms[+(side>0)],joint=this.joint;
    b[index].quaternion.slerp(hand.arm,weight);
    joint.setFromAxisAngle(roll,this.swing).multiply(hand.forearm);
    this.lower.copy(joint).invert();
    joint.premultiply(hand.inverse);
    b[index+1].quaternion.slerp(joint,weight);
    joint.setFromAxisAngle(roll,this.wrist).multiply(hand.palm);
    b[index+2].quaternion.slerp(this.lower.multiply(joint),weight);
  }
}
