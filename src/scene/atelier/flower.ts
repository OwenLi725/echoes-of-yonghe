import * as T from "three";
import {Model,Studio,gold,jade,pair} from "./studio";
import {tau,smooth,type P} from "./carver";
import {finish as F} from "./patina";
import {NORTH} from "../../world/northPlan";
import {blankDisplay,type Display,type Twig,type Ware} from "../../rituals/northernArts";
import {porcelainVase} from "./tea";
import {magnolia} from "./crafts";
import {offering} from "../../data/promenades";

const green="#558042",twig="#57321e";
type Flower=Exclude<Twig,"bamboo">;
const petalColors:Record<Flower,readonly string[]>={
  plum:["#e02e4b","#ff7065"],
  magnolia:["#ffe8c9","#fff4e3","#ffd6df"],
  peony:["#a41143","#e1274b","#ff4972","#ff94a1","#ffe4cf","#fb7083"],
  lotus:["#ff867b","#ffb7b5","#ffe3dc","#fff4dc"],
  chrysanthemum:["#cc5d12","#fa9b18","#ffc12b","#ffea76","#ffae18"]
};
function leaf(g:Model,p:P,yaw:number,angle:number,r:number,w:number,tone:string,bend=.13,fine=false){
  g.place(p,yaw,()=>{
    function pt(t:number,u:number):P{
      const tip=Math.sin(Math.PI*t),half=w*Math.pow(tip,.773);
      return [half*u+.063*r*Math.sin(t*3.7),r*(t-.277*t*t),
        r*(t*t*(bend+.26)-.128*tip)-half*u*u*.413+.047*half*Math.sin(u*8+t*8)]
    }
    g.patch(4,fine?9:6,tone,F.leaf,(u,t)=>{
      const v=2*u-1;
      return [...pt(t,v),.6+.38*t+.18*Math.cos(4*v),u,t];
    });
    if(fine){
      const vein:P[]=Array.from({length:8},(_,j)=>{
        const [x,y,z]=pt(j*.123,0);return [x,y,z+.0013]
      });
      g.line("#93a255",vein,[.0022,.0019,.0017,.0013,.0011,.0008,.0006,.0002],F.leaf,5)
    }
  },1,angle);
}

function corolla(g:Model,kind:Flower){
  const colours=petalColors[kind],n=colours.length;
  const pom=kind==="chrysanthemum",plum=kind==="plum",double=kind==="peony";
  const count=pom?18:double?11:plum?5:kind==="magnolia"?4:8;
  const tight=kind==="magnolia"||kind==="lotus";
  const layers=plum?1:n;
  g.dome("#5d8036",[0,-.008,0],[.28,.188,.28],F.leaf,9,7);
  // Overlapping pieces curl away at the lip. An inner layer cups a much
  // smaller radius than the outer guard petals, right down to the centre.
  for(let j=0;j<layers;j++){
    const f=j/Math.max(1,layers-1);
    for(let i=0;i<count;i++){
      const a=tau*(i+.381*j)/count+.077*Math.sin(5.17*i+3.573*j);
      const L=(1-.541*f)*(1+.09*Math.sin(24*a));
      const spread=plum?.548:tight?.362:pom?.112:.418;
      const lift=double?.27+.457*f:tight?.47+.373*f:.15+.496*f;
      const col=colours[plum?i%2:j];
      g.place([0,.015+j*(pom?.101:.067),0],a,()=>{
        g.patch(pom?4:8,7,col,F.petal,(u,t)=>{
          const x=u*2-1,m=Math.sin(t*Math.PI);
          const wave=Math.sin(t*5.3+i*8.73+x*7.68);
          const end=pom?.19:double?.432:plum?.179:.029;
          const width=L*spread*(Math.pow(m,tight?.72:.541)*(.8+.26*t)+t*t*end);
          const r=L*(.12+t*(1-f*.307)-.082*Math.pow(t,4)*x*x);
          const y=(lift*t*(1.73-.703*t)+.211*m-.137*t*t*t)*(.91+.193*Math.sin(i*5.71));
          const curl=width*x*x*(pom?.698:.408)+wave*(double?.041:.014)*t;
          return [width*x+r*t*(double?.166:.061),y+curl,r,
            .533+.492*t+.122*wave*t+.126*x*x,u,t]
        });
      });
    }
  }
  const lotus=kind==="lotus";
  const high=plum?.241:lotus?.62:pom?.671:double?.652:.746;
  g.dome(lotus?"#ceb533":"#f6af22",[0,high-.106,0],[.16,.189,.16],F.petal,14,7);
  if(lotus){
    g.turned(F.petal,[0,high-.032,0],[[-.13,.096],[0,.193],[.061,.205],[.069,.001]],"#d8ce42",16);
    for(let j=0;j<9;j++){
      const a=j*tau/9;
      g.dome("#af962f",[Math.sin(a)*.134,high+.039,Math.cos(a)*.134],[.029,.019,.029],F.leaf,6,4)
    }
  }
  for(let i=0;i<(plum?12:21);i++){
    const a=i*2.39996,r=.198+.121*Math.sin(i*3.573);
    const y=high+.07*Math.cos(i*8.17),x=Math.sin(a)*r,z=Math.cos(a)*r;
    g.line("#f4b332",[[.41*x,.102,.41*z],[x,y,z]],.011,F.petal,4);
    g.dome("#ffdb5b",[x,y,z],[.034,.06,.036],F.petal,5,4);
  }
}

