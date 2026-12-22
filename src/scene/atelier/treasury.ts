import {embeddedArt} from "../embeddedArt";
import * as T from "three";
import paintings from "../../assets/palace/murals.webp?inline";
import {makeFlames} from "../threeAges";
import {screenDoors} from "./east";
import {CARVED_HILL,INNER,NORTH,TEACHING_SCREEN,matPile,matRun,matSpacing,type Hall} from "../../world/northPlan";
import {Studio,Model,pair,white,blue,rose,gold,jade} from "./studio";
import {tau,type P} from "./carver";
import {finish as F} from "./patina";
import {column,tieBeam,spandrel} from "./canopy";
import {railing} from "./east";
import {bookCases,bookLabels,type Cases} from "./scriptorium";
import {hanging} from "./hanging";
import {incenseVeil,porcelainVase} from "./tea";
import type {PainterlyAtmosphereUniforms} from "../celShaders";

const cinnabar="#b54526",gilt="#ffd298",umber="#7b3021",purple="#391720";
const lapis="#18203a",ink="#28100b";

function coffer(g:Model,at:P,width:number,depth:number,step:number){
  // Each painted square is recessed behind two sets of crossed battens.
  g.place(at,0,()=>{
    const nx=Math.max(1,Math.round(width/step)),nz=Math.max(1,Math.round(depth/step));
    g.cube(F.walnut,[0,.076,0],[width,.125,depth],umber);
    for(let i=0;i<=nx;i++){
      const x=width*(i/nx-.5);
      g.cube(F.painted,[x,-.032,0],[.151,.148,depth],blue);
      g.cube(F.brass,[x,-.096,0],[.036,.043,depth],gold);
      if(i===nx)continue;
      for(let j=0;j<nz;j++){
        const cx=x+.5*width/nx,cz=depth*((j+.5)/nz-.5);
        g.patch(1,1,white,F.coffer,(u,v)=>[cx+(u-.5)*(width/nx-.122),.002,cz+(v-.5)*(depth/nz-.122)]);
      }
    }
    for(let j=0;j<=nz;j++){
      const z=depth*(j/nz-.5);
      g.cube(F.painted,[0,-.031,z],[width,.151,.157],jade);
      g.cube(F.brass,[0,-.097,z],[width,.039,.037],gold);
    }
  });
}

export function tapestry(g:Model,p:P,width:number,h:number,colour=F.red as typeof F[keyof typeof F]){
  g.place(p,0,()=>{
    g.patch(77,6,white,colour,(u,v)=>{
      const a=14*tau*u-.55*v;
      const f=.72+.26*Math.sin(a)+.1*Math.cos(a*2);
      return [(u-.5)*width,h*v,.057*Math.sin(a),f,u*width*.74,v*h*.74];
    });
    for(const s of pair){
      const x=s*(width*.5-.128);
      g.panel(F.lotusBand,[x-s*.119,h*.5,.066],.229,h,0,"#f7dc93");
      g.cube(F.brass,[x,h*.5,.059],[.047,h,.047],gold);
      g.cube(F.lacquer,[x+s*.082,h*.5,.004],[.093,h,.241]);
    }
  })
}

function scroll(body:Model,silk:Model,p:P,turn:number,w:number,side:number){
  const h=w*2;
  body.place(p,turn,()=>{
    body.bevel(F.walnut,[0,0,-.09],w+.372,h+.376,.093,.024);
    body.panel(F.blue,[0,0,-.031],w+.289,h+.297);
    for(const s of pair){
      body.cube(F.brass,[s*(w/2+.025),0,.015],[.046,h+.119,.036],gilt);
      body.cube(F.brass,[0,s*(h/2+.03),.016],[w+.076,.056,.032],gilt);
      body.shaft(F.lacquer,[-w*.588,s*(h/2+.19),.024],[w*.588,s*(h/2+.19),.024],.083,white,12);
      for(const t of pair)body.dome(gold,[t*w*.583,s*(h/2+.19),.024],[.066,.084,.084],F.gilded,9,6);
    }
  });
  // Silk hangs under its own slight weight between the edge battens.
  silk.place(p,turn,()=>silk.patch(28,24,white,F.plain,(u,v)=>{
    const billow=Math.sin(13*u+.866*v)*Math.sin(Math.PI*u)*Math.sin(Math.PI*v);
    return [(u-.5)*w,(v-.5)*h,.02+.035*billow,.96+.07*billow,(side>0?.502:.002)+u*.496,.004+.992*(1-v)];
  }));
}

