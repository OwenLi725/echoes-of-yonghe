import * as T from "three";
import {LENS} from "../world/overlookPlan";
import {type Scroll,frameStars,landmarks,position,rad,turnTo,type Eye} from "../rituals/starPaths";

const {clamp,lerp}=T.MathUtils;
const above=(a:number)=>clamp(a,10*rad,85*rad);
export interface WindowBox{w:number;h:number;top:number;left:number;bottom:number;right:number}
const initial:WindowBox={w:1024,h:768,top:92,left:0,bottom:125,right:0};
const focus=(h:number,scale:number)=>2*Math.atan(h/(2*scale))/rad;
const magnify=(h:number,fov:number)=>h/(2*Math.tan(fov*rad*.5));

// A real perspective view of the same sphere that is visible in the courts.
// The telescope follows the chosen azimuth and elevation. The eye is raised
// just above the nearest pine needles, looking through the opening between
// them. No separate background or artificial coordinates for the puzzle.
export class SkyWatch{
  index:Scroll=0;
  active=false;
  wide=false;
  private area=initial;
  private goal:Eye=frameStars(0,1024,768,92,0,125,0);
  private eye={...this.goal};
  private home={...this.goal};
  private stars:T.Vector3[]=[];
  private rate=18;
  changed=false;

  private setFrame(snap:boolean){
    const {w,h,top,left,bottom,right}=this.area;
    this.home=frameStars(this.index,w,h,top,left,bottom,right,this.wide);
    Object.assign(this.goal,this.home);
    this.changed=false;
    if(snap)Object.assign(this.eye,this.home);
  }
  open(i:Scroll,area:WindowBox){
    this.index=i;
    this.stars=landmarks(i);
    this.area={...area};
    this.wide=false;this.active=true;
    this.setFrame(true);
  }
  resize(area:WindowBox,snap=true){
    if((Object.keys(area) as (keyof WindowBox)[]).every(k=>Math.abs(this.area[k]-area[k])<.5))return;
    this.area={...area};
    if(this.active)this.setFrame(snap);
  }
  reset(snap=false){
    this.rate=9;
    this.setFrame(snap);
  }
  reveal(on=true,quiet=false){
    this.wide=on;
    this.rate=this.index===3&&on?3.96:7.92;
    this.setFrame(quiet);
  }
  close(){
    this.active=false;
    this.wide=this.changed=false;
    this.stars=[];
  }
  get az(){return this.eye.az}
  get alt(){return this.eye.alt}
  get zoom(){return this.eye.zoom}
  get settled(){
    const q=this.eye,g=this.goal;
    return Math.abs(q.zoom-g.zoom)<.0074&&Math.abs(turnTo(q.az-g.az))<.0007&&Math.abs(q.alt-g.alt)<.0007;
  }
  point(i:number){
    if(!this.stars[i])return {x:0,y:0,visible:false};
    return position(this.eye,this.stars[i]);
  }
  turn(dx:number,dy:number,factor=1){
    if(!this.active||!Number.isFinite(dx+dy+factor)||factor<=0)return;
    this.rate=26;
    const g=this.goal,{h}=this.area;
    // Camera motion follows a finger. Limit azimuth speed near the zenith.
    const d=Math.max(g.scale,91);
    g.az=turnTo(g.az-Math.atan(dx/d)/Math.max(.154,Math.cos(g.alt)));
    g.alt=above(g.alt+Math.atan(dy/d));
    const min=magnify(h,Math.max(102,this.home.fov));
    const max=magnify(h,1.91);
    g.scale=clamp(g.scale*factor,min,max);
    g.zoom=g.scale/this.home.scale;
    g.fov=focus(h,g.scale);
    this.changed=true;
  }
  face(i:number,snap=false){
    const p=this.stars[i];if(!p)return;
    this.rate=9;
    this.goal.az=Math.atan2(p.x,-p.z);
    this.goal.alt=Math.asin(p.y);
    this.changed=true;
    if(snap)Object.assign(this.eye,this.goal);
  }
  apply(camera:T.PerspectiveCamera,dt:number,quiet:boolean){
    if(!this.active)return;
    const a=this.eye,b=this.goal,{w,h}=this.area;
    // Interpolate logarithmic angular scale. In particular the three stars
    // of Orion must recede together when the rest of the figure is revealed.
    if(quiet)Object.assign(a,b);
    else{
      const f=-Math.expm1(-this.rate*Math.max(0,dt));
      a.az=turnTo(a.az+f*turnTo(b.az-a.az));
      a.alt=lerp(a.alt,b.alt,f);
      a.scale*=Math.exp(Math.log(b.scale/a.scale)*f);
      a.zoom=a.scale/this.home.scale;
      a.fov=focus(h,a.scale);
      a.cx=lerp(a.cx,b.cx,f);a.cy=lerp(a.cy,b.cy,f);
    }
    camera.position.set(LENS.x,7.342,LENS.z);
    camera.rotation.set(a.alt,-a.az,0,"YXZ");
    camera.fov=a.fov;
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8]=1-2*a.cx/w;
    camera.projectionMatrix.elements[9]=2*a.cy/h-1;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
  }
}
