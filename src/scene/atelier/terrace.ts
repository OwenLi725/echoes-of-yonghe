import {MAIN_HALL_TERRACE as m} from "../../world/worldLayout";
import {tau} from "./carver";
import {cloudStones} from "./dragonStone";
import {stoneMouth} from "./stoneMouth";
import {column,spandrel,tieBeam} from "./canopy";
import {screenDoors} from "./east";
import {hanging} from "./hanging";
import {balustrade} from "./northern";
import {finish as F} from "./patina";
import {Model,Studio,pair,white,blue,jade,gold} from "./studio";

const grey="#b4b5b0",dark="#83796e",edge="#e2dcca",e=m.elevation;
const w=m.stepMaxX,depth=m.stepSouthZ-m.maxZ,mid=(m.stepSouthZ+m.maxZ)*.5;
const tilt=Math.atan2(e,depth),slant=Math.hypot(e,depth);
const half=Math.PI/2;
const innerColumn=5.594,bay=(12.28-innerColumn)/2,columnLine=-28.226;

// The slab and its bordering treads meet at a chamfer, not on two
// intersecting planes. The two panels read from the bottom of the stairs up.
function carriage(g:Model){
  const breadth=2.244;
  g.place([0,e*.5+.039,mid],0,()=>{
    g.bevel(F.marble,[0,-.128,0],breadth,.246,slant+.031,.023,edge);
    for(const sign of pair){
      g.bevel(F.marble,[sign*(breadth*.5-.067),.006,0],.126,.073,slant+.023,.018);
      g.cube(F.slate,[sign*(breadth*.5-.155),-.001,0],[.047,.022,slant],grey);
      g.bevel(F.marble,[0,.004,sign*(slant*.5-.065)],breadth-.27,.061,.122,.013);
    }
    g.cube(F.marble,[0,-.013,0],[1.859,.033,3.737],grey);
    cloudStones(g,1.846);
    g.cube(F.marble,[0,.008,0],[breadth-.37,.026,.052]);
  },1,tilt)
}

function stairs(g:Model){
  const d=depth/8,h=e/8,inside=1.111;
  for(const s of pair){
    const x=s*.5*(inside+w);
    for(let j=0;j<8;j++){
      const front=m.stepSouthZ-j*d;
      const y=(j+1)*h;
      // Separate noses catch a continuous highlight in raking light.
      g.cube(F.slate,[x,(y-.052)*.5-.005,front-d*.5],[w-inside+.056,y-.058,d+.013],grey);
      g.bevel(F.marble,[x,y-.046,front-d*.5],w-inside+.066,.089,d+.022,.012);
      g.cube(F.marble,[x,y-.069,front+.016],[w-inside+.015,.013,.012],grey);
      for(let k=1;k<4;k++){
        const dx=s*(inside+(w-inside)*(k/4+(j%2)*.088));
        g.cube(F.slate,[dx,y-.0006,front-d*.5],[.009,.002,d-.019],dark);
      }
      g.cube(F.slate,[s*w,.5*y-.052,front-.5*d],[.467,y-.084,d+.013],grey);
    }
    g.cube(F.marble,[s*w,.5*e+.043,mid],[.487,.228,slant+.161],edge,0,tilt);
    g.cube(F.marble,[s*w,.5*e+.16,mid],[.391,.038,slant+.168],white,0,tilt);
    // The sloping rail finishes at a level stone return into the
    // timber pier. Leave room for its flared drum and two brass rings.
    const inset=.668,last=depth-inset,upper=.144+e*last/depth;
    balustrade(g,[s*w,upper,mid+inset*.5],-half,last,3,upper-.144,1.063);
    balustrade(g,[s*w,e,m.maxZ+inset*.5],-half,inset,1,0,1,"both");
    const length=m.maxX-w-.296;
    for(let j=0;j<3;j++){
      const a=innerColumn+j*bay+(j?.142:.192);
      const b=j===2?w+length:innerColumn+(j+1)*bay-.142;
      balustrade(g,[s*(a+b)*.5,e,columnLine],s>0?0:Math.PI,b-a,j===2?1:2,0,1,"both");
    }
    const deep=m.maxZ-m.minZ-.952;
    balustrade(g,[s*(w+length),e,columnLine-deep*.5],half,deep,12);
    g.bevel(F.marble,[s*(m.maxX-.08),.122,(m.maxZ+m.minZ)*.5],.53,.226,m.maxZ-m.minZ+.143,.052);
    g.bevel(F.marble,[s*(m.maxX-.082),e-.148,(m.maxZ+m.minZ)*.5],.468,.264,m.maxZ-m.minZ+.204,.042);
    for(const y of [.096,e-.115]){
      g.bevel(F.marble,[s*(w+length*.5),y,m.maxZ+.037],length+.586,.199,.286,.033);
    }
    for(let j=0;j<5;j++){
      const dx=s*(w+length*(j+.5)/5);
      g.bevel(F.marble,[dx,.561,m.maxZ+.026],length/5-.046,.637,.119,.05,edge);
      g.panel(F.lotus,[dx,.55,m.maxZ+.091],1.316,.492,0,grey);
    }
    for(let j=1;j<5;j++){
      const dx=s*(w+length*j/5);
      stoneMouth(g,[dx,e-.206,m.maxZ+.062]);
    }
  }
  carriage(g);
}

