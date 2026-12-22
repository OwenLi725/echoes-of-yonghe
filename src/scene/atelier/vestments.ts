import {CatmullRomCurve3,Vector3} from "three";
import type {AvatarPublicLook as Look} from "../../types/sanctuary";
import type {Role} from "./figure";
import {Carver,gradient,mix,smooth,tau,type P} from "./carver";
import {GOLD,THREAD,JEWEL,SILK} from "./wardrobe";

type Character="sweeper"|"elder"|"hall"|"bells"|"novice"|"choir";

export function occupation(role:Role|undefined,look:Look):Character{
  if(role==="abbot_master")return "elder";
  if(role==="chorister")return "choir";
  if(role==="sweeping_monk")return "sweeper";
  return look.body==="tall"?"hall":look.body==="petite"?"novice":"bells";
}

const palette={
  sweeper:["#a14a2b","#792231","#8d2030","#d97732","#efb56a"],
  elder:  ["#c37419","#6e1826","#ce7118","#e49323","#ffe78b"],
  hall:   ["#702334","#4f162a","#a32f32","#4c1b29","#de863b"],
  bells:  ["#b1442e","#732131","#6a162b","#a53d21","#e99f33"],
  novice: ["#b95727","#7a1e38","#9d2235","#b33b28","#f1a544"],
  choir:  ["#9f2b20","#752233","#9f1d26","#cf6228","#f0aa54"],
};

export function vestmentColors(role:Role|undefined,look:Look){
  const name=occupation(role,look);
  const [coat,skirt,wrap,belt,selvedge]=palette[name];
  if(name==="choir"){
    const ix=look.body==="petite"?0:look.body==="slim"?1:look.body==="tall"?
      (look.hairColor==="silver"?2:3):look.outfitColor==="lapis"?4:5;
    const [silk,skirt,wrap,belt,selvedge]=[
      ["#c5621b","#721b29","#983024","#d8771c","#ffc976"],
      ["#851d22","#631528","#ae4226","#bd5034","#f69f48"],
      ["#a13e20","#631929","#e48a18","#b03519","#ffd477"],
      ["#ba5819","#591b34","#72162a","#8e2c29","#e59647"],
      ["#791521","#66232d","#ae2e1a","#ad671f","#efa66b"],
      ["#a43e23","#6c1627","#9c2324","#d17919","#feac5c"]
    ][ix];
    return {silk,skirt,wrap,belt,selvedge};
  }
  return {silk:coat,skirt,wrap,belt,selvedge};
}

type Sample=[number,number,number,number,number,number];
const slate="#3a2331",wood="#512316",gilt="#d69034",flax="#f8c064";

// Outside and inside edges of one length of cloth, from the rear of
// the waistband, over the left shoulder and across to the right hip.
// Each cross section follows the shoulder seam before returning to the torso.
const outer:P[]=[
  [-.013,1.121,-.181],[.068,1.184,-.218],[.178,1.268,-.186],[.273,1.377,-.151],
  [.313,1.463,-.112],[.309,1.522,-.071],[.286,1.556,.007],[.298,1.523,.101],
  [.273,1.434,.142],[.204,1.332,.203],[.122,1.249,.237],[.025,1.189,.256],[-.103,1.12,.159],
];
const inner:P[]=[
  [-.194,1.119,-.054],[-.148,1.265,-.17],[-.037,1.386,-.211],[.026,1.466,-.191],
  [.071,1.543,-.148],[.107,1.567,-.086],[.122,1.588,.008],[.083,1.566,.108],
  [.026,1.492,.195],[-.066,1.389,.231],[-.15,1.31,.196],[-.207,1.224,.118],[-.19,1.133,.052],
];
const path=(list:P[])=>new CatmullRomCurve3(list.map(v=>new Vector3(...v)));
const side=path(outer),neck=path(inner);

