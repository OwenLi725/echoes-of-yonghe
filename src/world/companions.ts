import {offering,promenades,rainVisits,scent,shelterStory,type Crossing,type Promenade,type Stroll,type Exchange} from "../data/promenades";
import type {WorldPoint} from "./navGrid";
import type {ResidentWalk,VisitStop} from "./procession";

const ease=(x:number)=>x<0?0:x>1?1:x*x*(3-2*x);
const gap=(a:WorldPoint,b:WorldPoint)=>Math.hypot(a.x-b.x,a.z-b.z);
const wrap=(v:number)=>Math.atan2(Math.sin(v),Math.cos(v));
export type Passage="ready"|"approach"|"listening"|"homeward";
type Roles=readonly [ResidentWalk,ResidentWalk];

// Both characters remain on their own feet. This scheduler chooses the next
// place and the intervals of conversation. Navigation, giving way and stride
// phase still belong to the ordinary resident walk.
export class Companions{
  passage:Passage="ready";
  index=0;
  clock=0;
  private cooldown=0;
  private shelter?:Crossing;
  get sharingRain(){return !!this.shelter}
  get playbill(){return this.shelter?shelterStory(this.story):this.story}
  get cueTime(){
    if(!this.sharingRain||this.passage!=="listening")return -1;
    if(this.justFinished)return this.current.pause;
    if(this.silentStart)return this.heard===2?9.241:(this.line?.[0]??0)+.534;
    return this.clock;
  }
  private nearby=0;
  private stops?:VisitStop[];
  private heard=0;
  line:Exchange|undefined;
  private wait=0;
  private watched=false;
  private paused=false;
  private stoppedSeconds=0;
  private hasDelivered=false;
  performanceTime(t:number){return t-this.stoppedSeconds}
  get giving(){
    if(this.sharingRain||this.story.key!=="magnolia")return -1;
    if(this.passage==="homeward")return 20;
    if(this.passage!=="listening"||this.hasNext)return -1;
    return this.silentStart?(this.heard===0?1.848:4.73):this.clock;
  }
  get blossom(){
    if(this.story.key!=="magnolia")return false;
    if(this.playing&&this.index>0)return this.giving>=offering.release;
    return this.hasDelivered;
  }
  rememberBloom(){this.hasDelivered=true}
  get posing(){
    if(this.complete)return true;
    return this.watched&&!this.hasNext&&this.passage==="listening"&&this.clock>=this.current.pause-.735;
  }
  poseForPhoto(person:ResidentWalk,dt:number){
    if(this.paused)return;
    const [x,z]=this.current.observer;
    const heading=Math.atan2(x-person.x,z-person.z);
    const side=person===this.actors[0]?0:1;
    // Keep a trace of the conversation in the shoulders.
    const target=heading+.286*wrap(this.current.couple[side][2]-heading);
    const f=this.silentStart?1:-Math.expm1(-4.127*dt);
    person.yaw+=wrap(target-person.yaw)*f;
    person.gaze+=(wrap(heading-target)*.696-person.gaze)*f;
    person.speed=0;person.action="still";
  }
  private justFinished=false;
  private silentStart?:Array<[number,number,number]>;
  get playing(){return this.passage==="listening"||this.passage==="approach"}
  get observer(){return this.watched}
  get still(){return this.paused}
  get resting(){return !!this.silentStart||this.still||this.justFinished&&this.playing}
  get current(){return this.shelter??this.story.stages[this.index]}
  get complete(){return this.justFinished}
  get hasNext(){return !this.sharingRain&&this.index<this.story.stages.length-1}
  get active(){return this.passage!=="ready"}
  constructor(readonly story:Promenade,readonly actors:Roles){}
  contains(person:ResidentWalk){return this.actors[0]===person||this.actors[1]===person}
  words(person:ResidentWalk){
    return this.line&&this.actors[this.line[1]]===person?this.line[2]:"";
  }

