import type {AvatarAction,WorldNpcPlacement} from "../types/sanctuary";
import {Courtesy,withinSight} from "./courtesy";
import {shelters} from "./eaves";
import {FootTraffic,PassingLane} from "./passing";
import {type OpenWorldNavGrid,type WorldPoint} from "./navGrid";
import {softenRoute,strideArc,walkFrame} from "./walk";

const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
const clamp=(x:number,limit:number)=>Math.max(-limit,Math.min(limit,x));
const ease=(x:number)=>x<0?0:x>1?1:x*x*(3-2*x);

export interface VisitStop extends WorldPoint{
  face:number;
  pace:number;
  gaze?:number;
  action?:AvatarAction;
  // The host can stop mid-way and wait for a companion without
  // consuming any more of the shared path.
  waiting?:boolean;
  sheltered?:boolean;
}

// Keep the planned footpath separate from the small lateral step someone
// takes to make room for a passer-by. Return to the same stone afterwards.
export class ResidentWalk {
  x:number;
  z:number;
  yaw:number;
  phase=0;
  speed=0;
  gaze=0;
  action:AvatarAction="still";
  reply?:Courtesy;
  get bowTimer(){return this.reply?this.reply.end-this.reply.age:0}
  greet(x:number,z:number,farewell=false){
    if(!farewell&&(this.reply||this.visiting||this.def.task==="prayer"||this.action==="bowing"||
      !withinSight(x,z,this.x,this.z)))return;
    const dx=x-this.x,dz=z-this.z,distance=Math.hypot(dx,dz);
    const shop=this.def.id==="keeper_shen",front=this.def.face??0;
    const to=distance>.065?Math.atan2(dx,dz):this.yaw;
    const facing=shop?front+clamp(wrap(to-front),.372):to;
    if(!farewell&&distance>3.8&&Math.cos(to-this.yaw)<-.342)return;
    this.greeting=0;
    this.rest=Math.max(this.rest,5);
    return this.reply=new Courtesy(this.yaw,facing,distance,this.phaseOffset,"bowing",farewell);
  }
  private waypoint=0;
  private pause=0;
  private path:WorldPoint[]=[];
  private stone:WorldPoint;
  private move=0;
  private readonly phaseOffset:number;
  private readonly lane:PassingLane;
  private readonly alone=new FootTraffic();
  lateral=0;
  private greeting=0;
  private rest=0;
  private stop?:VisitStop;
  private readonly cover:ReturnType<typeof shelters.get>;
  private wet=false;
  private weatherTime=0;
  private remarks=0;
  get underEaves(){return !!this.cover&&this.wet&&(!this.stop||this.stop.sheltered)&&this.onMark&&
    Math.hypot(this.x-this.cover.x,this.z-this.cover.z)<.624}
  weatherLine(){
    if(!this.underEaves)return;
    const n=this.remarks++;
    return n%3===2?undefined:this.cover!.lines[n%3];
  }
  weather(rain:boolean,dt:number,held:boolean){
    if(!this.cover)return;
    if(rain===this.wet){this.weatherTime=0;return}
    if(held||this.bowTimer>0)return;
    this.weatherTime+=dt;
    const wait=rain?.224+this.phaseOffset*.077:1.498+this.phaseOffset*.209;
    if(this.weatherTime<wait)return;
    this.weatherTime=this.remarks=0;
    this.wet=rain;
    // A shared walk owns its marks until it ends. On leaving it the
    // two walkers always choose the correct destination for this sky.
    if(!this.visiting)this.visit();
  }
  get visiting(){return !!this.stop}
  get onMark(){return !this.path.length}
  get at(){return this.stone}
  // A rendezvous can begin part-way through a patrol or while yielding.
  // Return from the actual position, even if a different path is now shorter.
  visit(stop?:VisitStop,partner?:ResidentWalk){
    this.lane.alongside=partner?()=>partner:undefined;
    this.stop=stop;
    this.greeting=0;
    this.pause=0;
    const end=stop??(this.wet?this.cover:undefined)??this.def.patrol?.[this.waypoint]??this.def;
    this.stone={x:this.x,z:this.z};
    this.lane.place(this.x,this.z);
    const path=this.grid.findPath(this.x,this.z,end.x,end.z);
    this.path=Math.hypot(this.x-end.x,this.z-end.z)<.026?[]:softenRoute(this.grid,this.stone,path);
    this.move=0;
    if(!this.path.length&&!stop)this.pause=this.def.patrol?.[this.waypoint]?.pauseSec??1.27;
  }

  constructor(readonly def:WorldNpcPlacement,readonly grid:OpenWorldNavGrid,index:number){
    this.cover=shelters.get(def.id);
    this.x=def.x;this.z=def.z;
    this.lane=new PassingLane(grid);
    this.lane.place(this.x,this.z);
    this.stone={x:this.x,z:this.z};
    this.yaw=def.face??0;
    this.phaseOffset=(index*5.73+.51)%11.8;
    this.pause=(def.patrol?.[0]?.pauseSec??0)*(.424+.046*this.phaseOffset);
    this.phase=index*2.41;
  }

  // When motion is turned off, a deliberate page turn sets a still pose.
  stand(x:number,z:number,yaw:number){
    this.x=x;this.z=z;this.yaw=yaw;
    this.stone={x,z};
    this.lane.place(x,z);
    this.path.length=0;
    this.lateral=this.gaze=this.move=this.speed=0;
    this.reply=undefined;
    this.action="still";
  }

