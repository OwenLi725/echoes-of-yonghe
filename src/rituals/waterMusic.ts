import type {TimeOfDay,ZoneId} from "../types/sanctuary";

export const tones=["宫","商","角","徵","羽"] as const;
export const glazes=["月白","豆青","霁蓝","梅子青","胭脂"] as const;
export const marks=[.854,.593,.747,.481,.338] as const;
export const pitches=[587.33,659.26,739.99,880,987.77] as const;
export type Air={name:string; court:string; zone:ZoneId; light:TimeOfDay; x:number; z:number; beat:number; steps:number[][]};
export const airs:readonly Air[]=[
  {name:"过桥",court:"雍和正殿",zone:"main_hall_sutra",light:"noon",x:-7.26,z:-27.55,beat:.417,
    steps:[[0,1],[1,1],[2,2],[4,1],[3,1],[2,1.5],[1,1.5],[0,3]]},
  {name:"松间",court:"永佑殿",zone:"yongyou_hall",light:"dawn",x:-7.02,z:-66.36,beat:.396,
    steps:[[2,1.5],[3,.5],[4,2],[4,.75],[3,1.25],[2,2],[0,.5],[1,.5],[2,1],[1,3]]},
  {name:"风铃",court:"法轮殿",zone:"falun_hall",light:"dusk",x:9.11,z:-102.01,beat:.34,
    steps:[[4,1],[3,.7],[2,1.3],[1,1.5],[2,1],[3,.5],[1,1],[2,.75],[1,.5],[0,1.75],[3,3]]},
  {name:"归灯",court:"万福阁",zone:"wanfu_pavilion",light:"night",x:-6.54,z:-147.52,beat:.405,
    steps:[[0,1],[2,1],[3,1.75],[4,.75],[3,.5],[4,1],[3,1],[1,2],[0,.5],[1,.5],[2,1],[1,1],[0,3]]}
];
export type Stroke={note:number; at:number; force:number};
export function song(air:Air):Stroke[]{
  let t=0;
  return air.steps.map(([note,beats],i)=>{
    const at=t;t+=beats*air.beat;
    return {note,at,force:i===0||beats>1?.917:.692};
  });
}
export const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const curve=(t:number)=>t*t*(3-2*t);
export function pitchOf(index:number,depth:number){
  // The added mass is greatest close to the moving rim. The dry
  // frequencies are chosen for a pentatonic scale at the five marks.
  const mass=(h:number)=>1+.568*clamp(h)**2.14;
  return pitches[index]*Math.sqrt(mass(marks[index])/mass(depth));
}

type Lift={i:number; phase:"wait"|"come"|"catch"|"home"; progress:number; assist:boolean};
export type Sound=(index:number,depth:number,power:number,kind:"tap"|"drip"|"mark")=>void;
const rise=.394,fall=.439,linger=.176;
export class WaterMusic {
  clock=0;
  index=0;
  readonly filled=[0,0,0,0,0];
  readonly strikes=[-9,-9,-9,-9,-9];
  readonly voice=[0,0,0,0,0];
  lift?:Lift;
  last=-1;
  lastAt=-9;
  chime=-9;
  landed=-9;
  private drip=0;
  private through=false;
  constructor(readonly reduced=false,private sound:Sound=()=>{}){}
  get air(){return airs[this.index]}
  get active(){return this.lift?.i??-1}
  get distance(){
    const a=this.lift;
    return a?.phase==="home"||a?.phase==="come"?curve(clamp(a.progress)):a?.phase==="catch"?1:0;
  }
  get matched(){return this.filled.reduce((n,f,i)=>n+Number(f===marks[i]),0)}
  get tuned(){return this.matched===tones.length}
  private play(i:number,depth:number,power:number,kind:Parameters<Sound>[3]){
    this.strikes[i]=this.clock;this.voice[i]=power;
    this.sound(i,depth,power,kind);
  }
  tap(i:number,power=.85){
    if(!Number.isInteger(i)||i<0||i>=5)return;
    this.last=i;this.lastAt=this.clock;
    this.play(i,this.filled[i],power,"tap");
  }
  hold(i:number,assist=false){
    if(!Number.isInteger(i)||i<0||i>=5)return;
    this.tap(i);
    if(this.lift||this.filled[i]>=marks[i])return;
    this.lift={i,phase:"wait",progress:0,assist};
  }
  release(i:number,force=false){
    const a=this.lift;
    if(!a||i!==a.i||a.phase==="home"||a.assist&&!force)return;
    if(a.phase==="wait")this.lift=undefined;
    else{
      a.phase="home";
      // Retrace only the part already crossed. A short hold never
      // teleports a cup to the stream or awards uncollected water.
      if(this.reduced)this.lift=undefined;
    }
  }
  stop(){this.release(this.active,true)}
  tune(){
    if(this.lift)return;
    for(let i=0;i<5;i++)this.filled[i]=marks[i];
    this.chime=this.clock;
  }
  startOver(){
    this.lift=undefined;this.filled.fill(0);this.strikes.fill(-9);this.last=-1;this.lastAt=this.chime=this.landed=-9;
  }
  step(seconds:number){
    if(!Number.isFinite(seconds)||seconds<=0)return;
    this.clock+=seconds;
    const a=this.lift;
    if(!a)return;
    const i=a.i;
    let t=seconds;
    if(a.phase==="wait"){
      const need=(1-a.progress)*linger;
      if(t<need){a.progress+=t/linger;return}
      t-=need;a.phase="come";a.progress=0;
    }
    if(a.phase==="come"){
      const need=this.reduced?0:(1-a.progress)*rise;
      if(t<need){a.progress+=t/rise;return}
      t-=need;a.phase="catch";a.progress=1;this.landed=this.clock-t;
      this.through=false;
      this.drip=this.clock-t+.092;
    }
    if(a.phase==="catch"){
      const end=marks[i];
      const depth=this.filled[i]=Math.min(end,this.filled[i]+t*.526);
      if(depth===end){
        if(!this.through){
          this.play(i,depth,1,"mark");
          this.through=true;
          this.chime=this.clock;
        }
        // The narrow gold rim gives a brief pause at pitch. A cup
        // that is held too long returns on its own without spilling.
        if(this.clock-this.chime>.246)this.release(i,true);
      }else if(this.clock>=this.drip){
        this.drip=this.clock+.192+.035*Math.sin(depth*28);
        this.play(i,depth,.253,"drip");
      }
      return;
    }
    a.progress-=t/fall;
    if(a.progress<=0)this.lift=undefined;
  }
}

