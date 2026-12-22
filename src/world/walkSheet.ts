import type {ZoneId} from "../types/sanctuary";
import {resolveZoneAt} from "./worldLayout";
import {NORTH_ENTRY} from "./northPlan";

type Step={x:number;z:number;cut:boolean};
type Ink=ReadonlyArray<Step>;
export type WalkSheet={
  person:Ink;cat:Ink;
  places:readonly ZoneId[];
  metres:number;steps:number;waits:number;
};

// Only garden coordinates for this walk. No storage, network identifiers,
// profile names, other people, captions or wishes belong to the sketch.
class Brush{
  private points:Step[]=[];
  private x=NaN;
  private z=NaN;

  draw(x:number,z:number,cut:boolean){
    const d=Math.hypot(x-this.x,z-this.z),list=this.points;
    const jump=cut||!(d<=1.04);
    this.x=x;this.z=z;
    const last=list.at(-1);
    // A teleported person must never leave a straight ink line through
    // a building, even if the destination was only a few steps away.
    if(!last||jump||Math.hypot(last.x-x,last.z-z)>=.328||(last.z<NORTH_ENTRY)!==(z<NORTH_ENTRY)){
      if(list.length===4096){
        // Keep the pen lifts and changes of page when thinning old marks.
        // Even repeated map jumps have a hard memory ceiling.
        this.points=list.filter((v,i)=>i%2===0||v.cut||list[i+1]?.cut||i===list.length-1||
          (v.z<NORTH_ENTRY)!==(list[i-1].z<NORTH_ENTRY)).slice(-3072);
        this.points[0]={...this.points[0],cut:true};
      }
      this.points.push({x,z,cut:jump});
    }
    return jump?0:d;
  }

  copy(){
    const out=this.points.slice();
    const last=out.at(-1);
    if(last&&(last.x!==this.x||last.z!==this.z))out.push({x:this.x,z:this.z,cut:false});
    return out;
  }
}

export class WalkBook{
  private person=new Brush();
  private cat=new Brush();
  private places=new Set<ZoneId>();
  private metres=0;
  private steps=0;
  private waiting=false;
  private waits=0;
  private cut=true;

  relocate(){this.cut=true}
  contact(){this.steps++}
  add(x:number,z:number,cx:number,cz:number,door:boolean){
    this.metres+=this.person.draw(x,z,this.cut);
    this.cat.draw(cx,cz,this.cut);
    this.places.add(resolveZoneAt(x,z));
    if(door&&!this.waiting)this.waits++;
    this.waiting=door;
    this.cut=false;
  }
  snapshot():WalkSheet{
    return {person:this.person.copy(),cat:this.cat.copy(),places:[...this.places],
      metres:this.metres,steps:this.steps,waits:this.waits};
  }
}

// The two painted plans do not share the same scale. End the stroke at
// the common threshold and start its continuation on the next leaf.
export function sketchPages(steps:Ink){
  const front:Step[]=[],back:Step[]=[];
  let last:Step|undefined;
  for(const p of steps){
    const leaf=p.z<NORTH_ENTRY?back:front;
    if(last&&!p.cut&&(last.z<NORTH_ENTRY)!==(p.z<NORTH_ENTRY)){
      const x=last.x+(p.x-last.x)*(NORTH_ENTRY-last.z)/(p.z-last.z);
      (leaf===front?back:front).push({x,z:NORTH_ENTRY,cut:false});
      leaf.push({x,z:NORTH_ENTRY,cut:true});
    }
    leaf.push(p);
    last=p;
  }
  return [front,back] as const;
}
