import * as T from "three";
import {smooth,type P} from "./atelier/carver";
import {EAST_BELL,WEST_DRUM,type TowerKind,drumHeight,faceZ} from "../world/towerPlan";
import {NORTH} from "../world/northPlan";
import {isTablet,type PressLens} from "../rituals/gardenPress";
import {atDesk,stele} from "../world/pressPlan";
import type {NorthStudy} from "../rituals/northernArts";

import type {HallKey} from "../types/sanctuary";
import {LOT_TABLES,COUNTING_DESK as table} from "../world/worldLayout";
import {HANGINGS} from "../world/gatePlan";
import {LUTE,type GateDetail} from "../rituals/lute";
export type WheelLens="wheels"|"inlay";
export type ShrineLens="ding"|"incense"|"lions"|"turret";
export type SceneDetail=PressLens|"observatory"|"starWheel"|"sphere"|import("../rituals/fourSounds").EchoVoice|HallKey|"beads"|"tea"|"chant"|"radiance"|GateDetail|ShrineLens|WheelLens|NorthStudy|TowerKind;
import {teaLens} from "./atelier/teaLens";
import type {CloudLens} from "./CloudLens";
import type {HillLens} from "./HillLens";
import type {TeaService} from "../rituals/teaService";
const clamp=T.MathUtils.clamp;

