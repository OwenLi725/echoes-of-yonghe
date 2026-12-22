import * as T from "three";
import {homeward} from "./homeward";
import type {HumanAvatarRig} from "../avatarRig";
import type {Treads} from "./treads";
import {createPrayerWheelBank} from "../../rituals/tactileRituals";
import {companions,EaveChorus,valid} from "../../rituals/eaveChorus";
import {MAIN_HALL_TERRACE as mt} from "../../world/worldLayout";
import type {Season} from "../../types/sanctuary";
import {mainRoof} from "../roofProfile";
import type {RidgeMark} from "./ridgeMarks";

const clamp=T.MathUtils.clamp;
const centers=[.344,.386,.367,.369,.302,.369,.388,.411];
// Read the actual assembly after the roof and the socket rotations have
// been applied. No other court, date or room state participates in a riddle.
export function eaveFigures(marks:readonly RidgeMark[],shapes:ReadonlyMap<string,T.Mesh>){
  const models:T.Mesh[]=[];
  const guides=companions.map(({id},index)=>{
    const row=marks.find(m=>m.piece===id&&m.frame.elements[12]>0&&m.frame.elements[14]>mainRoof.z);
    const model=shapes.get(id);
    if(!row||!model)throw Error("Missing south-east guardian "+id);
    model.matrixWorld.copy(row.frame);
    model.matrixWorld.elements[13]+=mt.elevation;
    models.push(model);
    const p=new T.Vector3(0,centers[index],0).applyMatrix4(row.frame);
    p.y+=mt.elevation;
    return p;
  });
  return {guides,models};
}
export const skies=[
  {name:"晴光",light:"noon",sky:"sunny"},
  {name:"初雪",light:"noon",sky:"snow"},
  {name:"晨雾",light:"dawn",sky:"mist"}
] as const;
export const vistas=[
  {name:"沿中轴望北",from:[14.558,15.901,-38.877],to:[1.116,8.211,-120.674],field:24},
  {name:"金瓦与飞檐",from:[19.631,6.811,-20.4],to:[6.071,9.069,-33.5],field:45},
  {name:"山花与垂莲",from:[19.3,12.76,-32.691],to:[10.43,12.284,-37.72],field:34},
  {name:"龙纹瓦当",from:[2.284,7.441,-25.846],to:[1.825,7.433,-26.596],field:28},
  {name:"檐下看斗拱",from:[14.871,6.013,-29.312],to:[13.145,6.983,-31.692],field:49},
  {name:"鸱吻衔脊",from:[10.028,14.856,-35.242],to:[10.414,14.196,-37.816],field:43},
  {name:"回望雍和门",from:[-12.98,15.1,-28.21],to:[.22,2.117,-5.684],field:42.7},
] as const;
const frame=()=>companions.map(()=>new T.Vector3());
export class EaveLens{
  readonly wheels=createPrayerWheelBank();
  readonly aim=new T.Vector3();
  readonly id="eaves";
  readonly inside=false;
  readonly quiet=false;
  readonly targets=frame();
  readonly tops=frame();
  readonly toes=frame();
  readonly track:T.CatmullRomCurve3;
  private readonly axis:number;
  private camera?:T.PerspectiveCamera;
  private readonly caster=new T.Raycaster();
  private readonly pointer=new T.Vector2();
  private readonly guides:T.Vector3[];
  private readonly seen=new T.Vector3();
  revision=0;
  focus=0;
  view=-1;
  sky=0;
  width=1;
  height=1;
  center=3.5;
  zoom=0;
  yaw=0;
  rise=0;
  private along=this.center;
  private magnify=0;
  private angle=0;
  private lift=0;
  private scenicZoom=0;
  private lastAspect=0;
  private load=0;
  private steps=0;

