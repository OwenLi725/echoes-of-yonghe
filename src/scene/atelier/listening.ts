import * as T from "three";
import {Studio,Model,white,gold,blue,pair} from "./studio";
import {finish as F} from "./patina";
import {type P,tau} from "./carver";
import {NORTH} from "../../world/northPlan";
import {tones,type NoteIndex} from "../../rituals/northernArts";
import {hanging} from "./hanging";

export const BOARD={x:-7.993,z:1.024,angle:Math.PI*.5,span:.516,pegs:2.157};
const cord="#b72d17",sage="#c7d8ad",ebony="#a67b58";
const trims=["#56b8a3","#e0412f","#e9bf41","#3b80c8","#995a94"];

function desk(g:Model){
  for(const k of pair)for(const i of pair){
    const x=k*1.39,z=i*.242;
    g.turned(F.walnut,[x,0,z],[[0,.09],[.031,.086],[.054,.068],[.081,.06],[.119,.075],[.143,.049],[.656,.058],[.717,.067]],ebony,12);
    for(const y of [.058,.62])g.drum(F.brass,[x,y,z],.069,.023,gold,16);
    g.line("#d59762",[[x,.211,z],[x-k*.09,.312,z],[x-k*.087,.435,z],[x-k*.266,.59,z],[x-k*.388,.642,z]],.031,F.walnut,7,3);
  }
  for(const s of pair){
    g.cube(F.lacquer,[0,.654,s*.232],[2.788,.135,.085]);
    g.panel(F.lotusWood,[0,.655,s*.28],2.656,.117,s===1?0:Math.PI);
    g.bevel(F.walnut,[s*1.394,.275,0],.088,.081,.514,.011);
  }
  g.bevel(F.lacquer,[0,.787,0],3.368,.164,.83,.039);
  g.bevel(F.gilded,[0,.819,0],3.374,.013,.84,.005);
  g.bevel(F.painted,[0,.859,0],3.298,.028,.765,.011,blue);
  for(const s of pair){
    const x=s*1.371;
    g.bevel(F.walnut,[x,.933,0],.292,.115,.533,.047);
    g.turned(F.brass,[x,.968,0],[[0,.134],[.038,.142],[.079,.08],[.149,.071],[.16,.069]],gold,16);
    g.drum(F.lacquer,[x,1.64,0],.055,1.209);
    for(const y of [1.096,1.136,1.974,2.079,2.119])g.drum(F.brass,[x,y,0],.06,.027);
    g.turned(F.brass,[x,2.288,0],[[0,.086],[.072,.087],[.091,.052],[.143,.077],[.245,.014],[.247,.003]],gold,13);
    g.line(cord,[[x,1.14,0],[x-s*.153,1.035,0],[x-s*.445,.867,0]],.013,F.painted,7,2);
    const v:P[]=[[x,2.22,0],[x+s*.171,2.216,0],[x+s*.298,2.254,0],[x+s*.391,2.364,0],[x+s*.368,2.484,0],[x+s*.266,2.404,0]];
    g.line(gold,v,[.086,.065,.057,.079,.033,.011],F.brass,9,4);
  }
  g.bevel(F.walnut,[0,2.236,0],3.008,.175,.136,.024);
  g.panel(F.lotusBand,[0,2.24,.074],2.985,.112);
  for(const y of [2.171,2.304])g.cube(F.gilded,[0,y,.066],[3.012,.021,.029]);
  for(let i=-2;i<=2;i++){
    const x=i*BOARD.span;
    g.torus(F.brass,[x,2.171,0],.046,.009,gold,true,18);
    g.dome(gold,[x,2.24,.077],[.042,.04,.034],F.gilded,11,6);
  }
}
function bronze(g:Model,n:number){
  const s=1-.068*n,ring=.206*s,z=0;
  g.line(gold,[[0,0,z],[0,-.176,z]],.009,F.brass,6);
  g.place([0,-.106,0],0,()=>{
    g.torus(F.brass,[0,-.072,z],.069,.014,gold,true,22);
    const r=.177;
    g.turned(F.bronze,[0,0,z],[[-.645,.226],[-.631,.235],[-.594,.201],[-.57,.191],[-.505,r],
      [-.316,.163],[-.244,.142],[-.205,.11],[-.184,.047],[-.12,.032],[-.111,.001]],white,32);
    g.turned(F.bell,[0,0,0],[[-.519,.184],[-.473,.18],[-.29,.166]],gold,40);
    for(const [y,d] of [[-.609,.217],[-.543,.187],[-.516,.177],[-.306,.162],[-.277,.156],[-.202,.111]]){
      g.torus(F.brass,[0,y,z],d,.0092,gold,false,32,6);
    }
    g.turned(F.gilded,[0,0,0],[[-.653,.209],[-.646,.24],[-.625,.238],[-.619,.21]],gold,32);
    g.turned(F.painted,[0,0,0],[[-.655,.201],[-.654,.001]],"#391a14",21);
    for(let i=0;i<12;i++){
      const a=i*tau/12;
      g.dome(gold,[.201*Math.sin(a),-.576,.201*Math.cos(a)],[.009,.013,.009],F.gilded,6,4);
    }
  },s);
  const tip=-.131-.66*s;
  g.drum(F.brass,[0,tip+.021,0],.012,.18,gold,6);
  g.dome(sage,[0,tip,0],[.053,.058,.053],F.gilded,16,7);
  g.line(cord,[[0,tip-.04,0],[0,tip-.156,0]],.006,F.painted,6);
  g.dome(trims[n],[0,tip-.109,0],[.034,.048,.034],F.glaze,12,8);
  g.drum(F.brass,[0,tip-.143,0],.028,.034,gold);
  for(let i=0;i<18;i++){
    const a=i*tau/18;
    const x=Math.sin(a),z=Math.cos(a);
    g.line(trims[n],[[x*.019,tip-.159,z*.019],[x*.032,tip-.21,z*.032],
      [x*ring*.245,tip-.346+.014*Math.cos(a*4),z*ring*.245]],[.004,.007,.0045],F.leaf,4,3);
  }
}
export function eaveChimes(studio:Studio){
  const {x,z,span,pegs,angle}=BOARD;
  const h=NORTH[1],Y=h.floor,Z=h.z+z;
  const frame=new T.Group();frame.position.set(x,Y,Z);frame.rotation.y=angle;
  studio.root.add(frame);studio.limit(frame,x,Z,37);
  const g=new Model();desk(g);
  const parts=studio.mesh("Bell desk",g,false,frame);parts.receiveShadow=false;
  const pieces=tones.map((tone,i)=>{
    const shape=studio.shape("Chime "+tone,q=>bronze(q,i));
    const mat=studio.workshop.clone(studio.workshop.material());
    const item=studio.copy(tone,shape,[(i-2)*span,pegs,0],0,1,false,frame,mat);
    item.receiveShadow=false;
    return {item,mat,at:-30}
  });
  hanging(studio,"ivory",pair.map(s=>[x-.622,4.543,Z+s*2.007,.896]),26);
  let clock=0;
  studio.onMove((time,motion)=>{
    clock=time;
    if(!frame.visible)return;
    for(const [i,p] of pieces.entries()){
      const age=Math.max(0,time-p.at);
      p.item.rotation.x=motion*.207*Math.exp(-age*1.9)*Math.sin(age*(13.21+i*.394));
      p.item.rotation.z=motion*(.009*Math.sin(i+time*.714)+.096*Math.exp(-age*1.61)*Math.sin(age*10.1));
      const v=Math.min(1,2.754*Math.exp(-age*5.87));
      p.mat.color.setRGB(1+1.928*v,1+1.617*v,1+.771*v);
    }
  });
  const note=(i:NoteIndex)=>{pieces[i].at=clock};
  const center=(i:NoteIndex,out:T.Vector3)=>pieces[i].item.localToWorld(out.set(0,-.512+.023*i,0));
  return {note,center}
}
