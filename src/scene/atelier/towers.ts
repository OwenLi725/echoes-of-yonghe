import * as T from "three";
import {ARCHITECTURAL_PLAQUES} from "../../types/sanctuary";
import {belfries,deck,drumHeight,faceZ,headRadius,postHeight} from "../../world/towerPlan";
import {BellSwing,headDelay,drumSeat,type Stroke} from "../../rituals/towerMusic";
import {Model,Studio,white,blue,jade,gold,rose,pair} from "./studio";
import {type P,tau,mix,smooth} from "./carver";
import {finish as F} from "./patina";
import {screenDoors,railing} from "./east";
import {crown,column,spandrel,tie,tieBeam} from "./canopy";
import {hanging} from "./hanging";

type Inscribe=(text:string,x:number,y:number,z:number,w:number,h:number,ry?:number,
  variant?:"imperialBlue"|"vermilion"|"jade")=>void;

const pi=Math.PI,half=pi/2,ochre="#ffcb76",wood="#9b5a35",earth="#392221";
const bellX=-.641,skirt=4.633,beaterY=skirt+.327;
const capY=6.937,contact=bellX+.708,eyeY=6.956;
const ropeLength=eyeY-beaterY;

function pavilion(g:Model){
  // A grey brick footing, stone tread nosings and a timber threshold.
  g.bevel(F.slate,[0,.122,0],5.941,.239,5.757,.061);
  g.bevel(F.marble,[0,.297,0],5.829,.152,5.698,.038);
  g.bevel(F.slate,[0,.378,0],5.617,.086,5.591,.028);
  for(let i=0;i<3;i++){
    const z=3.481-.279*i, y=.128*(1+i);
    g.bevel(F.slate,[0,.5*y,z],2.915,y,.375,.027);
    g.bevel(F.marble,[0,y-.016,z+.011],2.846,.069,.38,.018,"#e3ddcf");
    for(const s of pair)g.bevel(F.marble,[s*1.486,y-.027,z],.194,.181,.33,.022);
  }
  g.cube(F.wall,[0,1.804,-.013],[4.962,2.806,4.939]);
  for(const s of pair){
    for(const a of [-2.534,-1.128,1.128,2.534]){
      column(g,[a,.38,s*2.521],2.687,.164);
      if(Math.abs(a)<2.5)column(g,[s*2.534,.38,a],2.68,.164);
    }
  }
  for(let k=0;k<4;k++){
    g.place([0,0,0],k*half,()=>{
      for(const s of pair){
        screenDoors(g,[1.83*s,1.154,2.511],0,1.111,1.611,2);
        g.bevel(F.slate,[1.836*s,.728,2.513],1.141,.606,.15,.033);
        g.panel(F.lotus,[1.836*s,.736,2.595],.967,.444);
        spandrel(g,[1.131*s,2.777,2.54],0,.499);
      }
      if(k===0||k===2){
        g.cube(F.walnut,[0,1.57,2.494],[1.96,2.357,.171]);
        for(const s of pair){
          g.bevel(F.lacquer,[s*.472,1.56,2.572],.924,2.213,.189,.024);
          for(let i=0;i<4;i++)for(let j=0;j<6;j++){
            if(i===0&&j===2)continue;
            g.dome(gold,[s*(.189+.184*i),.743+.342*j,2.667],[.032,.032,.032],F.brass,6,4);
          }
          g.panel(F.knobs,[s*.193,1.48,2.678],.338,.353,0,white,.057);
          g.torus(F.brass,[s*.193,1.412,2.766],.11,.016,gold,true,21,6);
        }
        g.cube(F.walnut,[0,.49,2.657],[2.135,.183,.171]);
        g.cube(F.brass,[0,.562,2.742],[2.035,.031,.035]);
      }else{
        screenDoors(g,[0,1.128,2.508],0,1.902,1.639,3);
        g.bevel(F.slate,[0,.738,2.507],1.931,.628,.16,.027);
        g.panel(F.lotus,[0,.742,2.599],1.835,.477);
      }
      for(const y of [2.988,7.372]){
        const upper=y>4,z=upper?2.263:2.544,spread=upper?4.833:5.411;
        tieBeam(g,[0,y,z],spread,.406,.388,0,F.blueDragon);
        for(let j=-3;j<=3;j++)tie(g,[j*spread*.138,y+.259,z+.037],0,.63,j%3===0);
        tieBeam(g,[0,y+.61,z+.324],spread+.484,.173,.276,0,F.phoenixBand);
        for(let j=-4;j<=4;j++){
          const x=.105*spread*j;
          g.cube(F.painted,[x,y+.591,z+.68],[.081,.107,.738],j%2?jade:blue,0,-.033);
          g.panel(F.painted,[x,y+.588,z+1.051],.062,.083,0,ochre);
        }
      }
      railing(g,[0,deck,2.557],0,5.11,5,.87);
      for(const s of pair){
        spandrel(g,[s*2.257,7.147,2.251],s>0?pi:0,.731,false);
        if(k===0||k===2)column(g,[2.253*s,deck,2.251],3.271,.187);
      }
    });
  }
  // The four roof surfaces stop beneath the gallery instead of crossing
  // its floor. The change of pitch and upturned hips are visible from below.
  crown(g,[0,3.789,0],7.891,7.829,1.27,{terrace:.65,ridge:0,flare:.478,scale:.693});
  g.bevel(F.lacquer,[0,3.848,0],5.391,.476,5.377,.051);
  g.bevel(F.brass,[0,4.068,0],5.433,.048,5.42,.014);
  g.bevel(F.walnut,[0,4.104,0],5.379,.135,5.375,.024);
  g.cube(F.floorboards,[0,deck-.014,0],[5.217,.028,5.217]);
  for(const s of pair){
    column(g,[s*2.245,deck,-.734],3.07,.158);
    screenDoors(g,[s*2.223,deck+.152,-1.507],s*half,1.228,2.826,2);
    screenDoors(g,[s*2.086,deck+.152,-1.507],-s*half,1.219,2.826,2);
    tieBeam(g,[s*1.329,7.381,.017],4.411,.267,.244,half,F.lotusBand);
    tieBeam(g,[0,7.304,s*.992],4.762,.363,.305,0,F.beam);
  }
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)
    g.cube(F.coffer,[i*.944,7.602,j*.944],[.938,.086,.938]);
  crown(g,[0,8.163,0],7.737,7.404,2.048,{ridge:1.732,gable:4/11,scale:.836,guards:true,flare:.494});
}

