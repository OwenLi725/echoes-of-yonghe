import {type Studio,Model,gold,pair,white} from "./studio";
import {mix,tau} from "./carver";
import {finish as F} from "./patina";
import {pierRail,lampStandard} from "./pierRail";
import {hanging} from "./hanging";
import {sampleGroundElevation} from "../../world/navGrid";
import {RIVER_MAX_Z,WILLOW_DECK} from "../../world/worldLayout";

const pi=Math.PI;
const stone=["#ece6d5","#ecefdf","#f1eee0","#d9dfd8","#dae0d9"];
const timber=["#ebd3b4","#fbebd9","#ece2ce","#faf1e1","#eedaba"];

// Fan-shaped stones meet at two diagonal joints. Along either joint and
// under both feet the depth of the cut is measured from the nearest board.
export function pierFloor(g:Model){
  const {x,z,halfWidth:w,front,ramp}=WILLOW_DECK;
  const bank=RIVER_MAX_Z-z;
  const seam=[0,.018,.214,.5,.786,.982,1];
  for(const edge of [-1,0,1])for(let row=0;row<3;row++){
    const count=(edge?5:6)+row;
    const bands=[0,.273,.657,1];
    // Row lengths grow towards the court. Keep the end joints mitred.
    for(let i=0;i<count;i++){
      const colour=stone[(i*7+edge+row*3+5)%5];
      g.patch(6,12,colour,F.fanStone,(_,v,j)=>{
        const u=seam[j],t=(i+u)/count,d=ramp*mix(bands[row],bands[row+1],v);
        const a=edge?edge*(w+d):(1-2*t)*(w+d);
        const b=edge?mix(bank,front+d,t):front+d;
        const lip=1-Math.min(1,54*Math.min(u,1-u,v,1-v));
        // Retain a continuous arris where the walk meets the court.
        const h=sampleGroundElevation(x+a,z+b);
        return [a,h+.0004-.0023*lip,b,.972-.068*lip,u,v];
      },false,edge<0);
    }
  }
  g.bevel(F.walnut,[0,.104,-.418],3.741,.217,3.976,.025);
  g.bevel(F.walnut,[0,.26,1.598],3.434,.041,.067,.006);
  g.bevel(F.brass,[0,.276,1.595],3.441,.012,.019,.004,"#d3a76a");
  for(let i=0;i<17;i++){
    const dz=1.472-i*.231;
    g.bevel(F.pierWood,[0,.241,dz],3.57,.079,.225,.011,timber[i%5]);
    for(const s of pair){
      if(s<0&&Math.abs(dz-.436)<.267)continue;
      const x=s*1.435;
      if(g.simple){g.drum(F.brass,[x,.282,dz],.015,.005,gold,6);continue}
      // Petal-shaped bronze washers with an inset pinned centre.
      g.patch(24,3,"#dac68f",F.bronze,(u,v,_k,j)=>{
        const a=tau*u+.77*i,b=.909+.091*Math.sin(6*a+.61*i);
        const r=[.0213*b,.0192*b,.014,.006][j];
        return [x+r*Math.cos(a),[.279,.282,.283,.281][j],dz+r*Math.sin(a),.8+.2*v];
      },true,true);
      g.dome("#ebd29c",[x,.282,dz],[.009,.0038,.009],F.brass,10,4);
    }
  }
}

