import {songs,type NoteIndex} from "./northernArts";

export type PhraseStep=(note:NoteIndex,index:number,length:number)=>void;
export type Rehearse=(index:number,done:boolean)=>void;
export const firstLine=(variation:number)=>songs[3*(variation%3)];
const pulse=[.576,.428,.878] as const;
const smooth=(x:number)=>x<0?0:x>1?1:x*x*(3-2*x);

// One clock raises the instrument, releases each breath and moves the ink
// over the notes. No separate playback timers survive a closed conversation.
export class BambooPhrase {
  private time=0;
  private next=0;
  private index=0;
  private steps=firstLine(0);
  private release=0;
  private length=0;
  private sounding=false;
  lift=0;
  get pitch(){return this.sounding&&this.index>0?this.steps[this.index-1]:0}
  get playing(){return this.sounding}
  get moving(){return this.sounding||this.lift>0}
  start(variation:number){
    this.steps=firstLine(variation);
    this.time=this.index=0;
    this.release=this.lift;
    this.length=.678*(1-this.lift);
    this.next=this.length+.09;
    this.sounding=true;
  }
  stop(){
    this.sounding=false;
    this.release=this.lift;
    this.time=0;
  }
  // Returns true exactly once, after the last note has fully released.
  step(dt:number,emit:PhraseStep){
    this.time+=Math.max(0,Math.min(.09,dt));
    if(!this.sounding){
      this.lift=this.release*(1-smooth(this.time/.414));
      return false;
    }
    this.lift=this.release+(1-this.release)*smooth(this.time/Math.max(.001,this.length));
    if(this.time<this.next)return false;
    if(this.index===this.steps.length){
      this.stop();
      return true;
    }
    const i=this.index++;
    this.next+=pulse[i];
    emit(this.steps[i],i,pulse[i]-.024);
    return false;
  }
}