// Four mouths facing the cardinal directions and eight scallops along the
// lip. Wall thickness follows the outside contour into the dark interior.
const wave=(a:number)=>.039*(1-Math.cos(8*a));
const radii:[[number,number],...[number,number][]]=[
 [0,.6665],[.028,.665],[.063,.65],[.108,.644],[.159,.636],[.224,.622],
 [.292,.612],[.392,.6],[.514,.585],[.668,.568],[.826,.554],[1.104,.537],
 [1.37,.52],[1.568,.493],[1.624,.474],[1.713,.409],[1.764,.346],[1.82,.222],[1.838,.135],[1.858,.017]
];
function radius(y:number){
  for(let i=1;i<radii.length;i++){
    const [h,r]=radii[i],[prev,a]=radii[i-1];
    if(h>=y)return mix(a,r,(y-prev)/(h-prev));
  }
  return .012;
}

function holder(g:Model){
  // Two backs meet above the suspension eye. Their scales, little ears,
  // curling whiskers and flared noses form the cast dragon loop.
  for(const s of pair){
    g.place([0,1.807,0],0,()=>{
      const spine:P[]=[[.327,.007,0],[.224,.082,0],[.194,.246,0],[.128,.394,0],[.043,.43,0],[-.027,.432,0]];
      g.line("#e3bc81",spine,[.074,.101,.082,.084,.072,.069],F.casting,12,3);
      for(let j=0;j<6;j++){
        const a=j*.248;
        g.dome(gold,[.233*Math.cos(a),.153+.266*Math.sin(a),0],[.029,.053,.049],F.brass,9,6,a*.94);
      }
      for(const d of pair) {
        const z=d*.053;
        g.line(ochre,[[.24,.18,z],[.146,.263,.093*d],[.085,.327,.049*d],[.101,.388,.037*d]],
          [.021,.023,.014,.004],F.brass,6,2);
        g.line(gold,[[.274,.159,z],[.189,.219,.064*d],[.164,.314,.041*d],[.091,.366,.044*d]],
          [.028,.027,.018,.003],F.brass,7,3);
        g.line(white,[[.27,.155,z],[.192,.083,.123*d],[.161,.007,.159*d],[.201,-.008,.184*d]],
          [.032,.036,.024,.014],F.casting,7,2);
        for(let i=0;i<3;i++)g.line(gold,[[.202,.007,.174*d],[.221+i*.023,-.019,(.157+i*.025)*d]],
          [.014,.005],F.brass,5);
        g.line(ochre,[[.374,.105,z],[.377,.053,.086*d],[.313,.018,.124*d],[.268,.046,.119*d],[.291,.073,.117*d]],
          [.013,.012,.009,.006,.002],F.brass,6,3);
      }
      g.dome(white,[.286,.151,0],[.104,.096,.107],F.casting);
      g.dome(white,[.36,.111,0],[.082,.048,.083],F.brass);
      g.dome(white,[.361,.077,0],[.065,.024,.077],F.casting);
      for(const d of pair){
        const z=.074*d;
        g.dome(gold,[.314,.172,z],[.028,.031,.031],F.brass,10,6);
        g.dome(earth,[.327,.173,z*1.24],[.013,.013,.014],F.painted,8,5);
        g.line(gold,[[.356,.178,z],[.323,.207,.089*d],[.254,.217,.089*d],[.207,.188,z]],
          [.006,.018,.017,.004],F.brass,6,3);
        g.dome("#583822",[.417,.119,.036*d],[.019,.012,.013],F.casting,7,5);
      }
    },1,0,0,s<0)
  }
}

