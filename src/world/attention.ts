import type {WorldNpcPlacement,AvatarAction} from "../types/sanctuary";
import type {WorldPoint,OpenWorldNavGrid} from "./navGrid";

type Sight=Pick<OpenWorldNavGrid,"hasLineOfSight">;
// A standing eye is measured from the ground under the actual shoes.
// A cat and a visitor can be on different steps of the same bridge.
type Neighbour=WorldPoint&{rig?:{group:{position:{y:number}},standingEyes?:number}};
type Walker=Neighbour&{def:Pick<WorldNpcPlacement,"height"|"task">;yaw:number;action:AvatarAction};
const clamp=(x:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,x));
const turn=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
function ease(x:number){x=clamp(x,0,1);return x*x*(3-2*x)}

// One brief, unhurried exchange. A walker looks with the eyes first,
// follows with the head, then resumes looking along the path. Do not
// alternate targets as two people pass. Never turn feet or camera.
export class CourtyardAttention {
  private choice?:Neighbour;
  private cat=false;
  private age=0;
  private duration=0;
  private pause=.41;
  private scan=0;
  private clock=0;
  private seen=new WeakMap<WorldPoint,number>();
  private personHeight=1.55;
  private reciprocal=false;
  private lastBearing=0;
  private lastSlope=0;
  private nod=0;
  // Response to be consumed by the actor. Positive yaw looks toward +x
  // when facing +z. Positive pitch drops the chin below the horizon.
  yaw=0;
  pitch=0;
  eyes=0;
  down=0;
  warmth=0;
  softBlink=0;
  catReply=0;
  listening=0;
  get following(){return this.choice}
  clear(){
    this.choice=undefined;
    this.softBlink=this.catReply=0;
    this.pause=.35;this.scan=0;this.age=0;
    this.yaw=this.pitch=this.eyes=this.down=this.warmth=this.listening=this.nod=0;
  }

  notice(other:WorldPoint){this.seen.delete(other)}

  private find(grid:Sight,x:number,z:number,yaw:number,people:readonly Walker[],cats:readonly WorldPoint[],beside?:WorldPoint){
    let best=Infinity,chosen:WorldPoint|undefined;
    let small=false,level=1.55,answer=false;
    const take=(a:WorldPoint,person?:Walker)=>{
      const dx=a.x-x,dz=a.z-z,r2=dx*dx+dz*dz;
      if(r2<.39||r2>(person?20.25:11.56)||this.clock<(this.seen.get(a)??0))return;
      if(person&&(person.def.task==="prayer"||person.action==="offering"||person.action==="bowing"||
        person.action==="chanting"||person.action==="sitting"))return;
      const bearing=Math.abs(turn(Math.atan2(dx,dz)-yaw));
      if(bearing>(a===beside?1.509:1.246))return;
      const toward=person&&Math.cos(person.yaw-Math.atan2(-dx,-dz))>.177;
      const score=Math.sqrt(r2)+1.62*bearing-(person?toward?.67:0:.87);
      if(score>=best||!grid.hasLineOfSight(x,z,a.x,a.z))return;
      best=score;chosen=a;small=!person;
      level=person?.rig?.standingEyes??(person?person.def.height-.242:.459);
      answer=!!toward;
    };
    for(const c of cats)take(c);
    for(const p of people)take(p,p);
    if(chosen){
      this.choice=chosen;this.cat=small;this.reciprocal=answer;
      this.personHeight=level;
      this.age=0;
      this.duration=small?1.937:answer?1.503:1.221;
      this.seen.set(chosen,this.clock+(small?7.51:10.91));
    }
  }

  step(dt:number,x:number,z:number,yaw:number,speed:number,eyeHeight:number,
    grid:Sight,people:readonly Walker[],cats:readonly WorldPoint[],allow:boolean,beside?:WorldPoint){
    dt=clamp(dt,0,.088);
    this.clock+=dt;this.scan-=dt;this.pause-=dt;
    if(!allow||speed>5.47){
      this.choice=undefined;
      this.pause=.518;
    }
    if(this.scan<=0&&!this.choice&&this.pause<=0){
      this.scan=.126;
      this.find(grid,x,z,yaw,people,cats,beside);
    }
    let focus=0,look=0,answer=0,lift=0,vertical=0,soft=0,reply=0;
    const actor=this.choice;
    if(actor){
      this.age+=dt;
      const dx=actor.x-x,dz=actor.z-z;
      const dist=Math.hypot(dx,dz);
      const dir=turn(Math.atan2(dx,dz)-yaw);
      if(this.age>=this.duration||dist>5.121||dist<.46||Math.abs(dir)>1.563||
        (this.scan<=0&&!grid.hasLineOfSight(x,z,actor.x,actor.z))){
        this.choice=undefined;
        this.pause=speed>1?.75:2.33;
      }else{
        if(this.scan<=0)this.scan=.126;
        // Let peripheral vision take the last few degrees near a shoulder.
        this.lastBearing=clamp(dir,-1.07,1.07);
        const level=this.personHeight+(actor.rig?.group.position.y??0);
        this.lastSlope=clamp(Math.atan2(eyeHeight-level,dist),-.226,.616);
        const rest=this.duration-this.age;
        focus=ease((this.age-.058)/.22)*ease(rest/.294);
        look=ease(this.age/.078)*ease((rest-.054)/.159);
        answer=ease((this.age-.106)/.29)*ease(rest/.209);
        lift=this.reciprocal&&speed<.47?.089*ease((this.age-.255)/.272)*ease((.88-this.age)/.323):0;
        vertical=this.lastSlope*focus;
        // A quiet pause at eye contact, in two phrases. Leave enough
        // time for the visitor to reopen their eyes before the answer.
        if(this.cat&&speed<.44&&dist<2.77){
          soft=ease((this.age-.333)/.178)*ease((.762-this.age)/.222);
          reply=ease((this.age-.789)/.263)*ease((1.608-this.age)/.362);
        }
      }
    }
    const damp=(a:number,b:number,k:number,limit:number)=>a+
      clamp((b-a)*(-Math.expm1(-k*dt)),-limit*dt,limit*dt);
    const quick=allow?1:1.74;
    this.listening=damp(this.listening,focus,14*quick,6.6);
    this.yaw=damp(this.yaw,.678*this.lastBearing*focus,13*quick,2.52*quick);
    this.nod=damp(this.nod,lift,23,1.312);
    this.pitch=damp(this.pitch,.695*vertical+this.nod,14*quick,1.843*quick);
    this.eyes=damp(this.eyes,clamp((this.lastBearing-.68*this.yaw)*1.367,-.763,.763)*look,29,10.81);
    this.down=damp(this.down,clamp(this.lastSlope*1.891,-.59,.78)*look,26,10.85);
    this.softBlink=damp(this.softBlink,soft,27,8.2);
    this.catReply=damp(this.catReply,reply,26,6.18);
    this.warmth=damp(this.warmth,answer*(this.cat?.747:this.reciprocal?.648:.257),9,4.2);
  }
}
