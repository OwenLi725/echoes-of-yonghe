import * as T from "three";
import {patinated} from "./innerPaint";
import {palaceDragon} from "./palaceDragon";
import {mix,tau} from "./carver";
import {finish as F} from "./patina";
import {Model,type Studio,pair} from "./studio";

export const crown={x:0,z:-41,radius:3.25,ceiling:6.45,top:6.95} as const;
const eighth=tau/8,half=crown.radius*Math.cos(eighth*.5),pitch=half*.5;
const night="#132731",blue="#1d4963",jade="#396858",lip="#c4864b";
const gold="#f4d284",jadeite="#78ac8b",red="#782f1d",brocade="#bb995d";

// The middle four squares on either axis are the square curb of the
// caisson. The short joists run into the curb rather than into space.
export function ceilingBays(g:Model) {
  const x=(i:number)=>i*pitch;
  const z=(i:number)=>Math.max(-46.566,Math.min(-29.052,crown.z+i*pitch));
  const inside=(i:number)=>i>=-2&&i<2;
  for(let i=-8;i<8;i++)for(let j=-4;j<8;j++){
    if(inside(i)&&inside(j))continue;
    const c=(i+j)%2?"#8b8068":"#908575";
    g.patch(4,4,c,F.coffer,(u,v)=>{
      const r=Math.max(Math.abs(2*u-1),Math.abs(2*v-1));
      return [mix(x(i),x(i+1),u),6.431-.051*r*r,mix(z(j),z(j+1),v),.96-.44*r*r,u,v];
    });
  }
  function joist(edge:number,lo:number,hi:number,cross:boolean){
    const len=hi-lo+.075;
    if(len<.1)return;
    const place=(dy:number,width:number,offset:number,height:number,tone:string,metal=false)=>{
      const middle=(lo+hi)*.5;
      if(cross)g.cube(metal?F.brass:F.painted,[middle,dy-.006,edge+offset],[len,height,width],tone);
      else g.cube(metal?F.brass:F.painted,[edge+offset,dy,middle],[width,height,len],tone);
    };
    place(6.375,.126,0,.129,night);
    place(6.334,.083,0,.072,cross?red:blue);
    for(const s of pair)place(6.301,.011,s*.031,.016,lip,true);
  }
  for(let i=-8;i<=8;i++){
    if(Math.abs(i)<2){joist(x(i),z(-4),z(-2),false);joist(x(i),z(2),z(8),false)}
    else joist(x(i),z(-4),z(8),false);
  }
  for(let j=-4;j<=8;j++){
    if(Math.abs(j)<2){joist(z(j),x(-8),x(-2),true);joist(z(j),x(2),x(8),true)}
    else joist(z(j),x(-8),x(8),true);
  }
}

const outline=(r:number,sides:number,a:number)=>{
  if(sides===0)return r;
  const side=tau/sides;
  return r/Math.cos((a+side/2)%side-side/2);
};
type Course=[sides:number,apothem:number,height:number,tone:string,metal?:boolean];

function gildedRings(g:Model,courses:Course[]){
  for(let i=1;i<courses.length;i++){
    const [n,h,y]=courses[i-1],[m,k,b,dye,gilt]=courses[i];
    g.patch(96,1,dye,gilt?F.brass:F.painted,(u,v)=>{
      const angle=tau*u,r=v?outline(k,m,angle):outline(h,n,angle);
      return [Math.sin(angle)*r,v?b:y,Math.cos(angle)*r,(v?.95:.76)];
    },true,true);
  }
}

function bay(g:Model,turn:number){
  const halfFace=2.859*Math.tan(eighth*.5);
  g.place([0,0,0],turn,()=>{
    // The frieze bends in toward the top of the hall.
    for(const s of pair)g.patch(8,1,"#e2d5a9",F.lotusBand,(u,v)=>{
      const x=(s>0?u-1:u)*halfFace;
      return [x*(1-.062*v),6.336+.151*v,2.868-.186*v,.86+.13*v,u,v];
    });
    for(let i=-2;i<=2;i++){
      const x=i*.467;
      g.bevel(F.painted,[x,6.506,2.608],.157,.183,.263,.026,blue);
      g.bevel(F.painted,[x,6.455,2.715],.201,.087,.234,.019,red);
      g.cube(F.brass,[x,6.447,2.713],[.219,.017,.24],gold);
      g.bevel(F.painted,[x,6.407,2.745],.118,.062,.141,.02,jade);
      g.dome(gold,[x,6.379,2.754],[.038,.017,.034],F.brass,8,4);
      g.bevel(F.painted,[x,6.56,2.558],.343,.117,.18,.036,jade);
      for(const s of pair)g.bevel(F.brass,[x+s*.154,6.581,2.566],.051,.095,.189,.011,brocade);
    }
  });
}

