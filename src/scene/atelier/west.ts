import {ARCHITECTURAL_PLAQUES} from "../../types/sanctuary";
import * as T from "three";
import {Model,Studio,gold,white,blue,pair} from "./studio";
import {finish as F} from "./patina";
import {crown,column,spandrel,tieBeam,tie} from "./canopy";
import {hanging} from "./hanging";
import {railing} from "./east";
import {printShop,carvedLintel} from "./engraving";
import {stele} from "../../world/pressPlan";
import {tau,type P} from "./carver";

const light="#f5edd5",ink="#49535c",shale="#adbac1",umber="#9d5330";
const gateX=-21.5,gateZ=-27.5,monumentX=stele.x,monumentZ=stele.z;
function moon(g:Model){
  const r=2.288,cy=1.414,h=4.406,w=3.78;
  // Both faces are built from the perimeter of the real opening. The
  // plaster and the reveal share the same curve down to the paving stones.
  for(const face of pair){
    g.place([0,0,0],face>0?0:Math.PI,()=>{
      g.patch(56,1,light,F.plaster,(u,v)=>{
        const t=(u-.5)*Math.PI,y=cy+r*Math.cos(t);
        return [r*Math.sin(t),y+v*(h-y),.326,.81+.16*v]
      });
      g.patch(56,1,light,F.plaster,(u,v)=>{
        const t=(u-.5)*Math.PI,y=cy-r*Math.cos(t);
        return [r*Math.sin(t),-1+v*(y+1),.326,.75+.231*v]
      });
      for(const side of pair){
        const x=side*(w+r)/2;
        g.panel(F.plaster,[x,h/2,.326],w-r+.003,h,0,light);
        g.cube(F.slate,[x,.179,.29],[w-r,.361,.246],shale);
        g.cube(F.slate,[x,.387,.357],[w-r,.097,.151],ink);
        g.cube(F.slate,[side*3.527,2.18,.344],[.179,4.34,.229],shale);
        // Geometric pierced garden windows frame a single carved lotus.
        g.place([side*3.043,2.068,.342],0,()=>{
          g.cube(F.slate,[0,0,0],[.624,.624,.088],shale);
          g.cube(F.painted,[0,0,.057],[.514,.514,.036],blue);
          g.panel(F.lotus,[0,0,.089],.442,.442,0,"#cbd0c1",.037);
        },1,0,Math.PI/4);
      }
      g.torus(F.slate,[0,cy,.343],r+.093,.126,shale,true,76,8);
      g.torus(F.slate,[0,cy,.354],r+.26,.039,shale,true,76,6);
      g.torus(F.brass,[0,cy,.414],r+.227,.021,gold,true,76,6);
      g.cube(F.slate,[0,4.211,.379],[7.623,.117,.132],shale);
      g.cube(F.slate,[0,4.399,.376],[7.742,.188,.309]);
      // Alternating voussoirs sit proud of the reveal.
      for(let i=0;i<38;i++){
        const a0=tau*i/38;
        g.patch(4,1,i%2?"#b4bace":"#879db1",F.slate,(u,v)=>{
          const a=a0+.003+(tau/38-.006)*u,rr=r+.025+v*.153;
          return [Math.sin(a)*rr,cy+Math.cos(a)*rr,.459-.013*(2*v-1)**2];
        });
      }
    });
  }
  g.patch(76,1,shale,F.slate,(u,v)=>[Math.sin(tau*u)*r,cy+Math.cos(tau*u)*r,(v-.5)*.648],true);
  crown(g,[0,4.625,0],8.304,1.967,.861,{glaze:F.deepTile,ridge:3.31,flare:.172,scale:.784});
}

// A stone lotus seat with separately formed curled petals in two courses.
export function lotusPlinth(g:Model,at:P,s=1,bronze=false){
  const metal=bronze?F.gilded:F.marble;
  const c=bronze?gold:white;
  g.place(at,0,()=>{
    g.turned(metal,[0,0,0],[[0,.024],[0,1.58],[.07,1.626],[.123,1.629],[.164,1.573],
      [.251,1.552],[.323,1.525],[.386,1.48],[.513,1.275],[.648,1.251],[.683,1.422],[.724,1.406],[.742,.001]],c,36);
    for(const i of [0,1]){
      for(let j=0;j<24;j++){
        const a=tau*(j+i*.5)/24;
        g.patch(6,6,c,metal,(u,v)=>{
          const x=(2*u-1),leaf=.011+.138*Math.sin(Math.PI*v)**.68;
          const curl=.096*Math.sin(3.791*v);
          const rr=1.49-.246*v+curl+.126*(1-x*x)*Math.sin(Math.PI*v)+.029*Math.cos(x*6.283);
          const y=i===0?.207+.284*v:.412+.229*v;
          return [rr*Math.sin(a+x*leaf),y,rr*Math.cos(a+x*leaf),.62+.33*v+.082*Math.cos(x*6.283)];
        });
      }
    }
    g.torus(metal,[0,.182,0],1.58,.025,c,false,36,6);
    g.torus(metal,[0,.628,0],1.33,.039,c,false,36,6);
    g.torus(metal,[0,.397,0],1.46,.038,c,false,36,6);
  },s);
}
function finial(g:Model,at:P,scale=1){
  g.place(at,0,()=>{
    g.turned(F.gilded,[0,0,0],[[0,.431],[.043,.432],[.147,.299],[.165,.336],[.227,.337],[.315,.163],
      [.386,.168],[.416,.288],[.492,.296],[.597,.143]],gold,18);
    g.dome(gold,[0,.735,0],[.216,.218,.216],F.gilded,16,8);
    g.turned(F.gilded,[0,.857,0],[[0,.111],[.076,.167],[.106,.178],[.239,.081],[.397,.004]],gold,14);
  },scale)
}

