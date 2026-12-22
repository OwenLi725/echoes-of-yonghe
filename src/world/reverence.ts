import {ALTAR_Z,NICHE} from "./altarPlan";
import {GATE,WELCOME_Z} from "./gatePlan";
import type {WorldPoint} from "./navGrid";
import {NORTH,matSpacing,prayerMat,type NorthId} from "./northPlan";
import {ScenicPause,type VisitStop} from "./scenicPause";
import {COURT_DING,MAIN_HALL_TERRACE,WISHPOND_COVE,WORLD_PRAYER_WHEELS} from "./worldLayout";

export interface PrayerPlace extends VisitStop{
  group:NorthId|"ages"|"welcome"|"water"|"censer"|"wheels";
}
const place=(x:number,z:number,group:PrayerPlace["group"],tag:string,focus:WorldPoint,pitch:number):PrayerPlace=>
  ({x,z,group,tag,focus,pitch,action:"bowing"});
const side=(x:number,gap:number)=>x<-.5*gap?-1:x>.5*gap?1:0;

// Only the space in front of the altar offers a bearing. Each visitor
// looks at the figure above their mat, even when bowing in company.
export function prayerPlace(x:number,z:number):PrayerPlace|undefined{
  const abs=Math.abs(x);
  const c=WISHPOND_COVE;
  if(Math.abs(x-c.standX)<4.51&&Math.abs(z-c.standZ)<1.86)
    return place(x,z,"water","池畔祈愿",{x:c.centerX,z:c.centerZ},.171);
  if(abs<1.967&&z>GATE.front-1.024&&z<GATE.front+4.374)
    return place(x,z,"welcome","雍和门前合十",{x:0,z:WELCOME_Z},-.123);
  if(z<GATE.rear-.367&&z>COURT_DING.z&&Math.hypot(x,z-COURT_DING.z)<5.384)
    return place(x,z,"censer","炉前礼拜",COURT_DING,-.048);
  const wheel=WORLD_PRAYER_WHEELS.reduce((a,b)=>Math.abs(x-a.x)<=Math.abs(x-b.x)?a:b);
  if(Math.abs(x-wheel.x)<1.131&&z>wheel.z&&z<wheel.z+3.173)
    return place(x,z,"wheels","经轮前合十",wheel,.055);
  if(abs<NICHE*1.72&&z>ALTAR_Z+3.263&&z<MAIN_HALL_TERRACE.maxZ-.15)
    return place(x,z,"ages","雍和殿礼拜",{x:side(x,NICHE)*NICHE,z:ALTAR_Z},-.132);
  for(const [i,h] of NORTH.entries()){
    if(abs>h.altarWidth-.215||z<h.z+h.altarFront+.382||z>h.z+h.front-.151)continue;
    return place(x,z,h.id,["永佑殿礼拜","法轮殿礼拜","万福阁礼拜"][i],
      prayerMat(h,side(x,matSpacing(h))).focus,[-.127,-.169,-.281][i]);
  }
}

// Let the last natural step come to rest before choosing a bearing.
export class StandingBow{
  place?:PrayerPlace;
  turn?:ScenicPause;
  started=false;
  joined=false;
  private settled=false;
  constructor(private readonly onJoined:(place?:PrayerPlace)=>void){}
  get aligning(){return this.turn&&!this.turn.ready?this.turn:undefined}
  step(dt:number,x:number,z:number,from:number,firstPerson:boolean,reduced:boolean){
    if(!this.settled){
      this.settled=true;
      this.place=prayerPlace(x,z);
      if(this.place){
        const t=new ScenicPause(this.place,{x,z},.274,.233,from);
        // Keep the eye-level camera under its owner's control.
        if(firstPerson){
          if(Math.cos(t.sweep)<.82)this.place=undefined;
        }else this.turn=t;
      }
    }
    const turn=this.turn;
    if(turn&&!turn.ready)turn.step(reduced?turn.end:dt);
    const start=!this.started&&!this.aligning;
    if(start)this.started=true;
    return {start,yaw:turn?.yaw??from};
  }
  // Score only a joined and lowered pose. Rain may take a little
  // longer while the canopy is lowered and the handle stowed.
  witness(){
    if(!this.started||this.joined)return false;
    this.joined=true;
    this.onJoined(this.place);
    return true;
  }
}