function blossom(g:Model,p:P,kind:Flower,scale:number,yaw:number,angle:number){
  g.place(p,yaw,()=>corolla(g,kind),scale,angle);
}
function bud(g:Model,p:P,kind:Flower,r:number,yaw:number,turn:number){
  g.place(p,yaw,()=>{
    const color=petalColors[kind][0];
    g.dome(color,[0,.667,0],[.618,.89,.621],F.petal,11,7);
    for(let i=0;i<5;i++){
      g.place([0,0,0],i*tau/5,()=>{
        g.dome("#587138",[0,.204,.278],[.293,.583,.226],F.leaf,8,5,.112);
      });
    }
  },r,turn)
}

const terminals:P[]=[
  [.13,.879,-.064],[-.449,.601,-.049],[.414,.349,.054],[-.169,.364,.257],[.305,.595,-.258],
];
export function spray(g:Model,kind:Twig,k:number){
  const bamboo=kind==="bamboo",plum=kind==="plum",lotus=kind==="lotus";
  const wood=plum||kind==="magnolia";
  const [dx,dy,dz]=terminals[k];
  const s=k===1||k===3?-1:1;
  const top=dy*(bamboo?1.11:plum?.94:.897);
  const baseX=.016*Math.cos(2.391*k),baseZ=.016*Math.sin(2.391*k);
  const tip=(t:number):P=>[
    baseX+dx*(t*t*.733+.267*t)+s*Math.sin((plum?14:6)*t)*Math.min(.046,t*.117)*(plum?.467:.852),
    t*top,
    baseZ+dz*t+.036*Math.sin(t*4.09)
  ];
  const axis=Array.from({length:12},(_,j)=>tip(j/11));
  g.line(wood?twig:green,[[baseX,-.156,baseZ],...axis],
    [wood?.011:.008,...axis.map((_,j)=>(wood?.011:.008)*(1-j*.039))],wood?F.plain:F.leaf,7,2);
  if(bamboo){
    for(let i=0;i<5;i++){
      const p=tip((.42+.136*i));
      g.dome("#9ab359",p,[.01,.011,.01],F.leaf,7,5);
      const a=s*(.75+i*2.463),x=p[0]+Math.sin(a)*.132,z=p[2]+Math.cos(a)*.132;
      const q:P=[x,p[1]+.044,z];
      g.line(green,[p,[.53*x+.47*p[0],p[1]+.03,.53*z+.47*p[2]],q],[.005,.003,.002],F.leaf,5,2);
      for(let j=0;j<5;j++){
        leaf(g,q,a+(j-2)*.572,.809+.419*Math.cos(4.7*j),
          .234-.06*Math.cos(6*i+4*j),.017,j%2?"#497245":"#7b9e3e",.477)
      }
    }
    return;
  }
  if(plum||kind==="magnolia"){
    for(let j=0;j<(plum?4:2);j++){
      const t=(j+1)*.225+.063,pt=tip(t);
      const a=s*(j*2.731+1.39),x=pt[0]+.141*Math.sin(a),z=pt[2]+.108*Math.cos(a);
      const end:P=[x,pt[1]+.100+.061*Math.cos(a),z];
      const q:P=[(pt[0]+x)*.5,pt[1]+.028,(pt[2]+z)*.5];
      g.line(twig,[pt,q,end],[.0059,.004,.003],F.plain,6,2);
      bud(g,end,kind,plum?.022:.046,a,.384);
      if(plum||j===0)blossom(g,q,kind,plum?.048:.078,(k+1)*.65*Math.cos(3*j),1.088+.35*Math.cos(4.271*j));
      if(plum){
        const b=tip(t+.021);
        blossom(g,b,kind,.046,a+.786,1.243);
        bud(g,tip(t-.06),kind,.017,a+1.3,.9)
      }else leaf(g,q,a+.842,.714,.139,.032,"#608042",.197,true)
    }
  }else{
    for(let j=0;j<3;j++){
      const p=tip(j*.189+.29),yaw=s*(1.437+j*2.765+k*.472);
      leaf(g,p,yaw,.71+j*.126,.246,lotus?.094:.055,j%2?"#397448":"#437645",-.034,true);
      if(!lotus)leaf(g,p,yaw-.864,1.175,.169,.034,"#7d993b",.08);
    }
  }
  const large=kind==="peony"?.137:kind==="chrysanthemum"?.114:kind==="lotus"?.149:plum?.054:.109;
  blossom(g,tip(1),kind,large*(1-.059*(k%3)),s*(.156+.123*k),plum?1.407:lotus?.428:kind==="magnolia"?.693:.938);
}

