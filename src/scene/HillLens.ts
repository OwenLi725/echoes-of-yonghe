import * as T from "three";
import {HILL_W as W,HILL_H as H,HILL_SCALE as S,scenes,nearbyLight} from "../rituals/lanternHill";
import {CARVED_HILL as site} from "../world/northPlan";
import type {RosewoodMountain} from "./atelier/redHill";

const {clamp,lerp}=T.MathUtils;
const center={x:W/2,y:H/2-5};
const relief=78;
const focal=site.z-S*relief;
const minimum=120;

// All picking and framing use the plane through the six lead figures.
// Nothing changes the scale of the relief or moves the walker.
export class HillLens{
  private readonly ray=new T.Raycaster();
  private readonly sample=new T.Vector2();
  private readonly pivot=new T.Vector3();
  private readonly point=new T.Vector3();
  private readonly focus=new T.Vector2(center.x,center.y);
  private readonly now=this.focus.clone();
  private readonly light=this.focus.clone();
  private readonly wick=this.focus.clone();
  private readonly aim=new T.Vector2();
  private readonly orbit=new T.Vector2();
  private readonly screen={w:1,h:1,x:0,y:0,width:1,height:1};
  private ready=false;
  private selected=-1;
  private rest=1687;
  private zoom=1;
  private current=1687;
  private peek=-1;
  private extra=0;
  private pointer=false;
  private power=.45;
  constructor(private mountain:RosewoodMountain){
    mountain.studying=true;
    mountain.root.visible=true;
  }
  private get ratio(){return this.screen.width/this.screen.height}
  private get fit(){
    const s=scenes[this.selected];
    if(!s)return this.rest;
    return Math.max(s.h*1.02,1.19*s.w/this.ratio);
  }
  private get size(){
    return clamp(this.fit/this.zoom,minimum,Math.max(this.rest,this.fit));
  }
  private get step(){
    return this.current/this.screen.height;
  }
  frame(width:number,height:number,panel:{left:number;top:number;width:number;height:number}){
    const area=this.screen;
    area.w=Math.max(1,width);
    area.h=Math.max(1,height);
    area.width=Math.max(1,panel.width);
    area.height=Math.max(1,panel.height);
    area.x=panel.left+area.width*.5;area.y=panel.top+area.height*.5;
    this.rest=Math.max(H*1.124,1.089*W/this.ratio);
    this.confine();
    if(this.ready)this.current=this.size;
  }
  private confine(){
    // Allow the viewer to reach any face without dragging past the frame.
    if(this.selected>=0)return;
    const halfW=Math.min(W*.5,this.size*this.ratio*.429);
    const halfH=Math.min(H*.5,this.size*.427);
    this.focus.x=clamp(this.focus.x,halfW,W-halfW);
    this.focus.y=clamp(this.focus.y,halfH,H-halfH);
  }
  see(index=-1){
    const s=scenes[index];
    if(this.selected!==index)this.extra=Math.min(891,.716*Math.hypot(
      (s?.x??center.x)-this.now.x,(s?.y??center.y)-this.now.y));
    this.selected=s?index:-1;
    this.pointer=false;
    this.peek=-1;
    this.focus.set(s?.x??center.x,s?s.y-s.h*(index===3?.327:.409):center.y);
    this.light.copy(this.focus);
    this.zoom=1;
    this.aim.set(s?[.069,-.096,-.146,.13,.084][index]:0,s?.061:0);
  }
  // A clue illuminates a region; a deliberate press still opens the story.
  guide(i:number){
    const s=scenes[i];
    if(!s)return;
    const wide=this.current>this.rest*.71&&this.selected===-1;
    this.see();
    this.peek=i;
    this.light.set(s.x,s.y-.419*s.h);
    if(!wide){
      this.zoom=Math.max(1,this.rest/Math.max(561,475/this.ratio));
      this.focus.copy(this.light);
      this.confine();
    }
  }
  twist(dx:number,dy:number){
    if(this.selected===-1){
      if(this.zoom<=1.013)return;
      this.focus.x-=dx*this.step;
      this.focus.y-=dy*this.step;
      this.confine();
      return;
    }
    this.aim.x=clamp(this.aim.x-dx*.0051,-.395,.395);
    this.aim.y=clamp(this.aim.y+dy*.0051,-.219,.331);
  }
  magnify(factor:number,x=this.screen.x,y=this.screen.y){
    if(!Number.isFinite(factor)||factor<=0)return;
    const before=this.size,fit=this.fit;
    const s=scenes[this.selected];
    this.zoom=clamp(this.zoom*factor,s?.668:1,Math.max(1,fit/(s?Math.max(minimum,fit*.856):171)));
    if(!s){
      const scale=(before-this.size)/this.screen.height;
      this.focus.x+=scale*(x-this.screen.x);
      this.focus.y+=scale*(y-this.screen.y);
      this.confine();
    }
    return this.zoom;
  }
  get enlarged(){return this.selected<0&&this.zoom>1.013}
  at(camera:T.PerspectiveCamera,x:number,y:number,touch=false){
    const {w,h}=this.screen;
    this.ray.setFromCamera(this.sample.set(2*x/w-1,1-2*y/h),camera);
    const {direction:d,origin:o}=this.ray.ray;
    if(!this.ready||d.z<.073)return -1;
    const t=(focal-o.z)/d.z;
    const u=.5*W-(o.x+t*d.x-site.x)/S,v=H-(o.y+t*d.y-site.y)/S;
    if(t<=0||u< -48||u>W+48||v< -57||v>H+72)return -1;
    this.pointer=true;
    this.light.set(u,v);
    if(this.selected>=0)return this.selected;
    return nearbyLight(u,v,Math.min(78,this.step*(touch?14:5.6)));
  }
  project(camera:T.PerspectiveCamera,sx:number,sy:number){
    this.point.set(site.x+(.5*W-sx)*S,site.y+(H-sy)*S,focal).project(camera);
    return {x:this.screen.w*(1+this.point.x)*.5,y:this.screen.h*(1-this.point.y)*.5,
      visible:Math.abs(this.point.x)<1&&Math.abs(this.point.y)<1&&this.point.z<1};
  }
  apply(camera:T.PerspectiveCamera,dt:number,quiet:boolean){
    const a=this.screen;
    const jump=quiet||!this.ready;
    const follow=jump?1:-Math.expm1(-7.141*dt);
    const glide=jump?1:-Math.expm1(-11.3*dt);
    this.now.lerp(this.focus,follow);
    this.orbit.lerp(this.aim,glide);
    this.current=lerp(this.current,this.size,follow);
    this.extra=lerp(this.extra,0,jump?1:-Math.expm1(-4.991*dt));
    const lift=Math.min(this.extra,Math.max(0,this.now.distanceTo(this.focus)*1.78));
    const h=this.current+Math.min(lift,Math.max(0,this.rest-this.current));
    this.ready=true;
    // Stepping back is limited by the opposite wall. Increase field
    // of view only after the lens has reached that limit.
    const d=Math.min(3.799,Math.max(.331,h*S*1.423));
    const theta=this.orbit.x,phi=this.orbit.y;
    this.pivot.set(site.x+(.5*W-this.now.x)*S,site.y+(H-this.now.y)*S,focal);
    camera.position.set(-Math.sin(theta)*Math.cos(phi)*d,Math.sin(phi)*d,-Math.cos(theta)*Math.cos(phi)*d).add(this.pivot);
    camera.lookAt(this.pivot);
    camera.near=.027;
    camera.fov=360/Math.PI*Math.atan(.5*h*S*a.h/a.height/d);
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8]=1-2*a.x/a.w;
    camera.projectionMatrix.elements[9]=2*a.y/a.h-1;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
    const part=this.selected>=0;
    const broad=!part&&this.peek<0&&!this.pointer;
    this.power=lerp(this.power,broad?.31:part?.938:1,glide);
    this.wick.lerp(this.light,jump?1:-Math.expm1(-(this.pointer?19.8:7.573)*dt));
    const radius=part?139:broad?587:clamp(h*.16,132,255);
    this.mountain.illuminate(this.wick.x,this.wick.y,radius,this.power);
  }
  close(){this.mountain.close()}
}
