import {mix,sat,smooth,type P} from "../scene/atelier/carver";
import {
  createIncenseCeremony,advanceIncenseTake,advanceIncenseIgnite,advanceIncenseWave,
  advanceIncenseBow,type IncenseStep
} from "./tactileRituals";

// The grip is the origin of the bundle. The head traverses a sphere of
// radius 60.1cm around it. All lengths are in the local frame of the altar.
export const stickLength=.601;
export const burnerZ=1.478;
export const lamp:P=[.456,1.17,1.409];
export const ledge:P=[-.094,.774,1.765];
export const tipAtRest:P=[0,1.025,burnerZ];
const distance=(a:P,b:P)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const lerp=(a:P,b:P,t:number):P=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const vertical:P=[0,1,0];
function direction(a:P,b:P):P{
  const d=distance(a,b);
  return [(b[0]-a[0])/d,(b[1]-a[1])/d,(b[2]-a[2])/d];
}
const turn=(a:P,b:P,t:number)=>direction([0,0,0],lerp(a,b,t));

export type OfferingStep = IncenseStep;
const durations=[.961,1.234,1.389,1.146,1.146,1.189,1.071,.991];
// A held finger or a repeating key cannot pass through two steps. The last
// bow, planting and release of the hands form one uninterrupted movement.
export class Offering {
  ritual=createIncenseCeremony();
  tick=0;
  stop=0;
  paused=false;
  get step(){return this.ritual.step}
  get moving(){return this.tick<this.stop}
  get done(){return this.tick===durations.length}
  get order(){return this.stop===8?6:this.stop}
  start(){
    if(this.paused||this.moving||this.done)return false;
    this.stop=this.tick===5?8:this.tick+1;
    return true;
  }
  update(delta:number,quiet=false){
    if(!this.moving||this.paused)return false;
    let remain=quiet?10:Math.max(0,delta);
    while(remain>0&&this.moving){
      const i=Math.floor(this.tick);
      const t=Math.min(1,this.tick-i+remain/durations[i]);
      remain-=durations[i]*(i+t-this.tick);
      this.tick=i+t;
      if(this.tick<i+1)break;
    }
    if(this.moving)return false;
    const state=this.ritual;
    if(this.tick===1)this.ritual=advanceIncenseTake(state);
    if(this.tick===2)this.ritual=advanceIncenseIgnite(state,1);
    if(this.tick===3)this.ritual=advanceIncenseWave(state,1);
    if(this.tick>=4)this.ritual=advanceIncenseBow(state).next;
    return this.done;
  }
  clear(){
    this.tick=this.stop=0;
    this.paused=false;
    this.ritual=createIncenseCeremony();
  }
}

export function incensePose(tick:number,height=1){
  const t=Math.max(0,Math.min(8,tick));
  const tBow=t>=3&&t<6?Math.sin((t-Math.floor(t))*Math.PI)**2:0;
  const approach=smooth(.05,.366,t);
  const lift=smooth(.326,.971,t);
  const fires=smooth(1,1.823,t)*(1-smooth(2,2.351,t));
  const rise=smooth(2.311,2.961,t);
  const wave=smooth(2.213,2.416,t)*(1-smooth(2.776,2.951,t));
  const reach=smooth(6.296,6.918,t)*(1-smooth(7.017,7.471,t));
  const plant=smooth(6.135,6.976,t);
  const unclasp=smooth(7,7.246,t);
  const back=smooth(7.217,7.722,t);
  const take=approach*(1-smooth(.358,.879,t));
  const post=unclasp*(1-back);
  const lean=(.236+.52*(height-1))*take+.206*tBow+.176*reach+.056*fires;
  const z=2.196-.045*reach-.012*take;
  const sway=wave*Math.sin((t-2.302)*16.48);
  const grip:P=[-.011+.071*sway,1.085*height+rise*.038-.069*tBow+.028*wave,1.786-.145*tBow];
  const kindling:P=[.057,1.09+(height-1)*.709,1.857];
  const toFlame=direction(kindling,lamp);
  // Let the final few millimetres come from the arm. Every height meets
  // exactly the same flame and reaches the surface of the ash.
  const joint:P=[lamp[0]-stickLength*toFlame[0],lamp[1]-stickLength*toFlame[1],lamp[2]-stickLength*toFlame[2]];
  const crossing=lerp(ledge,grip,lift);
  crossing[1]+=.086*Math.sin(lift*Math.PI);
  const centre=lerp(crossing,joint,fires);
  const hand=lerp(centre,tipAtRest,plant);
  hand[2]+=.079*plant*(1-smooth(6.971,7.428,t));
  hand[1]+=.076*Math.sin(plant*Math.PI);
  const load=turn([1,0,0],[sway*.38,.939,-.347-.382*tBow-.547*smooth(6,6.34,t)],smooth(.32,.873,t));
  const axis=turn(turn(load,toFlame,fires),vertical,smooth(6.931,7.437,t));
  const end:P=[hand[0]+stickLength*axis[0],hand[1]+stickLength*axis[1],hand[2]+stickLength*axis[2]];
  const fingers=lerp([0,1.097*height,1.808],hand,approach*(1-back));
  fingers[2]+=.131*post;
  return {hand,axis,end,fingers,z,lean,arms:approach*(1-smooth(7.554,7.971,t)),
    separation:.061+.016*take+.099*post,
    eyesClosed:t>=2.854&&t<6.214||t>7.66,
    warmth:smooth(1.743,1.997,t),
    flame:smooth(1.781,1.981,t)*(1-smooth(2.426,2.766,t)),
    smoke:smooth(2.353,2.809,t),wave:sway,bow:tBow,unclasp,plant,
    attention:.76*(1-lift)+fires*.9+tBow*.21+reach*.652};
}
