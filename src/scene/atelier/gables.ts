import {carveBrackets,paintBay} from "./paintedFrames";
import {ochre,wax,rim} from "./roofClay";
import type {Group,MeshStandardMaterial} from "three";
import {mainRoof as m,split,sideHeight,gableHeight} from "../roofProfile";
import {finish as F} from "./patina";
import {Model,white,pair,gold,jade,blue,type Studio} from "./studio";
import type {P} from "./carver";

const ember="#923427", leaf="#2c8371";
const reach=m.d*split;

// The upper ends sit behind the descending ridges. Reuse the same nine
// chords as the tiles to avoid a sliver of sky at grazing angles.
function gable(g:Model){
  for(const s of pair){
    const count=m.shoulder*2;
    for(let i=0;i<count;i++){
      const lo=i/count,hi=(i+1)/count;
      g.patch(1,1,i%2?ember:"#983b2d",F.painted,(u,v)=>{
        const t=lo+(hi-lo)*(s>0?u:1-u);
        const y0=sideHeight(t)-.069,y1=gableHeight(t)+.024;
        return [s*reach*t,y0+(y1-y0)*v,-.054,.76+.19*(1-v)];
      });
      if(!g.simple&&i>0&&i<count-1){
        const y0=sideHeight(lo),y1=gableHeight(lo);
        g.shaft(F.painted,[s*reach*lo,y0,-.061],[s*reach*lo,y1,-.061],.024,"#6e201e",6);
      }
    }
    const contour=(y:number,z:number):P[]=>Array.from({length:m.shoulder+1},(_,i)=>
      [s*reach*i/m.shoulder,gableHeight(i/m.shoulder)+y,z] as P);
    // A broad painted verge set slightly forward of the red boarding.
    g.patch(m.shoulder,1,blue,F.painted,(u,v)=>{
      const t=s>0?u:1-u;
      return [s*reach*t,gableHeight(t)-.432+.414*v,.019];
    });
    g.line(gold,contour(-.416,.032),.033,F.brass);
    g.line(jade,contour(-.311,.038),.051,F.painted);
    if(!g.simple){
      g.line(gold,contour(-.131,.037),.017,F.brass);
      for(let j=1;j<=16;j++){
        const t=j/18;
        g.dome(gold,[s*reach*t,gableHeight(t)-.212,.049],[.049,.049,.044],F.brass,8,5);
      }
    }
    // Turn the two feet of the watertable up around the outer verge.
    const y=sideHeight(1),x=s*reach;
    g.line(wax,[[x-.227*s,y,.049],[x,y+.129,.04],[x-.119*s,y+.327,.023],[x-.31*s,y+.454,0]],
      [.131,.145,.096,.006],F.ochreClay,10,3);
  }
  const sill=sideHeight(0);
  g.cube(F.ochreClay,[0,sill+.045,0],[2*reach,.233,.31],ochre);
  g.shaft(F.ochreClay,[-reach,sill+.194,.025],[reach,sill+.194,.025],.087,wax,12);
  for(const y of [.029,.123])g.shaft(F.brass,[-reach,sill+y,.162],[reach,sill+y,.162],.018,gold);
  // A pierced, gilt lotus drop below the crown, with a central raised seed pod.
  const y=sill+1.732;
  g.bevel(F.painted,[0,y+.422,.054],.341,2.117,.179,.037,blue);
  for(const s of pair){
    g.line(gold,[[s*.113,y+1.274,.148],[s*.136,y+.641,.151],
      [s*.428,y+.44,.158],[s*.698,y+.124,.162],[s*.925,y+.281,.121]],
      [.032,.052,.044,.031,.003],F.brass,8,3);
    g.line(leaf,[[0,y+.296,.131],[s*.593,y+.442,.101],[s*.996,y+.164,.074],
      [s*1.135,y-.067,.062],[s*1.358,y+.046,.01]],[.16,.093,.122,.066,.002],F.painted,9,3);
  }
  g.line(blue,[[0,y+.165,.059],[0,y-.553,.052],[0,y-1.339,.035]],[.262,.253,.023],F.painted,12,2);
  g.dome(gold,[0,y-.841,.219],[.121,.248,.082],F.brass,12,8);
  g.dome(blue,[0,y,.163],[.642,.642,.267],F.painted,24,10);
  g.torus(F.brass,[0,y,.289],.593,.037,gold,true,36);
  for(let i=0;i<12;i++){
    const a=2*Math.PI*i/12;
    g.place([0,y,.4],0,()=>{
      g.dome(i%2?white:rim,[0,.353,0],[.081,.206,.064],i%2?F.brass:F.ochreClay,14,9);
    },1,0,a);
  }
  g.torus(F.brass,[0,y,.454],.18,.039,gold,true);
  g.dome("#3ba89d",[0,y,.424],[.156,.156,.159],F.painted);
}

export function eaveWood(g:Model){
  for(const s of pair)g.place([m.crown*s,0,m.z],s*Math.PI/2,()=>gable(g));
  for(let i=0;i<4;i++)g.place([0,0,m.z],i*Math.PI/2,()=>paintBay(g,(i%2)===1));
}

export function carveEaves(studio:Studio,parent:Group,material:MeshStandardMaterial){
  const g=new Model();
  eaveWood(g);
  const wood=studio.mesh("Gables and painted eave timbers",g,true,parent,material);
  studio.outline(wood,0,m.z,29,eaveWood,[6.1,14.4]);
  carveBrackets(studio,parent,material);
}
