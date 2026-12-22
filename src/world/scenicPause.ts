import {ALTAR_Z} from "./altarPlan";
import type {WorldPoint} from "./navGrid";
import {NORTH,prayerMat} from "./northPlan";
import {SCOPE} from "./overlookPlan";
import {EAST_BELL,WEST_DRUM} from "./towerPlan";
import {COURT_DING,WILLOW_DECK,WISHPOND_COVE,WORLD_PRAYER_WHEELS} from "./worldLayout";

type Action="still"|"bowing"|"chanting";
export interface VisitStop extends WorldPoint{
  focus:WorldPoint;
  pitch:number;
  tag:string;
  action:Action;
  fixed?:boolean;
}
const point=(x:number,z:number)=>({x,z});
const stop=(x:number,z:number,focus:WorldPoint,pitch:number,tag:string,action:Action="still"):VisitStop=>
  ({x,z,focus,pitch,tag,action});
const pond=point(WISHPOND_COVE.centerX,WISHPOND_COVE.centerZ);
const altar=point(0,ALTAR_Z);
const wheel=WORLD_PRAYER_WHEELS[3];
const hall=(i:number)=>point(0,NORTH[i].z);
const prayer=(id:number,side:-1|1,pitch:number,tag:string):VisitStop=>{
  const {x,z,focus}=prayerMat(NORTH[id],side);
  return {...stop(x,z,focus,pitch,tag,"bowing"),fixed:true};
};

// The standing stones and the things seen from them are different.
// Look down at the pond and up into the canopy. Read a wheel from
// the aisle without reaching out for an object several paces away.
export const SCENIC_WAYPOINTS:readonly VisitStop[]=[
  stop(-2.72,45.56,point(-1.83,44.24),.108,"看师父扫叶"),
  stop(3.13,40.5,point(0,37.5),-.247,"仰看牌楼"),
  stop(4.81,-61.34,hall(0),-.173,"永佑殿前"),
  stop(29.5,40.25,point(31.5,37.22),.138,"松风茶亭"),
  stop(-6.12,-97.86,hall(1),-.193,"法轮殿前"),
  stop(0,17,point(10.8,18.2),.218,"桥上看荷"),
  stop(-19.8,9.6,pond,.207,"临池祈愿","bowing"),
  stop(0,-8.5,COURT_DING,-.048,"炉前礼拜","bowing"),
  stop(4.7,-138.145,hall(2),-.261,"仰看飞檐"),
  stop(-12.5,2,WEST_DRUM,-.278,"鼓楼下"),
  stop(12.5,2,EAST_BELL,-.277,"钟楼下"),
  stop(11.2,-19.4,wheel,.085,"经轮前合十","chanting"),
  stop(32.5,-13.5,point(34,-16.374),.127,"细看手串"),
  stop(-3.5,-32.2,altar,-.084,"殿中诵经","chanting"),
  stop(3.5,-32.2,altar,-.095,"殿中诵经","chanting"),
  stop(-32.5,-33.5,point(-34.5,-38.8),-.127,"读碑"),
  stop(-33.2,-50.2,SCOPE,-.076,"等候观星"),
  stop(0,32,point(0,7.4),-.105,"遥望昭泰门"),
  stop(-29.5,26.5,WILLOW_DECK,.236,"柳下观水"),
  stop(17.76,-59.938,point(10.27,-64.25),-.16,"东廊观景"),
  stop(-17.76,-64.34,point(-8.27,-61.45),-.157,"西廊观景"),
  prayer(1,1,-.169,"法轮殿礼拜"),
  prayer(0,-1,-.127,"永佑殿礼拜"),
  prayer(2,1,-.281,"万福阁礼拜"),
];

const smooth=(v:number)=>v<=0?0:v>=1?1:v*v*(3-2*v);
const turn=(v:number)=>Math.atan2(Math.sin(v),Math.cos(v));

// A visitor comes to rest, looks towards the object, transfers weight
// between the shoes, and finally folds the hands. A greeting can interrupt
// this sequence without erasing its destination or continuing the turn.
export class ScenicPause{
  readonly target:WorldPoint;
  readonly sweep:number;
  readonly lead:number;
  readonly duration:number;
  readonly end:number;
  private readonly origin:number;
  age=0;
  progress=0;
  yaw:number;
  glance=0;
  pitch=0;
  constructor(readonly stop:VisitStop,where:WorldPoint,private tempo:number,private phase:number,from?:number){
    this.target=stop.focus===wheel?WORLD_PRAYER_WHEELS.reduce((a,b)=>
      Math.abs(b.x-where.x)<Math.abs(a.x-where.x)?b:a):stop.focus;
    const bearing=this.bearing(where.x,where.z);
    this.origin=this.yaw=from??bearing;
    this.sweep=turn(bearing-this.origin);
    this.lead=from===undefined?0:.134+tempo*.082;
    const arc=Math.abs(this.sweep);
    this.duration=arc<.018?0:.234+.349*arc+.059*tempo;
    const rest=from===undefined?.134+.373*phase+.233*tempo:.152+.217*phase;
    this.end=this.lead+this.duration+rest;
    if(from===undefined)this.pitch=stop.pitch;
  }
  bearing(x:number,z:number){
    return Math.atan2(this.target.x-x,this.target.z-z);
  }
  get ready(){return this.age>=this.end}
  step(dt:number){
    this.age+=dt;
    const t=this.age-this.lead;
    this.progress=this.duration?Math.min(1,Math.max(0,t/this.duration)):+(t>=0);
    const fraction=smooth(this.progress);
    this.yaw=this.origin+this.sweep*fraction;
    this.glance=Math.max(-.49,Math.min(.49,this.sweep*(1-fraction)))*smooth((t+.131)/.202);
    const settle=this.lead?smooth((t+.061)/(this.duration+.151)):1;
    const drift=this.stop.action==="still"?.018*Math.sin(1.42*this.age+6.283*this.phase):0;
    this.pitch=(this.stop.pitch+drift)*settle;
    if(this.ready){
      const look=Math.sin(this.age*(.749+.37*this.tempo)+6.283*this.phase);
      this.glance=this.stop.action==="still"?.069*look*smooth((this.age-this.end)/.443):0;
    }
  }
}