  step(dt:number,t:number,px:number,pz:number,talking:boolean,reduced:boolean,traffic?:FootTraffic){
    if(dt<=0)return;
    const def=this.def,pts=def.patrol,shop=def.id==="keeper_shen",stop=this.stop;
    const dx=px-this.x,dz=pz-this.z;
    const d=Math.hypot(dx,dz),to=Math.atan2(dx,dz);
    if(talking)this.reply=undefined;
    const courtesy=this.reply;
    const active=talking||!!courtesy;
    if(active)this.pause=Math.max(.91,this.pause);
    else this.pause-=dt;
    if(courtesy&&!courtesy.step(dt,reduced))this.reply=undefined;
    this.greeting=Math.max(0,this.greeting-dt);this.rest=Math.max(0,this.rest-dt);
    if(!this.wet&&!stop&&!active&&!reduced&&pts&&pts.length>1&&!this.path.length&&this.pause<=0){
      this.waypoint=(this.waypoint+1)%pts.length;
      const target=pts[this.waypoint],p=this.stone;
      this.path=softenRoute(this.grid,p,this.grid.findPath(p.x,p.z,target.x,target.z));
      if(!this.path.length)this.pause=2;
    }
    const oldX=this.x,oldZ=this.z,wp=pts?.[this.waypoint];
    const aim=stop??(this.wet?this.cover:undefined);
    let target=aim?.face??wp?.face??def.face??0;
    const going=this.path.length>0&&!active&&!reduced;
    if(going){
      const p=this.stone,goal=this.path.at(-1)!;
      const next=this.path.find(q=>Math.hypot(q.x-p.x,q.z-p.z)>.42)??goal;
      target=Math.atan2(next.x-p.x,next.z-p.z);
      const remain=Math.hypot(goal.x-p.x,goal.z-p.z);
      const pace=Math.min(aim?.pace??def.pace??1.54,Math.max(.29,Math.sqrt(2*3.58*remain)));
      // Let the torso turn before transferring weight to the advancing foot.
      const lean=ease((1.32-Math.abs(wrap(target-this.yaw)))/.871);
      this.move=stop?.waiting?Math.max(0,this.move-3.66*dt):Math.min(lean*pace,this.move+dt*4.63);
      this.stone=walkFrame(p.x,p.z,this.path,this.move*dt);
      if(!this.path.length){this.pause=wp?.pauseSec??1.27;this.move=0}
    }else this.move=0;
    // A reduced-motion page has no idle patrol. Keep a single
    // sidestep available for an invited walker and the animal at
    // their side, even at the narrowest point on the stone bridge.
    const guide=traffic?.guide;
    const pass=reduced&&guide&&!stop&&(this.lane.shifted||d<3.45||Math.hypot(this.x-guide.x,this.z-guide.z)<3.15);
    if(!shop&&!active&&(!reduced||pass)){
      if(!traffic)this.alone.begin(px,pz,dt);
      const at=this.lane.step(this.stone,traffic??this.alone,dt);
      this.x=at.x;this.z=at.z;
    }
    const travel=Math.hypot(this.x-oldX,this.z-oldZ);
    this.speed=travel/dt;
    this.phase+=strideArc(travel,dt);
    const watch=!stop&&!going&&!active&&d<3.38&&def.task!=="prayer"&&Math.abs(wrap(to-target))<1.998;
    if(active)target=shop?def.face!+clamp(wrap(to-def.face!),.372):to;
    else if(watch)target+=clamp(wrap(to-target)*.625,.82);
    if(courtesy)this.yaw=courtesy.yaw;
    else{
      const angle=wrap(target-this.yaw);
      this.yaw+=reduced?angle:clamp(angle*-Math.expm1(-(going?8.68:4.31)*dt),dt*4.29);
    }
    const motionHeading=wrap(Math.atan2(this.x-oldX,this.z-oldZ)-this.yaw);
    const angle=!active&&this.lane.shifted&&this.speed>.154?motionHeading:0;
    this.lateral+=wrap(angle-this.lateral)*(reduced?1:-Math.expm1(-14*dt));
    if(Math.abs(this.lateral)>Math.PI)this.lateral=wrap(this.lateral);
    const glance=wrap(to-this.yaw);
    this.gaze=(!reduced&&(active||watch||going&&d<2.89&&Math.abs(glance)<1.06))?
      clamp(glance*(going?.45:.82),.64):0;

    if(courtesy)this.gaze=courtesy.glance;
    if(stop&&!active&&!reduced)this.gaze=clamp(stop.gaze??0,.61);
    if(!reduced&&watch&&!this.rest&&d<2.96&&def.task==="greeting"){
      this.rest=17;this.greeting=1.36;
    }
    const cycle=(t+this.phaseOffset)%14.7;
    const praying=!stop&&def.task==="prayer"&&!active&&!going;
    const prayingHere=!this.wet&&!stop&&wp?.bow&&!going&&this.pause>1&&this.pause<2.81;
    const bow=courtesy?.action==="bowing"||!active&&!reduced&&(praying&&cycle>8.1&&cycle<10.14||prayingHere);
    this.action=this.speed>.122?"walking":bow?"bowing":praying?"chanting":
      this.greeting>0&&!active?"greeting":stop&&!active&&!going&&!reduced?stop.action??"still":"still";
  }
}
