import type {AvatarAction} from "../../types/sanctuary";
import {mix,smooth} from "./carver";

const quiet=(a:AvatarAction)=>a==="still"||a==="walking";
const palms=(a:AvatarAction)=>a==="offering"||a==="bowing"||a==="chanting";
function depth(a:AvatarAction){
  return a==="bowing"?.88:a==="offering"?.41:a==="petting"?.96:a==="lighting"?.45:0;
}

// A greeting lifts the wrist before a bow starts. Come upright with the
// palms together, then lower the hands. A reversal follows the same arc.
export class GestureMotion{
  private u=0;
  private inclination=0;
  private from=0;
  private voice=0;
  hum=0;
  action:AvatarAction="still";
  age=0;
  hands=0;
  lean=0;
  advance(want:AvatarAction,dt:number,reduced:boolean,portrait?:number){
    const same=want===this.action;
    if(reduced||portrait!==undefined){
      if(!same)this.age=0;
      this.action=want;
      this.age+=dt;
      this.u=quiet(want)?0:1;
      this.hands=portrait??this.u;
      this.inclination=this.from=depth(want);
      this.hum=this.voice=+(want==="chanting");
      this.lean=this.hands*this.inclination;
      return;
    }
    const joined=palms(want)&&palms(this.action);
    if(!quiet(want)&&(same||!this.u||joined)){
      if(!same){
        this.age=0;
        this.from=joined?this.inclination:depth(want);
      }
      this.action=want;
      const duration=palms(want)?.693:want==="greeting"?.552:.435;
      this.inclination=mix(this.from,depth(want),smooth(0,.477,this.age+dt));
      this.u=Math.min(1,this.u+dt/duration);
    }else{
      // Do not change the path of a hand at full extension. Let it come
      // back to the side before taking up another, unrelated gesture.
      this.u=Math.max(0,this.u-dt/(palms(this.action)?.637:this.action==="greeting"?.492:.422));
      if(!this.u)this.action="still";
    }
    this.age+=dt;
    // Continue the rhythm for the first moments of a new bow. Cutting
    // the nod at a crest can move the face by a visible distance at once.
    this.voice=Math.max(0,Math.min(1,this.voice+(want==="chanting"?dt:-dt)/.296));
    this.hum=smooth(0,1,this.voice);
    const folded=palms(this.action);
    this.hands=smooth(0,folded?.741:1,this.u);
    this.lean=this.inclination*smooth(folded?.235:0,1,this.u);
  }
}