export function mantle(g:Carver,look:Look,role:Role|undefined){
  const name=occupation(role,look);
  const seated=name==="choir";
  const {wrap,selvedge,belt,skirt}=vestmentColors(role,look);
  const low=g.simple,elder=name==="elder"||seated&&look.hairColor==="silver",
    novice=name==="novice"||seated&&look.body==="petite",bell=name==="bells";
  const deep=gradient(skirt,slate,.13);
  const cords=name==="hall"||bell;
  const width=elder?1:novice?.665:name==="sweeper"?.792:.906;
  const a=new Vector3(),b=new Vector3();
  const cloth=(v:number,t:number,raise=0):Sample=>{
    const s=.5+(v-.5)*width;
    neck.getPoint(t,a);side.getPoint(t,b);
    const phase=t*tau;
    const top=Math.pow(Math.max(0,Math.cos(phase-Math.PI)),8);
    const wave=Math.sin(20.73*s+.53*Math.sin(phase*3)+2.7*t);
    const curl=Math.sin(s*Math.PI);
    const rot=(t-.5)*Math.PI;
    const fold=raise+.009+(.009-.006*top)*wave+.019*curl;
    const under=Math.sin(rot);
    const bulge=Math.sin(Math.PI*t);
    const tuck=smooth(.091,0,Math.min(t,1-t));
    const returnEdge=seated?.032*smooth(.691,1,v)*smooth(.29,0,Math.abs(t-.633)):0;
    const x=(mix(a.x,b.x,s)+fold*top*.35)*(1-tuck*.16)-returnEdge;
    const y=mix(a.y,b.y,s)+(fold-.024*curl-.014)*top-.018*curl*(1-top)-tuck*.012;
    const rear=(.037+.024*curl)*smooth(.41,.187,t);
    const z=(mix(a.z,b.z,s)+under*(fold+.014*curl+.012*bulge)+rear)*(1-.31*tuck)-returnEdge*.28;
    return [x,y,z,.89+.11*wave+.04*curl,v*1.18,3.14*t];
  };
  g.joint=(x,y)=>y<1.361?[0,2,smooth(1.03,1.36,y)]:[2,5,smooth(.134,.328,x)*smooth(1.6,1.498,y)*smooth(1.361,1.45,y)];
  const m=low?22:38;
  g.patch(low?9:17,m,wrap,elder?SILK+2:0,(u,t)=>cloth(u,t));
  for(const [s,h,c,k] of [
    [0,.076,deep,0],[.023,.018,selvedge,THREAD],
    [.898,.102,belt,0],[.934,.023,selvedge,THREAD],[.972,.023,deep,0],
  ] as const){
    g.patch(2,m,c,k,(u,t)=>cloth(s+h*u,t,k===0?.004:.008));
  }
  if(cords||elder){
    // Selvage returns at the corners. On standing turns the end remains
    // inside the belt, out of the moving right sleeve.
    for(const t of [.136,.275,.697,.836]){
      g.patch(low?9:16,2,elder?flax:deep,THREAD,(u,v)=>cloth(.074+.813*u,t+.006*v,.006));
    }
  }

  // Folded end of a longer wrap. The upper section is pinned just behind
  // the shoulder while the bottom follows the same movement as the sash.
  if(name!=="sweeper"&&!novice&&!seated){
    g.joint=(_x,y)=>[2,17,1-smooth(.962,1.389,y)];
    const panel=(u:number,t:number,r=0):Sample=>{
      const length=elder?.874:bell?.697:.793;
      const pleat=Math.cos(19.3*u+2.71*t)+.52*Math.sin(27.7*u-t*2.6);
      const x=.181-(elder?.112:.041)*t+(.195+.034*t)*(u-.5)+.018*Math.sin(t*6.28);
      const y=1.496-t*length-.038*(u-.5)+t*t*.071*Math.sin(3.781*u-.21);
      const z=-(.165+.074*smooth(0,.526,t)+.126*t*t+.013*pleat+r)+.061*(u-.5);
      return [x,y,z,.87+.106*pleat,u*1.26,1.91*t];
    };
    g.patch(low?11:21,12,wrap,elder?SILK+2:0,(u,t)=>panel(u,t));
    for(const u of [0,.92]){
      g.patch(2,12,deep,0,(v,t)=>panel(u+.08*v,t,.004));
      g.patch(1,12,selvedge,THREAD,(v,t)=>panel(u+.029+.019*v,t,.008));
    }
    for(const [t,h,c] of [[.86,.086,belt],[.859,.012,selvedge],[.922,.011,selvedge],[.966,.034,deep]] as const){
      g.patch(low?11:21,1,c,c===selvedge?THREAD:0,(u,v)=>panel(u,t+h*v,.007));
    }
    if(elder||bell){
      for(let i=0;i<9;i++){
        const [x,y,z]=panel((i+.5)/9,.993,.003);
        g.line(i%2?selvedge:deep,[[x,y,z],[x,y-.038-(i%3)*.004,z-.009]],[.007,.004],THREAD,5);
      }
    }
  }
  g.joint=2;
  if(bell||name==="hall"){
    // A small bronze handbell at the belt of the bell keeper. The other
    // steward carries a pair of wood tags threaded through a cord.
    const cord=name==="hall"?wood:"#9b271b";
    g.joint=0;
    g.line(cord,[[.159,1.167,.153],[.175,1.105,.202],[.191,1.002,.242],[.195,.971,.257]],.009,THREAD,6,2);
    g.dome(gilt,[.193,.978,.251],[.019,.023,.018],GOLD,8,6);
    if(bell){
      g.loft(gilt,[[.824,.07,.063,.197,.287],[.834,.073,.068,.197,.287],[.845,.062,.056,.197,.285],
        [.879,.047,.041,.197,.28],[.91,.043,.036,.197,.278],[.929,.023,.019,.197,.277],
        [.941,.008,.01,.197,.271],[.969,.01,.011,.197,.26]],GOLD,low?13:24);
      for(const [y,r] of [[.848,.063],[.903,.049]]){
        g.loft(wood,[[y,r,r*.92,.197,.285],[y+.008,r-.004,r*.91,.197,.285]],THREAD,18);
      }
      g.dome("#fce696",[.197,.822,.288],[.021,.019,.021],GOLD,9,6);
      g.dome("#328278",[.197,.945,.274],[.017,.016,.017],JEWEL,8,6);
    }else{
      for(const dir of [-1,1]){
        g.line(wood,[[.193,.971,.251],[.195+.026*dir,.901,.297],[.195+.046*dir,.803,.323]],
          [.009,.024,.021],0,8);
        g.line(gilt,[[.195+.043*dir,.819,.319],[.195+.046*dir,.803,.323]],.022,GOLD,8);
      }
    }
  }
}