function imperialStele(g:Model){
  g.bevel(F.slate,[0,.102,0],7.452,.202,7.292,.045);
  g.bevel(F.marble,[0,.261,0],7.304,.128,7.194,.035);
  g.bevel(F.marble,[0,.117,3.717],4.29,.23,.611,.042);
  g.bevel(F.slate,[0,.053,4.121],4.62,.106,.434,.027);
  g.cube(F.slate,[0,.328,0],[6.614,.014,6.61],"#e6e3cf");
  lotusPlinth(g,[0,.324,0],1.031);
  g.bevel(F.marble,[0,1.192,0],1.893,.211,1.893,.056);
  g.bevel(F.slate,[0,2.903,0],1.726,3.388,1.726,.059,ink);
  for(let j=0;j<4;j++){
    const angle=j*Math.PI/2;
    g.place([0,0,0],angle,()=>{
      for(const sign of pair){
        if(sign===1) {
          // A continuous chamfer seals the meeting of adjacent tablets.
          g.turned(F.marble,[.862,1.208,.862],[[0,.078],[.085,.078],[.129,.064],[.169,.062],
            [3.038,.062],[3.079,.071],[3.124,.062],[3.214,.074],[3.331,.074]],light,10);
          for(const y of [1.442,4.196])g.torus(F.brass,[.862,y,.862],.062,.009,gold,false,13,5);
        }
        g.bevel(F.marble,[sign*.748,2.856,.841],.172,3.366,.184,.027,light);
        g.cube(F.brass,[sign*.654,2.874,.887],[.038,3.148,.057],gold);
        g.panel(F.lotus,[sign*.738,3.981,.939],.119,.323,0,light);
      }
      carvedLintel(g);
      g.panel(F.dragon,[0,4.327,.889],1.431,.397,0,light,.043);
      g.panel(F.lotusBand,[0,1.459,.875],1.341,.227);
    });
  }
  g.bevel(F.marble,[0,4.603,0],2.016,.192,2.016,.038,light);
  crown(g,[0,4.807,0],2.443,2.443,.783,{ridge:0,flare:.103,scale:.61,glaze:F.clay});
  finial(g,[0,5.508,0],.61);

  for(let j=0;j<4;j++){
    const a=j*Math.PI/2;
    g.place([0,0,0],a,()=>{
      column(g,[-2.917,.313,2.917],4.854,.243);
      // The open post frame keeps the inscription visible across the court.
      tieBeam(g,[0,4.683,2.917],6.409,.511,.489,0,F.beam);
      for(const s of pair){
        spandrel(g,[s*2.915,4.362,2.917],s===1?Math.PI:0,.937,false);
      }
      for(let i=-3;i<=3;i++)tie(g,[.927*i,4.915,3.054],0,.82);
      tieBeam(g,[0,5.469,3.286],6.836,.201,.277,0,F.lotusBand);
      if(j!==0){
        railing(g,[0,.331,2.989],0,5.584,6);
      }else for(const s of pair)railing(g,[s*2.367,.327,2.98],0,.861,1);
      // Four gilded drum supports for the second roof.
      column(g,[-1.855,5.415,1.855],2.49,.163,false);
      tieBeam(g,[0,7.566,1.922],4.035,.378,.28,0,F.phoenixBand);
      for(let i=-2;i<=2;i++)tie(g,[i*.784,7.76,2.081],0,.678,false);
    });
  }
  g.cube(F.lacquer,[0,7.014,0],[3.493,.971,3.493]);
  for(const s of pair){
    g.panel(F.lotusWood,[0,7.124,1.754*s],3.466,.443,s>0?0:Math.PI);
    g.panel(F.lotusWood,[1.754*s,7.124,0],3.466,.443,s*Math.PI/2);
  }
  crown(g,[0,5.781,0],8.629,8.629,1.794,{ridge:0,flare:.582,guards:true,timber:"#8f4431"});
  crown(g,[0,8.374,0],6.237,6.237,2.643,{ridge:0,flare:.546,guards:true});
  finial(g,[0,10.841,0]);
}

export function westCourt(studio:Studio){
  const x=monumentX,z=monumentZ;
  const moonShape=studio.shape("Garden moon gate",moon);
  studio.limit(studio.copy("Roundel",moonShape,[gateX,0,gateZ],Math.PI/2),gateX,gateZ,66);
  for(const side of pair){
    studio.floor.mark(gateX,gateZ+side*2.91,.919,1.967,1.44,.651,.95,.68);
  }
  studio.floor.mark(gateX,gateZ,1.66,4.412,.96,.157,.667,.2);
  const twoRoof=studio.shape("Stele canopy",imperialStele);
  const pavilion=studio.landmark(studio.copy("Imperial pavilion",twoRoof,[x,0,z]),x,z,74);
  studio.signs.register(pavilion,ARCHITECTURAL_PLAQUES.stelePavilion);
  studio.treads.collect(pavilion,x,z+3.837,6.415,2.088,.337);
  studio.outline(pavilion,x,z,26,imperialStele);
  studio.floor.mark(x,z,7.454,7.525,1.63,.858,1,.36);
  hanging(studio,"red",pair.flatMap(s=>[[x+s*2.141,4.335,z+3.063,.902],[x+s*2.147,4.331,z-2.96,.876]]));
  hanging(studio,"ivory",pair.flatMap(s=>[[x+s*2.893,4.219,z+.907,.791],[x+s*2.893,4.219,z-.907,.791]]));
  hanging(studio,"bell",pair.flatMap(s=>pair.map(e=>[x+s*4.134,5.839,z+e*4.134,.942])));
  return printShop(studio);
}