function bronze(g:Model){
  g.patch(128,radii.length-1,white,F.casting,(u,v,i,j)=>{
    const [y,r]=radii[j],a=tau*u;
    const w=wave(a)*(1-smooth(0,.219,y));
    return [r*Math.sin(a),y+w,r*Math.cos(a),.887+.182*v,4*u,y*1.07];
  },true);
  g.patch(96,4,"#997053",F.casting,(u,v,i,j)=>{
    const a=tau*u;
    const y=[1.784,1.623,.633,.033,0][j],r=[.011,.416,.497,.57,.6665][j];
    return [r*Math.sin(a),y+wave(a)*(1-smooth(0,.219,y)),r*Math.cos(a),.13+.689*v*v,4*u,y];
  },true);
  holder(g);
  for(const [y,size] of [[.185,.014],[.47,.018],[.812,.014],[1.117,.014],[1.45,.015],[1.605,.018],[1.666,.013],[1.798,.012]]){
    g.torus(F.brass,[0,y,0],radius(y)+.004,size,"#e7c598",false,64,7);
    g.torus(F.casting,[0,y-.026,0],radius(y-.026)+.003,size*.641,white,false,64,6);
  }
  // Shallow areas of chasing between raised vertical ribs.
  for(const [from,to,repeats] of [[.497,.785,6],[1.136,1.424,6],[1.476,1.582,12],[.237,.418,8]]){
    for(let j=0;j<repeats;j++){
      if(from<.4&&j%2===0)continue;
      g.patch(13,4,"#f0deba",F.chasing,(u,v)=>{
        const a=tau*(j+u*.971-.486)/repeats,y=mix(from,to,v);
        const r=radius(y)+.004;
        return [r*Math.sin(a),y,r*Math.cos(a),.896+.124*Math.sin(pi*v),u,v];
      });
    }
  }
  for(let i=0;i<12;i++){
    const a=(i+.5)*tau/12;
    const p=(y:number):P=>[Math.sin(a)*(radius(y)+.006),y,Math.cos(a)*(radius(y)+.006)];
    g.line("#d6b281",[.49,.818,1.104,1.422,1.581].map(p),.0064,F.brass,6);
    for(const y of [.476,.81,1.118,1.451]){
      const [x,_,z]=p(y);
      g.dome(gold,[x,y,z],[.023,.031,.024],F.brass,6,4);
    }
  }
  // Rolled wave lip, with a second thread and a raised crest of water
  // inside each scallop. The central striking bosses sit above the lip.
  for(const v of [0,.049,.092]){
    const rim:P[]=Array.from({length:129},(_,i)=>{
      const a=tau*i/128,r=radius(v)+.004;
      return [r*Math.sin(a),wave(a)*(1-smooth(0,.219,v))+v+.008,r*Math.cos(a)];
    });
    g.line(v?"#f5c577":white,rim,v?.006:.019,v?F.brass:F.casting,6);
  }
  for(let i=0;i<8;i++){
    const turn=2*pi*i/8;
    g.place([0,0,0],turn,()=>{
      for(const d of pair){
        g.place([0,0,0],0,()=>{
          const w:P[]=[[.009,.116,.648],[.062,.114,.644],[.124,.15,.626],[.209,.153,.604],
            [.247,.127,.593],[.253,.093,.599],[.196,.076,.624],[.192,.104,.626],[.218,.123,.613]];
          g.line("#f1c781",w,[.006,.008,.008,.011,.012,.008,.006,.005,.002],F.brass,6,2);
        },1,0,0,d<0);
      }
      if(i%2)return;
      g.place([0,.327,.604],0,()=>{
        g.dome(white,[0,0,0],[.145,.147,.046],F.casting,28,14);
        g.torus(F.brass,[0,0,.032],.118,.014,gold,true,36,7);
        g.torus(F.brass,[0,0,.042],.084,.006,ochre,true,28,6);
        g.dome("#d8b785",[0,0,.044],[.077,.077,.054],F.brass,24,12);
        for(let j=0;j<10;j++){
          g.place([0,0,0],0,()=>{
            g.line(gold,[[.016,.125,.012],[.028,.142,.024],[.018,.161,.021],
              [-.006,.165,.022],[-.022,.153,.023],[-.006,.133,.024],[.007,.144,.027]],
              [.009,.011,.01,.009,.008,.006,.003],F.brass,6,2);
          },1,0,j*tau/10)
        }
      },1,-.122);
    });
  }
}