// Sizes are measured in the plane through the subject. A small display
// may sacrifice the flanking details but always has room for the focus.
interface Frame {
  court:0|1|2|TowerKind|"hall"|"censer"|"rail"|"reception"|"westWall"|"eastWall"|"lute"|"desk"|"arch"|"river"|"night"|"stone"|"press"|"mounted";
  from:P;
  to:P;
  height:number;
  width:number;
  pan:number;
  tilt:number;
}
const seated=(x:number):Frame=>({
  court:0,from:[x*.78,3.51,2.571],to:[x,3.372,-2.632],height:3.566,width:2.972,pan:.471,tilt:.163
});
const king=(i:number):Frame=>{
  const h=HANGINGS[i],s=Math.sign(h.x);
  return {court:s<0?"westWall":"eastWall",from:[s*4.36,2.965,h.z],to:[h.x,3.1,h.z],
    height:3.863,width:2.749,pan:.286,tilt:.151};
};
const desk=(hall:HallKey):Frame=>{
  const {x,y,z}=LOT_TABLES[hall];
  return {court:"desk",from:[x+.404,y+2.109,z+2.089],to:[x+.009,y+1.323,z+.047],
    height:1.625,width:1.376,pan:.33,tilt:.139};
};
const tablet=(side:number):Frame=>{
  const {x,z}=stele;
  const a=side*Math.PI/2;
  return {court:"stone",from:[x+2.877*Math.sin(a),2.853,z+2.877*Math.cos(a)],
    to:[x,2.853,z],height:4.996,width:2.997,pan:.637,tilt:.342};
};
export const frames:Record<Exclude<SceneDetail,"tea">,Frame>={
  inkSouth:tablet(0),inkEast:tablet(1),inkNorth:tablet(2),inkWest:tablet(3),
  printDesk:{court:"press",from:atDesk(0,2.025,.077),to:atDesk(0,.883,.043),
    height:.424,width:.301,pan:0,tilt:0},
  inkAlbum:{court:"mounted",from:atDesk(0,1.162,.583),to:atDesk(0,1.091,-.213),
    height:.597,width:1.136,pan:.578,tilt:.212},
  observatory:{court:"night",from:[-28.468,2.362,-50.842],to:[-31.017,1.55,-52.96],
    height:2.651,width:2.566,pan:.947,tilt:.39},
  starWheel:{court:"night",from:[38.6,3.763,-10.523],to:[38.6,1.183,-10.6],
    height:2.182,width:2.175,pan:0,tilt:0},
  sphere:{court:"night",from:[38.784,3.003,-8.096],to:[38.6,2.09,-10.6],
    height:2.023,width:2.017,pan:3.149,tilt:.709},
  wind:{court:"arch",from:[.024,3.354,40.546],to:[0,3.796,37.71],
    height:1.972,width:3.337,pan:0,tilt:0},
  drops:{court:"river",from:[4.184,2.951,17],to:[6.731,.563,17],
    height:2.059,width:3.57,pan:0,tilt:0},
  wood:{court:"hall",from:[.738,2.81,-32.846],to:[-.439,2.086,-34.141],
    height:1.238,width:1.444,pan:0,tilt:0},
  beads:{court:"hall",
    from:[table.x+.038,table.y+table.top+.752,table.z+.373],
    to:[table.x,table.y+table.top+.008,table.z+.036],height:.606,width:.768,pan:0,tilt:0},
  love:desk("love"),career:desk("career"),luck:desk("luck"),
  smile:{court:"reception",from:[.066,2.449,-.879],to:[0,2.648,-4.516],
    height:3.564,width:3.024,pan:.274,tilt:.161},
  robe:{court:"reception",from:[.287,3.269,-2.616],to:[0,3.248,-4.315],
    height:1.487,width:1.24,pan:.63,tilt:.317},
  eastKing:king(0),southKing:king(1),westKing:king(2),northKing:king(3),
  pegs:{court:"lute",from:[-5.411,2.087,LUTE.z+.214],to:[LUTE.x,2.141,LUTE.z],
    height:1.863,width:.789,pan:.637,tilt:.171},
  strings:{court:"lute",from:[-5.892,1.654,LUTE.z],to:[LUTE.x,1.66,LUTE.z],
    height:.565,width:.439,pan:0,tilt:0},
  wheels:{court:"rail",from:[11.2,1.917,-13.267],to:[11.2,1.623,-21.2],
    height:3.966,width:12.491,pan:0,tilt:0},
  inlay:{court:"rail",from:[11.511,1.681,-18.655],to:[11.2,1.44,-21.2],
    height:2.271,width:1.993,pan:.426,tilt:.221},
  incense:{court:"censer",from:[2.571,2.037,-12.165],to:[0,1.048,-10.818],
    height:2.46,width:2.298,pan:.755,tilt:.198},
  ding:{court:"censer",from:[.697,2.911,-7.733],to:[0,2.246,-12.6],
    height:4.931,width:2.941,pan:3.167,tilt:.461},
  lions:{court:"censer",from:[.87,1.872,-10.856],to:[0,1.809,-12.452],
    height:1.663,width:1.941,pan:3.167,tilt:.257},
  turret:{court:"censer",from:[-.743,3.473,-10.383],to:[0,3.409,-12.48],
    height:2.421,width:1.812,pan:3.167,tilt:.409},
  radiance:{court:"hall",from:[0,3.645,-36.011],to:[0,4.845,-43.592],
    height:6.37,width:11.44,pan:.33,tilt:.11},
  chant:{court:"hall",from:[.463,3.017,-31.816],to:[0,1.941,-34.2],
    height:1.646,width:2.823,pan:.781,tilt:.281},
  bell:{court:"bell",from:EAST_BELL.place([1.237,5.924,2.786]),to:EAST_BELL.place([.303,5.698,.038]),
    height:2.814,width:3.718,pan:.352,tilt:.147},
  drum:{court:"drum",from:WEST_DRUM.place([.633,5.813,2.694]),to:WEST_DRUM.place([0,drumHeight,faceZ-.089]),
    height:2.346,width:2.332,pan:.38,tilt:.166},
  flower:{court:0,from:[.408,2.727,1.934],to:[0,2.474,-.216],height:1.553,width:1.461,pan:.838,tilt:.188},
  longevity:{court:0,from:[.387,3.648,2.661],to:[0,3.569,-2.802],height:4.072,width:3.146,pan:.477,tilt:.148},
  healing:seated(-3.363),
  voice:seated(3.363),
  bells:{court:1,from:[-4.228,2.923,1.164],to:[-7.99,2.716,1.024],height:1.969,width:3.667,pan:.37,tilt:.12},
  teacher:{court:1,from:[1.14,4.772,5.307],to:[0,5.526,-3.283],height:7.68,width:6.571,pan:.32,tilt:.164},
  teaching:{court:1,from:[-1.168,6.236,2.525],to:[0,6.318,-1.965],height:4.446,width:2.675,pan:.61,tilt:.114},
  lotus:{court:2,from:[-1.038,4.967,3.695],to:[0,3.913,-3.296],height:5.76,width:6.817,pan:.477,tilt:.114},
  blessing:{court:2,from:[1.057,12.073,4.336],to:[0,12.493,-1.779],height:10.431,width:9.094,pan:.401,tilt:.194},
  crown:{court:2,from:[-1.293,17.887,3.525],to:[0,17.834,-3.178],height:6.971,width:5.167,pan:.527,tilt:.182},
  standing:{court:2,from:[0,11.77,4.667],to:[0,11.327,-3.661],height:24.119,width:10.676,pan:.203,tilt:.041},
};