  private mark(i:number,returning=false){
    this.index=i;
    this.passage=returning?"homeward":"approach";
    this.wait=this.heard=this.clock=0;
    this.line=undefined;
    const {couple,pace}=this.current;
    this.stops=couple.map(([x,z,face])=>({x,z,sheltered:this.sharingRain,face:returning?face+Math.PI:face,pace:returning?1.581:pace??1.73}));
    const [a,b]=this.actors;
    if(!returning&&this.current.together){
      const d0=gap(a,this.stops[0]),d1=gap(b,this.stops[1]);
      const d=Math.max(d0,d1,.01);
      this.stops[0].pace*=Math.max(.68,d0/d);
      this.stops[1].pace*=Math.max(.68,d1/d);
    }
    const linked=this.current.armInArm;
    a.visit(this.stops[0],linked?b:undefined);
    b.visit(this.stops[1],linked?a:undefined);
  }
  start(join=false,staticPages=false,fromBook=false,underRoof=false){
    this.shelter=underRoof?rainVisits[this.story.key]:undefined;
    if(staticPages)this.silentStart=this.actors.map(a=>[a.x,a.z,a.yaw]);
    this.nearby=0;
    this.watched=join;
    this.paused=false;
    this.justFinished=false;
    // Joining an encounter in progress must make its whole story
    // available, even if the pair has already reached the other bank.
    if(!this.playing||staticPages||join||underRoof)this.mark(0);
    if(staticPages)this.pose();
    else if(join&&fromBook)this.actors.forEach((actor,i)=>actor.stand(...this.current.couple[i]));
  }
  private pose(){
    this.actors.forEach((actor,i)=>actor.stand(...this.current.couple[i]));
    this.passage="listening";
    this.line=(this.current.lines??this.current.enRoute)?.[0];
  }
  advancePage(){
    if(!this.silentStart||this.justFinished)return;
    const lines=this.current.lines;
    if(lines&&this.heard<lines.length-1){
      this.line=lines[++this.heard];
      if(this.sharingRain&&this.story.key==="magnolia"&&this.heard===2)this.actors[1].stand(...scent);
    }
    else if(this.hasNext){
      // Read the travelling lines on the same illustrated page. At a
      // threshold, the moving figures would otherwise stand in the door.
      const next=this.story.stages.slice(this.index+1);
      const idx=next.findIndex(stage=>stage.lines?.length);
      const moving=next.slice(0,idx+1).flatMap(stage=>stage.enRoute??[]);
      const n=this.heard-(lines?.length??0)+1;
      if(n<moving.length){
        this.line=moving[n];
        this.heard++;
        return;
      }
      this.mark(idx<0?this.story.stages.length-1:this.index+1+idx);
      this.pose();
    }else{
      this.line=undefined;this.justFinished=true;
      if(!this.sharingRain&&this.story.key==="magnolia")this.hasDelivered=true;
    }
  }
  leave(){
    this.watched=false;this.paused=false;
    if(this.silentStart){
      this.actors.forEach((actor,i)=>{
        actor.stand(...this.silentStart![i]);
        actor.visit();
      });
      this.silentStart=undefined;
      this.shelter=undefined;
      this.passage="ready";this.cooldown=102;this.line=undefined;this.stops=undefined;
    }else if(this.justFinished&&this.playing)this.returnHome();
  }
  pause(on:boolean){this.paused=this.watched&&on}
  get parting(){return this.passage==="homeward"&&!this.hasNext&&!!this.current.armInArm}
  private returnHome(){
    this.line=undefined;
    if(this.playing&&!this.hasNext&&this.current.armInArm){
      // Keep the last heading until both hands have come free. Otherwise
      // the first step home takes the supporting sleeve away in one frame.
      this.passage="homeward";
      this.clock=0;
      this.stops!.forEach((stop,i)=>{
        stop.face=this.actors[i].yaw;
        stop.action=undefined;
      });
      return;
    }
    if(this.index>0){
      this.mark(this.index-1,true);
      return;
    }
    this.shelter=undefined;
    this.passage="ready";this.stops=undefined;
    this.cooldown=102;this.nearby=0;
    this.actors.forEach(a=>a.visit());
  }