function yoke(g:Model){
  g.bevel(F.walnut,[0,postHeight,0],4.681,.263,.318,.035);
  g.panel(F.lotusBand,[0,postHeight,.162],4.551,.183);
  for(const z of pair){
    g.cube(F.brass,[bellX,postHeight,.175*z],[.102,.332,.043]);
    g.line(gold,[[bellX,7.029,.175*z],[bellX,6.867,.107*z],[bellX,6.791,.056*z],[bellX,6.788,0]],.032,F.brass,9,3);
  }
  for(const x of [contact+.301,contact+1.178]){
    g.cube(F.brass,[x,7.122,0],[.091,.281,.349]);
    g.torus(F.casting,[x,6.968,0],.043,.015,white,true,16,6);
  }
}
function striker(g:Model){
  const end=1.453;
  g.place([0,0,0],0,()=>{
    g.turned(F.persimmon,[0,0,0],[[0,.001],[0,.078],[.033,.119],[.133,.122],[end-.047,.133],[end,.118],[end,.001]],"#ffdfb4",32);
    for(const y of [.091,.17,.248,.383,1.084,1.269,1.368]){
      g.drum(F.brass,[0,y,0],.139,.026,gold,24);
    }
    for(const y of [.301,1.178]){
      for(let i=-3;i<=3;i++)g.torus(F.painted,[0,y+.018*i,0],.136,.011,i%2?"#944631":"#cd6b40",false,16,5);
    }
  },1,0,-half);
  g.line("#b1371b",[[end-.061,-.092,.014],[end,-.211,.046],[end-.016,-.397,.054],[end-.076,-.526,.063]],
    [.022,.016,.013,.009],F.lacquer,7,3);
  g.dome(gold,[end-.078,-.531,.068],[.048,.057,.049],F.brass,9,7);
  for(let i=0;i<11;i++){
    const a=tau*i/11;
    g.line("#dd4124",[[end-.078,-.54,.063],[end-.08+.027*Math.sin(a),-.597,.065+.027*Math.cos(a)],
      [end-.115+.049*Math.sin(a),-.743+.023*Math.cos(5*a),.109+.052*Math.cos(a)]],[.006,.014,.009],F.painted,5,2);
  }
}

