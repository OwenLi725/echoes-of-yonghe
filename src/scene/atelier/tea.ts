import {ARCHITECTURAL_PLAQUES} from "../../types/sanctuary";
import * as T from "three";
import {Model,Studio,white,gold,jade,blue,pair} from "./studio";
import {cradle} from "./teaHands";
import type {AvatarPublicLook} from "../../types/sanctuary";
import {blendStream} from "./teaStream";
import {porcelainBowl} from "./teaBowl";
import type {TeaService} from "../../rituals/teaService";
import {cupX,cupZ,bowlHeight} from "./teaLens";
import {mix,smooth,tau,type P} from "./carver";
import {finish as F,type Finish} from "./patina";
import {crown,column,tie,tieBeam,spandrel} from "./canopy";
import {hanging} from "./hanging";
import {HumanAvatarRig} from "./walker";
import {createDefaultPublicLook} from "../../state/avatarStudio";
import type {PainterlyAtmosphereUniforms} from "../celShaders";

const wood="#f4ceb2",red="#972723",ochre="#eab15c",tea="#b05717",cobalt="#284984";
const X=31.5,Z=37,deck=.216,surface=1.023,bar=.87;
export const teaHostAt=[.013,deck,.453] as const;

export function porcelainVase(g:Model,at:P,s=1){
  g.place(at,0,()=>{
    g.turned(F.china,[0,0,0],[[0,.001],[0,.113],[.031,.119],[.065,.10],[.132,.104],[.215,.155],[.304,.168],[.366,.139],
      [.406,.079],[.471,.067],[.546,.078],[.592,.111],[.602,.112],[.602,.096],[.562,.069],[.499,.048]],white,24);
    for(const [y,r] of [[.033,.119],[.538,.082],[.596,.113]])g.torus(F.painted,[0,y,0],r,.006,cobalt,false,20,5);
    g.drum(F.painted,[0,.49,0],.062,.014,blue);
  },s)
}

function teaCup(g:Model,at:P,full=true){
  g.place(at,0,()=>{
    g.turned(F.china,[0,0,0],[[0,.001],[0,.069],[.003,.107],[.017,.122],[.019,.122],[.011,.062],[.011,.001]],white,22);
    g.turned(F.china,[0,.012,0],[[0,.001],[0,.045],[.018,.045],[.026,.063],[.056,.084],[.084,.091],
      [.097,.092],[.102,.095],[.102,.087],[.083,.084],[.026,.046],[.024,.001]],white,24);
    g.torus(F.gilded,[0,.114,0],.092,.0033,gold,false,24,4);
    if(full)g.drum(F.painted,[0,.097,0],.084,.0018,tea);
  })
}
function kettle(g:Model,fine=true){
  const body=fine?F.china:F.bronze;
  const edging=fine?F.painted:F.brass;
  const tint=fine?cobalt:gold;
  g.turned(body,[0,0,0],[[0,.001],[0,.091],[.015,.096],[.026,.116],[.057,.147],[.106,.162],[.155,.147],
    [.186,.113],[.196,.088],[.211,.093],[.222,.078],[.226,.076],[.231,.042],[.232,.001]],white,48);
  g.torus(edging,[0,.199,0],.088,.008,tint,false,44,10);
  g.torus(F.gilded,[0,.213,0],.089,.0035,gold,false,44,8);
  g.dome(tint,[0,.251,0],[.034,.03,.034],edging,24,13);
  g.torus(F.gilded,[0,.237,0],.031,.0024,gold,false,23,6);
  g.line(white,[[.094,.079,0],[.18,.089,0],[.221,.149,0],[.238,.193,0],[.277,.213,0]],
    [.061,.047,.033,.026,.029],body,24,6);
  // Hollow tip. The last few millimetres of glaze curl over a dark
  // bore instead of leaving the end of a spline open to the room.
  g.place([.277,.213,0],0,()=>{
    g.turned(edging,[0,0,0],[[-.017,.0288],[-.009,.0301],[-.003,.031],[.001,.03],[.002,.027]],
      tint,28);
    g.turned(F.gilded,[0,0,0],[[.002,.027],[.0028,.025],[.002,.023],[.001,.022]],gold,28);
    g.turned(F.painted,[0,0,0],[[.001,.022],[-.008,.021],[-.026,.018],[-.027,.0001]],"#2e2326",26);
    g.torus(F.gilded,[0,-.016,0],.0294,.0017,gold,false,24,6);
  },1,0,-1.126);
  if(fine){
    g.line(white,[[-.101,.173,0],[-.186,.204,0],[-.221,.161,0],[-.204,.097,0],[-.124,.064,0]],
      [.025,.021,.018,.021,.028],F.china,16,6);
  }else{
    g.line(gold,[[0,.15,-.141],[0,.347,-.17],[0,.434,0],[0,.347,.17],[0,.15,.141]],.014,F.brass,7,4);
  }
}
function stove(g:Model){
  g.place([-1.867,deck,.71],0,()=>{
    g.turned(F.bronze,[0,0,0],[[0,.29],[.079,.31],[.124,.27],[.253,.232],[.449,.273],[.471,.307],[.514,.293],
      [.54,.221],[.531,.031]],white,24);
    for(const y of [.082,.451,.515])g.torus(F.brass,[0,y,0],.297,.018,gold);
    for(let i=0;i<16;i++){
      const a=tau*i/16;
      g.panel(F.heat,[.263*Math.sin(a),.34,.263*Math.cos(a)],.047,.061,a,"#942e1a");
    }
    for(const i of pair){
      g.torus(F.brass,[i*.303,.338,0],.085,.018,gold,true,12,5);
    }
    g.drum(F.heat,[0,.535,0],.24,.021,red);
    g.place([0,.549,0],.59,()=>kettle(g,false),1.42);
  });
}