const narrowWind:Frame={...frames.wind,from:[0,4.512,39.949],width:3.196};
const narrowBell:Frame={...frames.bell,
  from:EAST_BELL.place([.668,5.92,2.859]),to:EAST_BELL.place([.464,5.67,.034]),width:4.244};

// The camera moves to the actual three-dimensional object. Neither the
// visitor's position nor the saved orbit is changed by looking closely.
export class RitualView {
  private view:SceneDetail|null=null;
  cloud?:CloudLens;
  enterLight(lens:CloudLens){
    this.view=null;
    this.active=false;
    this.amount=1;
    this.cloud=lens;
  }
  leaveLight(camera:T.PerspectiveCamera){
    this.cloud?.close();
    this.cloud=undefined;
    this.amount=0;
    camera.near=.25;
    camera.updateProjectionMatrix();
  }
  hill?:HillLens;
  enterMountain(lens:HillLens){
    this.view=null;
    this.active=false;
    this.amount=1;
    this.hill=lens;
  }
  leaveMountain(camera:T.PerspectiveCamera){
    this.hill?.close();
    this.hill=undefined;
    this.amount=0;
    camera.near=.25;
    camera.updateProjectionMatrix();
  }
  private wheelX=11.2;
  aimAtWheel(x:number){this.wheelX=x}
  private active=false;
  private remote=false;
  private amount=0;
  private distanceCorrection=0;
  private destination=new T.Vector3();
  private target=new T.Vector3();
  private rotation=new T.Quaternion();
  private mat=new T.Matrix4();
  private up=new T.Vector3(0,1,0);
  private orbit=new T.Spherical();
  private back=new T.Vector3();
  private next=new T.Vector3();
  private aim=new T.Vector3();
  private oldFrom=new T.Vector3();
  private oldTo=new T.Vector3();
  private oldAngle=50;
  private angle=50;
  private goalTall=1;
  private across=0;
  private span=1;
  private goalCentre=0;
  private tall=1;
  private centre=0;
  private offset=0;
  private elapsed=1;
  private duration=.78;
  private control=new T.Vector3(0,0,1);
  private current=new T.Vector3(0,0,1);