// An original game poem, not a transcription of a religious text.
function castVerse(studio:Studio,body:T.Mesh){
  const poem=["一聲穿翠柏","餘韻落金河","風過簷鈴細","雲隨白鴿飛","庭深松影靜","橋畔有新荷",
    "春水沿階到","秋光染葉多","聽時心漸遠","行處意安和","願君來路穩","燈暖照歸途"];
  const canvas=document.createElement("canvas");
  canvas.width=2048;canvas.height=192;
  const ctx=canvas.getContext("2d")!;
  ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.font='600 34px "Kaiti SC","KaiTi","Songti SC",serif';
  for(let i=0;i<48;i++){
    const line=poem[(47-i)%poem.length];
    for(let k=0;k<5;k++){
      const x=(i+.5)*canvas.width/48,y=(k+.5)*canvas.height/5;
      ctx.fillStyle="#291809";ctx.fillText(line[k],x+1,y-2);
      ctx.fillStyle="#c19761";ctx.fillText(line[k],x,y);
    }
  }
  const texture=studio.track(new T.CanvasTexture(canvas));
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  const g=new Model();
  g.patch(96,3,white,F.plain,(u,v)=>{
    const y=mix(.834,1.084,v),a=tau*(u+1/24),r=radius(y)+.003;
    return [r*Math.sin(a),y,r*Math.cos(a)];
  },true);
  const geo=studio.track(g.geometry());
  const uv:number[]=[];
  for(let j=0;j<=3;j++)for(let i=0;i<=96;i++)uv.push(i/96,j/3);
  geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  const metal=studio.track(new T.MeshBasicMaterial({map:texture,color:"#e5c989",alphaTest:.41,depthWrite:false,side:T.FrontSide}));
  const letters=new T.Mesh(geo,metal);
  letters.position.y=skirt-capY;
  letters.name="Verse beneath the dragon loop";
  body.add(letters);
}

