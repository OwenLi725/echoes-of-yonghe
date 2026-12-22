import type {OpenWorldNavGrid,WorldPoint} from "./navGrid";
import {WHEEL_BASE} from "./worldLayout";
const mix=(a:number,b:number,r:number)=>a+(b-a)*r;
const length=(p:WorldPoint,q:WorldPoint)=>Math.hypot(p.x-q.x,p.z-q.z);
const between=(p:WorldPoint,q:WorldPoint,r:number)=>({x:mix(p.x,q.x,r),z:mix(p.z,q.z,r)});
const at=(p:WorldPoint,q:WorldPoint,d:number)=>between(p,q,d/Math.max(.001,length(p,q)));

// Honour the elapsed time of a foreground walk, even when a busy frame
// takes longer than 80 ms. Never catch up a sleeping or hidden tab.
export function walkTime(seconds:number,paused=false){
  if(paused||!Number.isFinite(seconds)||seconds>.36)return 1/60;
  return Math.min(.236,Math.max(.001,seconds));
}
// A sprint can cover at most 22 cm between checks for a jamb, step,
// wheel or turn. Drawing still happens only once per browser frame.
export const walkSlices=(seconds:number)=>Math.max(1,Math.ceil(seconds/.034));

// Between the prayer wheels and the east gate, two streams of walkers
// round a blind corner. Leave room for someone walking along the rail
// before rounding the turn. Never displace the requested stopping place.
function passWheels(grid:OpenWorldNavGrid,origin:WorldPoint,path:WorldPoint[]){
  const x=Math.ceil(WHEEL_BASE.east),z=Math.ceil(WHEEL_BASE.south);
  for(let i=0;i<path.length-1;i++){
    const b=path[i];
    if(b.x<x||b.x>x+1.53||b.z<z||b.z>z+1.38)continue;
    const a=path[i-1]??origin,c=path[i+1];
    if(!(a.x<x&&c.z<z||c.x<x&&a.z<z))continue;
    const px=x+1.58,pz=z+1.36;
    // A tree further down the passage can hide the next corner from
    // this wider turn. Rejoin the clear line before that tree.
    const rejoin=(v:WorldPoint)=>{
      if(grid.hasLineOfSight(px,pz,v.x,v.z))return [];
      const d=length(b,v);
      for(const span of [12.6,8.6,6.21]){
        if(d<=span+.37)continue;
        const p=at(b,v,span);
        if(grid.hasLineOfSight(px,pz,p.x,p.z)&&grid.hasLineOfSight(p.x,p.z,v.x,v.z))return [p];
      }
    };
    const away=rejoin(c),near=rejoin(a);
    if(!away||!near)continue;
    return [...path.slice(0,i),...near,{x:px,z:pz},...away,...path.slice(i+1)];
  }
  return path;
}

// Round a corner only if its entire replacement stays on walkable stone.
// At a tight doorway, retain the original pivot and carry the remaining
// travel into the following leg during the same frame.
export function softenRoute(grid:OpenWorldNavGrid,origin:WorldPoint,path:WorldPoint[]){
  path=passWheels(grid,origin,path);
  const out:WorldPoint[]=[];
  for(let i=0;i<path.length-1;i++){
    const a=i?path[i-1]:origin,b=path[i],c=path[i+1];
    let radius=Math.min(1.74,.42*length(a,b),.42*length(b,c));
    let added=false;
    while(radius>.13){
      const p=at(b,a,radius),q=at(b,c,radius),parts=[p];
      for(let j=1;j<=7;j++){
        const w=j/7;
        parts.push(between(between(p,b,w),between(b,q,w),w));
      }
      let last=out.at(-1)??origin;
      let valid=true;
      for(const v of parts){
        if(!grid.isWalkable(v.x,v.z)||!grid.hasLineOfSight(last.x,last.z,v.x,v.z)){valid=false;break}
        last=v;
      }
      if(valid){out.push(...parts);added=true;break}
      radius*=.52;
    }
    if(!added)out.push(b);
  }
  if(path.length)out.push(path.at(-1)!);
  return out;
}