  constructor(private readonly row:ReturnType<typeof eaveFigures>,readonly hunt:EaveChorus,readonly reduced:boolean,public season:Season){
    const guides=this.guides=row.guides;
    this.track=new T.CatmullRomCurve3(guides,false,"catmullrom",.45);
    const t=this.seen.subVectors(guides[7],guides[0]);
    this.axis=Math.atan2(-t.z,t.x);
    if(hunt.showing){this.mark(hunt.target,true);this.settle()}
    else this.mark(hunt.count?hunt.target:3.5,false);
    this.along=this.center;
  }
  get chapter(){return skies[this.sky]}
  get picture(){return this.view>=0}
  get title(){
    return this.picture?vistas[this.view].name:
      this.hunt.showing?companions[this.hunt.target].name:
      this.hunt.complete&&valid(this.hunt.last)?companions[this.hunt.last].name:"檐上寻兽";
  }
  // A horn or a tip can extend into a neighbouring button when seen
  // obliquely. Test the actual triangles first. Use the larger touch
  // rectangles only when the pointer falls in empty space.
  pick(x:number,y:number){
    if(!this.camera||this.picture)return -1;
    this.caster.setFromCamera(this.pointer.set(x*2-1,1-y*2),this.camera);
    const hit=this.caster.intersectObjects(this.row.models,false)[0];
    return hit?this.row.models.indexOf(hit.object as T.Mesh):-1;
  }
  get current(){return Math.round(this.along)}
  get span(){return this.width/.68}
  centerRow(){
    const a=this.lastAspect;
    const i=this.hunt.target;
    this.mark(a>=1.27||this.hunt.complete?3.5:clamp(i+(this.hunt.count%2?.47:-.47),.76,6.24),false);
  }
  mark(i:number,near:boolean){
    this.center=clamp(i,0,7);this.zoom=near?.883:0;
    this.yaw=near?.279:0;this.rise=near?.014:0;
    if(this.reduced)this.settle();
  }
  private settle(){
    this.along=this.center;this.magnify=this.zoom;this.angle=this.yaw;this.lift=this.rise;
  }
  look(spot:number){
    this.view=spot<0?-1:spot%vistas.length;
    this.scenicZoom=0;
    this.steps=0;
    this.load=0;
    this.settle();this.revision++;
  }
  nextLight(){this.sky=(this.sky+1)%skies.length;this.revision++}
  move(by:number){
    if(this.picture){this.look((this.view+vistas.length+by)%vistas.length);return}
    const target=by<0?Math.ceil(this.center-.005)-1:Math.floor(this.center+.005)+1;
    this.center=clamp(target,0,7);
    this.zoom=Math.max(.337,this.zoom);
    if(this.reduced)this.settle();
  }
  turn(dx:number,dy:number,orbit:boolean){
    if(this.picture)return;
    if(orbit)this.yaw=clamp(this.yaw+dx*2.7,-.371,.574);
    else this.center=clamp(this.center-dx*this.span,0,7);
    this.rise=clamp(this.rise+dy*1.382,-.165,.344);
    if(this.reduced)this.settle();
  }
  enlarge(delta:number){
    if(!Number.isFinite(delta))return;
    if(this.picture){this.scenicZoom=clamp(this.scenicZoom+delta,0,1);return}
    this.zoom=clamp(this.zoom+delta,0,1);
    if(this.reduced)this.settle();
  }
  get close(){return (this.picture?this.scenicZoom:this.zoom)>.535}
  advance(seconds:number){
    if(!Number.isFinite(seconds))return;
    const t=Math.max(0,Math.min(seconds,.126));
    if(this.view===6&&!this.reduced)this.steps+=t;
    // Keep a constant upper speed on a long pan while retaining a soft
    // arrival at a selected figure. Damping is expressed per second.
    const blend=this.reduced?1:1-Math.exp(-11.82*t);
    const limit=this.reduced?7:t*(6.83-2.65*this.magnify);
    this.along+=clamp((this.center-this.along)*blend,-limit,limit);
    const far=Math.abs(this.center-this.along)>.92;
    this.magnify+=((far&&!this.reduced?Math.min(.41,this.zoom):this.zoom)-this.magnify)*blend;
    this.angle+=(this.yaw-this.angle)*blend;
    this.lift+=(this.rise-this.lift)*blend;
    this.load+=(this.scenicZoom-this.load)*blend;
  }
  apply(camera:T.PerspectiveCamera,viewportHeight=typeof innerHeight==="number"?innerHeight:900){
    this.camera=camera;
    const a=camera.aspect;
    const compact=a>1&&viewportHeight<=490;
    if(this.lastAspect!==a){
      const first=this.lastAspect===0;
      const reframe=!first&&!this.zoom&&!this.hunt.hinted&&((a>=1.27)!==(this.lastAspect>=1.27));
      this.lastAspect=a;this.revision++;
      if((first||reframe)&&!this.hunt.showing&&!this.picture){this.centerRow();this.settle()}
    }
    camera.near=.023;
    if(this.picture){
      const scenic=vistas[this.view];
      camera.position.fromArray(scenic.from);
      this.aim.fromArray(scenic.to);
      camera.fov=Math.min(94,scenic.field*Math.max(1,Math.min(1.812,(scenic.field<35?1.13:1.415)/a))*(1-.36*this.load));
      this.focus=this.view===3||this.view===5?camera.position.distanceTo(this.aim):0;
      camera.lookAt(this.aim);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
      return;
    }
    const blend=this.magnify;
    const wide=a>=1.27?Math.max(compact?3.939:3.03,6.44/a):Math.max(3.721,2.38/a);
    // Leave room for the second row of bells on tablets and split
    // windows. Reserve this space even while the answer text is short.
    const short=a*viewportHeight<=850?289:241;
    const inset=compact?1.747:Math.min(2.545,.741/Math.max(.164,1-short/viewportHeight));
    const close=Math.max(inset,1.133,1.31/a);
    this.height=wide+(close-wide)*blend;this.width=this.height*a;
    this.track.getPoint(this.along/7,this.aim);
    this.aim.y+=.074*(1-blend)+this.height*(compact?-.022:-.036);
    const pitch=.079+this.lift,yaw=this.axis+.043+this.angle;
    const distance=Math.max(1.857,Math.min(5.88,1.39+.945*this.width)*(1-blend)+2.062*blend);
    const r=distance*Math.cos(pitch);
    camera.position.set(this.aim.x+r*Math.sin(yaw),this.aim.y+distance*Math.sin(pitch),this.aim.z+r*Math.cos(yaw));
    camera.fov=360/Math.PI*Math.atan(.5*this.height/distance);
    camera.lookAt(this.aim);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    this.focus=distance;
    for(let i=0;i<8;i++){
      const point=this.guides[i];
      this.targets[i].copy(point).project(camera);
      this.tops[i].copy(point);this.tops[i].y+=.396;this.tops[i].project(camera);
      this.toes[i].copy(point);this.toes[i].y-=.315;this.toes[i].project(camera);
    }
  }
  touchBounds(i:number,w:number,h:number){
    const p=this.targets[i],cx=w*(1+p.x)/2;
    if(p.z<=0||p.z>1||cx<-w*.38||cx>w*1.38)return;
    const top=(1-this.tops[i].y)*h*.5,bottom=(1-this.toes[i].y)*h*.5;
    const loose=Math.max(22,(bottom-top)*.455);
    const gap=(by:number)=>{
      const q=this.targets[i+by];
      return !q||q.z<=0||q.z>1?loose:Math.min(loose,by*(q.x-p.x)*w*.2499);
    };
    const x0=Math.max(0,cx-gap(-1)),x1=Math.min(w,cx+gap(1));
    const cy=(top+bottom)/2,height=Math.max(44,bottom-top);
    if(!(x1-x0>12&&cy>10&&cy<h-10))return;
    return {x:(x0+x1)/2,y:cy,width:x1-x0,height};
  }
  pose(cast:readonly {def:{id:string};rig:HumanAvatarRig}[],dt:number,treads?:Treads){
    for(const n of cast)n.rig.group.visible=false;
    if(this.view===6)homeward(cast,this.steps,dt,treads);
  }
}
