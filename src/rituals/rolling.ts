import type {Ray} from "three";
import {WORLD_PRAYER_WHEELS as rows} from "../world/worldLayout";

const y=1.44, z=-21.2;
const noHit={x:Infinity,y:Infinity};

// In the open courtyard a ray can approach the rack from either side.
// Test the turned body and its shoulders at their real heights. A piece
// of paving behind a wheel is a walk target, never an invisible button.
export function touchingDrum(ray:Pick<Ray,"origin"|"direction">){
  const o=ray.origin,d=ray.direction;
  const a=d.x*d.x+d.z*d.z;
  if(a<=1e-7)return -1;
  let index=-1,nearest=26;
  for(const w of rows){
    const x=o.x-w.x,b=o.z-w.z;
    const along=-(x*d.x+b*d.z)/a;
    const dx=x+d.x*along,dz=b+d.z*along;
    for(const [r,h] of [[.56,.597],[.47,.687],[.302,.769],[.18,.869]]){
      const delta=(r*r-dx*dx-dz*dz)/a;
      if(delta<0)continue;
      const reach=Math.sqrt(delta);
      let start=along-reach,finish=along+reach;
      if(Math.abs(d.y)<1e-6){
        if(Math.abs(o.y-y)>h)continue;
      }else{
        const top=(y+h-o.y)/d.y,bot=(y-h-o.y)/d.y;
        start=Math.max(start,Math.min(top,bot));
        finish=Math.min(finish,Math.max(top,bot));
      }
      if(start>.18&&start<=finish&&start<nearest){index=w.index;nearest=start}
    }
  }
  return index;
}

interface Touch {x:number;y:number}
export function onRail(ray:Pick<Ray,"origin"|"direction">):Touch{
  const d=ray.direction,t=(z-ray.origin.z)/d.z;
  if(!Number.isFinite(t)||t<=0||t>22)return noHit;
  return {x:ray.origin.x+d.x*t,y:ray.origin.y+d.y*t-y};
}

// Clip an entire stroke against the individual drums, including gaps
// between event samples. Every bearing is touched once in travel order.
export class BrushStroke {
  private last:Touch=noHit;
  private when=0;
  private seen=0;
  private first=-1;
  private momentum=0;
  constructor(private hit:(index:number,strength:number,extra:boolean)=>void){}
  pass(p:Touch,now:number){
    const prior=this.last;
    this.last=p;
    const seconds=Math.max(.008,Math.min(.25,(now-this.when)*.001));
    this.when=now;
    if(!Number.isFinite(p.x+p.y))return;
    const begin=prior===noHit?p:prior;
    const vx=p.x-begin.x,vy=p.y-begin.y;
    const rate=Math.abs(vx)/seconds;
    const strength=5.93+5*(1-Math.exp(-rate*.077));
    const dt=Math.abs(vx);
    const boost=Math.min(2.96,rate*.18,dt*13);
    if(this.first!==-1&&boost>this.momentum+.17){
      this.hit(this.first,boost-this.momentum,true);
      this.momentum=boost;
    }
    for(let step=0;step<rows.length;step++){
      const i=vx<0?rows.length-step-1:step;
      if(this.seen&(1<<i))continue;
      const u=begin.x-rows[i].x;
      const time=dt>1e-6?Math.max(0,Math.min(1,-u/vx)):0;
      const offset=Math.abs(u+vx*time);
      if(offset>.69||Math.abs(begin.y+vy*time)>.964-.178*(offset/.69)**4)continue;
      if(prior===noHit)this.first=i;
      this.seen|=1<<i;
      this.hit(i,prior===noHit?7.93:strength,false);
    }
  }
}

// Two thresholds keep a walker hovering near the edge of a drum's
// reach from making the same note repeatedly. Require a fresh approach.
export class WalkBy {
  private last=0;
  clear(){this.last=0}
  move(x:number,pz:number,hit:(i:number)=>void){
    if(Math.abs(pz-z)>2.7||Math.abs(x-11.2)>7.6){this.clear();return}
    for(const w of rows){
      const d=(w.x-x)**2+(pz-z)**2;
      const mask=1<<w.index;
      if(d>2.67**2)this.last&=~mask;
      else if(d<2.34**2&&!(this.last&mask)){
        this.last|=mask;
        hit(w.index);
      }
    }
  }
}
