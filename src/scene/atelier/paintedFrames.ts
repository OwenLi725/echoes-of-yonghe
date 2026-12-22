import {InstancedMesh,Matrix4,MeshDepthMaterial,type Group,type MeshStandardMaterial} from "three";
import {mainRoof as m} from "../roofProfile";
import {finish as F} from "./patina";
import {type Model,type Studio,pair,gold} from "./studio";
import type {P} from "./carver";

const pine="#287964",lapis="#234867",ink="#183439",vermilion="#8e3323";
const enamel="#4a9b91",earth="#e2dcca",sun="#efd097";

// Follow the hip instead of ending the soffit at the last column. For each
// tile course the timber fans out and gradually turns up toward the corner.
export function paintBay(g:Model,short:boolean){
  const w=short?m.d:m.w,d=short?m.w:m.d;
  const n=short?10:14;
  const inner=m.aperture;
  const point=(u:number,t:number,lift=0):P=>{
    const f=(t-inner)/(1-inner);
    const y=m.eave-.27+m.kick*Math.abs(u)**3.6*f;
    return [w*t*u,y+lift,d*t];
  };
  const path=(u:number,h:number,start:number,end:number):P[]=>[point(u,start,h),point(u,end,h)];
  const band=(n:number,u:number,v:number,t:number,dy:number):P[]=>
    Array.from({length:n+1},(_,i)=>point(u+(v-u)*i/n,t,dy));
  const cross=(t:number,lo:number,hi:number,c:string)=>{
    g.patch(3*n,1,c,F.painted,(u,v)=>point(u*2-1,t,lo+(hi-lo)*v));
  };
  // The deep blue purlin rests on the uppermost set of arms.
  const seat=short?13.19/d:9.879/d;
  g.patch(n*3,1,lapis,F.painted,(u,v)=>{
    const [x,y,z]=point(2*u-1,seat,-.117);
    return [x,5.808+(y-5.808)*v,z];
  });
  g.cube(F.painted,[0,5.847,seat*d-.128],[2*w*seat,.102,.268],pine);
  g.cube(F.brass,[0,5.827,seat*d+.009],[2*w*seat,.035,.027],sun);
  const a=seat-.015,b=1-.466/d;
  for(let i=0;i<n;i++){
    const u=i*2/n-1,end=(i+1)*2/n-1;
    g.patch(4,3,earth,F.coffer,(p,q)=>point(u+(end-u)*p,a+(b-a)*q,-.096));
    if(!g.simple){
      // A recessed border and a gold bead pick out the outside edge.
      for(const t of [a+.009,b-.006])
        g.line(sun,band(3,u,end,t,-.112),.019,F.brass,6);
      const center=(end+u)/2;
      for(const k of [-.5,0,.5]){
        const place=center+k/n;
        g.line(pine,path(place,-.103,b-.01,.996),.051,F.painted,9);
      }
    }
    const hip=i===0,thick=hip?.145:.093;
    g.line(hip?vermilion:pine,path(u,-.137,inner+.012,.995),thick,F.painted,8);
    if(!g.simple){
      g.line(sun,path(u,-.145-thick,seat,.996),.014,F.brass,5);
      const p=point(u,.996,-.137);
      g.dome(gold,p,[thick*.97,thick,.052],F.brass,14,9);
      g.dome(sun,point(u,.996,-.145-thick),[.018,.018,.018],F.brass,7,5);
    }
    // Narrow flying rafters, with square and circular decorated ends.
    const ribCount=short?10:8;
    for(let k=0;k<ribCount;k++){
      const v=u+(end-u)*(k+.5)/ribCount;
      const t=b-.038/d;
      const [x,y,z]=point(v,t,-.111);
      const [tx,ty,tz]=point(v,.999,-.088);
      const angle=Math.atan2(tx-x,tz-z),span=Math.hypot(tx-x,tz-z,ty-y);
      g.cube(F.painted,[(x+tx)*.5,(y+ty)*.5,(z+tz)*.5],[.101,.113,span],
        k%2?pine:lapis,angle,Math.asin((y-ty)/span));
      if(g.simple)continue;
      g.cube(F.painted,[tx,ty,tz+.014],[.102,.106,.039],k%2?enamel:vermilion,angle);
      g.dome(gold,[tx+.018*Math.sin(angle),ty,tz+.04],[.032,.032,.024],F.brass,7,5);
    }
  }
  g.line(ink,band(n*3,-1,1,b,-.12),.071,F.painted,9);
  cross(.994,-.144,-.016,vermilion);
  g.line(sun,band(n*3,-1,1,.999,-.009),.021,F.brass,6);
}