// Short-lived ribbons in the warm air above the stove and cups. The actual
// origin is a point on the vessel, and the wisp rotates towards the camera.
export function incenseVeil(studio:Studio,atm:PainterlyAtmosphereUniforms,positions:[number,number,number,number][],color=0xfff0d6){
  const shape=studio.track(new T.PlaneGeometry(1,1,1,10).translate(0,.5,0));
  const mat=studio.track(new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{
      ink:{value:new T.Color(color)},scale:{value:1},density:{value:1},draught:{value:0},time:atm.uTime,air:atm.uWindStrength,
    },vertexShader:`
      uniform float time,air,scale,draught;varying vec2 co;varying float phase;
      void main(){
        vec4 point=instanceMatrix*vec4(0.,0.,0.,1.);
        vec4 eye=modelViewMatrix*point;
        float size=length(instanceMatrix[0].xyz)*scale;
        co=uv;phase=7.*point.x+time*air;
        float y=position.y;
        float wave=.095*sin(phase*2.33-7.*y)+.052*sin(phase*2.87-12.*y);
        eye.xy+=vec2((.087+.18*y)*position.x*1.8+(wave+draught)*y+.087*y*y,y)*size;
        gl_Position=projectionMatrix*eye;
      }
    `,fragmentShader:`
      varying vec2 co; varying float phase; uniform vec3 ink; uniform float density;
      void main(){
        float curl=(.135*sin(co.y*14.-phase*2.2)+.043*cos(co.y*41.-phase*2.8))*co.y;
        float d=co.x-.5+curl;
        float w=exp(-27.*d*d)+.41*exp(-114.*(d-.18)*(d-.18));
        float trail=w*(1.-smoothstep(.1,.97,co.y))*smoothstep(0.,.083,co.y);
        gl_FragColor=vec4(ink,density*.38*trail*(.74+.24*cos(phase*4.-co.y*20.)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  }));
  const wisps=studio.track(new T.InstancedMesh(shape,mat,positions.length));
  wisps.name="Warm rising air";
  const m=new T.Matrix4();
  positions.forEach(([x,y,z,s],i)=>wisps.setMatrixAt(i,m.makeScale(s,s,s).setPosition(x,y,z)));
  wisps.renderOrder=5;
  studio.root.add(wisps);
  return wisps;
}

// The pivot point is at the base of the cast pot. Grip and spout are
// evaluated in that same frame. Liquid flows only while the angle is held.
export function pourFrame(t:number){
  const a=(t+3)%10.9;
  const lift=smooth(.95,2.38,a)*(1-smooth(6.21,7.91,a));
  const tilt=smooth(2.551,3.48,a)*(1-smooth(5.12,6.216,a));
  const stream=smooth(3.28,3.58,a)*(1-smooth(5.12,5.37,a));
  const fill=smooth(3.28,5.373,a)*(1-smooth(9.86,10.8,a));
  return kettlePose(lift,tilt,stream,fill);
}

export function kettlePose(lift:number,tilt:number,stream:number,fill:number){
  const angle=-.674*tilt;
  const px=-.267+(.061-.032*tilt)*lift,py=surface+.009+(.141+.072*tilt)*lift,pz=bar-.05;
  const relative=(x:number,y:number):P=>[
    px+x*Math.cos(angle)-y*Math.sin(angle),py+x*Math.sin(angle)+y*Math.cos(angle),pz];
  return {lift,stream,fill,angle,px,py,pz,grip:relative(-.222,.137),lip:relative(.278,.212),lid:relative(0,.251)};
}

// Soft contact on the long jade mat. The shadows change as the kettle
// rises and both hands arrive. This stays visible with sun shadows off.
function teaShade(studio:Studio){
  const shade=new T.Vector4();
  const mat=studio.track(new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{hold:{value:shade}},
    vertexShader:`
      varying vec2 pt;
      void main(){
        pt=position.xy*vec2(1.,-1.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      varying vec2 pt;
      uniform vec4 hold;
      float contact(vec2 p,float r){
        p.x-=.14*r;
        float d=length(p*vec2(.94,1.07))/r;
        return .35*(1.-smoothstep(.47,1.25,d))+.27*(1.-smoothstep(.64,1.77,d));
      }
      void main(){
        float tight=1.-hold.z;
        float s=contact(pt-vec2(.123,-.05),.13);
        s+=contact(pt-vec2(.626,.099),.116);
        s+=contact(pt-vec2(-.729,.044),.116);
        s+=contact(pt-vec2(hold.x,hold.y-.87),.139+.042*hold.z)*(.235+.765*tight);
        s+=.29*hold.w*contact((vec2(abs(pt.x-.123),pt.y)-vec2(.121,.017))*vec2(1.,.536),.088);
        gl_FragColor=vec4(.009,.012,.007,min(.76,s));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  }));
  const sheet=new T.Mesh(studio.track(new T.PlaneGeometry(1.771,.42)),mat);
  sheet.name="Shadows on silk";
  sheet.position.set(X,surface+.00818,Z+bar);
  sheet.rotation.x=-Math.PI/2;
  sheet.renderOrder=1;
  studio.root.add(sheet);
  studio.limit(sheet,X,Z,11);
  return shade;
}

function attend(studio:Studio,atm:PainterlyAtmosphereUniforms){
  const host=studio.track(new HumanAvatarRig({
    ...createDefaultPublicLook(),body:"balanced",hairStyle:"bun",hairColor:"chestnut",skinTone:"warmPeach",
    outfit:"newChinese",outfitColor:"cinnabar",expression:"warmSmile",aura:""
  },atm,false,"tea_host"));
  const [hx,,hz]=teaHostAt;
  let session:TeaService|null=null,aspect=1;
  const steam=incenseVeil(studio,atm,[[0,0,0,.384]]);
  const glaze=porcelainBowl(studio,steam);
  const hands=cradle(studio,atm);
  host.group.position.set(X+hx,deck,Z+hz);
  host.group.name="Tea host";
  studio.root.add(host.group);
  studio.shadows.follow(host);
  studio.limit(host.group,X,Z,33);
  const pot=studio.copy("Cobalt teapot",studio.shape("Tea pot",g=>kettle(g)),[X,surface,Z+bar]);
  studio.limit(pot,X,Z,33);
  const spout=blendStream(studio);
  const shade=teaShade(studio);
  let previous=0;
  studio.onMove((time,air,x,z)=>{
    hands.pose(session,aspect);
    if(!pot.visible){spout.root.visible=steam.visible=false;return}
    const v=session;
    const t=air?time:6.82;
    const {lift,angle,stream,fill,px,py,pz,grip,lip,lid}=v?
      kettlePose(v.lift,v.tilt,v.stream,v.level):pourFrame(t);
    host.glance((x-X)*.059*(1-lift)-.108*lift);
    host.animate("still",0,t,!air,Math.min(.05,Math.max(time-previous,.001)),0);
    previous=time;
    host.focusHands(lift);
    host.holdKettle(grip[0]-hx,grip[1]-deck,grip[2]-hz,angle);
    host.supportLid(lid[0]-hx,lid[1]-deck,lid[2]-hz,angle,lift);
    pot.position.set(X+px,py,Z+pz);
    pot.rotation.z=angle;
    shade.set(px,pz,lift,v?.hands??0);
    spout.move([X+lip[0],lip[1],Z+pz],[X+cupX,bowlHeight+.025+.06*fill,Z+cupZ],stream,t);
    glaze(v,aspect,t,fill,stream);
  });
  return {
    watch(v:TeaService|null,look:AvatarPublicLook){
      session=v;
      if(v)hands.wear(look);
    },
    resize(ratio:number){aspect=ratio},
  };
}

function furnishings(g:Model){
  const h=surface-.052;
  g.bevel(F.walnut,[0,h,bar],2.362,.103,.741,.036,wood);
  g.bevel(F.brass,[0,h-.029,bar],2.369,.012,.745,.005,gold);
  g.bevel(F.walnut,[0,deck+.613,bar],2.18,.19,.621,.015);
  g.panel(F.lotusBand,[0,deck+.618,bar+.314],2.094,.132);
  for(const sx of pair)for(const sz of pair){
    const xx=sx*1.012,zz=bar+.232*sz;
    g.turned(F.walnut,[xx,deck,zz],[[0,.101],[.034,.107],[.062,.067],[.206,.049],[.467,.078],
      [.525,.042],[.571,.072],[.619,.093]],wood,11);
    g.drum(F.brass,[xx,deck+.072,zz],.079,.027,gold,10);
    g.drum(F.brass,[xx,deck+.443,zz],.082,.034,gold,10);
  }
  g.bevel(F.painted,[0,surface+.003,bar],1.774,.009,.421,.003,"#53786b");
  for(const z of [bar+.19,bar-.19])g.cube(F.gilded,[0,surface+.009,z],[1.73,.003,.011],gold);
  for(const [x,z] of [[.626,bar+.099],[-.729,bar+.044]])teaCup(g,[x,surface+.008,z]);
  porcelainVase(g,[1.012,surface,.76],.881);
  for(let i=0;i<3;i++){
    const a=2.221*i;
    const branch:P[]=Array.from({length:5},(_,j)=>[1.012+Math.sin(a)*.064*j,1.48+.114*j+.054*i,.76+Math.cos(a)*.063*j]);
    g.line(jade,branch,.006,F.painted,5);
    for(let j=2;j<5;j++){
      const [x,y,z]=branch[j];
      g.dome("#639450",[x+.05*Math.cos(a),y-.013,z+.049*Math.sin(a)],[.091,.019,.052],F.painted,7,4,-.22);
      for(let k=0;k<5;k++){
        const b=tau*k/5;
        g.dome(i===2?"#ffca86":"#f6efde",[x+.046*Math.cos(b),y+.046*Math.sin(b),z],[.031,.037,.021],F.painted,6,4,b);
      }
      g.dome(ochre,[x,y,z+.018],[.023,.025,.023],F.painted,6,4);
    }
  }
  stove(g);
  for(const s of pair){
    for(let i=0;i<2;i++){
      const xx=s*(1.55+i*.637);
      g.turned(F.china,[xx,deck,1.594],[[0,.26],[.046,.24],[.111,.225],[.271,.267],[.416,.221],[.46,.226],[.484,.243],[.493,.001]],white,18);
      g.drum(F.brocade,[xx,.725,1.594],.241,.054,white,18);
      g.torus(F.gilded,[xx,.751,1.594],.235,.009,gold);
    }
  }
}

function pavilion(g:Model){
  g.bevel(F.slate,[0,.056,0],6.59,.112,4.622,.032);
  g.bevel(F.marble,[0,.128,0],6.54,.067,4.586,.016);
  for(let i=-9;i<=9;i++){
    g.bevel(F.walnut,[0,.18,i*.23],6.316,.072,.228,.005,wood);
  }
  g.bevel(F.marble,[0,.055,2.537],4.612,.110,.573,.028);
  g.bevel(F.marble,[0,.103,2.261],4.25,.164,.47,.037);
  for(const s of pair){
    const a=s<0?Math.PI:0;
    const angle=Math.PI/2*s;
    for(const e of pair){
      column(g,[2.718*s,deck,1.861*e],3.64,.21);
      spandrel(g,[2.718*s,3.311,1.861*e],s>0?Math.PI:0,.84,false);
      spandrel(g,[2.718*s,3.263,1.861*e],e*Math.PI/2,.79,false);
    }
    tieBeam(g,[0,3.551,s*1.862],5.88,.468,.446,a);
    tieBeam(g,[2.716*s,3.551,0],3.844,.44,.453,angle,F.lotusBand);
    for(let j=-3;j<=3;j++)tie(g,[.867*j,3.788,s*1.962],a,.75);
    for(let j=-2;j<=2;j++)tie(g,[2.81*s,3.788,j*.88],angle,.75);
    tieBeam(g,[0,4.254,2.216*s],6.255,.204,.376,a,F.phoenixBand);
    tieBeam(g,[3.046*s,4.254,0],4.673,.204,.36,angle,F.phoenixBand);
    g.bevel(F.walnut,[2.653*s,.487,0],.441,.158,3.647,.028);
    for(const y of [.62,1.102]){
      g.bevel(F.lacquer,[2.785*s,y,0],.181,.125,3.44,.018);
      g.cube(F.brass,[2.785*s,y+.056,0],[.194,.024,3.44]);
    }
    for(let i=0;i<8;i++){
      const z=(i-3.5)*.403;
      g.cube(F.lacquer,[2.772*s,.867,z],[.076,.375,.065],white,0,.757);
      g.cube(F.lacquer,[2.772*s,.867,z],[.075,.381,.067],white,0,-.757);
      g.dome(gold,[2.721*s,.867,z],[.049,.047,.049],F.brass,7,4);
    }
    // Openwork fans sit between two carved, projecting brackets.
    for(let i=0;i<4;i++){
      g.cube(F.walnut,[2.531*s,.353,(i-1.5)*.78],[.177,.303,.156]);
    }
    g.cube(F.walnut,[s*1.761,1.594,-1.865],[.127,2.796,.143]);
    for(let i=0;i<3;i++){
      const x=s*(1.933+.253*i);
      g.panel(F.carving,[x,1.26,-1.855],.246,1.773,0,"#deaa7c");
      for(const face of pair)g.cube(F.gilded,[x+.123*face,1.271,-1.838],[.011,1.814,.026],gold);
    }
  }
  const woodwork="#863824";
  for(let i=-6;i<=6;i++){
    const x=.414*i;
    g.cube(F.painted,[x,4.099,0],[.091,.18,4.19],woodwork);
    if(i%2===0)g.cube(F.painted,[0,4.11,i*.323],[5.73,.16,.084],blue);
  }
  g.place([0,4.187,0],Math.PI/2,()=>{
    for(let x=-2;x<=2;x++)for(let j=-3;j<=3;j++)g.place([x*.854,0,j*.804],0,
      ()=>g.panel(F.coffer,[0,0,0],.846,.793),1,Math.PI/2);
  });
  crown(g,[0,4.488,0],7.98,6.048,1.366,{ridge:1.456,flare:.544,guards:true,glaze:F.greenTile,timber:"#653327"});
  g.cube(F.lacquer,[0,5.56,0],[3.48,.991,2.14],white);
  for(const s of pair){
    tieBeam(g,[0,5.854,1.107*s],3.513,.289,.196,s<0?Math.PI:0,F.phoenixBand);
    tieBeam(g,[1.729*s,5.854,0],2.274,.283,.18,Math.PI/2*s,F.phoenixBand);
  }
  crown(g,[0,6.132,0],4.723,3.964,1.456,{ridge:0,flare:.522,glaze:F.clay});
  g.turned(F.gilded,[0,7.431,0],[[0,.311],[.119,.298],[.19,.221],[.243,.263],[.374,.177],[.413,.075]],gold,16);
  g.dome(gold,[0,7.951,0],[.163,.172,.163],F.gilded,14,8);
  g.turned(F.gilded,[0,8.05,0],[[0,.087],[.134,.098],[.327,.004]],gold);
}

export function teaHouse(studio:Studio,atm:PainterlyAtmosphereUniforms){
  const g=studio.shape("Open tea pavilion",pavilion);
  const cabin=studio.landmark(studio.copy("Pine tea pavilion",g,[X,0,Z]),X,Z,74);
  studio.signs.register(cabin,ARCHITECTURAL_PLAQUES.teaPavilion);
  studio.treads.collect(cabin,X,Z,7.88,6.977,deck+.001);
  const contents=studio.shape("Tea counter",furnishings);
  studio.limit(studio.copy("Cobalt tea bowls and stove",contents,[X,0,Z]),X,Z,41);
  const steam=incenseVeil(studio,atm,[[X-1.54,1.042,Z+.48,.817],
    [X-.729,surface+.096,Z+bar+.044,.374],[X+.626,surface+.096,Z+bar+.099,.244]]);
  studio.limit(steam,X,Z,28);
  studio.floor.mark(X,Z,6.69,4.82,1.8,.87,1,.29);
  hanging(studio,"ivory",pair.flatMap(s=>[[X+s*2.037,3.257,Z+1.942,.813],[X+s*1.686,3.25,Z-1.67,.62]]));
  hanging(studio,"bell",pair.flatMap(s=>pair.map(e=>[X+s*3.759,4.439,Z+e*2.85,.934])));
  return attend(studio,atm);
}