export function walkFrame(x:number,z:number,queue:WorldPoint[],distance:number){
  let remaining=distance;
  while(remaining>0&&queue.length){
    const p=queue[0],d=Math.hypot(p.x-x,p.z-z);
    if(d<=remaining+.00001){x=p.x;z=p.z;remaining-=d;queue.shift()}
    else{const a=remaining/d;x+=a*(p.x-x);z+=a*(p.z-z);remaining=0}
  }
  return {x,z};
}

// The filtered key or stick input has a short, frame-rate-independent
// start and stop. Integrate the exponential exactly across a slow frame.
export class Stride {
  x=0;
  z=0;
  clear(){this.x=0;this.z=0}
  step(x:number,z:number,dt:number,instant=false){
    const k=(x||z)?21:37;
    const q=instant?1:-Math.expm1(-k*dt);
    const mag=instant?0:q/(k*dt);
    const vx=x+(this.x-x)*mag,vz=z+(this.z-z)*mag;
    this.x+=(x-this.x)*q;this.z+=(z-this.z)*q;
    if(!x&&!z&&Math.hypot(this.x,this.z)<.03)this.clear();
    return [vx,vz];
  }
}

// The direction of travel reacts immediately, with its own acceleration.
// Carry angular speed through a turn, braking as the torso catches up.
// Keep the original side through the tiny ambiguity at a half turn.
export class WalkTurn{
  private speed=0;
  private aim:number|undefined;
  private last:number|undefined;
  clear(){
    this.speed=0;
    this.aim=this.last=undefined;
  }
  get lead(){return this.speed/10.43}
  pressure(angle:number){
    const u=Math.min(1,Math.max(0,(Math.abs(Math.atan2(Math.sin(angle),Math.cos(angle)))-.527)/1.657));
    return 1-.789*u*u*(3-2*u);
  }
  step(yaw:number,target:number|undefined,dt:number,quiet=false){
    if(this.last!==yaw||quiet)this.clear();
    if(quiet)return target??yaw;
    if(target!==undefined)this.aim=target;
    if(this.aim===undefined||dt<=0)return yaw;
    const goal=this.aim;
    const slices=Math.ceil(dt*120),h=dt/slices,damp=-Math.expm1(-62*h);
    for(let i=0;i<slices;i++){
      const delta=goal-yaw;
      let rest=Math.atan2(Math.sin(delta),Math.cos(delta));
      if(Math.abs(rest)>3.025&&Math.abs(this.speed)>.186&&this.speed*rest<0){
        rest+=Math.sign(this.speed)*2*Math.PI;
      }
      const rate=Math.max(-10.43,Math.min(10.43,15.5*rest));
      const change=(rate-this.speed)*damp;
      const arc=rate*h-change/62;
      this.speed+=change;
      if(rest*(rest-arc)<=0||Math.abs(rest)<.00025&&Math.abs(this.speed)<.005){
        yaw+=rest;this.clear();break;
      }
      yaw+=arc;
    }
    return this.last=yaw;
  }
}

// Looking aside for a few steps should not steer a straight walk into
// a column. Follow a committed turn, a change of input, or the direction
// left when the pointer is released. A brief return glance changes only
// the eyes. The thresholds are angles, independent of the input rate.
export class WalkingGaze{
  private initial:number|null=null;
  begin(yaw:number,moving:boolean){
    this.initial=moving?yaw:null;
  }
  clear(){this.initial=null}
  course(yaw:number,desired:number,down:boolean,forward:boolean){
    const home=this.initial;
    if(home===null)return yaw;
    const arc=(d:number)=>Math.atan2(Math.sin(d),Math.cos(d));
    const next=Math.abs(arc(desired-home)),delta=arc(yaw-home);
    if(!forward||next>.896||!down&&(next>.032||Math.abs(delta)<.0015)){
      this.initial=null;
      return yaw;
    }
    if(!down)return home;
    const u=Math.max(0,Math.min(1,(Math.abs(delta)-.423)/.448));
    return home+delta*u*u*(3-2*u);
  }
}

// A full cycle covers two footprints. Capping the beat rate prevents a
// brisk run or a network correction from turning into many tiny steps.
export function stepLength(speed:number){
  const v=Math.max(0,speed);
  return Math.max(.57+.162*v,v/3.62);
}
export function strideArc(distance:number,dt:number){
  if(dt<=0||distance<=0)return 0;
  return Math.PI*distance/stepLength(distance/dt);
}
