import {Carver,tau,type P} from "./carver";

export type YulanTip={point:P,angle:number,size:number,open:number,sun:number,spur?:boolean};
const velvet=1.74,ivory=3,pollen=4;
const {sin,cos,PI}=Math;
function random(seed:number){return ()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296}

// A sloping axis for the whole flower. Anthers, carpels and each whorl
// inherit the same tilt. At the base the peduncle meets the terminal.
function axis([x,y,z]:P,yaw:number,tilt:number){
  const a=cos(yaw),b=sin(yaw),c=cos(tilt),s=sin(tilt);
  return (u:number,h:number,w:number):P=>{
    const f=c*w+s*h;
    return [x+a*u+b*f,y+c*h-s*w,z-b*u+a*f];
  };
}

export function magnoliaBlossoms(tips:readonly YulanTip[],close=false){
  const far:number[]=[],flower=new Carver(false,false,far),rnd=random(872);
  for(const {point,angle,size,open,sun,spur} of tips){
    const bud=open<.211;
    const turn=angle+rnd()*.677;
    const at=axis(point,turn,close?.05:(.022+.397*rnd())*(.818+.243*open));
    const scale=size*(close?1.52:1);
    const length=scale*(bud?.089+.029*open:.145+.026*rnd());
    const cup=scale*.014;
    const style=PI*rnd();
    flower.patch(close?18:7,close?8:4,"#bf9d6f",velvet,(u,v)=>{
      const r=scale*(.0079+.009*sin(2.56*v));
      return [...at(r*sin(tau*u),v*cup*1.78,r*cos(tau*u)),.638+.298*v];
    },true,false,[4,2]);
    // The tiny seeds and the fringe of pollen are under the inner whorl.
    const start=far.length;
    if(!bud){
      const h=length*.394;
      flower.patch(close?19:8,close?17:5,"#d1cd67",pollen,(u,v)=>{
        const coil=sin(6*tau*u+v*12.)*sin(v*8.*PI);
        const r=(.0129*scale+coil*.0016)*(.11+sin(PI*v)**.452);
        return [...at(r*sin(tau*u),cup*.84+v*h,r*cos(tau*u)),.661+v*.444+.156*coil];
      },true);
      for(let i=0;i<(close?21:10);i++){
        const a=i*2.39996+turn,top=(.256+.104*rnd())*length;
        flower.patch(close?7:4,close?7:3,i%2?"#edab54":"#ffdc74",pollen,(u,v)=>{
          const f=scale*(.007+.014*v-.006*v*v);
          const r=.0043*scale*(.08+sin(PI*v)**.61);
          return [...at(sin(a)*f+r*sin(tau*u),cup+top*v,cos(a)*f+r*cos(tau*u)),.29+.79*v];
        },true);
      }
    }
    far.length=start;
    // The lower third opens from a narrow cup. Fold the transverse
    // section inwards and turn one tip back more than the other. Outer
    // tepals curl out first. The inner three protect the pollen.
    for(let k=0;k<(bud?3:9);k++){
      const rank=Math.floor(k/3);
      const azimuth=tau*(k%3)/3+rank*3.01+.155*rnd()+style;
      const a=cos(azimuth),b=sin(azimuth);
      const stretch=length*(.879+.218*rnd());
      const flare=bud?.062:(.301+1.437*open**1.29)*(1-rank*.327)*(.90+.185*rnd());
      const full=stretch*(bud?.239:.289+.069*rnd());
      const bow=(rnd()-.5)*.198;
      const roll=(rnd()-.5)*.73;
      const ripple=style+1.76*k;
      const reflex=(.133+rnd()*.331)*open;
      const hue=bud?"#f6dccd":rank===0?"#ffece1":rank===1?"#fffaef":"#fff7dd";
      const small:readonly [number,number]=rank===0?[2,5]:rank===1?[2,4]:[2,3];
      flower.patch(close?16:bud||spur?4:6,close?23:bud?6:spur?7:9,hue,ivory,(u,t)=>{
        const v=t*t*(3-2*t);
        const e=2*u-1;
        const arc=sin(PI*v);
        const width=full*(arc**.521*(.558+.852*v)+.004);
        const twist=roll*v;
        const bank=e*width;
        const across=bank*cos(twist)+stretch*bow*v*v;
        const fold=bank*sin(twist)-e*e*width*(.433-.292*v);
        const edge=e*e*width*.041*sin(11.*v+ripple+e*1.11);
        const yaw=flare*(.598+.395*v);
        const lip=reflex*(v**5);
        const radius=stretch*(v*sin(yaw)+(.124+.058*(1-open))*arc+.154*lip);
        const out=radius+(fold+edge)*cos(yaw);
        const height=stretch*(v*cos(yaw)+.074*rank*v-.09*lip)
          -(fold+edge)*sin(yaw)+cup*.86*v;
        const brightness=(.418+.806*v**.591)*sun*(1-.094*rank)*(.938+.119*e*e+.068*e);
        return [...at(a*across+b*out,height,a*out-b*across),brightness,u,v];
      },false,false,small);
    }
  }
  return {tree:flower,far};
}

// Two silky scales fold over next year's flower. They overlap on one
// side, exposing a russet seam where the scales will part in spring.
export function winterMagnolias(tips:readonly YulanTip[]){
  const far:number[]=[],tree=new Carver(false,false,far),rnd=random(7173);
  for(const {point,angle,size,sun} of tips){
    const tip=axis(point,angle,.083+.501*rnd());
    const length=(.042+.056*rnd())*size;
    const width=length*(.154+.121*rnd());
    const phase=tau*rnd();
    for(let side=0;side<2;side++){
      tree.patch(6,8,side?"#dbc6a7":"#b3a188",velvet,(u,v)=>{
        if(v===0&&u===0)return [...point,.384*sun,u,v];
        const a=(u-.5)*3.602+side*PI+phase+.297*v;
        const f=sin(PI*v);
        const r=width*(.016+f**.663*(1.231-.594*v))*(1+.064*side);
        const fold=1-.147*(2*u-1)**4;
        const p=tip(r*sin(a),v*length*(1-side*.031),r*cos(a)+length*.164*v*v);
        return [...p,sun*fold*(.38+.751*v),u,v];
      },false,false,[3,4]);
    }
  }
  return {tree,far};
}