// A projecting bracket has a tapered bearing, a single arm projecting
// over it, two cantilevered beaks, and transverse arms with a rising cut.
export function bracket(g:Model){
  function bearing(x:number,y:number,z:number,r:number,h:number){
    g.bevel(F.painted,[x,y+h*.54,z],2*r,h,1.81*r,.019,lapis);
    g.cube(F.brass,[x,y+h*.753,z],[r*2.091,h*.224,r*1.897],sun);
    if(!g.simple)g.bevel(F.painted,[x,y+h*.127,z],r*1.724,h*.454,r*1.55,.017,pine);
  }
  function bow(y:number,z:number,r:number,h:number,c:string){
    const steps=g.simple?4:12;
    const profile=(u:number,v:number):P=>{
      const t=2*u-1;
      const lower=Math.max(0,Math.abs(t)-.554)/.446;
      return [t*r,y+h*(v-.5+.68*lower*lower*(1-v)),z];
    };
    for(const s of pair){
      g.patch(steps,1,c,F.painted,(u,v)=>{
        const [x,b]=profile(s>0?u:1-u,v);
        return [x,b,z+s*.082,.717+.28*v];
      });
      g.patch(steps,1,c,F.painted,(u,v)=>{
        const [x,b]=profile(u,s>0?1:0);
        return [x,b,z+s*(.082-.164*v),s>0?1:.6];
      });
      g.cube(F.painted,[r*.982*s,y+h*.34,z],[.031,h*.336,.162],pine);
      bearing(s*(r-.076),y+h*.43,z,.083,.086);
    }
    if(!g.simple){
      const edge=Array.from({length:steps+1},(_,i)=>{
        const [x,b]=profile(i/steps,.27);
        return [x,b,z+.085] as P;
      });
      g.line(sun,edge,.01,F.brass,5);
      for(const s of pair)g.dome(gold,[.528*r*s,y+h*.103,z+.083],[.023,.022,.015],F.brass,6,4);
    }
  }
  function beak(y:number,z:number,h:number,c:string){
    // Gilt lip and red end grain seen from below the two overhanging arms.
    const angle=Math.atan(h/z);
    g.cube(F.painted,[0,y+h/2,z/2],[.154,.093,Math.hypot(z,h)+.039],c,0,angle);
    g.cube(F.painted,[0,y,z-.013],[.176,.118,.089],lapis,0,angle);
    g.bevel(F.painted,[0,y-.014,z+.036],.132,.128,.093,.017,vermilion);
    g.cube(F.brass,[0,y-.069,z+.04],[.146,.035,.126],sun,0,angle);
    if(!g.simple){
      g.dome(gold,[0,y-.006,z+.086],[.034,.041,.018],F.brass,8,6);
      g.cube(F.brass,[0,y-.011,z-.074],[.179,.122,.026],sun,0,angle);
    }
  }
  bearing(0,-.013,0,.171,.122);
  bow(.137,.041,.344,.104,pine);
  g.bevel(F.painted,[0,.134,.139],.174,.115,.497,.026,pine);
  bearing(0,.176,.307,.095,.102);
  beak(.201,.505,.109,vermilion);
  bow(.282,.217,.446,.113,lapis);
  beak(.309,.707,.131,pine);
  bow(.423,.439,.534,.111,pine);
  bearing(0,.443,.45,.106,.123);
}

export function carveBrackets(studio:Studio,parent:Group,material:MeshStandardMaterial){
  const full=studio.shape("Palace / single arm with double beaks",bracket);
  const small=studio.shape("Palace / distant double beaks",bracket,true);
  const sites:Matrix4[]=[];
  for(let side=0;side<4;side++){
    const n=side%2?5:7;
    const depth=side%2?12.84:side===0?9.39:9.352;
    const a=side*Math.PI/2,b=Math.cos(a),c=Math.sin(a);
    for(let j=-n;j<=n;j++){
      const x=j*(side%2?1.794:1.757);
      // The centre bearings are set back into the heads of the two sign
      // beams. Shorten both projecting arms behind the tilted timber.
      const centre=side%2===0&&Math.abs(j)<=1;
      const run=depth-(centre?.179:0);
      const frame=new Matrix4().makeRotationY(a);
      if(centre)frame.makeScale(1,1,.619).premultiply(new Matrix4().makeRotationY(a));
      sites.push(frame.setPosition(x*b+run*c,5.418,m.z+run*b-x*c));
    }
  }
  const arms=studio.track(new InstancedMesh(full,material,sites.length));
  arms.name="Enamel brackets supporting the main hall";
  sites.forEach((frame,i)=>arms.setMatrixAt(i,frame));
  arms.instanceMatrix.needsUpdate=true;
  arms.receiveShadow=arms.castShadow=true;
  // This is a two-sided, instanced shadow just before one-sided trunks.
  // Don't let either borrow the other's program when the entire facade
  // disappears. Both depth passes are exercised during the arrival view.
  arms.customDepthMaterial=studio.track(new MeshDepthMaterial());
  parent.add(arms);
  studio.onMove(()=>{
    const d=studio.distanceSquared(0,m.z,6.45,7.61);
    if(d<23*23)arms.geometry=full;
    else if(d>27*27)arms.geometry=small;
  });
}
