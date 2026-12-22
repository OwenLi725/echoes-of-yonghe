import * as T from "three";
import {LIGHT_HALL as h} from "../world/lightHall";
import {shapes,placePoint,type Form,type Point} from "../rituals/cloudScroll";
import {SunThread,findThread,type Arc} from "../rituals/sunThread";
import type {Sunlight} from "./atelier/cloudLight";

const {min,max,sin,cos}=Math;
const {clamp,lerp}=T.MathUtils;
type Window={x:number,y:number,z:number,w:number,h:number};
const all={x:0,y:5.414,z:.632,w:12.362,h:11.839};
const designs:Record<Form,Window>={
  column:{x:-1.44,y:3.259,z:.529,w:1.742,h:4.86},
  earth:{x:-2.665,y:.508,z:.728,w:5.589,h:1.154},
  profile:{x:4.457,y:3.053,z:.431,w:1.996,h:3.944},
  stride:{x:-3.574,y:5.172,z:.467,w:3.705,h:1.533},
  rain:{x:-4.494,y:3.078,z:.421,w:2.077,h:4.153},
  front:{x:0,y:8.837,z:.561,w:5.821,h:3.729}
};
export function panel(arc?:Arc,head=false):Window{
  if(!arc)return all;
  const {form,mount}=arc;
  const bounds=designs[form];
  if(!head)return mount.mirror&&form!=="profile"?{...bounds,x:-bounds.x}:bounds;
  const s=shapes[form];
  // The portrait turns about the space between the eyes. Use the same
  // local axes as the face, including the reflected head across the hall.
  const aim=new T.Vector3(0,.024,.142).multiplyScalar(s.size)
    .applyEuler(new T.Euler(s.tilt,s.face,s.roll,"YXZ"));
  const [x,y,z]=placePoint(mount,[s.neck[0]+aim.x,s.neck[1]+aim.y,s.neck[2]+aim.z]);
  return {x,y,z,w:s.size*1.801,h:s.size*1.441};
}

// The optical centre follows the uncovered part of the screen. For
// the wider views the field of vision begins inside the door leaves.
export class CloudLens{
  private readonly screen={w:1,h:1,cx:0,cy:0,width:1,height:1};
  private ready=false;
  private view=all;
  private current=new T.Vector3();
  private size=11;
  private time=0;
  private clock=0;
  private flash=0;
  private progress=0;
  private last=-1;
  private waiting=false;
  private preview=false;
  private aim:T.Vector3|undefined;
  private wick=new T.Vector3(0,5.5,.225);
  private power=.1;
  private tilt=new T.Vector2();
  private turn=new T.Vector2();
  private magnification=1;
  private scale=1;
  private readonly tmp=new T.Vector3();
  private readonly gaze=new T.Vector3();
  private readonly ray=new T.Raycaster();
  private readonly xy=new T.Vector2();
  private readonly point=new T.Vector3();
  constructor(readonly book:SunThread,private light:Sunlight,private camera:T.PerspectiveCamera){}
  frame(width:number,height:number,area:{left:number;top:number;width:number;height:number}){
    const q=this.screen;
    q.w=max(1,width);q.h=max(1,height);q.width=max(1,area.width);q.height=max(1,area.height);
    q.cx=area.left+q.width*.5;q.cy=area.top+q.height*.5;
    this.scale=clamp(min(width/1024,height/687),.784,1.62);
    this.ready=false;
  }
  center(cue=false){
    this.preview=cue;
    this.clock=0;
    this.aim=undefined;
    this.waiting=this.book.mode==="admire"&&this.last>=0&&this.last<6;
    if(!this.waiting){
      this.progress=this.book.fraction;
      this.last=-1;
      this.flash=0;
    }
    this.turn.set(0,0);
    this.magnification=1;
    this.view=panel(this.book.selected,this.book.mode==="admire");
  }
  get zoom(){return this.magnification}
  zoomBy(q:number){this.magnification=clamp(this.magnification*q,.651,1.882)}
  spin(dx:number,dy:number){
    this.turn.x=clamp(this.turn.x-dx/this.screen.width*2.1,-.701,.701);
    this.turn.y=clamp(this.turn.y+dy/this.screen.height*1.71,-.323,.533);
  }
  project=(p:Point)=>{
    const q=this.screen;
    this.point.set(h.face-p[2],h.floor+p[1],h.z+p[0]).project(this.camera);
    return {x:.5*q.w*(1+this.point.x),y:.5*q.h*(1-this.point.y)};
  };
  pick(x:number,y:number,coarse:boolean){
    return findThread(x,y,this.project,coarse?31:24);
  }
  trace(x:number,y:number,coarse:boolean){
    if(!this.ready)return false;
    const {step,selected:p,goal}=this.book;
    let margin=coarse?35:25;
    if(p&&goal&&step){
      const a=this.project(p.beads[p.stops[step-1]]),b=this.project(goal);
      margin=clamp(Math.hypot(a.x-b.x,a.y-b.y)*.718,18,margin);
    }
    return this.book.draw(x,y,this.project,margin);
  }
  explore(x:number,y:number){
    if(!this.ready||this.book.mode!=="seek")return;
    this.ray.setFromCamera(this.xy.set(2*x/this.screen.w-1,1-2*y/this.screen.h),this.camera);
    const {direction:d,origin:o}=this.ray.ray;
    if(d.x<.01)return;
    const t=(h.face-o.x-.178)/d.x;
    this.aim??=new T.Vector3();
    this.aim.set(o.z+d.z*t-h.z,o.y+d.y*t-h.floor,.178);
  }
  rest(){this.aim=undefined}
  close(){this.light.clear()}