// A page exists only while the music dialog is open. It holds key
// times and pitches, never samples from the device or a shared room.
export class RainSong {
  readonly progress=airs.map(()=>0);
  readonly pages=airs.map(()=>[] as Stroke[]);
  private writing?:Stroke[];
  private started=0;
  attempted=-1;
  at=-9;
  won=-9;
  fresh=false;
  constructor(readonly score:WaterMusic,private now=()=>score.clock){}
  get motif(){return this.score.air.steps}
  get index(){return this.score.index}
  get done(){return this.progress[this.index]===this.motif.length}
  get found(){return this.progress.reduce((s,n,i)=>s+Number(n===airs[i].steps.length),0)}
  get next(){
    return !this.score.tuned||this.writing||this.fresh||this.done?-1:this.motif[this.progress[this.index]][0];
  }
  get recording(){return this.writing!==undefined}
  get custom(){return this.pages[this.index]}
  get notes(){return this.writing??this.custom}
  get seconds(){return this.writing?.length?Math.max(0,this.now()-this.started):0}
  get finished(){return this.recording&&(this.seconds>=24||this.notes.length>=96)}
  get playback(){return this.custom.length?this.custom:song(this.score.air)}
  write(){
    if(!this.score.tuned||this.score.lift||this.writing)return;
    this.writing=[];
    this.attempted=-1;
  }
  finish(){
    if(!this.writing)return;
    if(this.writing.length){
      this.pages[this.index]=this.writing;
      this.fresh=true;
    }
    this.writing=undefined;
  }
  press(i:number,power=.85,assist=false){
    if(!Number.isInteger(i)||i<0||i>4)return;
    const s=this.score;
    if(!s.tuned){s.hold(i,assist);return}
    const t=s.clock;
    if(this.writing){
      if(this.finished){this.finish();return}
      if(!this.writing.length)this.started=this.now();
      // Pressing a chord is welcome. Key repeat and a gliding pointer
      // should never schedule a burst of identical full-volume tones.
      const at=this.writing.length?Math.min(24,this.seconds):0;
      if(this.writing.slice(-5).some(n=>n.note===i&&at-n.at<.052))return;
      this.writing.push({at,note:i,force:power});
    }else if(!this.done&&!this.fresh){
      const onKey=i===this.next;
      this.attempted=onKey?-1:i;this.at=t;
      if(onKey){
        this.progress[this.index]++;
        if(this.done)this.won=t;
      }
    }
    s.tap(i,power);
    if(this.finished)this.finish();
  }
  page(){
    this.attempted=-1;this.at=this.won=-9;this.fresh=!!this.custom.length;
  }
}
