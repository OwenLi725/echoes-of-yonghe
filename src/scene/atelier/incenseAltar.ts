import * as T from "three";
import {Model,Studio,white,pair} from "./studio";
import {finish as F} from "./patina";
import {smooth,tau,type P} from "./carver";
import {COURT_DING,OFFERING_TABLE} from "../../world/worldLayout";
import {HumanAvatarRig} from "./walker";
import type {AvatarPublicLook} from "../../types/sanctuary";
import type {PainterlyAtmosphereUniforms} from "../celShaders";
import {incenseTrails} from "../incenseTrails";
import {Offering,incensePose,burnerZ,lamp,ledge,stickLength} from "../../rituals/offering";

const bronze=F.verdigris,rim=F.brass,gold="#f9d599",cherry="#a8321c",dark="#65231a";
const deck=.621,tableZ=OFFERING_TABLE.z-COURT_DING.z,pi=Math.PI;
function carvedStand(g:Model){
  g.place([0,0,tableZ],0,()=>{
    for(const [w,h,d,y,mat] of [[1.364,.069,.728,.50,F.lacquer],
      [1.395,.016,.748,.541,rim],[2*OFFERING_TABLE.hw,.055,2*OFFERING_TABLE.hd,.574,F.lacquer],
      [1.441,.022,.818,.605,F.walnut]] as const){
      g.bevel(mat,[0,y,0],w,h,d,.006);
    }
    g.bevel(F.red,[0,.615,0],1.279,.013,.692,.004);
    for(const side of pair){
      g.cube(F.rosewood,[0,.411,side*.297],[1.289,.124,.07]);
      g.panel(F.lacquerFlower,[0,.417,side*.334],1.133,.087,side>0?0:pi);
      g.cube(rim,[0,.354,side*.331],[1.226,.009,.014],gold);
      g.cube(F.lacquer,[side*.584,.391,0],[.084,.147,.628]);
      g.cube(F.lacquer,[side*.584,.151,0],[.043,.052,.608]);
      for(const k of pair){
        const x=.587*side,z=.302*k;
        g.turned(F.lacquer,[x,0,z],[[0,.081],[.037,.083],[.061,.067],
          [.091,.044],[.313,.052],[.377,.064],[.409,.064],[.516,.079]],white,12);
        for(const y of [.082,.282,.437])g.torus(rim,[x,y,z],y>.4?.067:.049,.008,gold,false,12);
        g.line(cherry,[[x,.234,z],[x*.933,.253,z],[x*.833,.336,z],[x*.685,.389,z]],[.02,.031,.033,.046],F.lacquer,8,3);
      }
      // Two gold notches keep the bundle clear of the silk.
      const x=side>0?.334:-.166;
      g.turned(rim,[x,deck,ledge[2]-tableZ],[[0,.039],[.013,.039],[.028,.029],
        [.046,.031],[.069,.014],[.113,.016],[.127,.035]],white,12);
      g.shaft(rim,[x,.753,ledge[2]-tableZ-.051],[x,.753,ledge[2]-tableZ+.051],.011);
      for(const k of pair)g.dome(gold,[x,.77,ledge[2]-tableZ+.045*k],[.011,.025,.012],rim,8,5);
    }
  });
}

function censer(g:Model){
  g.place([0,deck,burnerZ],0,()=>{
    g.turned(bronze,[0,0,0],[[.082,.001],[.085,.091],[.103,.141],[.138,.179],
      [.173,.196],[.207,.204],[.244,.202],[.279,.188],[.302,.178],[.318,.185],
      [.324,.203],[.337,.207],[.342,.185],[.326,.172],[.281,.161],[.238,.121],[.222,.001]],white,48);
    for(const [y,r] of [[.113,.155],[.173,.198],[.276,.189],[.308,.18],[.336,.196]]){
      g.torus(rim,[0,y,0],r,.0054,gold,false,40);
    }
    g.patch(76,4,white,F.arabesque,(u,v)=>{
      const a=u*tau,r=.201+Math.sin(v*pi)*.011-v*.011;
      return [r*Math.sin(a),.181+v*.092,r*Math.cos(a),1.04,u*10,v];
    },true);
    for(const s of pair){
      const path:P[]=[[s*.163,.172,0],[s*.221,.197,0],[s*.239,.264,0],
        [s*.274,.298,0],[s*.271,.342,0],[s*.234,.358,0],[s*.191,.314,0]];
      g.line(white,path,[.039,.028,.016,.023,.028,.024,.033],bronze,10,3);
      for(const k of pair)g.line(gold,path.map(p=>[p[0],p[1],k*.019] as P),.005,rim,5,3);
      g.dome(gold,[s*.289,.328,0],[.021,.019,.024],rim,12,6);
    }
    for(let i=0;i<3;i++)g.place([0,0,0],tau*i/3,()=>{
      g.turned(bronze,[0,0,.116],[[0,.031],[.016,.032],[.054,.021],[.089,.035],[.131,.045]],white,10);
      g.torus(rim,[0,.032,.116],.028,.006);
      g.dome(gold,[0,.086,.145],[.013,.016,.013],rim,8,6);
    });
    g.drum(F.plaster,[0,.304,0],.168,.016,"#ad9582",35);
    for(let i=0;i<36;i++){
      const d=.049+.102*Math.sin(i*9.23);
      g.dome(i%3?"#dad2bf":"#807061",[d*Math.sin(i*1.97),.311,d*Math.cos(i*1.97)],
        [.012,.003,.009],F.plaster,6,4);
    }
  });
}

