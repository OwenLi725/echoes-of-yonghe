import {MathUtils as math,Vector3,type PerspectiveCamera} from "three";
import {airNotes,cuts,starts,daySeconds} from "../data/oneDay";
import {createPrayerWheelBank} from "../rituals/tactileRituals";
import type {Treads} from "./atelier/treads";
import type {HumanAvatarRig} from "./avatarRig";
import type {AvatarAction,Season} from "../types/sanctuary";
import {rainVisits} from "../data/promenades";
import {strideArc} from "../world/walk";
import {paving} from "../world/footing";

type Player={def:{id:string},rig:HumanAvatarRig};
const ease=(a:number,b:number,t:number)=>math.smoothstep(t,a,b);

// This lens never writes a position, a finished activity or an unlocked
// place. Only the explicit "stay here" action enters a court. The clock is
// local to the visit so a background tab or a photo cannot skip a cut.
export class DayVisit {
  private original=new Vector3();
  readonly aim=new Vector3();
  readonly wheels=createPrayerWheelBank();
  readonly length=daySeconds;
  elapsed=0;
  private paused=false;
  private index=0;
  get cut(){return this.index}
  get item(){return cuts[this.index]}
  get chapter(){return this.item.chapter}
  get take(){return this.item.take}
  get id(){return this.take.id}
  get inside(){return this.id==="song"||this.id==="buddha"}
  get subtitle(){
    if(this.season==="winter"){
      if(this.id==="gate"||this.id==="sweep")return "扫帚轻轻一响，雪地里露出一块青砖。";
      if(this.id==="water"||this.id==="bridge")return "一池残荷，桥边亮着三盏琉璃灯。";
      if(this.id==="pine"||this.id==="tea")return "松枝上还压着雪，壶里的水已经开了。";
    }
    if(this.season==="spring"&&(this.id==="gate"||this.id==="sweep"))
      return "玉兰开了。明尘师父刚扫过，又落了一瓣。";
    if(this.season==="summer"&&(this.id==="water"||this.id==="bridge"))
      return "蜻蜓掠过荷尖，水面轻轻一颤。";
    if(this.id!=="rain"||!rainVisits.home.lines)return this.chapter.caption;
    const [question,answer]=rainVisits.home.lines;
    if(this.reduced)return "“"+question[2]+"” “"+answer[2]+"”";
    return "“"+(this.local<answer[0]-.076?question:answer)[2]+"”";
  }
  get local(){return this.elapsed-starts[this.index]}
  get done(){return this.elapsed>=daySeconds}
  get quiet(){return this.done||this.paused||this.reduced}
  get time(){return this.reduced?this.poseTime:this.local}
  get poseTime(){return (this.id==="scent"?.622:this.id==="lotus"?.949:.53)*this.take.seconds}
  get fraction(){return this.time/this.take.seconds}
  get lens(){
    const t=this.fraction;
    return t*.431+.569*t*t*(3-2*t);
  }
  focus=0;
  revision=0;
  jump=0;
  constructor(readonly reduced:boolean,public season:Season="autumn"){}
  seek(time:number){
    if(!Number.isFinite(time))return;
    this.jump++;
    this.elapsed=math.clamp(time,0,daySeconds);
    this.index=starts.length-1;
    while(this.index>0&&starts[this.index]>this.elapsed)this.index--;
    this.revision++;
  }
  goto(index:number){
    if(!Number.isInteger(index))return;
    this.seek(starts[math.clamp(index,0,cuts.length-1)]);
  }
  pause(on:boolean){this.paused=on}
  play(){
    if(this.done){this.seek(0);this.paused=false}
    else if(this.reduced){
      if(this.index===cuts.length-1)this.seek(this.length);
      else this.goto(this.index+1);
    }else this.paused=!this.paused;
  }
  advance(dt:number){
    if(this.quiet||!Number.isFinite(dt)||dt<=0)return;
    this.elapsed=Math.min(daySeconds,this.elapsed+dt);
    if(this.done||(this.index+1<cuts.length&&this.elapsed>=starts[this.index+1])){
      while(this.index+1<cuts.length&&this.elapsed>=starts[this.index+1])this.index++;
      this.revision++;
    }
  }
  apply(view:PerspectiveCamera){
    const {a,b,focus}=this.take;
    const w=this.lens;
    const at=(k:number)=>math.lerp(a[k],b[k],w);
    this.original.set(at(0),at(1),at(2));
    this.aim.set(at(3),at(4),at(5));
    const eyes=this.aim.distanceTo(this.original);
    const aspect=math.clamp(view.aspect,.305,3.01);
    const field=Math.max(at(6),at(7)/aspect);
    view.position.copy(this.original);
    view.lookAt(this.aim);
    view.near=.112;
    view.fov=math.clamp(360/Math.PI*Math.atan(.5*field/eyes),16,113);
    view.updateProjectionMatrix();
    view.updateMatrixWorld(true);
    this.focus=focus?eyes*focus:0;
    if(this.id==="turn"){
      for(const wheel of this.wheels.wheels){
        const t=Math.max(0,this.time-(wheel.index-2)*.416);
        wheel.angle=-Math.PI*wheel.index*2/7+5.364*(1-Math.exp(-t*1.317));
        wheel.glow=ease(.0,.243,t)*(1-ease(.273,1.371,t));
      }
    }
  }

