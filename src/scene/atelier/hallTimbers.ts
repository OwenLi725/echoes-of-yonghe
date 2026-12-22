import * as T from "three";
import {scroll} from "./palaceScroll";
import {innerPaint,patinated} from "./innerPaint";
import {visibleBays} from "./hallPosts";
import { HALL_COLUMNS } from "../../world/worldLayout";
import { finish as F } from "./patina";
import type {P} from "./carver";
import { Model, pair, type Studio } from "./studio";
export {scroll};

const lapis="#215a76",pine="#286956",jade="#70ac94",red="#812c21",ink="#19232a";
const glint="#ffebb2",seal="#d09c52",parchment="#bdab94";
const right=Math.PI/2;

// One continuous timber spans each row. Split the painting into panels,
// so its centre is aligned with the actual span between the columns.
function beam(g:Model,at:P,turn:number,bays:number[],depth:number,high=false) {
  g.place(at,turn,()=>{
    const h=high?.494:.534, w=bays[bays.length-1]-bays[0];
    const center=bays[0]+w*.5;
    g.bevel(F.painted,[center,0,0],w,h,depth,.021,ink);
    g.cube(F.painted,[center,-.5*h+.004,0],[w-.005,.048,depth+.025],high?lapis:pine);
    for(const s of pair){
      for(const y of [-.5*h+.042,.5*h-.029])
        g.cube(F.brass,[center,y,s*depth*.5],[w-.017,.018,.036],seal);
      g.cube(F.brass,[center,-.5*h-.016,s*depth*.49],[w-.017,.019,.016],glint);
    }
    for(let i=1;i<bays.length;i++){
      const left=bays[i-1],len=bays[i]-left;
      const n=Math.max(1,Math.round(len/2.7));
      for(let j=0;j<n;j++){
        const span=len/n,x=left+(j+.5)*span;
        for(const s of pair)g.panel(high?F.lotusBand:F.beam,
          [x,.005,s*(depth*.5+.0024)],span-.012,h-.092,s>0?0:Math.PI,parchment);
        const underside=high?F.phoenixBand:F.lotusBand;
        g.place([x,-.5*h-.0215,0],0,()=>g.panel(underside,[0,0,0],span-.014,depth-.005,0,"#978876"),1,right);
      }
      for(const s of pair){
        const x=left;
        g.cube(F.painted,[x,0,s*depth*.5],[.061,h+.013,.054],lapis);
        g.cube(F.brass,[x,.005,s*(depth*.5+.028)],[.016,h-.038,.013],seal);
      }
    }
  });
}

function bearing(g:Model,x:number,z:number){
  g.place([x,0,z],0,()=>{
    g.turned(F.lacquer,[0,0,0],[[5.047,.236],[5.077,.315],[5.118,.342],[5.177,.299]],"#a2644f",28);
    g.turned(F.brass,[0,0,0],[[5.071,.271],[5.084,.325],[5.103,.325],[5.111,.271]],glint,32);
    g.bevel(F.painted,[0,5.156,0],.684,.125,.684,.033,pine);
    g.bevel(F.brass,[0,5.114,0],.675,.029,.675,.01,seal);
    g.bevel(F.painted,[0,5.322,0],.529,.29,.529,.042,lapis);
    // The flaring block takes the side arms up to the purlin.
    for(const [y,w,h,color] of [[5.721,.655,.19,lapis],[5.847,.782,.095,pine],
      [5.965,.729,.19,lapis],[6.156,.847,.217,pine],[6.293,.916,.095,lapis]] as const) {
      g.bevel(F.painted,[0,y,0],w,h,w,.023,color);
      g.cube(F.brass,[0,y-h*.28,0],[w+.012,.018,w+.012],seal);
    }
    for(const axis of [0,right])g.place([0,5.951,0],axis,()=>{
      const len=.784,d=.132;
      const edge=(u:number,v:number)=>.265*v+(1-v)*(.178*Math.pow(Math.max(0,Math.abs(2*u-1)-.502)*2,2)-.075);
      for(const s of pair){
        g.patch(18,1,pine,F.painted,(u,v)=>[s*(u*2-1)*len,edge(u,v),s*d,.68+.31*v]);
        g.patch(18,1,lapis,F.painted,(u,v)=>[(u*2-1)*len,edge(u,s>0?1:0),s*d*(1-2*v)]);
        g.line(glint,Array.from({length:11},(_,i)=>[len*(i/5-1),edge(i/10,.157),s*d]),.012,F.brass,5);
        g.bevel(F.painted,[s*(len-.081),.265,0],.224,.207,.361,.028,red);
        g.cube(F.brass,[s*(len-.08),.217,0],[.234,.034,.374],seal);
        g.bevel(F.painted,[s*len,.139,0],.047,.114,.28,.018,jade);
      }
    });
  });
}

export function timberHall(g:Model){
  for(const z of [-30.5,-38.2,-45.787]){
    const inner=z<-45?4.8:5.42,high=z===-38.2;
    beam(g,[0,high?5.729:5.406,z],0,[-11.861,-9.8,-inner,inner,9.8,11.861],.413,high);
  }
  for(const s of pair)for(const x of [5.42,9.8]){
    const high=x===5.42;
    beam(g,[s*x,high?5.752:5.389,0],right,[30.514,38.2,45.871],.362,high);
  }
  for(const [x,z] of HALL_COLUMNS)bearing(g,x,Math.max(-45.935,z));
}

export function carvedArms(){
  const stamps:T.Matrix4[]=[];
  for(const [x,z] of HALL_COLUMNS){
    const high=z===-38.2;
    for(const s of pair)stamps.push(new T.Matrix4().makeRotationY(s>0?0:Math.PI)
      .setPosition(x,high?5.466:5.134,z<-45?-45.787:z));
    if(Math.abs(x)<9)continue;
    for(const s of pair)if(high||(z>-32&&s>0)||(z<-45&&s<0))
      stamps.push(new T.Matrix4().makeRotationY(right*s).setPosition(x,5.112,z));
  }
  return stamps;
}

export function hallTimbers(studio:Studio,parent:T.Group){
  const g=new Model(),q=new Model();
  timberHall(g);
  scroll(q);
  const shade=innerPaint(studio);
  const timber=new T.Mesh(studio.track(g.geometry(true)),shade);
  timber.name="Ties and painted bearings";
  parent.add(timber);
  const stamps=carvedArms();
  const mesh=studio.track(new T.InstancedMesh(studio.track(patinated(q,'scroll')),shade,stamps.length));
  mesh.name="Gilded queti";
  visibleBays(mesh,stamps);
  parent.add(mesh);
  return {shade,arm:mesh.geometry};
}