function door(g:Model,x:number,turn:number){
  g.place([x,0,-28.916],turn,()=>{
    const h=4.265;
    for(const hand of pair){
      const z=.114*hand,a=hand>0?0:Math.PI;
      g.panel(F.lattice,[0,h*.5,z],1.414,h,a);
      g.panel(F.knobs,[.437,h*.399,z+.007*hand],.448,.448,a,white,.067);
      g.torus(F.brass,[.437,h*.399-.086,z+.077*hand],.121,.016,gold,true,22,6);
      g.panel(F.carving,[0,.753,z+.003*hand],1.107,.709,a);
      for(const y of [1.199,1.341,3.998]){
        g.bevel(F.lacquer,[0,y,z],1.441,.102,.079,.017);
        g.cube(F.brass,[0,y+.033,z+.041*hand],[1.424,.009,.005],gold);
      }
      g.bevel(F.lacquer,[.678*hand,h*.5,0],.112,h+.049,.296,.022);
      for(const y of [.297,.88,2.285,3.88])g.dome(gold,[.679*hand,y,.148],[.023,.023,.012],F.brass,7,4);
    }
    g.cube(F.walnut,[0,.5*h,0],[1.366,h-.009,.219]);
    for(const y of [.066,h-.07])g.bevel(F.lacquer,[0,y,0],1.447,.133,.326,.021);
  });
}

// Long fabric valances have a woven centre and a double gold selvage.
// Vary each hanging fold a little so it catches the outdoor light.
function silk(g:Model,x:number,sign:number){
  const fold=(u:number,v:number,bias=0):[number,number,number,number]=>{
    const b=v*Math.PI;
    const a=tau*(u*3.05+.1*Math.sin(b)+v*.18);
    const corner=Math.abs(u-.5);
    return [x+(.5-u)*.453+.024*sign*Math.sin(b)-sign*.112*(1-v),
      1.648+2.97*v+.124*corner+.033*Math.sin(a)*(.924-.77*v),
      -28.094+.039*Math.sin(a)+bias+.069*(1-v),.891+.111*Math.sin(a)]
  };
  g.shaft(F.brass,[x-.326,4.71,-28.097],[x+.326,4.71,-28.097],.024,gold,9);
  g.patch(21,7,white,F.brocade,(u,v)=>fold(u,v));
  for(const s of [.017,.932])g.patch(2,7,gold,F.brass,(u,v)=>fold(s+u*.05,v,.006));
  for(const v of [.025,.049,.94])g.patch(21,1,gold,F.gilded,(u,w)=>fold(u,v+.011*w,.006));
  for(let j=0;j<=10;j++){
    const [x,y,z]=fold(j/10,.004);
    g.shaft(F.gilded,[x,y,z],[x,y-.166-.024*Math.cos(j),z+.018],.009,gold,5);
  }
}