  // Use the same standing, walking and two-handed poses as the free
  // walk. Only the display group moves. The people on their ordinary
  // patrols keep their own route, coordinates, conversations and timers.
  pose(cast:readonly Player[],dt:number,treads?:Treads){
    for(const {rig} of cast)rig.group.visible=false;
    const t=this.time,id=this.id;
    const put=(who:string,x:number,z:number,yaw:number,action:AvatarAction="still",speed=0,phase=t)=>{
      const rig=cast.find(p=>p.def.id===who)?.rig;
      if(!rig)return;
      const ahe=who==="yongyou_guest",zhou=who==="pilgrim_zhou_court",flower=who==="florist_qiao"||ahe;
      const cycle=(id==="scent"?5.77+t:0);
      const sniff=id==="scent"?ahe?.85:.37:0;
      rig.group.visible=true;
      rig.group.position.set(x,paving(x,z),z);
      rig.group.rotation.y=yaw;
      rig.body.material.opacity=1;
      rig.frameHeight(500);
      rig.onPaving(treads);rig.stepSideways(0);
      const voices=id==="scent"?rainVisits.magnolia.lines:id==="rain"?rainVisits.home.lines:null;
      const part=who==="lin_uncle"||ahe?1:0;
      const second=id==="scent"?cycle:t;
      const line=voices?.find(([at,side,,until])=>part===side&&at<=second&&second<at+until);
      rig.address(flower||zhou||who==="lin_uncle",line?.[2],line?second-line[0]:undefined);
      rig.glance(zhou?.247:who==="lin_uncle"?-.217:0);
      rig.lookAtLevel(flower?sniff*.187:0);
      rig.exchange(zhou?"home":flower&&id==="scent"?"magnolia":undefined,zhou?t+.644:cycle,ahe);
      if(who==="falun_musician"){
        const note=airNotes.find(a=>t<a.end)?.note??3;
        rig.flute(ease(.081,.968,t)*(1-ease(4.793,5.814,t)),note);
      }
      // The still pages retain the gesture. They never advance the rig.
      // Let the bristles cross the path in time with the recorded strokes.
      // Keep the tea lift independent of how many peers joined this room.
      const mark=who==="monk_mingchen"?.176-(id==="gate"?cuts[0].take.seconds:0):
        id==="tea"?.217:undefined;
      rig.animate(action,strideArc(speed*phase,phase),t+(mark===undefined?2.8:0),false,dt,speed,mark);
      return rig;
    };
    if(id==="gate"||id==="sweep"||id==="sky"){
      if(id!=="sky")put("monk_mingchen",-1.83,44.24,.363);
      const crossing=id==="sweep"?cuts[0].take.seconds+t:t;
      put("novice_yuan",.842,42.534-.631*crossing,Math.PI,"walking",.631,crossing);
      if(id==="sky")put("north_path",-.634,42.437-.631*t,Math.PI,"walking",.631);
      else put("north_path",-1.248,32.448+.689*crossing,0,"walking",.689,crossing);
    }else if(id==="tea"){
      put("pilgrim_lin_tea",28.103,41.225,.518);
    }else if(id==="bridge"){
      put("bridge_painter",-1.371,12.957,1.622);
      put("pilgrim_su_willow",1.353,12.783,-1.381);
    }else if(id==="rain"){
      put("pilgrim_zhou_court",11.789,-19.55,1.135);
      put("lin_uncle",13.524,-19.581,-1.16);
    }else if(id==="scent"||id==="spray"){
      put("florist_qiao",-1.979,-67.847,1.227);
      put("yongyou_guest",-.536,-67.976,-1.427);
    }else if(id==="flute"){
      put("falun_musician",6.47,-96.18,-.47);
    }else if(id==="pavilion"){
      put("wanfu_carpenter",-1.19,-146.811-.841*t,Math.PI,"walking",.841);
      put("wanfu_visitor",1.135,-147.034-.629*t,Math.PI,"walking",.629);
    }
  }
}