function vessel(g:Model,ware:Ware){
  if(ware==="blue"){
    porcelainVase(g,[0,0,0],.827);
  }else{
    const pale=ware==="celadon",glaze=pale?"#8ad2c5":"#af1520";
    const profile:[number,number][]=pale?
      [[0,.001],[0,.106],[.016,.113],[.029,.102],[.051,.106],[.079,.144],[.125,.171],[.18,.181],
        [.223,.17],[.282,.129],[.307,.093],[.351,.057],[.41,.052],[.452,.057],[.494,.081]]:
      [[0,.001],[0,.112],[.021,.106],[.06,.091],[.134,.091],[.188,.117],[.24,.16],[.287,.176],
        [.315,.177],[.341,.174],[.37,.161],[.391,.137],[.419,.091],[.452,.073],[.48,.074],[.494,.09]];
    const rim=pale?.081:.09;
    g.loft(glaze,[...profile,[.501,rim] as [number,number],[.501,rim-.01] as [number,number],
      [.472,.057] as [number,number],[.442,.046] as [number,number]].map(([y,r])=>[y,r,r]),F.glaze,88,pale?.008:.002);
    for(const [y,r] of [[.021,.111],[.424,pale?.055:.089],[.499,rim]]){
      g.torus(pale?F.glaze:F.brass,[0,y,0],r,.0036,pale?"#b9eece":gold,false,44,6);
    }
    if(pale){
      for(let j=0;j<18;j++){
        const a=tau*j/18;
        g.line("#a2e3cc",profile.slice(4,12).map(([y,r])=>[r*Math.sin(a),y,r*Math.cos(a)]),
          [.001,.002,.002,.003,.002,.0015,.001,.0001],F.glaze,5,2);
      }
    }else{
      // Gold wire traces the interlocking arcs on the shoulder.
      for(const s of pair){
        const line:P[]=Array.from({length:121},(_,i)=>{
          const u=i/120,a=tau*u,y=.31+s*(.018+.016*Math.sin(10*a)),r=.1797-.0031*Math.abs(y-.31)/.034;
          return [r*Math.sin(a),y,r*Math.cos(a)]
        });
        g.line(gold,line,.0014,F.brass,5);
      }
      for(let j=0;j<10;j++){
        const a=(j+.25)*tau/10;
        g.dome(gold,[.176*Math.sin(a),.31,.176*Math.cos(a)],[.006,.012,.006],F.gilded,8,6);
      }
    }
    g.drum(F.painted,[0,.444,0],.051,.003,jade);
  }
  g.drum(F.glaze,[0,.445,0],.048,.003,"#20362c",32)
}