function flowerBorder(g:Model){
  for(let i=0;i<32;i++){
    const angle=i*tau/32;
    const leaf=(u:number,v:number)=>{
      const f=Math.sin(v*Math.PI),a=angle+(u-.5)*.216*Math.pow(Math.max(.003,f),.46);
      const r=1.927+.498*v;
      const belly=f*(1-.885*Math.pow(Math.abs(2*u-1),1.2));
      return [r*Math.sin(a),6.661+.084*(1-v)-.139*belly,r*Math.cos(a),
        .71+.31*belly+.2*Math.abs(u-.5)] as [number,number,number,number];
    };
    g.patch(10,9,i%2?jade:blue,F.painted,leaf);
    for(const s of pair)g.line(gold,Array.from({length:10},(_,i)=>{
      const [x,y,z]=leaf(s>0?.924:.076,i/9);
      return [x,y-.006,z];
    }),.0094,F.brass,5);
    g.line(jadeite,Array.from({length:8},(_,i)=>{
      const [x,y,z]=leaf(.5,.09+i*.106);
      return [x,y-.002,z];
    }),.012,F.painted,6);
  }
}

export function caisson(g:Model){
  gildedRings(g,[
    [4,half+.15,6.399,night],[4,half+.15,6.311,red],[4,half+.128,6.278,gold,true],
    [4,half+.092,6.278,brocade,true],[4,half+.061,6.298,blue],[4,half,6.298,jade],
    [4,half-.064,6.334,red],[8,2.934,6.348,night],
    [8,2.934,6.295,blue],[8,2.893,6.278,gold,true],[8,2.856,6.301,lip,true],
    [8,2.848,6.339,jade],[8,2.659,6.503,night],[8,2.622,6.506,gold,true],
    [8,2.605,6.547,red],[8,2.532,6.573,jade],[8,2.491,6.596,gold,true],
    [8,2.462,6.637,blue],[0,2.45,6.669,night],[0,2.412,6.632,brocade,true],
    [0,2.38,6.646,gold,true],[0,2.36,6.699,red],[0,1.93,6.791,night],
    [0,1.919,6.724,blue],[0,1.887,6.701,gold,true],[0,1.85,6.721,brocade,true],
    [0,1.83,6.8,red],[0,1.81,6.812,blue],[0,1.79,6.795,gold,true],
    [0,1.773,6.774,gold,true],[0,1.748,6.769,lip,true],[0,1.748,6.817,night],[0,.001,6.876,night],
  ]);
  for(let i=0;i<8;i++)bay(g,eighth*i);
  for(let i=0;i<4;i++)g.place([0,0,0],eighth*2*i,()=>{
    // A diamond in the pendentive at each corner.
    g.place([2.53,6.317,2.53],eighth,()=>{
      g.bevel(F.painted,[0,0,0],.886,.059,.438,.026,red);
      g.bevel(F.brass,[0,-.021,0],.759,.036,.399,.013,brocade);
      for(const s of pair)g.cube(F.brass,[0,-.034,s*.18],[.723,.025,.014],gold);
      g.place([0,-.042,0],0,()=>g.panel(F.beam,[0,0,0],.704,.369,0),1,Math.PI*.5);
    });
  });
  flowerBorder(g);
}

export function skyWell(studio:Studio,parent:T.Group,shade:T.ShaderMaterial){
  const timber=new Model(),vault=new Model();
  ceilingBays(timber);
  caisson(vault);
  const canopy=new T.Mesh(studio.track(timber.geometry(true)),shade);
  canopy.name="Recessed lotus coffers";
  const round=new T.Mesh(studio.track(vault.geometry(true)),shade);
  round.name="Square to octagon to circle";
  round.position.set(crown.x,0,crown.z);
  const high=new Model();
  high.place([0,6.854,0],0,()=>palaceDragon(high),1,Math.PI*.5);
  const metal=patinated(high,'dragon');
  const dragon=new T.Mesh(studio.track(metal),shade);
  dragon.name="Pearl above the sanctuary";
  dragon.position.copy(round.position);
  parent.add(canopy,round,dragon);
  return {ring:round.geometry,mirror:metal};
}