  open(subject:SceneDetail|null,slow=false,remote=false){
    if(this.active&&subject==="sphere"&&this.view===subject){this.control.set(0,0,1);return}
    const roam=!!subject&&subject!=="tea"&&this.active&&!!this.view&&this.view!=="tea"&&
      frames[subject].court===frames[this.view].court;
    this.active=!!subject;
    if(subject){
      this.remote=remote;
      this.view=subject;
      this.control.set(0,0,1);
      this.current.copy(this.control);
      this.oldFrom.copy(this.destination);
      this.oldTo.copy(this.target);
      this.oldAngle=this.angle;
      this.elapsed=roam&&this.amount>.34?0:1;
      this.duration=slow?2.411:subject==="inlay"?.493:subject==="tea"?.6:frames[subject].court===2?1.141:.728;
    }
  }
  get focus(){return this.cloud?"sunlight":this.hill?"woodHill":this.view}
  get interior(){return this.view==="wood"||this.view==="beads"||this.view==="chant"||this.view==="radiance"||this.view==="luck"}
  tea:TeaService|null=null;
  slip=0;
  private readonly beadAim=new T.Vector3();
  private readonly beadPan=new T.Vector3();
  aimBead(x:number,z:number,close:boolean,jump:boolean){
    this.beadAim.set(close?x*.949:0,0,close?z*.966-.03:0);
    this.control.z=close?2.935:1;
    if(jump){this.current.copy(this.control);this.beadPan.copy(this.beadAim)}
  }
  get fieldDepth(){
    if(!this.view||this.amount<.035)return 0;
    const atRest=this.view==="inkAlbum"?1.027:this.view==="printDesk"?1.596:isTablet(this.view)?2.93:this.view==="observatory"?3.964:this.view==="starWheel"?2.715:this.view==="sphere"?3.086:this.view==="wood"?2.037:this.view==="wind"?(this.destination.z<40.1?2.546:3.08):this.view==="drops"?3.84:this.view==="beads"?.947:this.view==="love"||this.view==="career"||this.view==="luck"?2.16:this.view==="strings"?1.046:this.view==="pegs"?1.537:this.view==="robe"?1.928:this.view==="smile"?3.896:this.view==="inlay"?2.943:this.view==="wheels"?8.86:this.view==="incense"?3.746:this.view==="ding"?5.802:this.view==="lions"?2.025:
      this.view==="turret"?2.6:this.view==="radiance"?7.739:this.view==="chant"?2.915:this.view==="bell"?2.976:this.view==="drum"?2.317:this.view==="flower"?2.37:this.view==="bells"?3.95:this.view==="tea"?2.925:0;
    // The background begins to soften only behind the actual subject.
    // Ease the focal plane from infinity as the camera reaches the object.
    return atRest?(atRest+this.distanceCorrection)/Math.max(.001,smooth(.052,.986,this.amount)):0;
  }
  get masksActors(){return this.amount>.047}
  frame(top:number,bottom:number,height:number,ease=false,across=0,span=1) {
    this.across=clamp(across,-.69,.69);
    this.span=clamp(span,.28,1);
    const size=Math.max(1,height);
    this.goalTall=clamp(1-(top+bottom)/size,.34,1);
    this.goalCentre=clamp((top-bottom)/size,-.52,.52);
    if(!ease){
      this.tall=this.goalTall;
      this.centre=this.goalCentre;
    }
  }
  adjust(dx:number,dy:number,zoom=1){
    if(!this.view||this.view==="tea"||!this.active)return;
    this.control.x=clamp(this.control.x+dx,-1,1);
    this.control.y=clamp(this.control.y+dy,-1,1);
    this.control.z=clamp(this.control.z*zoom,.81,2.22);
  }
  private pose(camera:T.PerspectiveCamera,dt:number,quiet:boolean){
    if(!this.view)return;
    if(this.view==="tea"){
      // Ease back from the last angle over the saucer, including when
      // the visit is interrupted with the cup already in the air.
      if(!this.active){
        camera.near=.075;
        return;
      }
      const pose=teaLens(this.tea,camera.aspect);
      if(this.tea&&this.tea.moveIn>.16)camera.near=.075;
      this.destination.set(...pose.from);
      this.target.set(...pose.to);
      this.angle=pose.angle;
      this.offset=0;
      return;
    }
    const f=this.view==="wind"&&camera.aspect<.842?narrowWind:
      this.view==="bell"&&camera.aspect<1.072?narrowBell:frames[this.view];
    const z=typeof f.court==="number"?NORTH[f.court].z:0;
    this.current.lerp(this.control,quiet?1:-Math.expm1(-19*dt));
    this.aim.set(...f.to);
    const lift=f.court==="desk"?smooth(.003,.454,this.slip)*(1-.82*smooth(.702,1,this.slip)):0;
    this.aim.y+=.412*lift;
    this.back.set(...f.from).sub(this.aim);
    this.orbit.setFromVector3(this.back);
    this.orbit.theta+=this.current.x*f.pan;
    this.orbit.phi-=this.current.y*f.tilt;
    this.aim.z+=z;
    if(this.view==="inlay")this.aim.x=this.wheelX;
    if(this.view==="beads"){
      this.beadPan.lerp(this.beadAim,quiet?1:-Math.expm1(-17*dt));
      this.aim.add(this.beadPan);
    }
    this.next.setFromSpherical(this.orbit).add(this.aim);
    const size=Math.max((f.height+.989*lift)/this.tall,f.width/(camera.aspect*this.span));
    const angle=2*T.MathUtils.radToDeg(Math.atan2(size,2*this.orbit.radius*this.current.z));
    this.elapsed=quiet?1:Math.min(1,this.elapsed+dt/this.duration);
    const t=smooth(0,1,this.elapsed);
    this.destination.lerpVectors(this.oldFrom,this.next,t);
    if(t<1&&(f.court==="censer"||f.court==="stone")){
      // The linear chord of a half orbit cuts through the bronze. Use the
      // shorter arc around the courtyard axis when changing levels.
      const x=f.court==="stone"?stele.x:0,z=f.court==="stone"?stele.z:-12.6;
      const ax=this.oldFrom.x-x,az=this.oldFrom.z-z;
      const bx=this.next.x-x,bz=this.next.z-z;
      const radius=T.MathUtils.lerp(Math.hypot(ax,az),Math.hypot(bx,bz),t);
      const turn=Math.atan2(ax,az)+Math.atan2(bx*az-bz*ax,ax*bx+az*bz)*t;
      this.destination.x=x+radius*Math.sin(turn);
      this.destination.z=z+radius*Math.cos(turn);
    }
    this.target.lerpVectors(this.oldTo,this.aim,t);
    this.angle=T.MathUtils.lerp(this.oldAngle,clamp(angle,12.5,148),t);
    this.offset=this.centre;
  }
  apply(camera:T.PerspectiveCamera,dt:number,quiet:boolean){
    if(this.cloud){this.cloud.apply(camera,dt,quiet);return}
    if(this.hill){this.hill.apply(camera,dt,quiet);return}
    if(!this.view)return;
    // A remote visit from the open garden must not pass through the
    // eaves going in or out. Keep the drag and zoom response smooth.
    this.amount=quiet||this.remote?+this.active:clamp(this.amount+dt*(this.active?1.78:-2.57),0,1);
    camera.near=.25;
    if(this.amount===0&&!this.active){
      this.view=null;
      camera.updateProjectionMatrix();
      return;
    }
    const settle=quiet?1:-Math.expm1(-9.65*dt);
    this.tall+=(this.goalTall-this.tall)*settle;
    this.centre+=(this.goalCentre-this.centre)*settle;
    this.pose(camera,dt,quiet);
    if(this.destination.distanceToSquared(camera.position)>475)this.amount=+this.active;
    if(this.view!=="tea"&&frames[this.view].court==="censer"&&!this.active){
      this.view=null;
      this.amount=0;
      camera.updateProjectionMatrix();
      return;
    }
    const mix=smooth(0,1,this.amount);
    this.mat.lookAt(this.destination,this.target,this.up);
    this.rotation.setFromRotationMatrix(this.mat);
    camera.position.lerp(this.destination,mix);
    if((this.view==="bell"||this.view==="drum")&&mix>0&&mix<1){
      const room=this.view==="bell"?EAST_BELL:WEST_DRUM;
      const p=camera.position;
      // Rise over the lower eave before moving under the lintel. Keep the
      // last part of the approach centred between the corner pillars.
      const distance=room.sign*(room.x-p.x);
      const loft=1-smooth(3.13,6.471,distance);
      const path=loft*Math.min(1,mix*4);
      p.y+=path*(clamp(p.y,5.588,6.524)-p.y);
      const offset=p.z-room.z;
      p.z+=path*(clamp(offset,-1.811,1.811)-offset);
    }
    this.distanceCorrection=Math.max(0,camera.position.distanceTo(this.target)-this.destination.distanceTo(this.target));
    camera.quaternion.slerp(this.rotation,mix);
    camera.fov+=mix*(this.angle-camera.fov);
    if(this.view!=="tea"&&frames[this.view].court===2){
      // Return down the central void before backing through the door.
      const at=NORTH[2].z+5.17;
      if(camera.position.z>at)camera.position.z-=smooth(4.04,5.63,camera.position.y)*(camera.position.z-at);
    }
    camera.updateProjectionMatrix();
    if(this.offset||this.across){
      camera.projectionMatrix.elements[8]=this.across*mix;
      camera.projectionMatrix.elements[9]=this.offset*mix;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
    camera.updateMatrixWorld();
  }
}
