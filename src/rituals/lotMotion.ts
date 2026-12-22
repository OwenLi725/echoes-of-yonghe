import {createCylinderShakeState,applyCylinderShake} from "./tactileRituals";
const clamp=(a:number,lo=0,hi=1)=>Math.max(lo,Math.min(a,hi));
const ease=(v:number)=>{v=clamp(v);return v*v*(3-2*v)};
export const LOT_COUNT=12;
export const LOT_LENGTH=.824;
export const TABLE_TOP=.939;
export const LIP=.564;
export const WIDTH=.049;
export const LIP_RADIUS=.204;

export type Stick={x:number;y:number;z:number;angle:number;lean:number};
export function stickPose(i:number,shake:number,t:number,pick=0):Stick{
  // Nine outside, three inside. Their tips fan out above the rim.
  const row=i>=9;
  const angle=2*Math.PI*(row?(i-9)/3+.072:i/9);
  const r=row?.047:.109;
  const shift=.018*Math.sin(3.571*i)-.003;
  const lean=(row?.052:.116)+shift+.009*shake*Math.sin(i*2.61+t*24);
  const dx=Math.sin(angle),dz=Math.cos(angle);
  const jump=shake*(.016+.016*Math.cos(t*32+i*2.431));
  const h=.051+.023*Math.sin(i*6.93)+jump;
  if(pick<=0)return {x:r*dx,y:h,z:r*dz,angle,lean};
  // Draw straight up through the bundle. Only after the heel clears
  // every neighbouring tip can the slip turn towards the viewer.
  const up=ease(pick/.48),turn=ease((pick-.48)/.29);
  const d=r+(row?.028:.055)*up;
  const settle=ease((pick-.765)/.235);
  const twist=Math.atan2(dz*.213-dx*.977,dx*.213+dz*.977);
  return {x:dx*d*(1-turn)+.235*turn,
    y:h+(.958-h)*up-.672*settle,
    z:dz*d*(1-turn)+.466*turn,
    angle:angle+turn*twist,lean:lean*(1-turn)-.043*turn};
}

export type Rattle=(energy:number,pan:number)=>void;
// A new draw begins only once, even if a finger crosses the threshold
// during the same frame as a keyboard activation.
export class LotCasting {
  state=createCylinderShakeState();
  private residual=0;
  private age=0;
  private next=0;
  private autoAt=-1;
  private flyAt=-1;
  private lean=0;
  private speed=0;
  selected=-1;
  time=0;
  sway=0;
  bounce=0;
  rustle=0;
  pick=0;
  get idle(){return this.selected<0}
  get ready(){return this.pick>=1}

  drag(dx:number,dy:number,tick:Rattle){
    if(!this.idle||!Number.isFinite(dx)||!Number.isFinite(dy))return false;
    // Accumulate finite pointer travel before counting. This permits slow
    // swipes on screens that report one or two pixels per event.
    const travel=Math.hypot(dx,dy*.62);
    if(travel<=0)return false;
    this.residual+=Math.min(112,travel);
    this.speed=clamp(this.speed-.029*dx,-3.64,3.64);
    this.rustle=Math.min(1,this.rustle+.023*travel);
    while(this.residual>=10&&!this.state.stickEjected){
      this.residual-=10;
      applyCylinderShake(this.state,dx<0?-10:10,0);
      this.age=this.time;
      if(this.next<=this.time){
        tick(.34+.56*this.state.energy,clamp(dx/54,-.75,.75));
        this.next=this.time+.166;
      }
    }
    return this.state.stickEjected;
  }
  draw(index:number,quiet=false){
    if(!this.idle||index<0||index>=LOT_COUNT||!Number.isInteger(index))return false;
    this.selected=index;
    this.autoAt=this.time;
    this.flyAt=this.time+(quiet?0:this.state.stickEjected?.202:.851);
    this.next=this.time;
    if(quiet){this.pick=1;this.sway=this.bounce=this.rustle=0}
    return true;
  }
  step(dt:number,tick:Rattle,quiet=false){
    if(this.ready||!(dt>0)||!Number.isFinite(dt))return;
    const delta=Math.min(.084,dt);
    this.time+=delta;
    if(quiet){
      if(!this.idle)this.pick=1;
      this.lean=this.speed=this.sway=this.rustle=this.bounce=0;
      return;
    }
    if(this.idle){
      const n=Math.ceil(delta*144),h=delta/n;
      for(let j=0;j<n;j++){
        this.speed+=h*(-158*this.lean-13.2*this.speed);
        this.lean=clamp(this.lean+this.speed*h,-.209,.209);
      }
      this.sway=this.lean;
      this.rustle*=Math.exp(-5.34*delta);
      this.bounce=.028*this.rustle;
      if(this.time-this.age>1.842)this.state.energy=Math.max(0,this.state.energy-delta*.208);
      return;
    }
    const t=this.time-this.autoAt;
    const a=ease((this.flyAt-this.time)/.212);
    this.sway=a*(this.lean*Math.exp(-8*t)-.178*Math.sin(21.62*t)*ease(t/.11));
    this.rustle=a;
    this.bounce=a*(.094+Math.abs(this.sway)*.189)*ease(t/.155);
    if(this.time>=this.next&&a>.03){
      tick(a*.939,clamp(-3.227*this.sway,-.752,.752));this.next+=.162;
    }
    const amount=clamp((this.time-this.flyAt)/1.081);
    if(amount>.387&&this.pick<=.387)tick(.571,.21);
    this.pick=amount;
  }
}
