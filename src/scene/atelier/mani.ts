import * as T from "three";
import {Model,Studio,white,pair,blue} from "./studio";
import {tau,type P} from "./carver";
import {finish as F,type Finish} from "./patina";
import {crown,column,tieBeam,tie,spandrel} from "./canopy";
import {hanging} from "./hanging";
import {movingBatch,SKYLINE_SHADOW} from "../groveVisibility";
import {WORLD_PRAYER_WHEELS,WHEEL_ROOF} from "../../world/worldLayout";
import type {PrayerWheelBank} from "../../rituals/tactileRituals";

const gilding=F.gilded,metal=F.brass,brick=F.lacquer;
const honey="#ffe0a5",dark="#905633",lip="#d19055",jade="#3bcdc4",stone="#e6d4ad";
const {x,z}=WHEEL_ROOF,y=1.44;
const pi=Math.PI;

function eaves(g:Model){
  g.bevel(F.marble,[0,.091,0],11.768,.182,1.497,.031);
  g.bevel(F.slate,[0,.187,0],11.624,.056,1.317,.017,"#dec89c");
  g.bevel(brick,[0,.292,0],11.451,.164,.86,.023);
  g.bevel(metal,[0,.378,0],11.463,.022,.883,.005);
  g.bevel(F.walnut,[0,.397,0],11.589,.041,.924,.009);
  for(const sign of pair){
    for(const face of pair)column(g,[sign*5.605,.178,.339*face],2.577,.144);
    tieBeam(g,[sign*5.605,2.368,0],1.378,.232,.244,pi/2);
    g.bevel(F.greenTile,[sign*5.61,2.507,0],.364,.102,1.438,.016);
    for(const [i,s] of WORLD_PRAYER_WHEELS.entries()){
      const cx=s.x-x;
      g.panel(F.lacquerFlower,[cx,.299,sign*.432],1.557,.108,sign>0?0:pi);
      const dx=sign*.746;
      g.cube(metal,[cx+dx,.3,sign*.442],[.018,.122,.031],honey);
      const edge=sign*.391;
      tieBeam(g,[cx,2.578,edge],1.599,.226,.204,0,i%2?F.phoenixBand:F.lotusBand);
      g.cube(metal,[cx-.783,2.559,edge],[.021,.236,.236],honey);
    }
    for(let i=0;i<=7;i++){
      const dx=i*1.6-5.6;
      tie(g,[dx,2.708,.352*sign],sign>0?0:pi,.397,i%2===0);
      if(i%7===0)spandrel(g,[dx,2.463,.344*sign],i===0?0:pi,.404,false);
      g.dome(honey,[dx,2.538,sign*.51],[.046,.045,.023],metal,10,5);
    }
    g.cube(F.greenTile,[0,2.811,sign*.504],[11.88,.075,.194]);
  }
  g.cube(F.painted,[0,2.713,0],[11.371,.177,.701],blue);
  for(let i=0;i<14;i++){
    g.cube(F.walnut,[(i-6.5)*.8,2.791,0],[.076,.121,1.75]);
  }
  for(const w of WORLD_PRAYER_WHEELS){
    const xx=w.x-x;
    g.turned(metal,[xx,.417,0],[[0,.213],[.034,.257],[.067,.222],[.081,.183],[.147,.131],[.176,.074]],white);
    g.shaft(F.verdigris,[xx,.433,0],[xx,2.636,0],.06);
    for(const h of [.571,2.364])g.torus(gilding,[xx,h,0],.105,.015);
    g.turned(metal,[xx,2.36,0],[[0,.102],[.039,.106],[.076,.124],[.103,.184],
      [.193,.208],[.219,.271],[.257,.272]],white);
  }
  // The front overhang shelters the visitor standing at the handle.
  // The brackets rise from the two existing end posts. There is no
  // extra row of posts to interrupt the walk along the seven drums.
  for(const s of pair){
    const u=5.605*s;
    spandrel(g,[u,2.718,.398],-pi/2,.881,false);
    g.cube(F.painted,[u,2.536,1.284],[.172,.127,1.777],blue,0,-.274);
    tieBeam(g,[u,2.789,.823],3.28,.182,.205,pi/2,F.lotusBand);
    tie(g,[u,2.724,2.18],0,.395);
  }
  for(let j=0;j<7;j++){
    const u=(j-3)*1.6;
    tieBeam(g,[u,2.77,2.177],1.591,.184,.171,0,j%2?F.lotusBand:F.phoenixBand);
    g.cube(F.painted,[u,2.937,1.318],[1.589,.048,1.636],blue);
    g.place([u,2.908,1.319],0,()=>{
      g.panel(F.blueDragon,[0,0,0],1.451,1.449);
      for(const sign of pair){
        g.cube(metal,[.729*sign,0,.002],[.018,1.469,.016],honey);
        g.cube(metal,[0,.729*sign,.002],[1.469,.018,.016],honey);
      }
    },1,pi/2);
  }
  for(let j=0;j<=7;j++){
    const u=1.6*(j-3.5);
    g.cube(F.painted,[u,2.926,1.33],[.103,.12,2.129],blue);
    g.cube(metal,[u,2.863,1.373],[.039,.013,1.361],honey);
    if(j>0&&j<7)tie(g,[u,2.848,2.209],0,.284,false);
  }
  // Gilded caps on the exposed ends of the rafters.
  for(let j=0;j<=56;j++){
    const u=(j-28)*.203;
    const y=2.981+.172*Math.pow(Math.abs(u)/5.689,3.2);
    g.cube(F.painted,[u,y,2.48],[.105,.116,.698],"#116450",0,-.103);
    if(!g.simple)g.cube(F.brass,[u,y+.039,2.839],[.104,.106,.02],honey,0,-.103);
  }
  const {dx,dz,shift}=WHEEL_ROOF;
  crown(g,[0,3.193,shift],2*dx,2*dz,1.184,{exposed:true,flare:.302,scale:.608,guards:true,ridge:4.76,glaze:F.clay});
}