function drumFrame(g:Model){
  // Crescent cradle, tied feet and a lattice stretcher supporting the barrel.
  for(const s of pair){
    const z=.449*s;
    g.bevel(F.walnut,[0,deck+.094,z],2.582,.182,.26,.034);
    g.bevel(F.brass,[0,deck+.162,z],2.543,.035,.267,.011);
    tieBeam(g,[0,deck+.29,z],2.063,.214,.159,s<0?pi:0,F.lotusBand);
    for(const d of pair){
      const x=1.03*d;
      g.bevel(F.lacquer,[x,deck+.562,z],.187,.908,.19,.018);
      for(const y of [.211,.839,.945])g.bevel(F.brass,[x,deck+y,z],.242,.041,.241,.01);
      g.dome(gold,[x,deck+1.011,z],[.104,.105,.103],F.brass,13,8);
      g.line(rose,[[x,deck+.757,z],[x*.874,deck+.652,z],[x*.668,deck+.479,z],[x*.287,deck+.309,z],[0,deck+.296,z]],
        [.083,.123,.13,.097,.087],F.lacquer,10,2);
      g.line(gold,[[x,deck+.813,z+s*.116],[x*.801,deck+.632,z+s*.116],
        [x*.558,deck+.419,z+s*.106],[0,deck+.323,z+s*.079]],.019,F.gilded,7,2);
    }
  }
  for(const s of pair){
    const x=s*1.116;
    g.bevel(F.walnut,[x,deck+.12,0],.207,.136,1.438,.026);
    for(const k of pair)g.bevel(F.brass,[x,deck+.12,.673*k],.213,.151,.046,.016);
    g.drum(F.brass,[x,deck+.418,0],.041,.076);
  }
}
function barrel(g:Model){
  g.place([0,0,0],0,()=>{
    const body:[number,number][]=[[-.612,.861],[-.576,.921],[-.5,.934],[-.455,.951],[-.335,.979],
      [-.231,.998],[0,1.022],[.231,.998],[.335,.979],[.455,.951],[.5,.934],[.576,.921],[.612,.861]];
    g.patch(96,body.length-1,white,F.lacquerFlower,(u,v,i,j)=>{
      const [y,r]=body[j];
      return [r*Math.sin(u*tau),y,r*Math.cos(u*tau),.85+.14*Math.sin(v*pi),u*6,v];
    },true);
    for(const s of pair){
      g.drum(F.lacquer,[0,.482*s,0],.946,.145);
      g.torus(F.brass,[0,.418*s,0],.961,.021,gold,false,64,8);
      for(const y of [.489,.557]){
        for(let i=0;i<48;i++){
          const a=(i+(y<.5?.5:0))*tau/48,r=y<.53?.946:.931;
          g.dome(gold,[Math.sin(a)*r,s*y,Math.cos(a)*r],[.029,.027,.029],F.brass,7,5);
        }
      }
    }
  },1,half);
  for(const s of pair){
    g.torus(F.brass,[0,0,faceZ*s],headRadius+.004,.024,gold,true,72,8);
    g.torus(F.lacquer,[0,0,(faceZ-.021)*s],headRadius+.022,.016,white,true,72,8);
    for(let i=0;i<60;i++){
      const a=i*tau/60,r=headRadius+.018;
      g.dome(gold,[r*Math.sin(a),r*Math.cos(a),s*.626],[.027,.027,.021],F.brass,7,5);
    }
    g.place([0,.007,0],half*s,()=>{
      g.panel(F.knobs,[0,0,1.009],.279,.267,0,white,.056);
      g.torus(F.brass,[0,-.103,1.056],.099,.014,gold,true,18,6);
      g.dome(white,[0,-.04,1.069],[.038,.026,.026],F.brass,9,5);
    });
  }
}
function membrane(g:Model){
  g.patch(88,21,white,F.hide,(u,v)=>{
    const x=Math.sin(tau*u)*v,y=Math.cos(tau*u)*v;
    return [headRadius*x,headRadius*y,faceZ+.018*(1-v*v),.874+.133*(1-v),.5+.498*x,.5+.498*y];
  },true);
}
function baton(g:Model){
  // The padded head and scarlet knot stay on axis as the shaft pivots.
  g.dome(white,[0,0,.076],[.073,.071,.079],F.persimmon,18,9);
  g.line(white,[[0,0,.107],[.057,-.097,.186],[.204,-.359,.463],[.759,-1.298,1.282]],
    [.033,.027,.019,.036],F.walnut,14,2);
  g.line("#9e2413",[[.033,-.057,.153],[.073,-.126,.221]],[.036,.026],F.lacquer,12);
  for(const t of [.029,.061,.077])g.line(gold,[[t,-1.729*t,.106+1.482*t],[t+.009,-1.729*(t+.009),.119+1.482*t]],.034,F.brass,10);
  for(let i=0;i<7;i++){
    const a=(i-3)*.127;
    g.line(i%2?"#f54521":"#ba3316",[[.065,-.114,.206],[.127+a*.088,-.148,.214],[.234+a*.166,-.209+a*.186,.237],
      [.295+a*.248,-.376+a*.25,.314]],[.007,.014,.014,.006],F.painted,5,2);
  }
}

function eastInstrument(studio:Studio,parent:T.Group){
  const swing=new BellSwing();
  const carve=(id:string,make:(g:Model)=>void,shade=true)=>studio.copy(id,studio.shape(id,make),[0,0,0],0,1,shade,parent);
  const beam=carve("Ironwood striker",striker);
  const loop=carve("Plaited ropes",g=>{
    for(const z of pair)for(let j=0;j<3;j++){
      const braid:P[]=Array.from({length:37},(_,i)=>{
        const a=j*tau/3+i*tau/6;return [.008*Math.sin(a),-ropeLength*i/36,.055*z+.012*Math.cos(a)];
      });
      g.line(j%2?"#ca935c":"#986439",braid,.011,F.painted,5);
    }
  },false);
  const twin=loop.clone();
  parent.add(twin);
  carve("Bell hanger",yoke);
  const sculpture=(g:Model)=>g.place([0,skirt-capY,0],0,()=>bronze(g));
  const body=carve("Waves of the east tower",sculpture);
  studio.outline(body,parent.position.x,parent.position.z,13.64,sculpture);
  body.position.set(bellX,capY,0);
  // The letters follow the bell, not the platform.
  castVerse(studio,body);
  studio.onMove((t,air,px,pz)=>{
    if(!parent.visible)return;
    const a=Math.asin(swing.gap/ropeLength);
    loop.position.set(contact+.301,eyeY,0);twin.position.set(contact+1.178,eyeY,0);
    loop.rotation.z=twin.rotation.z=a;
    body.rotation.z=swing.tilt;
    beam.position.set(contact+swing.gap,eyeY-ropeLength*Math.cos(a),0);
  });
  return swing;
}