// A laid line on the west side, around a waisted bronze bitt. All
// three strands follow the same spiral, twisting at constant pitch
// by distance travelled. Each course is supported on the planks.
export function mooring(g:Model){
  g.place([-1.445,.2805,.436],0,()=>{
    const bronze="#e6c891";
    g.turned(F.bell,[0,0,0],[
      [-.011,.052],[.012,.075],[.022,.066],[.028,.051],
      [.108,.044],[.139,.064],[.144,.079],[.163,.081],[.177,.066],[.185,.004]
    ],bronze,26);
    for(const [h,r] of [[.021,.067],[.038,.052],[.13,.061],[.171,.075]])
      g.torus(F.brass,[0,h,0],r,.0036,bronze,false,26);
    g.dome(gold,[0,.183,0],[.026,.018,.026],F.brass,16,6);
    if(g.simple){
      for(let i=0;i<4;i++)g.torus(F.hawser,[0,.016,0],.094+.034*i,.017,"#e8c07d",false,24,5);
      return;
    }
    const turns=3.595,inner=.091,spread=.0349;
    const frames=Array.from({length:555},(_,i)=>{
      const u=turns*i/554,t=u*tau+.718;
      const r=inner+spread*u;
      const walk=u*tau*(inner+.5*spread*u);
      const rx=Math.sin(t),rz=Math.cos(t);
      const bend=r*(1+.049*Math.sin(2*t+.45)+.017*Math.sin(3*t));
      return {x:rx*bend*1.077,z:rz*bend*.962,rx,rz,walk};
    });
    const colours=["#e8c07d","#e9ce93","#ddb478"];
    for(let k=0;k<3;k++){
      g.patch(8,frames.length-1,colours[k],F.hawser,(u,_v,_i,j)=>{
        const {x,z,rx,rz,walk}=frames[j];
        const twist=tau*(walk/.086+k/3);
        const angle=tau*u+twist;
        const a=Math.cos(twist)*.00742+Math.cos(angle)*.00872;
        const b=Math.sin(twist)*.00742+Math.sin(angle)*.00872;
        return [x+rx*a,.01596+b,z+rz*a,.76+.19*Math.cos(tau*u)+.174*Math.sin(angle),u,walk];
      },true,true);
    }
    for(const j of [0,frames.length-1]){
      const {x,z,rx,rz}=frames[j];
      g.dome("#cf9760",[x,.01596,z],[.0156,.0159,.0153],F.hawser,10,6);
      for(let i=0;i<4;i++){
        const s=(j?-1:1)*(.0062*i+.002);
        g.place([x+s*rz,.01596,z-s*rx],Math.atan2(rz,-rx),()=>{
          g.torus(F.hawser,[0,0,0],.0145,.0031,"#863218",true,12,5);
        });
      }
    }
  },.884);
}

export function ferry(studio:Studio){
  const {x,z,halfWidth:w,front,ramp,back}=WILLOW_DECK;
  const lanterns=pair.map((s):[number,number,number,number]=>[x+1.702*s,2.65,z-2.745,.617]);
  const build=(g:Model)=>g.place([x,0,z],0,()=>{
    pierFloor(g);
    mooring(g);
    for(const s of pair){
      g.bevel(F.walnut,[s*1.788,.218,-.397],.159,.144,3.979,.026);
      g.bevel(F.brass,[s*1.784,.184,-.397],.169,.034,3.971,.008);
      pierRail(g,s);
      for(let i=0;i<4;i++){
        const dz=-2.184+i*.974;
        g.drum(F.walnut,[1.731*s,-.228,dz],.104,1.04,white,10);
        g.drum(F.verdigris,[1.731*s,.064,dz],.119,.063,white,10);
      }
      g.place([1.702*s,.28,-2.144],0,()=>lampStandard(g));
    }
    g.bevel(F.walnut,[0,.205,-2.351],3.736,.156,.151,.024);
    g.panel(F.lotusBand,[0,.208,-2.429],3.617,.083,pi);
  });
  const g=new Model();build(g);
  hanging(studio,"ivory",lanterns,37);
  studio.floor.mark(x,z,3.831,3.51,.675,.58,.71);
  const landing=studio.limit(studio.mesh("Willow landing / teak deck and silk lamps",g),x,z,38);
  studio.outline(landing,x,z,15.2,build,[0,3.126]);
  const end=front+ramp;
  studio.treads.collect(landing,x,z+(back+end)*.5,2*(w+ramp)+1.2,end-back+1.24,WILLOW_DECK.rise+.012);
}