function band(g:Model,y:number,h:number,r:number,n:number,mat:Finish,col=white){
  g.patch(g.simple?19:56,g.simple?2:4,col,mat,(u,v)=>{
    const a=tau*u,b=Math.sin(pi*v),d=r+.005*b;
    return [Math.sin(a)*d,y+h*(v-.5),Math.cos(a)*d,.78+.25*b,u*n,v];
  },true);
}
function lotuses(g:Model,sign:number,fine:boolean){
  // Overlapping pointed lotus leaves on the spun shoulder. Each of the
  // outer leaves has a rolled edge and its own narrow central vein.
  const n=14;
  for(let i=0;i<n;i++){
    const a=(i+(sign>0?0:.5))*tau/n;
    const loc=(u:number,v:number):P=>{
      const b=a+u*pi/n*(.857+.16*Math.sin(pi*v)-.811*v**4);
      const r=.509-.229*v**2+.009*Math.cos(u*pi)+.023*Math.sin(v*pi);
      return [r*Math.sin(b),sign*(.552+.199*v-.047*u*u*v),r*Math.cos(b)];
    };
    g.patch(g.simple?2:6,g.simple?3:5,honey,metal,(u,v)=>[...loc(u*2-1,v),.914+.32*Math.cos(u*tau)],false,sign<0);
    if(fine){
      const lo=Array.from({length:7},(_,j)=>loc(-.887,j/6));
      const hi=Array.from({length:7},(_,j)=>loc(.887,1-j/6));
      g.line(dark,[...lo,...hi],.007,metal,5);
      g.line(honey,Array.from({length:6},(_,j)=>loc(0,j*.174)),[.006,.009,.011,.009,.006,.002],gilding,4);
    }
  }
}
export function castWheel(g:Model,fine=true){
  g.turned(metal,[0,0,0],[[-.817,.001],[-.817,.136],[-.746,.237],[-.674,.426],
    [-.633,.489],[-.548,.504],[-.518,.535],[.518,.535],[.548,.515],
    [.638,.482],[.674,.426],[.742,.234],[.824,.137],[.824,.001]],white,56);
  for(const s of pair){
    g.turned(metal,[0,s*.818,0],[[-.065,.116],[-.045,.173],[.0,.177],[.051,.164],[.069,.109]],honey,23);
    lotuses(g,s,fine);
    for(const [h,r,d] of [[.846,.15,.012],[.769,.233,.026],[.567,.504,.021],
      [.531,.534,.016],[.373,.536,.016],[.311,.536,.01],[.264,.539,.011],[.243,.536,.012]]){
      if(g.simple&&d<.016)continue;
      g.torus(h===.264||h===.531?gilding:metal,[0,s*h,0],r,d,honey,false,46,5);
    }
    band(g,s*.459,.147,.54,4,F.chasing,"#eed8ad");
    band(g,s*.325,.099,.536,7,F.arabesque);
    if(!g.simple)for(let i=0;i<14;i++){
      const a=tau*i/14;
      const c=i%2===0?jade:"#ce422e";
      g.place([.541*Math.sin(a),s*.325,.541*Math.cos(a)],a,()=>{
        g.dome(honey,[0,0,0],[.037,.036,.016],gilding,8,5);
        if(fine)g.dome(c,[0,0,.012],[.022,.023,.014],F.painted,7,4);
      });
    }
  }
  if(g.simple)return;
  for(let j=0;j<7;j++){
    const a=tau*(j+.5)/7;
    g.place([.542*Math.sin(a),0,.542*Math.cos(a)],a,()=>{
      for(const s of pair){
        g.shaft(metal,[0,s*.224,0],[0,s*.046,0],.0064,honey,6);
        g.dome(honey,[0,s*.121,.006],[.015,.029,.012],gilding,7,5);
      }
      g.torus(metal,[0,0,.001],.022,.008,honey,true,10,4);
      g.dome(jade,[0,0,.006],[.016,.016,.012],F.painted,8,5);
    });
  }
}