export function palaceBase(g:Model,at:P,width:number,depth:number,height:number,count:number){
  g.place(at,0,()=>{
    const z=depth/2;
    g.cube(F.walnut,[0,height*.46,0],[width,height*.914,depth],purple);
    for(const t of [0,.147,.865,1]){
      const tall=t===1||t===0;
      g.bevel(F.lacquer,[0,t*(height-.082)+.041,0],width+(tall?.292:.145),tall?.097:.066,depth+(tall?.216:.127),.013);
      g.bevel(F.brass,[0,t*(height-.072)+.055,0],width+(tall?.308:.174),.019,depth+(tall?.245:.164),.007,gilt);
    }
    for(let i=0;i<count;i++){
      const x=width*((i+.5)/count-.5),span=width/count-.077;
      g.panel(F.lotusWood,[x,height*.495,z+.019],span,height*.627,0,white,.047);
      const dx=width*(i/count-.5);
      g.cube(F.brass,[dx,height*.464,z+.041],[.039,height*.705,.066]);
      for(const s of pair)g.cube(F.brass,[x,height*(.494+s*.303),z+.056],[span,.012,.021]);
    }
    for(const s of pair){
      g.panel(F.carving,[s*(width*.5+.011),height*.5,0],depth-.158,.661*height,s*Math.PI/2);
      g.cube(F.gilded,[s*width*.495,.506*height,z+.058],[.071,height*.697,.069]);
    }
  });
}

export function lamp(g:Model,fire:T.Vector3[],x:number,y:number,z:number,s=1){
  g.place([x,y,z],0,()=>{
    g.turned(F.gilded,[0,0,0],[[0,.083],[.018,.084],[.044,.041],[.094,.032],
      [.118,.058],[.133,.057],[.155,.092],[.232,.129],[.249,.137],[.257,.134],[.244,.119]],gold,14);
    g.drum(F.heat,[0,.24,0],.116,.009,white,12);
    g.drum(F.painted,[0,.265,0],.012,.064,ink,8);
  },s);
  fire.push(new T.Vector3(x,y+.327*s,z));
}

export function brassBurner(g:Model,p:P,s=1){
  g.place(p,0,()=>{
    g.turned(F.bronze,[0,0,0],[[0,.222],[.032,.231],[.053,.177],[.126,.112],[.148,.181],
      [.197,.257],[.275,.326],[.313,.313],[.358,.291],[.411,.296],[.435,.334],[.458,.332],[.451,.288]],white,26);
    g.drum(F.painted,[0,.419,0],.289,.007,"#7c6763",24);
    for(const [y,r] of [[.056,.192],[.19,.249],[.281,.316],[.441,.332]])g.torus(F.brass,[0,y,0],r,.014,gold,false,23,5);
    for(const s of pair){
      g.line(gold,[[s*.29,.227,0],[s*.421,.287,0],[s*.434,.419,0],[s*.363,.437,0],[s*.339,.418,0]],.027,F.brass,8,3);
    }
    for(let i=-1;i<=1;i++){
      const x=i*.087,z=i===0?-.03:.03,h=.993+.035*Math.cos(i);
      g.shaft(F.painted,[x,.41,z],[x*1.226,h,z],.0095,"#c59856",7);
      g.dome(white,[x*1.226,h,z],[.012,.024,.012],F.heat,7,5);
    }
  },s);
}

