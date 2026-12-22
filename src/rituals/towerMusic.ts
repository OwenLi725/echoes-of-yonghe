import {faceZ,headRadius} from "../world/towerPlan";

const clamp=(a:number,min:number,max:number)=>Math.max(min,Math.min(max,a));
export type Stroke={x:number;y:number;rim:boolean};
export const contactDelay=.219;
export const headDelay=.044;
export const idleGap=.081;
export const travel=.641;
export const drumSeat=faceZ+.018;
export function targetStroke(x:number,y:number):Stroke|undefined {
  const r=Math.hypot(x,y);
  if(!Number.isFinite(r)||r>1.081*headRadius)return;
  const s=Math.min(1,headRadius*.926/Math.max(.0001,r));
  return {x:x*s,y:y*s,rim:r>headRadius*.664};
}

// The temple player may tap freely or continue an answering phrase with
// the head and the rim. Detect overlapping phrases without a rigid tempo.
export const drumCalls=[
  [false,true,true,false],
  [true,false,true,false,false],
  [false,false,true,false,true,true,false]
] as const;
export class DrumRound {
  step=0;
  turns=0;
  get call(){return drumCalls[this.turns%drumCalls.length]}
  answer(rim:boolean){
    const line=this.call;
    const played=[...line.slice(0,this.step),rim];
    const right=line[this.step]===rim;
    if(right){
      if(++this.step===line.length){
        this.step=0;
        this.turns++;
        return "complete";
      }
      return "continue";
    }
    this.step=0;
    for(let i=1;i<played.length;i++){
      if(played.slice(i).every((b,j)=>b===line[j])){
        this.step=played.length-i;
        break;
      }
    }
    return "retry";
  }
}
export class BellSwing {
  pull=0;
  gap=idleGap;
  tilt=0;
  private peak=0;
  private force=0;
  private fall=0;
  private time=9;
  get age(){return this.time-this.fall}
  draw(value:number){
    this.pull=clamp(value,0,1);
    if(this.pull>0)this.time=9;
  }
  strike(power:number,quiet=false){
    this.force=clamp(power,.15,1);
    this.peak=Math.max(this.gap,idleGap+this.force*travel*.906);
    this.pull=this.time=0;
    this.fall=quiet?0:contactDelay;
    return this.fall;
  }
  update(dt:number,quiet=false){
    const before=this.age;
    this.time+=dt;
    const t=this.age;
    this.tilt=0;
    if(quiet)this.gap=idleGap;
    else if(t<0){
      // A pendulum released from rest moves fastest at the strike point.
      this.gap=this.peak*(Math.cos(Math.PI*.5*this.time/this.fall));
    }else if(t<1.826){
      const wave=Math.sin(7.691*t);
      this.gap=idleGap*(1-Math.exp(-3.17*t))+this.peak*.398*Math.abs(wave)*Math.exp(-2.841*t);
      this.tilt=-Math.sin(9.621*t)*.038*this.force*Math.exp(-2.797*t);
    }else this.gap+=(idleGap+travel*this.pull-this.gap)*(-Math.expm1(-17.7*dt));
    return before<0&&t>=0;
  }
}
