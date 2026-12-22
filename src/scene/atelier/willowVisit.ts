import * as T from "three";
import {mix,smooth} from "./carver";
import {SevenSilks,endOfString,radius} from "./qin";
import {nearestSilk,playing,scenes,type Pick,type Piece} from "../../rituals/qinTune";
import {pair,Model,type Studio} from "./studio";
import {finish as F} from "./patina";
import {porcelainVase} from "./tea";
import {spray} from "./flower";
import {winterCup} from "./lotusLamps";
import {createPrayerWheelBank} from "../../rituals/tactileRituals";
import {WILLOW_DECK as pier} from "../../world/worldLayout";
import type {HumanAvatarRig} from "./walker";
import type {Treads} from "./treads";
import type {Season} from "../../types/sanctuary";

const gilding="#dfa15b";
const height=.697;
function desk(g:Model){
  for(const s of pair)for(const d of pair){
    const x=s*.682,z=d*.211;
    g.turned(F.rosewood,[x,-height,z],[[0,.041],[.03,.044],[.068,.038],[.1,.036],
      [.137,.029],[.412,.029],[.546,.033],[.581,.038],[.677,.038]],"#e7b6ac",14);
    for(const dy of [.034,.536,.578])g.torus(F.gilded,[x,dy-height,z],.038,.003,gilding,false,17,5);
    g.shaft(F.rosewood,[x,.286-height,z],[s*.383,.573-height,z],.014);
    g.shaft(F.rosewood,[x,.388-height,z],[x,.562-height,d*.036],.016);
  }
  g.bevel(F.rosewood,[0,-.076,0],1.45,.09,.459,.007);
  g.bevel(F.red,[0,-.034,0],1.67,.053,.577,.008,"#a66448");
  g.bevel(F.brass,[0,-.028,0],1.672,.004,.578,.001,gilding);
  g.bevel(F.rosewood,[0,-.012,0],1.679,.024,.585,.005,"#d29972");
  for(const s of pair){
    g.panel(F.phoenixBand,[0,-.087,s*.231],1.325,.057,s===1?0:Math.PI);
    g.bevel(F.gilded,[0,-.021,s*.293],1.623,.0018,.0018,.0005,gilding);
    g.bevel(F.brass,[s*.829,.0001,0],.004,.0009,.551,.0002,gilding);
    g.bevel(F.brass,[0,.0001,s*.282],1.657,.0009,.005,.0002,gilding);
  }
  // Silk cover lies flat on the table.
  g.bevel(F.satin,[0,.0013,0],1.249,.0027,.411,.0009,"#a17a5d");
  // The plum is on the far corner of the table. Do not let a flower or
  // its shadow mask the first courses of silk in portrait mode.
  const x=-.699,z=-.162;
  g.drum(F.gilded,[x,.003,z],.074,.006,gilding,32);
  g.drum(F.walnut,[x,.009,z],.068,.009,"#d59784",32);
  porcelainVase(g,[x,.013,z],.423);
  g.place([x,.261,z],.153,()=>{
    for(const i of [1,0,2])spray(g,"plum",i);
  },.433);
  const a=.709,b=-.125;
  g.turned(F.verdigris,[a,0,b],[[0,.002],[0,.089],[.012,.094],[.031,.083],[.064,.037],
    [.125,.021],[.164,.036],[.182,.035],[.193,.004]],"#c7ffbf",32);
  g.torus(F.gilded,[a,.024,b],.087,.004,gilding);
  g.torus(F.gilded,[a,.099,b],.029,.0036,gilding);
  g.place([a,.201,b],.467,()=>winterCup(g),.326);
}

export class WillowStage{
  readonly root=new T.Group();
  readonly table=new T.Group();
  readonly instrument:SevenSilks;
  private saved:T.Vector3[]=[];
  constructor(studio:Studio,private lights:T.PointLight[]){
    this.root.visible=false;
    this.root.name="Duet at the willow landing";
    this.root.position.set(pier.x,pier.rise+.001,pier.z+1.26);
    studio.root.add(this.root);this.root.add(this.table);
    this.table.position.y=height;
    const g=new Model();desk(g);
    studio.mesh("Rosewood table, plum blossom and lotus lamp",g,false,this.table);
    this.instrument=new SevenSilks(studio,this.table);
    this.instrument.root.position.y=.0037;
  }
  arrive(){
    this.saved=this.lights.map(l=>l.position.clone());
    this.root.visible=true;
    this.instrument.clear();
  }
  light(swell:number){
    const t=this.table.position,p=this.root.position;
    this.lights[0].position.set(p.x+.715,p.y+t.y+.626,p.z+t.z-.146);
    this.lights[1].position.set(p.x-.942,p.y+t.y+.914,p.z+t.z-.73);
    this.lights[0].intensity=.221+.468*swell;
    this.lights[1].intensity=.509;
  }
  leave(){
    this.root.visible=false;
    this.lights.forEach((lamp,i)=>lamp.position.copy(this.saved[i]));
  }
}

