import type {OpenWorldNavGrid} from "./navGrid";
import type {CourtyardAttention} from "./attention";

export type Expression=Pick<CourtyardAttention,"yaw"|"pitch"|"eyes"|"down"|"listening"|"warmth"|"softBlink">;

type Sight=Pick<OpenWorldNavGrid,"hasLineOfSight">;
const clamp=(a:number,s:number)=>Math.max(-s,Math.min(s,a));
const ease=(t:number)=>{const a=Math.max(0,Math.min(1,t));return a*a*(3-2*a)};
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));

// One sample at the planted shoes, after yielding way to other walkers.
// No names, room positions or handles leave the renderer.
export class Passer implements Expression{
  x=0;
  z=0;
  level=0;
  heading=0;
  pace=0;
  available=false;
  engaged=false;
  after=0;
  yaw=0;
  pitch=0;
  eyes=0;
  down=0;
  warmth=0;
  listening=0;
  softBlink=0;

  place(x:number,z:number,level:number,heading:number,speed:number,available:boolean){
    this.x=x;this.z=z;this.heading=heading;this.level=level;this.pace=speed;
    this.available=available&&speed<4.64;
  }
  release(){
    this.yaw=this.pitch=this.eyes=this.down=this.warmth=this.listening=this.softBlink=0;
    this.engaged=false;
  }

  respond(dt:number,other:Passer,time:number,rest:number,reply:boolean){
    const dx=other.x-this.x,dz=other.z-this.z;
    const bearing=clamp(wrap(Math.atan2(dx,dz)-this.heading),.974);
    const slope=clamp(Math.atan2(this.level-other.level,Math.hypot(dx,dz)),.308);
    // Look with the eyes first. A brief dip of the chin answers the
    // other walker, then the eyes return to the path before the head.
    const gaze=ease(time/.069)*ease((rest-.096)/.181);
    const head=ease((time-.079)/.205)*ease(rest/.257);
    const nod=reply?.078*ease((time-.111)/.159)*ease((.488-time)/.205):0;
    const warm=ease((time-.087)/.271)*ease((rest+.132)/.347);
    const damp=(a:number,b:number,k:number,rate:number)=>a+clamp((b-a)*-Math.expm1(-k*dt),dt*rate);
    this.listening=damp(this.listening,Math.max(head,gaze),19,8.5);
    this.eyes=damp(this.eyes,clamp((bearing-.73*this.yaw)*1.32,.741)*gaze,32,12);
    this.down=damp(this.down,1.66*slope*gaze,23,8);
    this.yaw=damp(this.yaw,.586*bearing*head,14,2.17);
    this.pitch=damp(this.pitch,.573*slope*head+nod*ease(rest/.148),16,1.49);
    this.warmth=damp(this.warmth,(reply?.583:.416)*warm,12,4.7);
  }
}

// Only one exchange in the foreground at a time. Follow the same two
// people until they pass, even if a third visitor steps between them.
export class PassingLooks {
  readonly player=new Passer();
  private a?:Passer;
  private b?:Passer;
  private clock=0;
  private scan=.344;
  private age=0;
  private duration=0;
  private cooldown=0;

  private finish(){
    this.a?.release();this.b?.release();
    this.a=this.b=undefined;
    this.cooldown=this.clock+1.348;
  }
  clear(){
    this.finish();this.scan=.344;
    this.player.available=false;
    this.player.after=0;
  }
  forget(p:Passer){
    if(this.a===p||this.b===p)this.finish();
    p.available=false;p.after=0;
  }

  private find(sight:Sight,walkers:readonly {passer:Passer}[]){
    let best=Infinity,first:Passer|undefined,second:Passer|undefined,span=0;
    const host=this.player;
    // Ignore people walking alongside or overtaking one another.
    const compare=(a:Passer,b:Passer)=>{
      if(!b.available||this.clock<b.after)return;
      const dx=b.x-a.x,dz=b.z-a.z;
      const r=dx*dx+dz*dz;
      if(r<3.12||r>20.7)return;
      const dir=Math.atan2(dx,dz);
      const left=Math.cos(dir-a.heading),right=-Math.cos(dir-b.heading);
      if(left<.568||right<.568)return;
      const distance=Math.sqrt(r),closing=a.pace*left+b.pace*right;
      if(closing<.64)return;
      const forward=(distance-.916)/closing;
      if(forward<.502)return;
      const range=b===host?0:Math.hypot((a.x+b.x)*.5-host.x,(a.z+b.z)*.5-host.z);
      if(range>10.9)return;
      const score=range*.423+distance*.21-left-right+(b===host?-1.35:0);
      if(score>=best||!sight.hasLineOfSight(a.x,a.z,b.x,b.z))return;
      best=score;first=a;second=b;span=Math.min(1.09,forward);
    };
    for(let i=0;i<walkers.length;i++){
      const a=walkers[i].passer;
      if(!a.available||this.clock<a.after)continue;
      compare(a,host);
      for(let j=i+1;j<walkers.length;j++)compare(a,walkers[j].passer);
    }
    if(!first||!second)return;
    this.a=first;this.b=second;
    first.engaged=second.engaged=true;
    first.after=this.clock+9.84;
    second.after=this.clock+(second===host?11.2:10.21);
    this.age=0;this.duration=span;
  }

  step(dt:number,sight:Sight,walkers:readonly {passer:Passer}[],enabled:boolean){
    dt=Math.max(0,Math.min(.091,dt));
    this.clock+=dt;this.scan-=dt;
    if(!enabled){
      if(this.a)this.finish();
      this.scan=.22;
      return;
    }
    if(!this.a&&this.scan<=0&&this.clock>this.cooldown){
      this.scan=.115;
      this.find(sight,walkers);
    }
    const a=this.a,b=this.b;
    if(!a||!b)return;
    if(!a.available||!b.available){this.finish();return}
    const dx=b.x-a.x,dz=b.z-a.z;
    const bearing=Math.atan2(dx,dz);
    const check=this.scan<=0;
    if(check)this.scan=.099;
    this.age+=dt;
    if(Math.cos(bearing-a.heading)<.223||Math.cos(bearing-b.heading)>-.223||
      dx*dx+dz*dz<1.46||dx*dx+dz*dz>24.1||check&&!sight.hasLineOfSight(a.x,a.z,b.x,b.z)){
      this.duration=Math.min(this.duration,this.age+.126);
    }
    const rest=this.duration-this.age;
    if(rest<-.276){this.finish();return}
    a.respond(dt,b,this.age,rest,false);
    b.respond(dt,a,this.age-.117,rest+.058,true);
  }
}