function lotus(g:Model){
  g.place([lamp[0],deck,lamp[2]],0,()=>{
    g.turned(rim,[0,0,0],[[0,.114],[.014,.124],[.037,.116],[.049,.094],[.081,.06],
      [.124,.031],[.157,.036],[.182,.041],[.199,.032],[.307,.024],[.327,.048],[.371,.097],
      [.402,.11],[.427,.103],[.436,.081],[.437,.007]],gold,26);
    g.torus(bronze,[0,.041,0],.105,.011);
    g.dome("#b83019",[0,.226,0],[.039,.069,.039],F.glaze,15,9);
    for(const y of [.123,.178,.273,.316])g.torus(rim,[0,y,0],.034,.008);
    for(let i=0;i<13;i++)g.place([0,0,0],tau*i/13,()=>{
      g.dome(i%2?white:gold,[0,.398,.099],[.037,.076,.029],rim,10,7);
      g.dome(white,[0,.399,.113],[.021,.058,.014],F.persimmon,9,6);
    },1,.027);
    g.drum(F.heat,[0,.439,0],.079,.009,cherry);
    g.drum(F.walnut,[0,.464,0],.009,.055,dark);
  });
  // Blue cloisonné quiver, standing slightly back from the tray.
  g.place([-.466,deck,1.368],0,()=>{
    g.turned(rim,[0,0,0],[[0,.091],[.019,.096],[.032,.086],[.059,.069],
      [.273,.082],[.314,.092],[.328,.092],[.333,.081],[.323,.072],[.264,.066],[.166,.001]],white,24);
    g.patch(32,2,white,F.china,(u,v)=>{
      const r=.077+v*.015,a=u*tau;
      return [r*Math.sin(a),.042+v*.242,r*Math.cos(a),.96,u*2,v];
    },true);
    for(let i=0;i<28;i++){
      const b=i*2.47,c=.061*Math.sqrt(i/28);
      const x=c*Math.sin(b),z=c*Math.cos(b),y=.441+Math.cos(i*6.57)*.021;
      g.shaft(F.walnut,[x*.69,.234,z*.69],[x*1.62,y,z*1.62],.007,i%2?gold:"#d29658",6);
      g.shaft(F.lacquer,[x*1.62,y,z*1.62],[x*1.75,y+.041,z*1.75],.0072,white,6);
    }
  });
}

function sticks(g:Model){
  for(const k of [-1,0,1]){
    const x=k*.019;
    g.shaft(F.lacquer,[x,-.129,0],[x,.067,0],.0084,white,10);
    g.shaft(rim,[x,.049,0],[x,.077,0],.0093,gold,10);
    g.shaft(F.painted,[x,.077,0],[x*1.69,stickLength,0],.0087,"#b87530",10);
    g.dome("#ddb67f",[x*1.69,stickLength,0],[.0087,.01,.009],F.painted,9,6);
  }
}

export function attendCeremony(host:HumanAvatarRig,t:number,clock:number,quiet:boolean,dt:number){
  const p=incensePose(t,host.robeHeight);
  host.group.position.set(0,0,p.z);host.group.rotation.y=Math.PI;
  host.glance(p.wave*.026);
  host.animate(p.eyesClosed?"chanting":"still",0,clock,quiet,dt,0);
  host.incenseBow(p.lean,p.attention);
  const [x,y,z]=p.fingers;
  let discrepancy=0;
  for(const s of pair)discrepancy=Math.max(discrepancy,
    host.grasp(s,-x+s*p.separation,y,p.z-z,s*.048,p.arms));
  return {p,discrepancy};
}