export class WillowVisit{
  readonly wheels=createPrayerWheelBank();
  readonly aim=new T.Vector3();
  readonly id="duet";
  readonly inside=false;
  readonly quiet=false;
  readonly ends=Array.from({length:7},()=>Array.from({length:2},()=>Object.assign(new T.Vector3(),{depth:0})));
  step?:()=>void;
  private nodAt=-10;
  private glance=.02;
  private head=.071;
  private shine=0;
  private reflected=0;
  private attentive=1;
  revision=0;
  time=0;
  focus=2.57;
  studying=false;
  private blend=0;
  private easing?:{at:number;lift:number;head:number};
  get composed(){return this.blend===Number(this.studying)}
  private guard=new T.Vector3();
  // Fractions of the live view reserved by the real controls, including
  // a phone's safe area. The uncluttered postcard keeps a centred lens.
  top=0;
  bottom=0;
  index=0;
  pad=2.332;
  sit=.072;
  lift=0;
  pitch=2;
  constructor(readonly bench:WillowStage,readonly reduced:boolean,public season:Season){
    bench.arrive();
  }
  get chapter(){
    return {light:scenes[this.index].light,sky:"sunny" as const};
  }
  follow(piece?:Piece,t=0){
    if(!piece){
      if(this.reduced||this.lift===0){
        this.lift=0;this.attentive=1;this.head=.071;this.easing=undefined;
      }else if(!this.easing)this.easing={at:this.time,lift:this.lift,head:this.head};
      return;
    }
    this.easing=undefined;
    const p=playing(piece,t,this.reduced);
    this.lift=p.lift;this.pitch=p.pitch;
    this.head=p.tilt;this.attentive=p.hearing;
    if(!this.reduced)this.shine=Math.max(this.shine,p.weight*.526);
  }
  sound(n:Pick){
    const amount=this.reduced?0:Math.min(1,n.level*1.894);
    this.bench.instrument.strike(n.index,n.u,amount);
    if(this.reduced)return;
    this.glance=(n.u-.5)*.503+.056;
    this.shine=Math.max(this.shine,amount);
    this.nodAt=this.time;
  }
  locate(x:number,y:number,w:number,h:number,touch=false){
    return nearestSilk(this.ends,x,y,w,h,touch?21:13);
  }
  advance(dt:number){
    this.time+=dt;
    this.shine*=Math.exp(-dt*4.596);
    this.reflected+=(this.shine-this.reflected)*-Math.expm1(-dt*12.7);
    const returning=this.easing;
    if(returning){
      const a=smooth(0,.576,this.time-returning.at);
      this.lift=returning.lift*(1-a);
      this.head=mix(returning.head,.071,a);
      this.attentive=a;
      if(a===1)this.easing=undefined;
    }
    this.step?.();
    this.blend=this.reduced?+this.studying:Math.min(1,Math.max(0,this.blend+(this.studying?1:-1)*dt*1.624));
    this.bench.instrument.update(dt);
  }
  apply(view:T.PerspectiveCamera){
    const aspect=view.aspect,thin=1-smooth(.462,1.684,aspect),mixing=smooth(0,1,this.blend);
    const p=this.bench.root.position;
    const eye=mix(1.158,1.626,thin),angle=mix(.248,.198,thin)+thin*(1-thin)*.127;
    const table=this.bench.table;
    const reach=table.position.z=-.671-.781*thin**1.89;
    const middle=smooth(.476,.709,aspect)*(1-smooth(1.134,1.623,aspect));
    this.pad=2.33+.233*thin+.235*middle+.314*smooth(.466,.643,aspect)*(1-smooth(.764,.941,aspect));
    this.sit=.079+.021*thin;
    this.bench.light(this.reflected);
    this.bench.root.updateMatrixWorld(true);
    // Look along the length of the instrument on a narrow phone. The
    // orbit goes over the table, out of the way of the lamp and flowers.
    const short=1-smooth(.393,1.027,aspect);
    const yaw=(short*1.31+.118*(1-smooth(.304,.439,aspect)))*smooth(.246,.979,this.blend);
    const close=mix(1.546,2.184,short)+.921*middle;
    const slope=mix(1.272,1.433,short)+.128*middle;
    // Orbit about the central hui throughout the descent. A linear move
    // between camera positions would sweep the tail outside a phone.
    const delta=eye-height-.072;
    const start=Math.atan2(delta,-reach);
    const distance=mix(Math.hypot(reach,delta),close,mixing);
    const pitch=mix(start,slope,mixing);
    const down=pitch+(angle-start)*(1-smooth(0,.691,this.blend));
    const arm=distance*Math.cos(pitch);
    const y=height+.072+distance*Math.sin(pitch);
    const z=reach+arm*Math.cos(yaw),x=-arm*Math.sin(yaw);
    this.aim.set(p.x+x+Math.sin(yaw),p.y+y-Math.tan(down),p.z+z-Math.cos(yaw));
    view.position.set(p.x+x,p.y+y,p.z+z);
    view.near=.038;view.lookAt(this.aim);
    const extent=.676*Math.abs(Math.cos(yaw))+.149*Math.abs(Math.sin(yaw));
    const spread=Math.max(extent/aspect,.289+.572*short);
    const field=360/Math.PI*Math.atan(spread/close);
    const open=Math.max(mix(69,85.5,thin),360/Math.PI*Math.atan(.449/aspect));
    view.fov=mix(open,field,mixing);
    this.focus=mix(this.pad+.127,close+.058,mixing);
    view.updateProjectionMatrix();view.updateMatrixWorld(true);
    const m=this.bench.instrument.root.matrixWorld;
    if(this.bottom>0||mixing>0){
      const floor=2*this.bottom-1,ceiling=1-2*this.top;
      let low=1,high=-1,side=0;
      for(const x of pair)for(const y of [.012,.084])for(const z of pair){
        const v=this.guard.set(.626*x,y,.132*z).applyMatrix4(m).project(view);
        low=Math.min(low,v.y);high=Math.max(high,v.y);side=Math.max(side,Math.abs(v.x));
      }
      const shrink=Math.min(1,.964/side,(ceiling-floor)/Math.max(.01,high-low));
      if(shrink<1){
        view.fov=360/Math.PI*Math.atan(Math.tan(Math.PI/360*view.fov)/shrink);
        view.updateProjectionMatrix();
      }
      const rise=Math.min(ceiling-shrink*high,Math.max(0,floor-shrink*low));
      if(Math.abs(rise)>1e-6){
        view.projectionMatrix.elements[9]-=rise;
        view.projectionMatrixInverse.copy(view.projectionMatrix).invert();
      }
    }
    for(let i=0;i<7;i++)for(let j=0;j<2;j++){
      const v=this.ends[i][j].fromArray(endOfString(i,j===1));
      v.y+=radius(i);
      v.applyMatrix4(m).applyMatrix4(view.matrixWorldInverse);
      v.depth=-v.z;
      v.applyMatrix4(view.projectionMatrix);
    }
  }
  pose(cast:readonly {def:{id:string};rig:HumanAvatarRig}[],dt:number,treads?:Treads){
    for(const n of cast)n.rig.group.visible=false;
    const rig=cast.find(n=>n.def.id==="falun_musician")?.rig;
    if(!rig)return;
    const p=this.bench.root.position;
    rig.group.visible=true;
    rig.group.position.set(p.x+this.sit,p.y,p.z-this.pad);
    rig.group.rotation.y=-.068;
    rig.body.material.opacity=1;
    rig.frameHeight(500);
    rig.onPaving(treads);rig.stepSideways(0);
    rig.address(true);rig.exchange();rig.meetInPassing();
    const since=this.time-this.nodAt;
    const listen=this.attentive*smooth(0,.239,since)*(1-smooth(.417,1.34,since));
    rig.glance(.049+listen*this.glance);
    rig.lookAtLevel(this.head+.16*listen);
    rig.flute(this.lift,this.pitch);
    rig.animate("still",0,this.time+1.4,this.reduced,dt,0);
  }
}