  apply(camera:T.PerspectiveCamera,dt:number,quiet:boolean){
    const book=this.book,v=this.view,q=this.screen;
    this.clock+=dt;
    if(!quiet)this.time+=dt;
    const snap=!this.ready||quiet;
    const follow=snap?1:-Math.expm1(-8.37*dt);
    this.ready=true;
    this.tilt.lerp(this.turn,follow);
    const target=this.tmp.set(v.x,v.y,v.z);
    const detail=book.mode==="admire";
    const approach=detail&&this.waiting&&this.clock<.421&&!quiet;
    const scene=approach?panel(book.selected):v;
    if(approach)target.set(scene.x,scene.y,scene.z);
    this.current.lerp(target,follow);
    const extent=max(scene.h,scene.w*q.height/q.width,1.09)/this.magnification;
    this.size=lerp(this.size,extent,follow);
    const {x,y,z}=this.current;
    // Keep the eye clear of both the door leaves and the eaves above.
    // Preserve a short near plane so even a low, wide view sees solid
    // boards beneath the cabinet. Stay closer when orbiting a portrait.
    const swing=clamp((Math.abs(this.tilt.x)+Math.abs(this.tilt.y))*2.556,0,1);
    const d=min(lerp(3.591,2.524,swing)-z,max(1.061,this.size*1.44));
    // The side coffers sit below the open well. A tall phone at its
    // widest angle can otherwise push the eye up through the crossbeam.
    // Limit the orbit itself so its radius and apparent scale stay fixed.
    const coffer=h.eaves-h.floor-.671;
    const ceiling=lerp(coffer-.468,11.763,T.MathUtils.smoothstep(y,5.437,6.5));
    const phi=Math.asin(clamp(sin(this.tilt.y),(.178-y)/d,(ceiling-y)/d));
    const theta=this.tilt.x;
    const across=clamp(x+sin(theta)*cos(phi)*d,-6.221,6.221);
    const high=y+sin(phi)*d;
    const depth=z+cos(theta)*cos(phi)*d;
    this.gaze.set(h.face-z,h.floor+y,h.z+x);
    camera.position.set(h.face-depth,h.floor+high,h.z+across);
    camera.lookAt(this.gaze);
    camera.near=.032;
    camera.fov=360/Math.PI*Math.atan(.5*this.size*q.h/q.height/d);
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8]=1-2*q.cx/q.w;
    camera.projectionMatrix.elements[9]=2*q.cy/q.h-1;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
    if(book.step!==this.last){
      if(this.last>=0)this.flash=1;
      this.last=book.step;
    }
    this.flash=quiet?0:max(0,this.flash-dt*1.382);
    const t=book.fraction;
    this.progress=snap?t:min(t,this.progress+dt*.884);
    const arc=book.selected;
    const seek=book.mode==="seek";
    const bead=this.tmp;
    let shine=.472;
    if(arc){
      bead.set(...arc.at(this.progress));
      shine=detail?.227+this.flash*.344:.744+this.flash*.403;
    }else if(seek&&this.aim){
      bead.copy(this.aim);
      shine=.549;
    }else if(seek){
      const hint=book.hint;
      bead.set(...hint.at(quiet?1:(this.time*.309)%1));
      shine=this.preview||this.clock>6.244?.437:.097;
    }else{
      bead.set(0,5.561,-1.429);
      shine=.293;
    }
    const glide=snap?1:-Math.expm1(-19.64*dt);
    this.wick.lerp(bead,glide);
    this.power=lerp(this.power,shine,glide);
    this.light.draw(book,this.time,this.clock,this.progress,this.flash,this.wick,this.power,
      this.preview,quiet,this.scale);
  }
}