// A continuous red enamel sleeve. Letter spacing follows the arc length
// of each facet. Six characters and a lotus seal close the circle.
function inscription(studio:Studio){
  const size=336;
  const panel=document.createElement("canvas");
  panel.width=7*size;panel.height=size;
  const ctx=panel.getContext("2d")!;
  const silk=ctx.createLinearGradient(0,0,0,size);
  silk.addColorStop(0,"#36120c");silk.addColorStop(.32,"#9f3920");
  silk.addColorStop(.55,"#ad3d22");silk.addColorStop(.72,"#88311b");silk.addColorStop(1,"#300f0b");
  ctx.fillStyle=silk;ctx.fillRect(0,0,panel.width,size);
  const foil=ctx.createLinearGradient(0,-112,0,112);
  foil.addColorStop(0,"#ffe38d");foil.addColorStop(.286,"#ffefad");
  foil.addColorStop(.603,"#ffce6e");foil.addColorStop(.807,"#eaa94c");foil.addColorStop(1,"#ffda96");
  ctx.textAlign="center";ctx.textBaseline="middle";ctx.lineJoin="round";
  ctx.font='bold 191px "Songti SC","Noto Serif SC","SimSun",serif';
  for(const w of WORLD_PRAYER_WHEELS){
    ctx.save();
    ctx.translate(size*(w.index+.5),size*.5);
    ctx.strokeStyle="#672311";ctx.lineWidth=4;
    ctx.beginPath();
    for(let i=0;i<=240;i++){
      const a=tau*i/240,d=138+13*Math.cos(8*a);
      ctx.lineTo(d*Math.cos(a),d*Math.sin(a));
    }
    ctx.closePath();ctx.fillStyle="#521c11";ctx.fill();ctx.stroke();
    ctx.strokeStyle="#e2a853";ctx.lineWidth=5;ctx.stroke();
    ctx.beginPath();ctx.arc(0,0,114,0,tau);ctx.strokeStyle="#db9047";ctx.lineWidth=3;ctx.stroke();
    ctx.beginPath();ctx.arc(0,0,109,0,tau);ctx.fillStyle="#822a19";ctx.fill();
    for(let i=0;i<8;i++){
      ctx.beginPath();ctx.ellipse(0,134,5,7,0,0,tau);ctx.fillStyle="#ffdc7c";ctx.fill();
      ctx.rotate(pi/4);
    }
    ctx.fillStyle=foil;ctx.strokeStyle="#3b130b";ctx.lineWidth=4;
    ctx.shadowOffsetY=4;ctx.shadowBlur=5;ctx.shadowColor="#180b07";
    if(w.index===6){
      for(let i=0;i<8;i++){
        ctx.beginPath();ctx.moveTo(0,8);ctx.bezierCurveTo(28,39,21,66,0,96);
        ctx.bezierCurveTo(-21,66,-28,39,0,8);ctx.closePath();
        ctx.fill();ctx.stroke();ctx.rotate(pi/4);
      }
      ctx.beginPath();ctx.arc(0,0,22,0,tau);ctx.fill();ctx.stroke();
    }else{
      const m=ctx.measureText(w.syllable);
      const y=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5;
      ctx.strokeText(w.syllable,0,y,175);ctx.fillText(w.syllable,0,y,175);
    }
    ctx.restore();
  }
  const map=studio.track(new T.CanvasTexture(panel));map.colorSpace=T.SRGBColorSpace;
  map.wrapS=T.RepeatWrapping;map.anisotropy=6;
  const g=new Model();
  g.patch(98,7,white,F.plain,(u,v)=>{
    const a=tau*(u-.5/7),r=.544+.002*Math.sin(v*pi);
    return [Math.sin(a)*r,.492*(v-.5),Math.cos(a)*r,1,u,v];
  },true);
  const drum=studio.track(g.geometry());
  const surface=drum.getAttribute("surface");
  const uv=new Float32Array(g.count*2);
  for(let i=0;i<g.count;i++){uv[2*i]=surface.getX(i);uv[2*i+1]=surface.getY(i)}
  drum.setAttribute("uv",new T.BufferAttribute(uv,2));
  const mat=studio.track(new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.0087,
    emissiveMap:map,emissive:"#a58868",emissiveIntensity:.762,roughness:.373,metalness:.418}));
  return {drum,mat};
}