function votives(g:Model,fire:T.Vector3[],x:number,z:number,top:number){
  g.turned(F.brass,[x,top,z],[[0,.234],[.064,.287],[.102,.263],[.197,.172],[.244,.193],[.38,.073],
    [1.63,.04],[1.771,.029],[1.884,.006]],gold,14);
  for(const [dy,r,count] of [[.601,.417,9],[1.003,.317,7],[1.382,.26,6],[1.79,0,1]]){
    const y=top+dy;
    if(r>0){
      g.turned(F.bronze,[x,y,z],[[-.146,.06],[-.058,r-.129],[-.032,r+.079],[.021,r+.109],[.031,.034]],white,19);
      g.torus(F.brass,[x,y+.016,z],r+.108,.018,gold,false,22,5);
    }
    for(let j=0;j<count;j++){
      const a=j*tau/count;
      lamp(g,fire,x+Math.sin(a)*r,y+.026,z+Math.cos(a)*r,.78);
    }
  }
}

function highGallery(g:Model){
  // The wooden interior of the pavilion continues above the visitor.
  // Framed wall niches catch side light inside the two balcony rings.
  g.cube(F.wall,[0,11.03,-7.264],[17.336,10.677,.295]);
  for(const side of pair){
    g.cube(F.walnut,[side*8.199,13.368,0],[.38,14.979,12.693]);
    for(let i=0;i<8;i++){
      const z=-5.41+i*1.543;
      const yaw=-side*Math.PI/2;
      for(const y of [11.984,18.944]){
        g.panel(F.lattice,[side*7.984,y,z],1.476,3.718,yaw,"#e3c793");
      }
      g.cube(F.lacquer,[side*7.803,13.483,z-.73],[.245,14.66,.174]);
    }
    g.cube(F.lacquer,[side*7.199,10.326,-5.79],[3.101,20.652,.369]);
    for(const y of [2.93,8.83,14.62,19.146]){
      g.panel(F.red,[side*7.166,y,-5.593],2.621,5.352,0,"#bc997e");
      g.panel(F.lotusWood,[side*7.166,y,-5.558],2.34,3.87);
    }
  }
  for(const [j,y] of [7.469,14.191].entries()){
    const edge=j?8.23:8.571;
    for(const side of pair){
      g.place([side*(edge-1.618),y,0],-side*Math.PI/2,()=>{
        const len=j?11.76:12.83;
        g.bevel(F.walnut,[0,-.242,-.597],len+.235,.274,1.706,.041);
        tieBeam(g,[0,-.368,.265],len,.495,.299,0,F.blueDragon);
        railing(g,[0,-.091,.073],0,len,10,1.127);
        for(let b=-2;b<=2;b++){
          column(g,[b*len/5,-.136,-.09],3.221,.122,false);
          g.drum(F.brass,[b*len/5,2.841,-.09],.136,.046);
        }
        tieBeam(g,[0,3.225,-.162],len,.39,.636,0,F.lotusBand);
      });
      g.place([side*edge,y,0],-side*Math.PI/2,()=>{
        g.cube(F.walnut,[0,.837,-.015],[14.61,2.825,1.431]);
        for(let i=-5;i<=5;i++){
          g.panel(F.red,[i*1.276,1.564,.748],1.191,1.826);
          g.panel(F.lotusWood,[i*1.276,1.346,.811],.947,1.238);
          g.cube(F.gilded,[i*1.276+.621,1.334,.716],[.087,1.713,.274]);
        }
        tieBeam(g,[0,.096,.597],14.844,.91,.572,0,F.beam);
        tieBeam(g,[0,2.648,.597],14.844,.565,.547,0,F.lotusBand);
      });
      if(side>0){
        g.cube(F.walnut,[0,y+.766,6.618],[2*edge,2.97,1.314]);
        tieBeam(g,[0,y+.524,5.913],edge*2,.68,.69,0,F.phoenixBand);
      }
    }
  }
}

