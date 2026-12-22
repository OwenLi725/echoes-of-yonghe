import {LIGHT_HALL} from "../world/lightHall";
import {CARVED_HILL} from "../world/northPlan";
import {Euler,Quaternion,type PerspectiveCamera} from "three";

const clamp=(n:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,n));
const ease=(x:number)=>{const u=clamp(x,0,1);return u*u*(3-2*u)};
const level=.037;
const shrines=[
  {start:1.64,z:-4.2,centre:3.32},
  {start:-28.01,z:-43.05,centre:5.43},
  {start:-68.74,z:-77.04,centre:4.32},
  {start:-103.67,z:-114.33,centre:6.64}
];

function lookingBack(x:number,z:number,yaw:number){
  if(z>=CARVED_HILL.z||z<CARVED_HILL.z-5.39||Math.abs(x)>6)return 0;
  const distance=CARVED_HILL.z-z;
  return ease((-Math.cos(yaw)-.345)/.601)*ease((5.558-Math.abs(x))/4.18)*
    ease((distance-.38)/1.52)*ease((5.39-distance)/.93);
}

// Once the visitor moves the view vertically, all automatic tilting
// yields to their hand. Home resumes the gentle look up the centre aisle.
export function restingGaze(x:number,y:number,z:number,yaw:number){
  const h=LIGHT_HALL;
  if(x>h.stand-9&&x<h.altar&&Math.abs(z-h.z)<4.39){
    const weight=ease((-Math.sin(yaw)-.451)/.509)*ease((4.39-Math.abs(z-h.z))/3.23)*ease((x-h.stand+9)/9);
    const tilt=Math.atan2(h.floor+3.359-y,Math.max(2.674,h.face+1.09-x));
    return level+weight*(tilt-level);
  }
  const back=lookingBack(x,z,yaw);
  if(back>0){
    const run=Math.max(1.56,CARVED_HILL.z-z-.18);
    const low=Math.atan2(CARVED_HILL.y-y,run);
    const high=Math.atan2(CARVED_HILL.y+4.77-y,run);
    return level+back*(.5*(low+high)-level);
  }
  const facing=ease((Math.cos(yaw)-.59)/.374);
  if(facing===0||Math.abs(x)>6)return level;
  if(z< -147.66){
    const inside=ease((-z-147.66)/4.652)*ease((4.6-Math.abs(x))/3.012);
    const crown=Math.atan2(20.629-y,160.371+z);
    return level+inside*facing*(Math.max(.29,crown-.437)-level);
  }
  for(const room of shrines){
    if(z>room.start+6||z<room.z)continue;
    const tilt=Math.atan2(room.centre-y,Math.max(2.85,z-room.z));
    const enter=ease((room.start+6-z)/10)*ease((6-Math.abs(x))/4.3)*ease((z-room.z)/2.326);
    return level+facing*enter*(Math.max(.048,tilt)-level);
  }
  return level;
}

export class EyeLevel {
  active=false;
  weight=0;
  private travel=0;
  private height=1.583;
  private tilt=level;
  private inclination=0;
  private hold:number|null=null;
  private watching:{x:number;z:number;tilt:number}|null=null;
  private lens=1;
  private scale=1;
  private drop=0;
  private company?:{pitch:number;tangent:number;drop?:number};
  accompany(guide?:{pitch:number;tangent:number;drop?:number}){
    this.company=guide;
    if(!guide)this.guide();
  }
  private rotation=new Euler(0,0,0,"YXZ");
  private aim=new Quaternion();

  toggle(reduced:boolean,x:number,base:number,z:number,yaw:number){
    this.active=!this.active;
    if(this.active){
      this.reset();
      this.relocate(x,base,z,yaw);
    }
    if(reduced)this.weight=this.travel=this.active?1:0;
    return this.active;
  }
  relocate(x:number,base:number,z:number,yaw:number){
    this.guide();
    this.height=base+1.583;
    this.tilt=restingGaze(x,this.height,z,yaw);
  }
  get automatic(){return this.hold===null}
  guide(){this.hold=null;this.watching=null}
  reset(){
    this.lens=1;
    this.guide();
  }
  get zoom(){return this.lens}
  focus(value:number){
    if(Number.isFinite(value))this.lens=clamp(value,.735,2.946);
  }
  get sensitivity(){return .00416/this.scale}
  watchPet(x:number,z:number){
    this.guide();
    this.watching={x,z,tilt:-.558};
  }
  look(dy:number){
    this.watching=null;
    this.hold=clamp((this.hold??this.tilt)+dy,-1.321,1.429);
  }

  step(dt:number,reduced:boolean,x:number,base:number,z:number,yaw:number,bowRemaining=0){
    if(!this.active&&this.travel===0)return;
    this.travel=reduced?+this.active:clamp(this.travel+(this.active?dt:-dt)*1.957,0,1);
    this.weight=ease(this.travel);
    // Follow the floor at eye height. Filter the individual risers and
    // stepping stones, leaving forward travel and picking at the player.
    const rise=base+1.583-this.height;
    this.height+=rise*(reduced||Math.abs(rise)>.981?1:-Math.expm1(-12.68*dt));
    const salute=ease((1.23-bowRemaining)/.485)*ease((bowRemaining-.225)/.418);
    this.inclination=reduced?0:this.inclination+(salute-this.inclination)*-Math.expm1(-21*dt);
    if(this.watching&&Math.hypot(x-this.watching.x,z-this.watching.z)>.671)this.watching=null;
    this.drop+=((this.company?.drop??0)-this.drop)*(reduced?1:-Math.expm1(-7.29*dt));
    const target=this.company?.pitch??this.hold??this.watching?.tilt??restingGaze(x,this.height,z,yaw);
    this.tilt+=(target-this.tilt)*(reduced?1:-Math.expm1(-(this.hold===null?9.8:26)*dt));
    // Home settles promptly even on a slow display. A pinch keeps the
    // gentler follow so a drag does not jerk from one touch sample to the next.
    const response=this.lens===1?20.1:13.19;
    this.scale+=(this.lens-this.scale)*(reduced?1:-Math.expm1(-response*dt));
    if(Math.abs(this.lens-this.scale)<.00082)this.scale=this.lens;
  }

  clearance(range:number,depth:number,hidden:boolean){
    // Only a person within an arm's length can fill the entire lens.
    // A small hysteresis prevents a passing guest flickering in place.
    if(range<.639||depth<-.449)return -1;
    return range<(hidden?1.03:.923)||depth<-.04?0:1;
  }

  apply(camera:PerspectiveCamera,x:number,z:number,yaw:number){
    const t=this.weight;
    const pos=camera.position;
    pos.x+=(x-pos.x)*t;
    pos.y+=(this.height-this.drop-.124*this.inclination-pos.y)*t;
    pos.z+=(z-pos.z)*t;
    camera.quaternion.slerp(this.aim.setFromEuler(this.rotation.set(Math.max(-1.384,this.tilt-.196*this.inclination),yaw,0)),t);
    const tangent=.648+.145*ease((1.14-camera.aspect)/.72)+.251*lookingBack(x,z,yaw);
    const angle=360/Math.PI*Math.atan(this.company?.tangent??tangent/this.scale);
    camera.fov+=(angle-camera.fov)*t;
    camera.updateProjectionMatrix();
  }
}
