import {embeddedArt} from "../embeddedArt";
import * as T from "three";
import {Studio,Model,white,pair} from "./studio";
import {finish as F} from "./patina";
import {tau,mix,smooth,type P} from "./carver";
import {slotPoint,floatSlots} from "../../rituals/water";
import {WISHPOND_COVE as c} from "../../world/worldLayout";
import type {SanctuaryWishRecord} from "../../types/sanctuary";
import {createLanternHaloMaterial} from "../celShaders";
import paper from "../../assets/palace/songwood.webp?inline";

type Style=SanctuaryWishRecord["style"];
type Light=Pick<SanctuaryWishRecord,"id"|"style"|"expiresAtMs">;
export type PaperPreview={style:Style,x:number,y:number,w:number,h:number};
const lotus:Record<Style,[string,string]>={
  jade:["#3ca98e","#9edaac"],gold:["#f28d29","#ffce55"],
  ivory:["#f3dec3","#fff4de"],pink:["#e95179","#ffb2ba"]
};
const pi=Math.PI;
const polar=(a:number,y:number,r:number):P=>[r*Math.sin(a),y,r*Math.cos(a)];
const origin:P=[0,0,0];
function lamp(g:Model,style:Style){
  // A small folded lotus with two whorls and a protective paper chimney.
  g.turned(F.brass,origin,[[-.042,.096],[-.017,.168],[.012,.179],[.018,.09],[.06,.079],[.073,.004]],"#f8ddac",32);
  g.torus(F.gilded,[0,.015,0],.167,.009,white,false,36);
  for(let j=0;j<2;j++)for(let i=0;i<9;i++){
    const axis=tau*(i+j*.5)/9;
    const tip=j?.232:.348;
    const pt=(s:number,v:number):P=>{
      const turn=axis+s*(.295+.176*Math.sin(pi*v))*(1-smooth(.456,1,v)*.993);
      const crease=1-Math.abs(s);
      const d=mix(.075,tip,v)+.024*Math.sin(pi*v)+.018*crease*Math.sin(pi*v);
      const h=.027+v*(j?.158:.054)+v**3*.051-.014*crease*Math.sin(pi*v);
      return polar(turn,h,d);
    };
    g.patch(8,9,lotus[style][j],F.ricePetal,(u,v)=>[...pt(u*2-1,v),.854+.17*u,v,v],false,true);
    for(const s of pair)g.line(white,Array.from({length:9},(_,q)=>pt(s,.243+q*.094)),.0022,F.gilded,4);
    g.line(lotus[style][1],Array.from({length:6},(_,q)=>pt(0,q*.2)),.0019,F.riceLight,4);
  }
  g.turned(F.riceLight,origin,[[.033,.074],[.139,.113],[.204,.111],[.238,.099],[.242,.081]],"#ffce6b",12);
  for(const y of [.174,.224,.239])g.torus(F.gilded,[0,y,0],y>.23?.098:y>.2?.104:.112,.005,white,false,12);
  for(let i=0;i<12;i++){
    const a=tau*i/12;
    g.shaft(F.brass,polar(a,.174,.112),polar(a,.24,.098),.0033,white,5);
    g.place(polar(a+pi/12,.199,.106),a+pi/12,()=>{
      g.dome(white,[0,0,0],[.011,.017,.005],F.brass,8,4);
      g.dome(lotus[style][0],[0,0,.004],[.008,.012,.005],F.glaze,7,4);
    });
  }
  g.drum(F.lacquer,[0,.214,0],.089,.019,"#eab780",20);
  g.drum(F.ricePetal,[0,.222,0],.064,.022,"#fde1a6",20);
  g.drum(F.walnut,[0,.248,0],.005,.034,"#522d1d",7);
  g.loft(white,[[.239,.004,.004],[.25,.021,.017],[.271,.036,.033],[.29,.035,.031,.002],
    [.314,.023,.02,.008],[.347,.012,.01,.002],[.383,.001,.001,-.011]],F.amber,20);
  g.dome("#fff7cc",[0,.276,-.002],[.017,.031,.006],F.riceLight,12,7);
}
function silk(studio:Studio,root:T.Group){
  const g=new Model(),w=new Model();
  const cradles=[[-.477,.269],[-.292,.336],[-.189,.415],[.138,.426],[.323,.401],[.466,.298]];
  function at(a:number,t:number):P{
    const j=Math.min(4,Math.floor(t*5)),d=t*5-j,[y0,r0]=cradles[j],[y1,r1]=cradles[j+1];
    return polar(a,mix(y0,y1,d),mix(r0,r1,d)+.009*Math.sin(pi*d)+.0017*Math.sin(a*91));
  }
  // Register a complete illustration between each pair of seams. Keep
  // text out of the mesh, its textures and the public scene entirely.
  const sections=3;
  for(let i=0;i<sections;i++){
    const axis=i*tau/sections+pi;
    w.patch(41,30,white,F.plain,(u,v)=>{
      const p=at(axis+(u-.5)*tau/sections,v);
      const light=.726+.411*Math.sin(pi*v)+.083*Math.cos(tau*u*11);
      return [...p,light,.006+.488*u,.991-v*.481];
    });
    g.line(white,Array.from({length:26},(_,j)=>at(axis+pi/sections,j/25)),.0067,F.lacquer,5);
  }
  for(const [i,[y,r]] of cradles.entries()){
    if(i!==3)g.torus(i===0||i===5?F.lacquer:F.gilded,[0,y,0],r,i===0?.017:.007,white,false,56);
  }
  g.drum(F.riceLight,[0,.466,0],.301,.008,"#ffdaa8",48);
  g.drum(F.amber,[0,-.458,0],.244,.024,white,32);
  for(let i=0;i<6;i++){
    const a=tau*i/6;
    g.line(white,[polar(a,-.469,.259),polar(a,-.543,.252),polar(a,-.606,.249)],.004,F.brass,5);
    g.dome(white,polar(a,-.605,.249),[.018,.024,.018],F.gilded,9,6);
    for(let j=0;j<6;j++){
      const b=(j-2.5)*.017;
      g.line(white,[polar(a,-.617,.249),polar(a+b,-.706,.249),polar(a+b*1.27,-.817,.245)],.008,F.lacquer,4);
    }
  }
  studio.mesh("Bamboo hoops, paper crown and six tassels",g,false,root).receiveShadow=false;
  const cloth=studio.track(w.geometry()),surface=cloth.getAttribute("surface");
  const uv=new Float32Array(surface.count*2);
  for(let i=0;i<surface.count;i++){uv[2*i]=surface.getX(i);uv[2*i+1]=surface.getY(i)}
  cloth.setAttribute("uv",new T.BufferAttribute(uv,2));
  const map=studio.track(embeddedArt(paper));
  map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.anisotropy=4;
  const mat=studio.track(new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide}));
  mat.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      // Warmth from the wick falls away towards the crown and bamboo
      // hoops. Light passing through the seams is slightly cooler.
      vec2 paper=vec2(vMapUv.x-.25,vMapUv.y-.804);
      float lamp=exp(-24.*dot(paper,paper));
      float seams=1.-smoothstep(.206,.243,abs(paper.x));
      float hem=1.-smoothstep(.162,.237,abs(vMapUv.y-.748));
      diffuseColor.rgb*=mix(vec3(.514,.247,.093),vec3(1.177,.973,.749),hem)*(.74+.25*seams);
      diffuseColor.rgb+=vec3(.58,.301,.077)*lamp;
    `);
  };
  const globe=new T.Mesh(cloth,mat);
  globe.name="Three lantern faces / illuminated paper";
  root.add(globe);
  return mat;
}

export function paperLights(studio:Studio){
  const {root,track}=studio;
  const group=new T.Group();
  group.name="Letters / light on the water";
  root.add(group);
  const forms=new Map<Style,T.BufferGeometry>();
  for(const id of Object.keys(lotus) as Style[]){
    forms.set(id,studio.shape("Oil lamp / "+id,g=>lamp(g,id)));
  }
  const halo=track(createLanternHaloMaterial("#ffb546"));
  const shine=track(new T.PlaneGeometry(1.256,1.256).rotateX(-pi/2));
  const sky=new T.Group();
  sky.name="Light on the wind";
  group.add(sky);
  sky.visible=false;
  const cloth=silk(studio,sky);

  function model(){
    const body=new T.Mesh(forms.get("gold")!,studio.workshop.material());
    body.name="Light / lotus cup";
    group.add(body);
    const glow=new T.Mesh(shine,halo);
    glow.position.y=.026;
    glow.renderOrder=5;
    body.add(glow);
    body.visible=false;
    return body;
  }
  const all=floatSlots.map(()=>model());
  const sample=model();
  const tray=model();
  let live:Light[]=[];
  let reading:PaperPreview|null=null;
  let source=new T.Vector3();
  let last=0,launching=false,tracking=false;
  let introduce=0,clock=0,updateAfter=0;
  const up=new T.Vector3();
  function sync(wishes:readonly SanctuaryWishRecord[],now=Date.now()){
    live=wishes.filter(w=>w.expiresAtMs>now&&!w.ascendedAtMs)
      .slice(0,all.length).map(({id,style,expiresAtMs})=>({id,style,expiresAtMs}));
    for(let i=0;i<all.length;i++){
      all[i].visible=i<live.length;
      if(live[i])all[i].geometry=forms.get(live[i].style)!;
    }
  }
  function insert(){
    stop();
    introduce=4.614;
  }
  function preview(opt:PaperPreview|null){
    if(opt&&!reading)stop();
    reading=opt;
    sample.visible=!!opt;
    if(opt)sample.geometry=forms.get(opt.style)!;
  }
  function raise(id:string,style:Style){
    // The visitor can also release an older wish after its three days
    // afloat. Present that lamp at the near berth before it rises.
    const k=live.findIndex(w=>w.id===id);
    const p=slotPoint(0,clock);
    if(k===0&&all[k].visible)source.copy(all[k].position);
    else source.set(p.x,p.y,p.z);
    const dye=lotus[style][1];
    cloth.color.set(dye).lerp(new T.Color("#fff7d8"),.671).multiplyScalar(1.23);
    tray.geometry=forms.get(style)!;
    tray.position.copy(source);
    tray.visible=true;
    tracking=launching=true;
    introduce=last=0;
    sky.visible=true;
  }
  function stop(){tracking=false;introduce=0}
  function frame(dt:number,t:number,quiet:boolean){
    clock=quiet?0:t;
    if(t>updateAfter){
      updateAfter=t+1;
      const now=Date.now();
      if(live.some(w=>w.expiresAtMs<=now)){
        live=live.filter(w=>w.expiresAtMs>now);
        all.forEach((m,i)=>{
          m.visible=i<live.length;
          if(live[i])m.geometry=forms.get(live[i].style)!;
        });
      }
    }
    halo.uniforms.uTime.value=clock;
    halo.uniforms.uIntensity.value=.747+.208*studio.workshop.afterglow;
    if(!reading)introduce=Math.max(0,introduce-dt);
    for(let i=0;i<live.length;i++){
      const p=slotPoint(i,clock),m=all[i];
      m.visible=!reading;
      m.position.set(p.x,p.y,p.z);
      m.rotation.set(.035*Math.sin(clock*1.277+i),.236*clock+i,.03*Math.cos(clock*1.67+i));
      if(i===0){
        const turn=smooth(3.137,4.614,introduce);
        m.position.z-=.31*turn;
        if(launching&&last<1.12)m.scale.setScalar(smooth(.604,1.12,last));
        else m.scale.setScalar(1);
      }
    }
    if(reading){
      sample.position.set(c.centerX,.069+.007*Math.sin(clock*1.548),c.centerZ-2.367);
      sample.rotation.set(.042*Math.cos(clock*1.34),.375*clock,.02*Math.sin(clock*1.74));
    }
    if(!launching)return;
    last+=dt;
    const age=last,u=smooth(.397,1.74,age),v=Math.max(0,age-1.47);
    const dy=1.174*u+v*(1.145+v*.116);
    sky.position.set(source.x+.164*u*Math.sin(.81*v)+.141*v,
      source.y+.247+dy,source.z+.26*u+.334*v);
    sky.rotation.set(.069*Math.sin(age*1.138),age*.283-.472,.11*Math.cos(age*.842));
    sky.scale.setScalar(Math.max(.002,u*(1-smooth(10,14,age))));
    tray.visible=age<1.38;
    tray.scale.setScalar(1-smooth(.42,1.38,age));
    if(age>14){sky.visible=launching=tracking=false;}
  }
  function lens(camera:T.PerspectiveCamera,quiet:boolean){
    if(!reading&&!tracking&&introduce<=0)return;
    const f=camera.fov;
    const orientation=camera.quaternion.clone(),eye=camera.position.clone();
    let angle=34,blend=1;
    const vertical=camera.aspect<.89;
    if(reading){
      const {w,h,x,y}=reading;
      angle=vertical?48:36;
      const v=Math.tan(angle*pi/360);
      const d=Math.max(1.18,.382/(v*Math.min(w*camera.aspect*.717,h*.734)));
      up.copy(sample.position);
      up.y+=.161;
      camera.position.set(up.x,up.y+d*.618,up.z-d*.786);
      camera.lookAt(up);
      camera.rotateY(Math.atan((x*2-1)*camera.aspect*v));
      camera.rotateX(Math.atan((y*2-1)*v));
    }else if(tracking){
      if(last>7.94){tracking=false;return}
      blend=smooth(0,.901,last)*(1-smooth(6.037,7.94,last));
      if(quiet)blend=0;
      const retract=smooth(2.05,6.581,last);
      up.copy(sky.position);
      camera.position.set(source.x+mix(-.281,1.307,retract),mix(1.431,4.582,retract),
        source.z-mix(vertical?3.354:3.214,4.423,retract));
      camera.lookAt(up);
      angle=vertical?46:33.67;
    }else{
      if(quiet)return;
      blend=smooth(0,1.587,introduce);
      if(!live.length)return;
      up.copy(all[0].position);up.y+=.185;
      const d=vertical?2.981:2.36;
      camera.position.set(up.x-.318,up.y+d*.627,up.z-d*.773);
      camera.lookAt(up);
      angle=vertical?48:34.51;
    }
    camera.position.lerp(eye,1-blend);
    camera.quaternion.slerp(orientation,1-blend);
    camera.fov=mix(f,angle,blend);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  function pick(pointer:T.Vector2,camera:T.PerspectiveCamera){
    if(reading||tracking)return;
    const p=new T.Vector3();
    let distance=1,found:string|undefined;
    for(const [i,item] of live.entries()){
      p.copy(all[i].position);p.y+=.142;
      const size=.396/Math.max(.11,p.distanceTo(camera.position))/Math.tan(camera.fov*pi/360);
      p.project(camera);
      const d=Math.hypot((p.x-pointer.x)*camera.aspect,p.y-pointer.y)/Math.max(.045,size);
      if(d<distance&&p.z<1&&p.z>0){distance=d;found=item.id}
    }
    return found;
  }
  return {sync,insert,frame,lens,stop,raise,preview,pick,
    get composing(){return reading!==null},get following(){return tracking||introduce>0}};
}