function westInstrument(studio:Studio,parent:T.Group){
  const carve=(g:Model)=>{
    drumFrame(g);g.place([0,drumHeight,0],0,()=>barrel(g));
  };
  const rest=studio.shape("Stand for the evening drum",carve);
  const cradle=studio.copy("Phoenix cradle",rest,[0,0,0],0,1,true,parent);
  studio.outline(cradle,parent.position.x,parent.position.z,13.64,carve);
  const skin=studio.shape("Two dragons",membrane);
  studio.copy("Rear face",skin,[0,drumHeight,0],pi,1,false,parent);
  const head=studio.copy("Painted skin",skin,[0,drumHeight,0],0,1,false,parent);
  const batons=pair.map(s=>{
    const shape=studio.shape("Silk tassel "+s,g=>g.place([0,0,0],0,()=>baton(g),1,0,0,s<0));
    const tool=studio.copy("Drumstick",shape,[0,0,0],0,1,false,parent);
    tool.visible=false;
    return {s,tool,age:2,x:0,y:0};
  });
  let alternate=0,pulse=1,timbre=1;
  function beat(hit:Stroke,quiet:boolean){
    pulse=-headDelay;
    timbre=hit.rim?.48:1;
    if(quiet)return 0;
    const i=Math.abs(hit.x)>.164?+(hit.x>0):1-alternate;
    alternate=i;
    Object.assign(batons[i],{age:-headDelay,x:hit.x,y:hit.y});
    return headDelay;
  }
  function step(dt:number,quiet:boolean){
    pulse+=dt;
    if(quiet||pulse<0||pulse>.327)head.position.z=0;
    else head.position.z=-.009*timbre*Math.cos(pulse*113)*Math.exp(-16*pulse);
    for(const b of batons){
      b.age+=dt;
      b.tool.visible=!quiet&&b.age<.328;
      if(!b.tool.visible)continue;
      const y=b.age<0?-b.age/headDelay:Math.sin(Math.min(1,b.age/.287)*half);
      const fall=smooth(.089,.327,b.age);
      b.tool.position.set(b.x+b.s*(.102*y+.491*fall),drumHeight+b.y+.18*y-fall*2.64,
        drumSeat+.376*y+.288*fall);
      b.tool.rotation.set(-.095*y,b.s*.092*y,b.s*.177*y,"YXZ");
    }
  }
  return {step,beat};
}

export function towerPair(studio:Studio,inscribe:Inscribe){
  const house=studio.shape("Golden roofs of the musicians",pavilion);
  const red:[number,number,number,number][]=[],bells:typeof red=[];
  const chambers=belfries.map(t=>{
    const group=new T.Group();
    group.name=t.kind==="bell"?"East bell loft":"West drum loft";
    group.position.set(t.x,0,t.z);
    group.rotation.y=t.angle;
    studio.root.add(group);
    studio.landmark(group,t.x,t.z,58);
    const tower=studio.copy("Two storey pavilion",house,[0,0,0],0,1,true,group);
    studio.outline(tower,t.x,t.z,18.9,pavilion);
    const title=t.kind==="bell"?ARCHITECTURAL_PLAQUES.bellTower:ARCHITECTURAL_PLAQUES.drumTower;
    studio.signs.register(group,title);
    const [x,y,z]=t.place([0,2.898,2.912]);
    inscribe(title,x,y,z,1.609,.648,t.angle,"imperialBlue");
    studio.floor.mark(t.x,t.z,5.989,5.976,1.776,.641,1,.891);
    for(const side of pair) {
      red.push([...t.place([side*1.663,3.556,3.128]),.677]);
      for(const end of pair){
        bells.push([...t.place([side*3.584,8.364,end*3.395]),.809]);
        bells.push([...t.place([side*3.617,3.981,end*3.584]),.63]);
      }
    }
    return group;
  });
  hanging(studio,"red",red,63);
  hanging(studio,"jade",bells,63);
  const swing=eastInstrument(studio,chambers[0]);
  const drum=westInstrument(studio,chambers[1]);
  return {swing,drum};
}