function drumCeiling(g:Model,top:number){
  // A square painted register, eight receding sides, hanging lotus and boss.
  coffer(g,[0,top,0],17.956,13.196,1.631);
  for(const sign of pair){
    tieBeam(g,[sign*8.313,top-.587,0],13.173,1.022,.993,-sign*Math.PI/2,F.beam,false);
    tieBeam(g,[0,top-.588,sign*6.138],17.091,1.023,.981,sign>0?Math.PI:0,F.beam,false);
  }
  for(let j=0;j<4;j++){
    const r=3.792-.557*j,d=r*Math.cos(Math.PI/8),h=top-.304-.287*j;
    g.drum(F.walnut,[0,h,0],r,.297,blue,8);
    for(let i=0;i<8;i++){
      g.place([0,0,0],(i+.5)*Math.PI/4,()=>{
        g.panel(j%2?F.lotusBand:F.phoenixBand,[0,h,d+.021],r*.761,.281);
        g.cube(F.brass,[0,h-.137,d],[r*.783,.046,.085],gold);
      });
    }
  }
  g.place([0,top-1.33,0],0,()=>{
    g.panel(F.lotusWood,[0,0,0],2.761,2.761,0,gilt,.14);
    g.torus(F.gilded,[0,0,.099],1.344,.054,gold,true,40,6);
    g.dome(gold,[0,0,.16],[.381,.381,.267],F.gilded,16,8);
  },1,Math.PI*.5);
}

// The mountain is on the back of the same screen seen from the altar.
// The shallow recess keeps a clear path the length of the return aisle.
function returnAisle(studio:Studio,g:Model,silk:Model,h:Hall,fire:T.Vector3[],books:Cases){
  const back=TEACHING_SCREEN,depth=CARVED_HILL.z-h.z;
  const y=CARVED_HILL.y-h.floor;
  const H=3.52*4/3;
  const side=h.halfWidth;
  const facing=Math.PI;
  coffer(g,[0,6.391,-8.694],side*2,4.966,1.637);
  for(const z of [-10.476,-6.47])tieBeam(g,[0,6.042,z],2*side,.493,.598,0,F.blueDragon,true);
  for(const sign of pair){
    coffer(g,[sign*9.938,6.435,-2.486],3.281,7.337,1.392);
    g.cube(F.walnut,[sign*8.227,7.48,-2.577],[.294,2.1,7.963]);
    // The ends of the passage are visible before the corner is turned.
    for(let j=0;j<2;j++){
      const x=sign*(5.548+j*3.991);
      g.panel(F.red,[x,2.874,-h.back+.245],3.689,5.397);
      scroll(g,silk,[x,2.822,-h.back+.423],0,2.184,sign*(j?-1:1));
    }
    for(let j=0;j<3;j++){
      const x=sign*h.posts[j];
      column(g,[x,0,-h.back+.273],5.85,.174);
      spandrel(g,[x,5.789,-h.back+.311],0,1.034);
    }
    books.place(g,[sign*(side-.531),0,-8.886],-sign*Math.PI/2,7,sign<0?2:5);
    g.panel(F.blue,[sign*3.227,2.978,-h.back+.271],.259,5.764);
  }
  screenDoors(g,[0,.028,-h.back+.249],0,6.617,5.643,6);
  // One substantial backing replaces the empty gap behind the thangkas.
  g.cube(F.walnut,[0,3.992,-back-.203],[11.94,7.977,.232]);
  g.place([0,0,depth],facing,()=>{
    g.cube(F.rosewood,[0,y+H*.5,-.032],[3.74,H+.201,.079]);
    g.panel(F.blue,[0,3,.002],11.857,5.989);
    palaceBase(g,[0,0,.334],5.206,.984,y-.021,7);
    g.bevel(F.rosewood,[0,y-.016,.343],5.611,.108,1.117,.026);
    for(const s of pair){
      for(const [x,w,style] of [[1.785,.081,F.brass],[1.857,.087,F.lacquer],
        [1.936,.093,F.gilded],[2.114,.269,F.lotusBand],[2.286,.067,F.brass]] as const){
        g.bevel(style===F.lotusBand?F.walnut:style,[s*x,y+H*.5,.132],w,H+.213,.267,.019);
        if(style===F.lotusBand)g.panel(style,[s*x,y+H*.5,.279],w,H+.155,0,white,.043);
      }
      column(g,[s*2.563,0,.091],5.913,.193);
      column(g,[5.795*s,0,.015],6.081,.196);
      spandrel(g,[s*2.563,5.618,.11],0,.811);
      for(let j=0;j<18;j++){
        const q=j/17;
        g.dome(gold,[s*1.935,y+H*q,.277],[.028,.028,.025],F.gilded,8,5);
      }
      g.bevel(F.lacquer,[s*4.146,.312,.013],2.968,.622,.29,.04);
      g.panel(F.lotusWood,[s*4.146,.322,.189],2.861,.498,0,white,.024);
      for(let j=0;j<3;j++){
        const x=s*(3.069+j*1.056);
        g.cube(F.brass,[x,2.938,.013],[.044,4.716,.042],gold);
      }
    }
    for(const sign of pair){
      const v=y+(sign>0?H:0)+.048*sign;
      g.bevel(F.gilded,[0,v,.165],4.186,.12,.338,.023);
      g.bevel(F.brass,[0,v+.064*sign,.156],4.648,.04,.391,.009,gilt);
    }
    tieBeam(g,[0,5.821,.097],11.998,.315,.442,0,F.phoenixBand);
  });
  for(const s of pair){
    scroll(g,silk,[s*4.146,3.093,depth-.199],facing,1.927,s);
    for(let j=0;j<5;j++)lamp(g,fire,s*(1.171+j*.299),y+.044,depth-.677,j===3?1.264:.837);
    porcelainVase(g,[s*2.462,y+.052,depth-.204],.782);
    // Weave the side panels around both corners of the screen.
    g.panel(F.lotusBand,[s*5.994,2.9,-back-.202],.257,5.74,s*Math.PI/2,white,.026);
  }
  const lamps=pair.flatMap(s=>[2.717,6.602,9.731].map((q,k)=>
    [s*q,h.floor+5.783,h.z-(k===0?7.184:9.747),k===0?.964:1.122] as [number,number,number,number]));
  hanging(studio,"ivory",lamps,24);
}

