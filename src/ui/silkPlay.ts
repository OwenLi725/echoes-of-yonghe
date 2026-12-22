import {type Event,type Pick,type Piece,arrange,course,example,pluck,record} from "../rituals/qinTune";
import {Performance,prepareSilk} from "../audio/qinAndBamboo";
import type {WillowVisit} from "../scene/atelier/willowVisit";

type Take={start:number;live:boolean;audio:boolean;notes:readonly Event[];next:number;visible:number;wide:boolean};
type State="listen"|"show"|"ready"|"answer"|"join"|"close"|"finish"|"solo";

// One clock steers both the fingers and the sound. Queue just far enough
// ahead to survive a slow frame, never send a burst of missed attacks.
export class SilkPlay{
  readonly call:Pick[]=[];
  readonly added:Pick[]=[];
  piece?:Piece;
  private room?:Performance;
  private take?:Take;
  private previous=0;
  private seen=0;
  private instant=0;
  private until=0;
  private active=-1;
  solo=false;
  harmonic=false;
  constructor(readonly view:WillowVisit,private output:(gesture:boolean)=>AudioNode|null){
    view.step=()=>this.frame();
  }
  prime(gesture:boolean){
    if(gesture||!this.room){
      const o=this.output(gesture);
      if(o&&!this.room){
        prepareSilk(o.context);this.room=new Performance(o);
      }
    }
  }
  get clock(){return this.room?.clock??performance.now()*.001}
  get sounding(){return this.take!==undefined}
  get elapsed(){return this.instant}
  get key(){return this.until>this.view.time?this.active:-1}
  get displayed(){return this.take?this.seen:this.call.length}
  get state():State{
    const piece=this.piece,t=this.instant;
    if(this.solo)return "solo";
    if(!piece)return "listen";
    if(!this.take)return "finish";
    return t<piece.call[3].time?"show":t<piece.answer?"ready":
      t<piece.join?"answer":t<piece.end?"join":"close";
  }
  private ring(n:Pick){
    this.view.sound(n);
    this.until=this.view.time+.293;
    this.active=n.index;
  }
  hit(index:number,u?:number,level=.558){
    if(!course(index))return;
    this.prime(true);
    const now=this.clock;
    const touch=pluck(index,0,u??(this.harmonic?.5:.754),this.harmonic,level);
    this.room?.sound(touch);
    this.ring(touch);
    if(this.solo)return;
    if(this.piece){
      // A free accompaniment belongs to the first performance only.
      // Listening again or saving cannot accumulate duplicate notes.
      if(this.take?.live&&this.added.length<192){
        const time=(this.take.audio?now:performance.now()*.001)-this.take.start;
        if(time<this.piece.end+.23)this.added.push({...touch,time});
      }
      return;
    }
    const t=performance.now()*.001;
    record(this.call,touch,t-this.previous);
    this.previous=t;
    if(this.call.length===4){
      this.piece=arrange(this.call,this.view.index);
      this.begin(true);
    }
  }
  private begin(live:boolean){
    const piece=this.piece!;
    const start=live?piece.call[3].time:-.081;
    const skip=live?4:0;
    this.seen=skip;
    this.instant=start;
    this.take={start:this.clock-start,live,audio:!!this.room,
      notes:live?piece.cue:[...piece.cue,...this.added].sort((a,b)=>a.time-b.time),
      next:skip,visible:skip,wide:false};
    this.frame();
  }
  play(){
    if(this.take){this.stop();return}
    if(!this.piece){
      if(this.call.length||this.solo){this.reset(false);return}
      this.call.push(...example(this.view.index));
      this.piece=arrange(this.call,this.view.index);
    }
    this.prime(true);
    this.begin(false);
  }
  switchScene(){
    this.stop();
    this.view.index=(this.view.index+1)%3;this.view.revision++;
    if(this.piece)this.piece=arrange(this.call,this.view.index);
  }
  frame(){
    const a=this.take,p=this.piece;if(!a||!p)return;
    const t=this.instant=(a.audio?this.clock:performance.now()*.001)-a.start;
    if(t>=p.length){this.complete();return}
    if(!a.wide&&t>p.answer-.945){
      a.wide=true;this.view.studying=false;
    }
    const list=a.notes;
    while(a.next<list.length&&list[a.next].time<t+.172){
      const n=list[a.next++];
      if(n.time>t-.083)this.room?.sound(n,this.clock+n.time-t);
    }
    while(a.visible<list.length&&list[a.visible].time<=t+.012){
      const n=list[a.visible++];
      if(a.visible<=4)this.seen=a.visible;
      if(n.voice==="qin"&&n.time>t-.157)this.ring(n);
    }
    this.view.follow(p,t);
  }
  private complete(){this.take=undefined;this.view.follow()}
  stop(){
    this.complete();
    this.room?.release();this.room=undefined;
    this.until=0;
  }
  reset(solo:boolean){
    this.stop();this.solo=solo;
    this.piece=undefined;this.call.length=0;this.added.length=0;
    this.seen=0;this.instant=0;
  }
  leave(){this.stop();this.view.step=undefined}
}
