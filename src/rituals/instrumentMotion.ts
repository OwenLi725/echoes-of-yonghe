import {smooth} from "../scene/atelier/carver";

export type Instrument="woodfish"|"bowl";

// The wooden fish has a padded ball over the crown. The felt tip for the
// bowl moves inward against the rim. Contact is computed in the plane of
// each pivot and stays independent of frame rate and of the camera angle.
class Percussion {
  readonly length:number;
  readonly contact:number;
  readonly home:number;
  private progress=1;
  private previous:number;
  angle:number;
  get pulse(){return 1-smooth(.031,.538,this.progress)}
  constructor(readonly origin:[number,number],readonly target:[number,number],readonly rest:number,
      readonly radius:number,readonly upright:boolean){
    const dx=target[0]-origin[0],dy=target[1]-origin[1];
    this.length=Math.hypot(dx,dy);
    this.contact=Math.atan2(dy,dx)-(upright?Math.PI*.5:0);
    this.previous=this.angle=this.home=this.contact+rest;
  }
  hit(){
    this.previous=this.angle;
    this.progress=0;
  }
  update(dt:number,reduce:boolean){
    this.progress=Math.min(1,this.progress+Math.max(0,dt));
    const age=this.progress;
    if(reduce||age>=.54){this.angle=this.home;return}
    if(age<.031){
      this.angle=this.previous+(this.contact-this.previous)*smooth(0,.031,age);
      return;
    }
    const t=age-.031;
    const spring=1-Math.exp(-14.9*t)*(Math.cos(31*t)-.94*Math.sin(31*t));
    this.angle=this.contact+this.rest*spring;
  }
}

export class FishStrike extends Percussion{
  constructor(){super([-1.044,1.077],[-.407,1.259],.214,.084,false)}
}
export class BowlStrike extends Percussion{
  constructor(){super([1.042,.574],[.967,.98],-.254,.064,true)}
}