export function wheelGallery(studio:Studio){
  const shelter=studio.shape("Roof for seven wheels",eaves);
  const top=studio.copy("Enamel roof of the east arcade",shelter,[x,0,z]);
  studio.outline(studio.landmark(top,x,z,59),x,z,19,eaves);
  const drop:[number,number,number,number][]=[];
  for(const s of pair){
    drop.push([x+s*5.614,2.903,z+2.499,.417],[x+s*5.614,2.423,z-.914,.51]);
    studio.floor.mark(x+s*5.614,z,.452,.871,.629,.625,1,.65);
  }
  hanging(studio,"red",drop,51);
  const {dx,dz,shift}=WHEEL_ROOF;
  studio.floor.mark(x,z+shift,2*dx-.961,2*dz-.682,.757,.516,1,.193)
    .mark(x,z,11.37,1.337,1.265,.437,1,.661);
  const fancy=studio.shape("Lotus on hammered brass",g=>castWheel(g,true));
  const plain=studio.shape("Turned shell",g=>castWheel(g,false),true);
  const {drum,mat}=inscription(studio);
  const build=(geo:T.BufferGeometry,material:T.Material,name:string)=>{
    const parts=studio.track(new T.InstancedMesh(geo,material,7));
    parts.name=name;
    parts.boundingSphere=new T.Sphere(new T.Vector3(x,y,z),6.179);
    parts.castShadow=geo!==drum;parts.receiveShadow=true;
    studio.limit(parts,x,z,59);studio.root.add(parts);
    return parts;
  };
  const pose=new T.Object3D(),color=new T.Color();
  const limits=WORLD_PRAYER_WHEELS.map(w=>new T.Sphere(new T.Vector3(w.x,y,w.z),1.067));
  const close=limits.map(()=>true);
  const metal=studio.workshop.material();
  const bronze=build(fancy,metal,"Lotus drums");
  const brass=build(plain,metal,"Distant lotus drums");
  const script=build(drum,mat,"Six syllables and a lotus seal");
  const shade=build(plain,metal,"Seven wheel silhouettes");
  shade.layers.set(SKYLINE_SHADOW);
  for(const row of [bronze,brass,script]){
    row.castShadow=false;
    row.setColorAt(0,color);
  }
  const etching=movingBatch(bronze,limits,i=>close[i]);
  const outline=movingBatch(brass,limits,i=>!close[i]);
  const lettering=movingBatch(script,limits);
  const shadow=movingBatch(shade,limits);
  const angles=new Float32Array(7).fill(NaN);
  const power=new Float32Array(7).fill(NaN);
  const rest=WORLD_PRAYER_WHEELS.map(w=>-tau*w.index/7);
  function update(bank?:PrayerWheelBank,quiet=false){
    if(!bronze.visible)return;
    for(const w of WORLD_PRAYER_WHEELS){
      const i=w.index;
      const d=studio.distanceSquared(w.x,w.z);
      if(d<13.84**2)close[i]=true;
      else if(d>16.84**2)close[i]=false;
      const a=bank?.wheels[i];
      const target=quiet||!a?rest[i]:a.angle;
      if(angles[i]!==Math.fround(target)){
        angles[i]=target;
        pose.position.set(w.x,y,w.z);pose.rotation.y=target;pose.updateMatrix();
        for(const draw of [etching,outline,lettering,shadow])draw(i,pose.matrix);
      }
      const light=Math.round(((a?.glow??0)+(bank?.resonanceActive?.59:0))*44)/44;
      if(power[i]!==Math.fround(light)){
        power[i]=light;
        color.setRGB(1+light*.43,1+light*.184,1+light*.089);
        etching(i,undefined,color);outline(i,undefined,color);
        lettering(i,undefined,color.setRGB(1+light*1.35,1+light*.741,1+light*.358));
      }
    }
  }
  update();
  return {update};
}