// At the front left is a separate flower stool, low enough for a seated
// visitor. It can never modify, cover, or replace the player's arrangement.
function lowTable(studio:Studio){
  const {x,z,top,scale,grip,yaw}=offering;
  const at=new T.Group();
  at.name="A magnolia for A He's grandmother";
  at.position.set(x,NORTH[0].floor,z);
  studio.root.add(at);studio.limit(at,x,z,28);
  const stool=studio.shape("Rosewood flower stool",g=>{
    const red="#761e16",wood="#62241c",wire="#f6c476";
    const foot=.193;
    g.bevel(F.rosewood,[0,top-.039,0],.546,.067,.497,.017,wood);
    g.bevel(F.brass,[0,top-.031,0],.552,.01,.502,.004,wire);
    g.bevel(F.lacquer,[0,top-.004,0],.503,.011,.461,.005,red);
    g.bevel(F.rosewood,[0,.103,0],.398,.039,.369,.008,wood);
    for(const i of pair)for(const j of pair){
      const leg=(h:number,r:number):P=>[i*r,h,j*r*.872];
      g.line(wood,[leg(.024,.211),leg(.096,.189),leg(.221,.163),leg(.318,.209),leg(top-.044,.207)],
        [.025,.022,.024,.035,.032],F.rosewood,12,4);
      g.dome(red,leg(.024,.211),[.039,.024,.039],F.lacquer,16,7);
      g.torus(F.brass,leg(.033,.211),.034,.004,wire,false,16,6);
    }
    for(let k=0;k<4;k++){
      g.place([0,.352,0],tau*k/4,()=>{
        const d=k%2?.198:.175,h=k%2?.347:.409;
        g.bevel(F.lacquerFlower,[0,0,d],h,.061,.029,.008,red);
        for(const i of pair){
          g.line(wire,[[0,.017,d+.017],[i*.075,-.021,d+.018],[i*h*.396,.003,d+.018]],
            .004,F.brass,6,6);
          g.line(wood,[[i*.017,-.017,d],[i*h*.301,-.061,d],[i*h*.431,-.131,d*.924]],
            [.019,.016,.013],F.rosewood,9,5);
        }
        g.dome(wire,[0,.001,d+.013],[.015,.015,.007],F.gilded,12,7);
      });
    }
    g.drum(F.brass,[0,top+.003,0],.123,.006,wire,52);
    g.drum(F.painted,[0,top+.007,0],.108,.006,"#214343",52);
    porcelainVase(g,[0,top+.01,0],scale);
  });
  studio.copy("Low stand and blue-and-white vase",stool,[0,0,0],0,1,false,at);
  const shape=studio.shape("Qiao's magnolia",g=>magnolia(g,F.plain,F.gilded));
  const twig=studio.copy("Three open flowers and a bud",shape,[0,grip,0],yaw,1,false,at);
  twig.scale.set(.84245,.793,.84245);
  twig.visible=false;
  return (placed:boolean)=>{twig.visible=placed};
}

// The same frame is used for the stored composition and the live preview.
// Each distinct cutting has one bounded, lazily created shape per position.
export function flowerOffering(studio:Studio){
  const h=NORTH[0];
  const placeBloom=lowTable(studio);
  const stand=new T.Group();stand.name="Flowers in the window light";
  stand.position.set(0,h.floor+.948,h.z+h.altarFront-.501);
  studio.root.add(stand);studio.limit(stand,0,h.z,37);
  let last=blankDisplay(),t=0,turn=0;
  const jars=new Map<Ware,T.Mesh>();
  const pieces=new Map<string,T.Mesh>();
  const living:{mesh:T.Mesh,age:number,index:number}[]=[];
  const update=(d:Display,snap=false)=>{
    for(const pot of jars.values())pot.visible=false;
    for(const part of living)part.mesh.visible=false;
    const ages=living.map(l=>l.age);
    living.length=0;
    let jar=jars.get(d.ware);
    if(!jar){
      const shape=studio.shape("porcelain "+d.ware,g=>vessel(g,d.ware));
      jar=studio.copy("Flower vase",shape,[0,0,0],0,1,false,stand);
      jar.receiveShadow=false;jars.set(d.ware,jar);
    }
    // Keep an empty jar only while the visitor is composing the flowers.
    jar.visible=d.stems.length>0||!snap;
    d.stems.forEach((kind,index)=>{
      const title=kind+" / "+index;
      let mesh=pieces.get(title);
      if(!mesh){
        const shape=studio.shape("spray "+title,g=>spray(g,kind,index));
        mesh=studio.copy(title,shape,[0,.492,0],0,1,false,stand);
        mesh.receiveShadow=false;pieces.set(title,mesh);
      }
      mesh.visible=true;
      living.push({mesh,age:snap?-1:(last.stems[index]===kind?ages[index]??-1:t),index});
    });
    turn=d.turn*tau/12;
    if(snap)stand.rotation.y=turn;
    last={...d,stems:[...d.stems]};
  };
  studio.onMove((time,air)=>{
    const dt=Math.max(0,time-t);
    t=time;
    if(!stand.visible)return;
    const delta=turn-stand.rotation.y;
    stand.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(air?-Math.expm1(-13*dt):1);
    for(const cutting of living){
      const a=smooth(0,.42,t-cutting.age);
      const weight=air*(1-a);
      const {mesh,index}=cutting;
      mesh.rotation.z=air*.009*Math.sin(1.27*t+2.16*index)+weight*.068*Math.sin(a*6.28);
      mesh.rotation.x=air*.007*Math.sin(1.31*t+index)+weight*.17;
      mesh.position.y=.493+weight*.099;
      mesh.scale.setScalar(1-weight*.186);
    }
  });
  update(blankDisplay(),true);
  return Object.assign(update,{placeBloom});
}