function frontage(g:Model){
  const p=innerColumn,pitch=bay;
  g.place([0,e,0],0,()=>{
    for(const s of pair){
      for(let j=0;j<2;j++){
        const x=s*(p+(j+.5)*pitch);
        screenDoors(g,[x,.028,-28.493],0,pitch,4.216,3,true);
        screenDoors(g,[x,.048,-29.133],Math.PI,pitch,4.178,3);
        tieBeam(g,[x,4.566,-28.718],pitch,.436,.793,0,F.phoenixBand);
      }
      for(let j=0;j<3;j++){
        const x=s*(p+j*pitch);
        column(g,[x,0,columnLine],5.121,j?.251:.308);
        spandrel(g,[x,4.848,-28.225],0,.937);
        g.bevel(F.painted,[x,4.783,-28.233],.784,.126,.773,.023,jade);
      }
      // Inward folded door leaves frame the three altar figures from the stair.
      door(g,s*4.84,s>0?.94:Math.PI-.94);
      silk(g,s*4.735,s);
      g.bevel(F.lacquer,[s*5.429,2.155,-28.803],.235,4.309,.549,.032);
      g.bevel(F.painted,[s*5.114,4.717,-28.831],1.021,.559,.974,.069,blue);

    }
    tieBeam(g,[0,4.627,-28.617],2*p,.357,.781,0,F.lotusBand);
    for(const s of pair)tieBeam(g,[3.588*s,4.849,-28.433],3.486,.425,.349,0,F.beam);
    g.cube(F.lacquer,[0,4.346,-28.717],[2*p,.104,.588]);
    g.cube(F.brass,[0,4.372,-28.409],[2*p,.028,.023],gold);
    // The daylight slot above the inner lintel is filled by the transom.
    // It belongs to the room even when the distant roof is culled.
    g.cube(F.walnut,[0,5.471,-29.006],[24.12,1.294,.261]);
    for(let j=-3;j<=3;j++){
      const x=j*3.416;
      tieBeam(g,[x,5.252,-29.228],3.417,.391,.25,Math.PI,F.phoenixBand,false);
      tieBeam(g,[x,5.797,-29.23],3.417,.38,.21,Math.PI,F.lotusBand,false);
      g.cube(F.painted,[x-1.671,5.447,-29.373],[.169,1.138,.106],jade);
      g.cube(F.brass,[x-1.67,5.544,-29.433],[.062,1.133,.021],gold);
    }

  });
}

export function hallApproach(studio:Studio){
  const forecourt=new Model(),entry=new Model();
  stairs(forecourt);
  frontage(entry);
  const approach=studio.limit(studio.mesh("Jade dragon ramp and white marble stair",forecourt),0,-31,72);
  studio.treads.collect(approach,0,mid,2*w+1.191,depth+1.728,e+.138,
    (x,z)=>z<m.maxZ?e:z>=-25.3&&Math.abs(x)<3.6?.055:0);
  studio.outline(approach,0,-28,28,stairs,[0,2.4]);
  studio.limit(studio.mesh("Carved returns, columns and gathered silk",entry),0,-28,89);
  const lanterns:[number,number,number,number][]=[];
  for(const s of pair){
    for(const x of [3.451,7.156,10.593])lanterns.push([x*s,e+5.809,-27.428,x<4?1.276:1.073]);
    studio.floor.mark(9.77*s,-27.817,8.131,.431,.698,.5,1,.412);
    studio.floor.mark(w*s,mid,.363,depth,.664,.522,.109,.693);
    studio.floor.pier(s*5.594,-28.226,.413);
  }
  hanging(studio,"red",lanterns,57);
  studio.floor.mark(0,-24.433,w*1.955,.269,.618,.443,.101,.234);
}