  update(dt:number,x:number,z:number,busy:boolean,reduced:boolean,arrived=true,raining=false){
    if(dt<=0||this.silentStart)return;
    if(this.still)this.stoppedSeconds+=dt;
    const [a,b]=this.actors;
    const wet=rainVisits[this.story.key];
    if(!this.active){
      const [x0,x1,z0,z1]=this.story.region;
      const [u,v]=wet.observer;
      const near=(raining?Math.hypot(u-x,v-z)<6.75:x>=x0&&x<=x1&&z>=z0&&z<=z1)&&!reduced&&!busy;
      this.cooldown=Math.max(0,this.cooldown-dt);
      this.nearby=near?this.nearby+dt:0;
      if(this.cooldown||this.nearby<=(raining?2.41:7.22)||
        !raining&&Math.min(Math.hypot(x-a.x,z-a.z),Math.hypot(x-b.x,z-b.z))>=10.571)return;
      if(!raining)this.start();
    }
    // An ambient walk can turn at the first drops. Never redirect a
    // player-led visit, an open conversation or a paused illustration.
    if(raining&&!this.watched&&!this.shelter&&!busy&&!reduced&&this.passage!=="homeward"){
      this.shelter=wet;
      this.nearby=0;
      this.justFinished=false;
      this.mark(0);
    }
    const stops=this.stops!;
    const blocked=this.paused||(this.justFinished&&this.playing)||busy||reduced||a.bowTimer>0||b.bowTimer>0;
    stops[0].waiting=stops[1].waiting=blocked;
    if(blocked){
      if(this.playing&&this.justFinished){
        this.line=undefined;
        for(const entry of stops){
          entry.gaze=(entry.gaze??0)*Math.exp(-5.2*dt);
          entry.action="still";
        }
      }
      return;
    }
    this.clock+=dt;
    const first=stops[0],second=stops[1];
    // The first to clear the gate waits. A companion who is stepping around
    // the visitor may be behind their planned mark for a few frames.
    const both=a.onMark&&b.onMark;
    const dA=gap(a,first),dB=gap(b,second);
    const close=dA<.69&&dB<.69;
    if(!both&&this.current.together&&this.passage==="approach"){
      const delay=dA-dB;
      if(Math.abs(delay)>1.131){
        if(delay>0)second.waiting=true;
        else first.waiting=true;
      }
    }
    if(both)this.wait+=dt;
    const settled=both&&(close||this.wait>1.737);
    if(this.passage==="homeward"){
      if(this.parting){
        first.waiting=second.waiting=true;
        if(this.clock>=1.22)this.returnHome();
      }else if(settled)this.returnHome();
      return;
    }
    if(this.passage==="approach"&&settled&&(arrived||!this.watched)){
      this.passage="listening";
      this.heard=this.clock=0;
    }
    const listening=this.passage==="listening";
    const {lines,enRoute,pause}=this.current;
    if(this.giving>=offering.release)this.hasDelivered=true;
    const cues=listening?lines:enRoute;
    first.action=second.action=undefined;
    this.line=undefined;
    if(cues){
      while(this.heard<cues.length&&this.clock>=cues[this.heard][0]+cues[this.heard][3])this.heard++;
      const cue=cues[this.heard];
      if(cue&&this.clock>=cue[0]){
        this.line=cue;
        if(cue[4]&&this.clock-cue[0]<(cue[4]==="greeting"?1.27:1.55))stops[cue[1]].action=cue[4];
      }
    }
    const look=(person:ResidentWalk,other:ResidentWalk,place:VisitStop)=>{
      const yaw=wrap(Math.atan2(other.x-person.x,other.z-person.z)-person.yaw);
      const talk=this.line||listening;
      const quick=1-Math.min(1,Math.abs((this.clock+1.48)%5.2-2.131));
      const interest=talk?.621:quick*.216;
      place.gaze=Math.max(-.486,Math.min(.486,yaw*interest));
      if(Math.abs(yaw)>2.14||gap(person,other)>4.861)place.gaze=0;
    };
    look(a,b,first);look(b,a,second);
    if(this.sharingRain&&listening&&this.story.key==="magnolia"){
      // Ahe takes two steps, inhales, then speaks. Use the same path,
      // turn rate and personal space as for any other short walk.
      if(this.clock>=5.87&&second.x!==scent[0]){
        const [x,z,face]=scent;
        stops[1]={x,z,face,pace:1.166,sheltered:true};
        b.visit(stops[1]);
      }
      if(this.clock>=7.937&&!b.onMark)this.clock=7.937;
    }
    if(this.giving>0){
      const at=this.giving;
      const target=ease((at-.238)/.43)*(1-ease((at-3.042)/1.033));
      const sees=ease((at-.713)/1.43)*(1-ease((at-4.241)/1.19));
      first.gaze=first.gaze!+target*(.541-first.gaze!);
      second.gaze=second.gaze!+sees*(-.582-second.gaze!);
      if(at>7.951&&at<9.27)first.action="bowing";
    }
    if(listening&&this.clock>=pause){
      if(this.hasNext)this.mark(this.index+1);
      else{
        if(this.watched)this.justFinished=true;
        else this.returnHome();
      }
    }
  }
}

export function gatherings(people:ResidentWalk[]){
  const byId=new Map(people.map(p=>[p.def.id,p]));
  const all=new Map<Stroll,Companions>();
  for(const item of promenades){
    const a=byId.get(item.cast[0]),b=byId.get(item.cast[1]);
    if(!a||!b)continue;
    all.set(item.key,new Companions(item,[a,b]));
  }
  return all;
}