export function offeringTable(studio:Studio,environment:PainterlyAtmosphereUniforms) {
  const {x,z}=COURT_DING;
  const whole=new T.Group();
  whole.position.set(x,0,z);
  studio.root.add(whole);
  studio.limit(whole,x,z,35);
  studio.floor.mark(x,z+tableZ,1.031,.557,.46,.656,1,.062);
  const carve=(name:string,draw:(g:Model)=>void,shade=true,parent:T.Object3D=whole)=>{
    const g=new Model();draw(g);
    return studio.mesh(name,g,shade,parent);
  };
  const table=carve("The offering table",g=>{carvedStand(g);censer(g);lotus(g)});
  const flame=carve("Lotus wick",g=>{
    g.turned(F.amber,[0,0,0],[[0,.004],[.026,.026],[.06,.028],[.092,.019],[.161,.002]],white,15);
    g.dome(white,[0,.036,0],[.024,.034,.024],F.riceLight,9,6);
  },false);
  flame.position.set(lamp[0],lamp[1]-.072,lamp[2]);
  const bundle=carve("Three sandalwood sticks",sticks);
  const tips=carve("Burning tips",g=>{
    for(const j of [-1,0,1]){
      g.drum(F.heat,[j*.032,0,0],.0094,.039,white,10);
      g.dome(white,[j*.032,.023,0],[.009,.016,.009],F.plaster,9,6);
    }
  },false,bundle);
  tips.position.y=stickLength-.021;
  const flare=flame.clone();
  bundle.add(flare);
  flare.position.set(0,stickLength+.002,0);
  const plume=incenseTrails(3);
  studio.track(plume.geometry);studio.track(plume.material);
  plume.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),1.81);
  const m=new T.Matrix4();
  const offset=new T.Vector3();
  whole.add(plume);
  plume.visible=false;plume.scale.set(.737,.789,.717);
  const session=new Offering(),up=new T.Vector3(0,1,0),axis=new T.Vector3();
  let until=0,active=false,host:HumanAvatarRig|undefined;
  const atRest=incensePose(0),planted=incensePose(8);
  function close(){
    active=false;
    if(host)host.group.visible=false;
    session.clear();
  }
  function open(look:AvatarPublicLook){
    close();
    if(!host){
      host=studio.track(new HumanAvatarRig(look,environment));
      whole.add(host.group);
      studio.shadows.follow(host);
    }else host.applyLook(look);
    active=true;
    host.group.visible=true;
  }
  let clock=0;
  function update(dt:number,quiet:boolean){
    if(!whole.visible)return;
    const t=quiet?0:(clock+=dt);
    flame.scale.set(1,.974+.061*Math.sin(t*14.3),1);
    flame.rotation.z=.102*Math.cos(t*4.65);
    if(host)host.group.visible=active&&!session.paused;
    const p=active&&host?attendCeremony(host,session.tick,t,quiet,dt).p:
      until>Date.now()?planted:atRest;
    bundle.position.set(...p.hand);
    bundle.quaternion.setFromUnitVectors(up,axis.set(...p.axis));
    const phase=active?session.tick:p===atRest?0:8;
    const spin=-pi*.5+smooth(.336,.916,phase)*.714;
    bundle.rotateY(spin);
    tips.visible=p.warmth>.001;
    if(tips.visible)tips.scale.y=.229+.771*p.warmth;
    flare.visible=p.flame>.019;
    if(flare.visible){
      flare.quaternion.copy(bundle.quaternion).invert();
      flare.rotateZ(.292*Math.sin(t*7.1)-.078);
      flare.scale.set(1.21*p.flame,.681*p.flame,1);
    }
    plume.visible=p.smoke>.018;
    if(plume.visible){
      plume.position.set(...p.end);
      for(let i=0;i<3;i++){
        offset.set((i-1)*.032,.021,0).applyQuaternion(bundle.quaternion);
        plume.setMatrixAt(i,m.makeTranslation(offset.x/.737,offset.y,offset.z/.717));
      }
      plume.instanceMatrix.needsUpdate=true;
      plume.scale.y=.88*p.smoke;
      plume.material.uniforms.time.value=t;
    }
  }
  return {session,close,open,update,
    remember(timestamp:number){until=timestamp},
    hit(ray:T.Raycaster){
      if(!whole.visible)return false;
      whole.updateWorldMatrix(true,true);
      return ray.intersectObjects([table,bundle],false).length>0;
    }
  };
}
