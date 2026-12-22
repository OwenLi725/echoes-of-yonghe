import { Model } from "./studio";
import { tau, type P } from "./carver";
import { finish as F } from "./patina";
const pi=Math.PI;

const straw="#95714c",gold="#c2985e",bark="#704729";
const noise=(t:number)=>.5+.5*Math.sin(74.943*t+2.01*Math.cos(23.244*t));

// The receptacle carries a sunken seed inside each turned lip. Old seeds
// have fallen into the water, leaving dark, empty cups among the full ones.
function pod(g:Model,variant:number){
  const n=25;
  g.patch(n,8,gold,F.husk,(u,v)=>{
    const a=tau*u;
    const r=(.022+.128*Math.sin(1.857*v)**1.213)*(1+.036*Math.cos(11*a+.871*v));
    return [Math.sin(a)*r,.146*v+.004*Math.cos(7*a)*v,Math.cos(a)*r,.622+.264*v+.097*Math.cos(9*a)];
  },true);
  g.torus(F.husk,[0,.144,0],.144,.008,straw,false,n,5);
  g.patch(n,4,"#946740",F.husk,(u,v)=>{
    const a=tau*u;
    return [.144*v*Math.sin(a),.141-.014*(1-v*v),.144*v*Math.cos(a),.899+.089*Math.sin(8*a)*v];
  },true,true);
  for(let i=0;i<16;i++){
    const a=i*2.39996,r=.108*Math.sqrt(i/15);
    const x=r*Math.cos(a),z=r*Math.sin(a),y=.126+.014*(r/.144)**2;
    const seed=.0196+.0039*noise(i+variant);
    g.torus(F.husk,[x,y+.004,z],seed,.0043,"#ba8b57",false,9,4);
    g.dome("#35241d",[x,y+.004,z],[seed,.0052,seed],F.plain,9,4);
    if(noise(i*1.66+variant)>.64){
      g.dome("#684523",[x,y+.009,z],[seed*.747,.012,seed*.801],F.glaze,8,4);
    }
  }
}

function paper(g:Model,p:P,seed:number){
  const spin=seed*1.82;
  // Individual ribs show through torn wedges of the ochre leaf. In cold
  // light the ridges catch snow and the petiole curls back into the water.
  const sectors=21;
  const shade=noise(23.41+seed);
  const reach=.313+.128*shade,fall=.147+.204*(1-shade);
  const point=(u:number,v:number):P=>{
    const a=tau*u+spin;
    const pleat=Math.cos(sectors*tau*u);
    const roll=.071*Math.sin(3*a+1.6*seed)+.061*Math.cos(4*a+seed);
    const direction=Math.cos(a+seed*.719);
    const fold=roll+.157*direction+.029*pleat;
    const wrinkle=.009*Math.sin(a*37+3.1*v)+.012*Math.sin(19*a+seed*3);
    const turn=a+.443*v+roll*.682*v+.031*Math.sin(v*5.36+a*7.7);
    const width=reach*(1.+.129*Math.sin(a*3+spin)+.098*Math.cos(a*8)+.043*pleat);
    const hook=(.261+.172*Math.sin(a+1.3*seed))*(1.-.276*direction);
    const d=v*width*(1-hook*v**2.25)+v**4*wrinkle;
    const y=.123*v-v*v*fall+v*fold+.041*v**3*Math.sin(a*5+seed)+.78*v**4*wrinkle;
    return [p[0]+Math.cos(turn)*d,p[1]+y,p[2]+Math.sin(turn)*d];
  };
  for(let i=0;i<sectors;i++){
    const split=noise(i*13.7+seed),dry=noise(i*3.014+1.7*seed);
    const tone=dry>.71?"#b18451":dry>.27?"#a77946":"#986939";
    const tear=split>.78?.413:split>.51?.067:.002;
    const notch=split>.816?.32:split>.671?.14:.015;
    const edge=(u:number,v:number)=>{
      const missing=notch*Math.sin(pi*u)**.623+.031*Math.sin(12*pi*u)*dry;
      return point((i+u-tear*u*v**4)/sectors,v-v**4*missing);
    };
    g.patch(6,7,tone,F.husk,(u,v)=>{
      return [...edge(u,v),.563+.286*v+.132*Math.cos(tau*u)];
    },false,true);
    const line=Array.from({length:8},(_,k)=>edge(0,k/7));
    g.line(straw,line,[.006,.006,.005,.004,.004,.003,.002,.001],F.husk,4);
  }
  g.dome(straw,p,[.026,.018,.022],F.husk,9,5);
}

// A different silhouette for each cluster, with one tall, bent neck and a
// shorter torn leaf. Silhouettes are shared across the length of the pond.
export function spentLotus(g:Model,variant:number){
  const y=.43+.357*noise(variant+1.764);
  const x=.217*Math.cos(variant*1.741),z=.137*Math.sin(variant);
  const at:P=[x,y,z];
  g.line(straw,[[0,-.644,0],[-.086,-.041,-.027],[-.071,y*.572,.072],
    [x*.594,y*.894,z*.634],at],[.026,.018,.016,.014,.021],F.husk,7,3);
  g.place(at,variant,()=>pod(g,variant),.794+.226*noise(variant),.623+.848*noise(variant*3),-.241);
  const p:P=[-.342,.111+.181*noise(variant+2),.238];
  g.line(bark,[[-.162,-.53,.174],[-.211,-.014,.217],p],[.018,.016,.011],F.husk,6,3);
  paper(g,p,variant);
  if(variant%2===0){
    const lower:P=[.417,.126,-.282];
    g.line(straw,[[.323,-.491,-.212],[.372,.086,-.242],lower],.013,F.husk,5,3);
    paper(g,lower,variant+3.517);
  }
  for(let i=0;i<3;i++){
    const f=i*2.4+variant*.427,s=Math.sin(f),c=Math.cos(f);
    const h=.167+.241*noise(i+variant);
    g.line(i%2?straw:bark,[[s*.34,-.279,c*.33],[s*.413,h*.761,c*.385],
      [s*.437,h,c*.411],[s*.602,h*.576,c*.376]],[.012,.013,.011,.006],F.husk,5);
  }
}