function furnishing(studio:Studio,h:Hall,material:T.Material,atm:PainterlyAtmosphereUniforms,labels:T.Material){
  const g=new Model(),murals=new Model();
  const fire:T.Vector3[]=[];
  const single=h.id==="yongyou_hall",tall=h.id==="wanfu_pavilion";
  const height=h.ceiling-h.floor,frame=h.back-.365;
  const back=tall?5.832:single?frame-.58:TEACHING_SCREEN;
  const sites=INNER.filter(v=>v.court===h.id);
  const W=h.altarWidth;
  const precinct=new T.Group();precinct.position.set(0,h.floor,h.z);precinct.name=h.name+" · offerings";
  studio.root.add(precinct);studio.limit(precinct,0,h.z,57);
  const books=bookCases(studio,precinct,labels);
  const top=single?4.439:tall?19.836:7.958;
  if(tall){
    highGallery(g);
    g.cube(F.walnut,[0,top*.5,-back-.284],[12.831,top+.299,.527]);
    drumCeiling(g,height-.478);
    for(const y of [10.15,16.773])hanging(studio,"red",
      pair.flatMap(s=>[-3.438,0,3.438].map(t=>[s*6.131,h.floor+y,h.z+t,.832] as [number,number,number,number])),43);
    for(const s of pair){
      column(g,[s*5.67,0,-back+.526],top+.719,.286);
      g.cube(F.brass,[s*5.569,top*.5,-back+.886],[.036,top-.03,.064],gilt);
      for(let i=0;i<18;i++){
        g.dome(gold,[s*5.571,.73+i*1.047,-back+.913],[.083,.083,.083],F.gilded,9,6);
      }
    }
  }else if(!single){
    returnAisle(studio,g,murals,h,fire,books);
    coffer(g,[0,6.682,4.671],21.195,7.35,1.426);
    coffer(g,[0,8.395,-3.511],16.711,8.872,1.655);
    g.cube(F.walnut,[0,7.41,.919],[19.463,1.846,.23]);
    tieBeam(g,[0,7.062,.774],16.224,.691,.277,0,F.blueDragon);
    g.cube(F.walnut,[0,7.538,-back-.084],[15.333,2.366,.26]);
  }else{
    coffer(g,[0,h.eaves-h.floor-.296,0],h.halfWidth*2,12.063,1.411);
  }
  for(const site of sites){
    const x=site.x,z=site.z,sz=single?3.279:tall?10.886:7.533;
    const eaveY=single&&site.icon==="longevity"?4.675:top;
    tapestry(g,[x,.145,-back],sz,eaveY-.166,tall?F.blue:F.red);
    const roofZ=tall?z-.23:z-.853;
    tieBeam(g,[x,eaveY+.197,roofZ],sz+.083,.32,.584,0,F.phoenixBand);
    for(const t of [0,.125,.32])g.bevel(F.brass,[x,eaveY+t,roofZ+.303],sz+.055,.04,.039,.008,gilt);
    for(const s of pair){
      g.bevel(F.lacquer,[x+s*(sz/2-.012),eaveY*.5,-back+.086],.17,eaveY,.191,.029);
      g.cube(F.gilded,[x+s*(sz/2-.047),eaveY*.5,-back+.194],[.032,eaveY-.01,.032]);
      g.cube(F.walnut,[x+s*(sz/2-.031),eaveY-.119,(-back+roofZ)/2],[.081,.232,back+roofZ]);
    }
    const count=single?3:7;
    for(let i=0;i<count;i++){
      const pos=(v:number):P=>[x+sz*((i+v)/count-.5),eaveY-.024-.178*Math.sin(Math.PI*v),roofZ+.281];
      g.line(gold,Array.from({length:13},(_,j)=>pos(j/12)),.009,F.brass,5);
      for(let j=1;j<10;j++)g.dome(gold,pos(j/10),[.021,.026,.022],F.gilded,6,4);
      const p=pos(.5);
      g.dome("#aa3a21",[p[0],p[1]-.05,p[2]],[.044,.065,.044],F.painted,8,5);
    }
    if(single){
      const s=site.size*.427;
      g.turned(F.brass,[x,.872,z],[[0,s+.019],[.055,s+.062],[.21,s],[.225,s+.074],
        [site.seat-.869,s+.062],[site.seat-.868,0]],gold,36);
    }
  }
  if(single){
    palaceBase(g,[0,0,-3.789],10.888,3.799,.929,11);
  }else if(tall){
    palaceBase(g,[0,0,-3.633],7.066,5.665,.193,8);
    // The two rows of chased petals share the standing figure's light field.
  }else{
    palaceBase(g,[0,0,-3.578],6.224,4.211,.486,7);
    palaceBase(g,[0,.476,-3.283],4.908,3.643,.963,7);
  }
  // Three flat woven mats, with individually knotted fringes.
  for(const i of [-1,0,1]){
    const x=i*matSpacing(h),z=h.altarFront+matRun;
    g.bevel(F.painted,[x,.009,z],1.321,.016,1.767,.005,lapis);
    g.patch(1,1,white,F.mat,(u,v)=>[x+1.308*(u-.5),matPile,z-1.751*(v-.5)]);
    for(const k of pair)for(let j=0;j<24;j++){
      g.cube(F.painted,[x+(j-11.5)*.052,.014,z+k*.923],[.034,.009,.102+.017*Math.cos(j*.49)],"#bf9965");
    }
  }
  const altarZ=h.altarFront-.501;
  palaceBase(g,[0,0,altarZ],2*W-.224,.908,.937,single?11:9);
  if(single){
    // A low row of water bowls at the back of the altar leaves the
    // centre and front clear for the visitor's flower composition.
    for(let j=-3;j<=3;j++){
      const c:P=[.329*j,.948,altarZ-.301];
      g.place(c,0,()=>{
        g.turned(F.brass,[0,0,0],[[0,0],[0,.073],[.011,.077],[.021,.061],[.039,.092],[.062,.106],
          [.093,.118],[.103,.121],[.111,.119],[.113,.105],[.087,.094]],gold,24);
        g.torus(F.gilded,[0,.097,0],.121,.005,gilt,false,24,5);
        g.torus(F.enamel,[0,.031,0],.084,.006,j%2?jade:blue,false,24,5);
        g.drum(F.glaze,[0,.091,0],.106,.002,"#518283",24);
      });
    }
  }
  for(let j=-7;j<=7;j++){
    const x=j*(W-1.324)/7;
    if(Math.abs(x)<(single?1.171:1.09))continue;
    lamp(g,fire,x,.947,altarZ+.121);
  }
  for(const side of pair){
    votives(g,fire,side*(W-.702),altarZ-.039,.937);
    scroll(g,murals,[side*(h.halfWidth-.421),2.569,1.751],-side*Math.PI/2,1.917,side);
    if(!single){
      const height=tall?5.399:3.796;
      scroll(g,murals,[side*(tall?W+.465:4.838),height,-back+(tall?-.033:.147)],0,tall?3.416:1.753,side);
      const first=tall?(side<0?8:10):(side<0?3:6);
      for(let j=0;j<2;j++)books.place(g,[side*(h.halfWidth-.531),0,-5.43+j*3.456],-side*Math.PI/2,tall?6:7,first+j);
    }else{
      books.place(g,[side*9.118,0,-5.837],0,6,side<0?0:1);
      scroll(g,murals,[side*6.836,2.736,-5.982],0,1.914,side);
    }
    const lampX=side*(single?1.724:3.871);
    for(let j=0;j<3;j++){
      lamp(g,fire,lampX,.957+j*.19,altarZ-.257,.901);
      if(j===0)g.drum(F.brass,[lampX,1.149,altarZ-.257],.023,.49);
    }
  }
  if(!single){
    brassBurner(g,[0,.951,altarZ],.843);
    for(const s of pair)porcelainVase(g,[s*.791,.949,altarZ-.081],1.264);
    studio.limit(incenseVeil(studio,atm,[[0,h.floor+1.799,h.z+altarZ,1.219]],0xffeba9),0,h.z,26);
  }
  books.install();
  const m=studio.mesh("Lacquer, khata and butter lamps",g,false,precinct);
  // Detailed carving should not disappear when walking across the threshold.
  m.receiveShadow=false;
  const hangingSilk=murals.geometry();
  const uv=hangingSilk.getAttribute("surface");
  const coords=new Float32Array(uv.count*2);
  for(let i=0;i<uv.count;i++){coords[i*2]=uv.getX(i);coords[i*2+1]=uv.getY(i)}
  hangingSilk.setAttribute("uv",new T.BufferAttribute(coords,2));
  hangingSilk.deleteAttribute("surface");
  const thangka=new T.Mesh(studio.track(hangingSilk),material);thangka.name="Woven hangings";
  precinct.add(thangka);
  const {flames,glow}=makeFlames(studio.track,fire);
  precinct.add(flames);
  studio.onMove((time,air)=>{glow.uniforms.time.value=time*air});
  const lightY=h.eaves-1.456;
  hanging(studio,"ivory",pair.flatMap(side=>[1,-1].map(k=>[side*(W+.328),lightY,h.z+k*3.416,1.277])),38);
}

export function treasures(studio:Studio,atm:PainterlyAtmosphereUniforms){
  const silk=studio.track(embeddedArt(paintings));
  silk.colorSpace=T.SRGBColorSpace;silk.flipY=false;silk.anisotropy=4;
  const material=studio.track(new T.MeshBasicMaterial({map:silk,vertexColors:true,color:0xcba781,side:T.DoubleSide}));
  studio.onMove(()=>material.color.setRGB(.55,.367,.233).multiplyScalar(1-studio.workshop.afterglow*.337));
  const labels=bookLabels(studio);
  for(const h of NORTH)furnishing(studio,h,material,atm,labels);
}
