import {LENS_BLOCKERS,counterClearance} from "./cameraPaths";
import {paving} from "./footing";
import {behindPillar,lensLimit} from "./sightline";

const turn=(v:number)=>Math.atan2(Math.sin(v),Math.cos(v));
const ease=(t:number)=>t<0?0:t>1?1:t*t*(3-2*t);
const gaze=(arc:number)=>Math.max(-.663,Math.min(.663,arc));
type Greeting="greeting"|"bowing";
const eyeLevel=LENS_BLOCKERS.map(box=>box===counterClearance?
  [34,-16.575,2.203,.459,0,1.155] as const:box);

// A greeting can cross water or a low handrail. Use the actual eye-level
// segment, including the raised floor, open doors and temple columns.
export function withinSight(x:number,z:number,u:number,w:number){
  const y=paving(x,z)+1.474,v=paving(u,w)+1.474;
  const dx=u-x,dy=v-y,dz=w-z,d=Math.hypot(dx,dy,dz);
  if(d<.137)return true;
  if(behindPillar(x,y,z,u,v,w))return false;
  const clear=(x:number,y:number,z:number,dir:number)=>
    lensLimit(eyeLevel,d,x,y,z,dir*dx/d,dir*dy/d,dir*dz/d)>d-.291;
  return clear(x,y,z,1)&&clear(u,v,w,-1);
}

// A visitor finishes the last step, looks over, faces the person and
// only then joins both hands. Keep the original route through the pause.
export class Courtesy{
  readonly arc:number;
  readonly lead:number;
  readonly duration:number;
  readonly held:number;
  begin:number;
  yaw:number;
  glance=0;
  action:"still"|Greeting="still";
  progress=0;
  sweep=0;
  age=0;
  constructor(readonly home:number,bearing:number,distance:number,phase:number,readonly kind:Greeting="bowing",farewell=false){
    this.yaw=home;
    this.arc=turn(bearing-home);
    const a=Math.abs(this.arc);
    const tempo=.5+.5*Math.sin(phase*7.419+distance*.433);
    // A farewell follows eye contact during the conversation. A person
    // already facing the guest does not need to look for them all over again.
    this.lead=farewell?.047+.046*tempo:kind==="greeting"?.048:.126+.125*tempo+.013*Math.min(9,distance);
    this.duration=a<.025?0:farewell?.093+.331*a:.236+.294*a+.043*tempo;
    this.begin=farewell?this.lead+.118+Math.max(.052,.852*this.duration):
      kind==="greeting"?.062:this.lead+.157+.813*this.duration+.14*tempo;
    this.held=kind==="greeting"?1.553:1.415+.224*(.5+.5*Math.cos(phase*3.271));
  }
  get release(){return this.begin+this.held}
  get back(){return this.release+(this.kind==="greeting"?.487:.621)}
  get end(){return this.back+this.duration+.193}
  step(dt:number,quiet=false){
    const t=this.age+=dt,back=t>=this.back;
    const start=back?this.back:this.lead;
    const progress=this.progress=this.duration&&!quiet?
      Math.min(1,Math.max(0,(t-start)/this.duration)):+(t>=start);
    const angle=ease(progress)*this.arc;
    this.yaw=this.home+(back?this.arc-angle:angle);
    this.sweep=back?-this.arc:this.arc;
    this.glance=quiet?0:gaze(this.sweep*(1-ease(progress)))*ease((t-start+.129)/.198);
    this.action=t>=this.begin&&t<this.release?this.kind:"still";
    return t<this.end;
  }
}

// Never make a chorus of the people on one stretch of paving. Keep the
// order of naturally early and late responses, even at a low frame rate.
export function stagger(replies:Courtesy[]){
  replies.sort((a,b)=>a.begin-b.begin);
  let next=0;
  for(const plan of replies){
    plan.begin=Math.max(next,plan.begin);
    next=plan.begin+.172;
  }
}
