import * as T from "three";
import {BYPASS_X,northPaths,NORTH_PAVING_HEIGHT as thickness,NORTH,NORTH_END,NORTH_WALL,WANFU_Z,SKY_LINKS,type Hall} from "../../world/northPlan";
import {type P,tau,mix} from "./carver";
import {Model,Studio,white,blue,jade,gold,rose,pair} from "./studio";
import {finish as F,type Finish} from "./patina";
import {crown,column,spandrel,tie,tieBeam} from "./canopy";
import {railing,screenDoors} from "./east";
import {hanging} from "./hanging";
import {lotusStone} from "./lotusStone";
import {stoneMouth} from "./stoneMouth";

type Plaque=(text:string,x:number,y:number,z:number,w:number,h:number,ry?:number,
  variant?:"imperialBlue"|"vermilion"|"jade")=>void;
const halfPI=Math.PI/2,gilt="#ffce73",blueGrey="#b3b7ae",wood="#5a3021",stone="#eeecdb";

// Carved marble, with a tapered lotus at each newel and an open lower
// register to let daylight through the balustrade.
function newel(g:Model,x:number,y:number,z:number,scale=1){
  g.place([x,y,z],0,()=>{
    g.bevel(F.marble,[0,.388,0],.235,.774,.235,.025);
    g.bevel(F.marble,[0,.097,0],.289,.194,.293,.031);
    lotusStone(g);
    for(const s of pair){
      if(g.simple)continue;
      g.place([0,.462,.119*s],s>0?0:Math.PI,()=>{
        g.panel(F.marble,[0,0,0],.123,.337,0,"#c0c2ba");
        for(const h of pair)g.cube(F.marble,[h*.062,0,.002],[.011,.347,.014]);
        g.patch(6,8,white,F.marble,(u,v)=>{
          const a=Math.sin(Math.PI*v),leaf=Math.sin(Math.PI*u);
          return [(u-.5)*(.012+.086*a),(v-.5)*.303,.003+leaf*a*.023,.781+leaf*.27];
        });
      });
    }
  },scale);
}
type Join="first"|"last"|"both"|"none";
export function balustrade(g:Model,at:P,turn:number,length:number,count:number,drop=0,scale=1,shared:Join="none"){
  g.place(at,turn,()=>{
    const delta=length/count;
    const first=shared==="first"||shared==="both"?1:0;
    const end=shared==="last"||shared==="both"?count-1:count;
    for(let j=first;j<=end;j++){
      const u=j/count;
      newel(g,(u-.5)*length,-u*drop,0,scale);
    }
    const slope=-Math.atan2(drop,length);
    const total=Math.hypot(length,drop);
    for(const y of [.211,.704]){
      g.cube(F.marble,[0,y*scale-drop/2,0],[total,.108*scale,.156],white,0,0,slope);
      if(y>.5)g.cube(F.marble,[0,.78*scale-drop/2,0],[total,.066*scale,.184],stone,0,0,slope);
    }
    g.cube(F.slate,[0,.091*scale-drop/2,0],[total,.148*scale,.193],blueGrey,0,0,slope);
    for(let j=0;j<count;j++){
      const x=(j+.5)*delta-.5*length,y=.456*scale-drop*(j+.5)/count;
      // Keep the ends plumb so the panels reach into the posts on
      // both the uphill and downhill sides of a sloping flight.
      const k=g.count,breadth=delta-.175*scale;
      g.cube(F.marble,[x,y,0],[breadth,.412*scale,.085],stone);
      g.place([x,y,0],0,()=>{
        for(const s of pair)g.panel(F.dragon,[0,0,.049*s],breadth,.366*scale,s===1?0:Math.PI,blueGrey);
      });
      if(drop)for(let i=k*3;i<g.positions.length;i+=3)g.positions[i+1]-=(g.positions[i]-x)*drop/length;
    }
  })
}

// The plinth is visible from both side paths and around the back. Recessed
// flowers sit in a darker course. A wider dragon stone locks each pair of bays.
function dado(g:Model,position:P,angle:number,width:number,rise:number){
  const height=rise-.414;
  if(height<.197||width<height)return;
  const n=2*Math.max(1,Math.round(width/(4.72*height)))+1,run=width/n;
  g.place(position,angle,()=>{
    g.cube(F.slate,[0,0,.011],[width,height,.034],"#adb1a9");
    for(const t of pair){
      g.cube(F.marble,[0,t*(height*.5-.012),.041],[width+.045,.047,.064],stone);
      g.cube(F.marble,[0,t*(height*.5-.063),.029],[width+.023,.022,.049],blueGrey);
    }
    const size=height-.167;
    for(let i=0;i<n;i++){
      const d=i-(n-1)/2,x=d*run,primary=d%2===0;
      const central=primary?size*1.15:size;
      g.panel(primary?F.dragon:F.lotus,[x,0,.031],central,size,0,primary?"#dfded3":"#d3d6ce",.017);
      for(const s of pair){
        const leg=(run-central)*.5-.126,wings=x+s*(central+leg+.059)*.5;
        g.cube(F.marble,[x+s*(central+.025)*.5,0,.052],[.021,size+.024,.043],stone);
        if(leg>.041){
          g.bevel(F.marble,[wings,0,.024],leg,size*.868,.047,.012,blueGrey);
          g.cube(F.slate,[wings,0,.053],[leg-.028,size*.747,.012],"#a9adb1");
          g.panel(primary?F.lotus:F.dragon,[wings,0,.063],leg-.038,size*.692,0,"#b7bfb7");
        }
      }
      const sep=x-run*.5;
      g.bevel(F.marble,[sep,0,.031],.097,height-.023,.114,.023,stone);
      g.cube(F.slate,[sep,0,.093],[.016,height-.162,.012],blueGrey);
    }
    g.bevel(F.marble,[width*.5,0,.032],.097,height-.023,.112,.023,stone);
  });
}

function terrace(g:Model,h:Hall){
  const w=h.halfWidth+.876,d=h.platform+h.back+.843,cz=h.platform-d*.5,y=h.floor;
  const sw=h.stairWidth,depth=h.stairs;
  g.cube(F.slate,[0,.5*y-.029,cz],[w*2-.19,y-.011,d-.19]);
  g.bevel(F.marble,[0,y-.093,cz],w*2,.177,d,.038);
  g.bevel(F.marble,[0,.109,cz],w*2+.037,.215,d+.084,.04,blueGrey);
  for(let i=1;i<=h.rises;i++){
    const run=depth/h.rises,rise=y*i/h.rises;
    const z=h.platform+depth-(i-.5)*run;
    g.bevel(F.marble,[0,rise-.071,z],sw*2+.152,.138,run+.022,.015);
    g.cube(F.slate,[0,(rise-.1)*.5,z],[sw*2+.136,rise-.077,run],blueGrey);
    g.cube(F.slate,[0,rise-.045,z+run*.5+.013],[sw*2+.11,.012,.015],stone);
  }
  for(const s of pair){
    g.place([s*(sw+.075),0,h.platform],0,()=>{
      const len=Math.hypot(y,depth);
      g.cube(F.marble,[0,.5*y+.013,depth/2],[.424,.213,len+.09],white,0,Math.atan2(y,depth));
      for(let i=0;i<h.rises;i++){
        const t=(i+.5)/h.rises;
        g.cube(F.slate,[0,.5*y*(1-t),depth*t],[.362,y*(1-t),depth/h.rises+.007],blueGrey);
      }
      balustrade(g,[0,y+.045,(depth-.104)/2],-halfPI,depth+.104,3,y,1.029);
    });
    const len=w-sw-.36;
    g.cube(F.marble,[s*(w+sw)*.5,y*.5,h.platform-.071],[w-sw-.17,y-.273,.124]);
    balustrade(g,[s*(sw+.075+len*.5),y,h.platform-.104],s===1?0:Math.PI,len,Math.round(len/1.55),0,1,"first");
    const turn=s>0?-halfPI:halfPI;
    // Stone spouts below the upper lip, never in the tread of the stair.
    for(let j=1;j<=3;j++){
      const x=s*(sw+.43+len*(j-.5)/3),z=h.platform;
      stoneMouth(g,[x,y-.175,z+.024],.811);
    }
    dado(g,[s*(w-.096),y*.5+.016,cz],-turn,d-.378,y);
    dado(g,[s*(w+sw+.187)*.5,y*.5+.016,h.platform-.003],0,w-sw-.574,y);
  }
  dado(g,[0,y*.5+.016,cz-d*.5+.096],Math.PI,2*w-.378,y);
  // A dark oiled perimeter surrounds the boards, with fine bronze inlay.
  const span=2*h.halfWidth-.156;
  g.cube(F.floorboards,[0,y-.021,(h.front-h.back)/2],[span,.049,h.front+h.back-.161]);
  for(const k of [0,1])g.cube(F.brass,[0,y+.005,h.front-.155-k*.106],[span-.647,.01,.023],gold);
  for(const sign of pair)g.cube(F.brass,[sign*(span*.5-.317),y+.005,(h.front-h.back)/2],[.023,.01,h.front+h.back-.44],gold);
}

export function drumBracket(g:Model,at:P,angle:number,length:number,high:number,visible=true){
  g.place(at,angle,()=>{
    tieBeam(g,[0,high-.992,0],length,.526,.518,0,F.beam,visible);
    tieBeam(g,[0,high-.283,.51],length+.036,.156,.263,0,F.lotusBand,false);
    const count=Math.max(2,Math.round(length/1.164));
    for(let j=0;j<count;j++)tie(g,[(j/count-.5)*length,high-.697,.087],0,.889,visible&&!(j%2));
  })
}

export function transom(g:Model,at:P,turn:number,w:number,h:number,inner=false){
  // A separate green sill, honeycomb screens, painted cloud lintels.
  g.place(at,turn,()=>{
    const sill=Math.min(1.048,h*.244);
    g.cube(F.jade,[0,sill/2,-.093],[w,sill,.161],"#76a987");
    for(let j=0;j<5;j++){
      g.panel(F.knot,[w*((j+.5)/5-.5),sill*.553,.005],w/5-.028,sill*.625,0,"#88c4a8",.008);
    }
    g.bevel(F.marble,[0,.096,0],w+.04,.19,.238,.017,stone);
    g.bevel(F.lacquer,[0,sill,.033],w+.02,.131,.197,.025);
    const high=h-sill-.063;
    screenDoors(g,[0,sill+.067,0],0,w-.09,high,Math.max(3,Math.round(w/Math.min(1.101,high*.309))));
    if(!inner){
      g.cube(F.brass,[0,sill+.077,.065],[w,.014,.027],gold);
      g.panel(F.lotusBand,[0,h-.138,.067],w,.208);
    }
  })
}

function walls(g:Model,h:Hall){
  const w=h.halfWidth,b=-h.back,z=h.front,y=h.floor,top=h.eaves-y;
  const frontH=top-1.319,span=z-b;
  g.place([0,y,0],0,()=>{
    g.cube(F.wall,[0,top*.5,b],[2*w+.287,top,.461]);
    g.cube(F.lacquer,[0,top-.73,b],[2*w+.573,.69,.772]);
    const posts=h.posts;
    for(const s of pair){
      g.cube(F.wall,[s*w,top*.5,(z+b)*.5],[.43,top,span]);
      // Front lattice walls admit a wide central passage.
      for(let j=1;j<posts.length;j++){
        const len=posts[j]-posts[j-1];
        const x=s*(posts[j]+posts[j-1])/2;
        g.cube(F.wall,[x,top*.5,z-.193],[len,top,.287]);
        transom(g,[x,.005,z+.029],0,len-.231,frontH);
        screenDoors(g,[x,.33,z-.359],Math.PI,len-.233,frontH-.322,4);
      }
      // Open lacquered centre leaves sit against the reveals.
      g.place([s*(posts[0]-.135),0,z-.086],-s*1.41,()=>{
        const dx=-s*.854;
        g.bevel(F.lacquer,[dx,frontH*.5,0],1.721,frontH,.127,.027);
        // The round knocker is palm-sized. Embossed rows of door nails
        // catch stray light on either side of the open lacquer leaf.
        for(const face of pair){
          const stop=frontH-.244,rz=face*.073;
          for(let j=-2;j<=2;j++){
            const x=dx+j*.323;
            g.cube(F.walnut,[x-.16,frontH/2,face*.064],[.012,frontH-.063,.014]);
            for(let i=0;i<9;i++){
              const y=.13+stop*i/8;
              if(Math.abs(y-1.508)<.34&&s*j<0)continue;
              g.dome(gold,[x,y,rz],[.052,.052,.054],F.brass,8,5);
            }
          }
          for(const y of [.148,frontH-.148]){
            g.bevel(F.brass,[dx,y,rz],1.715,.074,.027,.008,gold);
          }
          const hx=dx-s*.519;
          g.panel(F.knobs,[hx,1.548,.093*face],.463,.46,face>0?0:Math.PI,white,.058);
          g.torus(F.brass,[hx,1.422,.178*face],.139,.019,gold,true,21,7);
          g.dome(gold,[hx,1.545,.169*face],[.037,.041,.067],F.brass,12,7);
        }
      });
      for(let j=0;j<3;j++){
        const cz=b+span*(j+.5)/3;
        transom(g,[s*(w+.231),0,cz],s*halfPI,span/3-.26,frontH);
        transom(g,[s*(w-.231),0,cz],-s*halfPI,span/3-.29,frontH,true);
        if(j>0)column(g,[s*(w+.118),0,b+span*j/3],top-.655,.235,false);
      }
      drumBracket(g,[s*w,0,b+span/2],s*halfPI,span+.58,top,false);
      for(const [j,p] of posts.entries()){
        column(g,[s*p,0,z+.093],top-.753,j===0?.287:.253);
        if(j<2)spandrel(g,[s*p,frontH,z+.177],0,1.196,true);
        // Keep the rear posts clear of the half-depth of the solid wall.
        // The smaller column bases along this path used to show alone.
        column(g,[s*p,0,b-.238],top-.83,.237,true);
        if(j>0){
          const bay=p-posts[j-1];
          transom(g,[s*(p-bay/2),0,b-.263],Math.PI,bay-.31,frontH);
        }
      }
      for(const p of [-h.inner,h.inner-.77]){
        const height=h.id==="wanfu_pavilion"?h.ceiling-y-.481:top-.544;
        column(g,[s*posts[1],0,p],height,.298);
        spandrel(g,[s*posts[1],top-1.21,p],0,1.31);
      }
      for(const v of [b+.33,z-.641]){
        tieBeam(g,[s*(posts[0]+w)/2,top-1.023,v],w-posts[0],.53,.701,0,F.phoenixBand);
      }
    }
    transom(g,[0,0,b-.263],Math.PI,2*posts[0]-.31,frontH);
    drumBracket(g,[0,0,b-.185],Math.PI,2*w+.52,top,false);
    drumBracket(g,[0,0,z+.094],0,2*w+.797,top,true);
    tieBeam(g,[0,frontH+.131,z+.14],2*posts[0]+.25,.287,.67,0,F.blueDragon);
    // Upper shell above the lintel prevents a line of daylight in the eaves.
    for(const p of [z-.204,b])g.cube(F.walnut,[0,top-.495,p],[2*w,.984,.442]);
    if(h.id!=="wanfu_pavilion"){
      for(const p of [h.inner-.77,-h.inner])
        tieBeam(g,[0,top-.683,p],w*2,.811,.599,0,F.beam,true);
    }
  })
}

function clerestory(g:Model,at:P,s:number){
  g.place(at,0,()=>{
    g.cube(F.lacquer,[0,.32,0],[2.398,1.836,2.398]);
    for(let j=0;j<4;j++){
      g.place([0,0,0],j*halfPI,()=>{
        for(let i=-1;i<2;i++)g.panel(F.lattice,[i*.73,.68,1.207],.707,1.01);
        g.cube(F.gilded,[0,.25,1.228],[2.412,.052,.107]);
        g.cube(F.painted,[0,1.16,1.226],[2.46,.222,.155],blue);
        g.panel(F.lotusBand,[0,1.165,1.31],2.303,.228);
      });
    }
    g.bevel(F.gilded,[0,1.307,0],2.744,.168,2.744,.03,gold);
    g.bevel(F.jade,[0,1.493,0],2.233,.228,2.233,.046);
    g.turned(F.gilded,[0,1.52,0],[[0,.91],[.14,1.16],[.248,1.164],[.293,.93],
      [.417,.931],[.441,1.01],[.574,1.016],[.664,.778],[.782,.865],[.927,1.015],
      [1.23,1.03],[1.499,.897],[1.721,.697],[1.853,.338],[1.894,.367],[1.984,.43],
      [2.076,.368],[3.207,.116],[3.471,.068]],gold,20);
    for(let j=0;j<4;j++)g.place([0,0,0],j*halfPI,()=>{
      g.dome("#783416",[0,2.686,1.065],[.291,.327,.042],F.painted,11,7);
      g.torus(F.gilded,[0,2.686,1.092],.267,.05,gold,true,14,5);
      g.dome("#eba735",[0,2.686,1.116],[.208,.254,.071],F.gilded,10,6);
      g.dome("#318477",[0,2.71,1.19],[.114,.149,.033],F.jade,10,6);
    });
    for(let i=0;i<10;i++)g.torus(F.gilded,[0,3.581+i*.12,0],.414-.029*i,.044,gold,false,14,5);
    g.dome(gold,[0,4.923,0],[.173,.21,.173],F.gilded,12,8);
    g.turned(F.gilded,[0,5.09,0],[[0,.118],[.119,.103],[.319,.002]],gold,11);
  },s);
}

// A hollow collar rather than horizontal roofs across the interior of
// the great hall. The line of sight from the floor to the crown stays open.
export function apron(g:Model,y:number,w:number,d:number,rise:number,projection:number,shade:Finish){
  for(let i=0;i<4;i++){
    const width=(i&1)?d:w,depth=(i&1)?w:d;
    g.place([0,y,0],i*halfPI,()=>{
      const sample=(a:number,b:number,low=false):P=>[
        a*(width+projection*b),rise*(1-b)**1.63+.435*Math.abs(a)**4*b**2-(low?.246:0),depth+b*projection
      ];
      g.patch(32,9,white,shade,(u,v)=>{
        const [x,Y,z]=sample(2*u-1,1-v);
        return [x,Y,z,.914+.08*v,(x+width+.5)*.034,v*.421];
      });
      g.patch(32,4,wood,F.painted,(u,v)=>sample(2*u-1,1-v,true),false,true);
      g.patch(32,1,"#da9232",F.painted,(u,v)=>{
        const [x,Y,z]=sample(2*u-1,1);
        return [x,Y-.249+.25*v,z,.44+.56*v];
      });
      for(let j=0;j<2;j++){
        const ledge:P[]=Array.from({length:28},(_,n)=>{
          const [x,Y,z]=sample(n/13.5-1,1);
          return [x,Y-.051-.143*j,z+.021];
        });
        g.line(j?jade:gilt,ledge,.048,F.painted,5);
      }
      const rail:P[]=Array.from({length:12},(_,j)=>sample(1,j/11));
      g.line("#edab38",rail,.126,F.painted,7);
      g.line(gilt,rail.map(([x,Y,z])=>[x,Y+.115,z]),.051,F.gilded,6);
      g.dome(gilt,[width+projection,.617,depth+projection],[.124,.197,.124],F.gilded,9,6);
    });
  }
}

export function upperRoom(g:Model,at:P,w:number,d:number,h:number,bays:number,withCeiling:boolean,fine=true){
  g.place(at,0,()=>{
    for(let j=0;j<4;j++){
      const span=(j&1)?d:w,z=(j&1)?w:d;
      const n=(j&1)?Math.min(bays,4):bays,bay=span*2/n;
      g.place([0,0,0],halfPI*j,()=>{
        g.cube(F.lacquer,[0,h/2,z],[2*span+.213,h,.311]);
        for(let i=0;i<n;i++){
          const x=-span+i*bay;
          column(g,[x,.13,z+.774],h-.625,.201,false);
          screenDoors(g,[x+bay/2,.655,z+.202],0,bay-.23,h-1.741,4);
          g.panel(F.carving,[x+bay/2,h*.48,z-.174],bay-.145,h*.754,Math.PI);
          g.cube(F.lacquer,[x,h*.5,z-.133],[.221,h,.231]);
          for(const v of [.391,h-.861])g.cube(F.brass,[x+bay/2,v,z-.187],[bay-.021,.061,.133],gold);
        }
        tieBeam(g,[0,h-.91,z+.724],span*2+1.88,.627,.689,0,F.beam);
        // Leave room for the relief on the inside of the back gallery.
        tieBeam(g,[0,.03,z+(j===2?.496:0)],2*span+2.03,.563,j===2?1.525:2.517,0,F.blueDragon);
        for(let i=0;i<2*n;i++)tie(g,[(i-n)*bay*.5,h-.562,z+.813],0,.713,false);
        if(fine||j===0)railing(g,[0,.427,z+1.027],0,span*2+1.942,Math.round(span*1.77),1.41);
        else{
          for(const v of [.511,1.472])g.cube(F.lacquer,[0,v,z+.981],[span*2+1.933,.185,.227]);
          for(let i=0;i<2*n;i++)g.cube(F.lacquer,[(i-n)*bay*.5,1,z+.981],[.097,1.26,.106]);
        }
      });
    }
    if(withCeiling)g.cube(F.walnut,[0,.068,0],[2*w,.28,2*d]);
  });
}

// The return below each flaring eave is a hollow, four-sided cornice.
// Its bottom enters the timber wall, its top enters the next storey.
// A single slab here would hide the face of the standing Maitreya.
function cornice(g:Model,y:number,outerX:number,outerZ:number,innerX:number,innerZ:number,height:number){
  for(let turn=0;turn<4;turn++){
    const a=turn%2?outerZ:outerX,b=turn%2?outerX:outerZ;
    const c=turn%2?innerZ:innerX,d=turn%2?innerX:innerZ;
    g.place([0,y,0],turn*halfPI,()=>{
      const band=(lo:number,hi:number,start:number,end:number,color:string,kind:Finish)=>{
        const n=kind===F.lotusBand?Math.max(3,Math.round(a*.65)):1;
        for(let i=0;i<n;i++)g.patch(1,1,color,kind,(u,v)=>{
          const t=mix(start,end,v);
          return [(2*(i+u)/n-1)*mix(a,c,t),mix(lo,hi,v),mix(b,d,t),.669+.123*v,u,v];
        });
      };
      band(-.172,.104,0,0,wood,F.painted);
      band(.104,.146,0,.062,gilt,F.gilded);
      band(.146,.429,.062,.105,white,F.lotusBand);
      band(.429,.457,.105,.15,jade,F.painted);
      band(.457,.487,.15,.193,gilt,F.gilded);
      band(.487,.631,.193,1,wood,F.painted);
      if(height>.631)band(.631,height,1,1,wood,F.walnut);
    });
  }
}

function roofs(g:Model,h:Hall){
  const w=h.halfWidth,b=-h.back,z=h.front,cy=h.eaves,cz=(z+b)/2;
  if(h.id==="yongyou_hall"){
    crown(g,[0,cy,cz],2*w+4.07,z-b+4.097,4.19,
      {exposed:true,ridge:w-3.051,flare:.792,gable:5/11,guards:true,scale:1.287});
    return;
  }
  if(h.id==="falun_hall"){
    // Intersecting wings produce the cruciform outline and central skylight.
    for(const s of pair){
      g.cube(F.wall,[s*13.94,cy*.5,0],[4.939,cy,9.15]);
      for(const side of pair){
        g.place([s*13.921,0,side*4.66],side>0?0:Math.PI,()=>{
          transom(g,[0,h.floor,.009],0,4.486,cy-h.floor-1.46);
          drumBracket(g,[0,0,.043],0,5.023,cy,false);
          column(g,[-s*side*2.307,h.floor,0],cy-h.floor-.672,.26,false);
          column(g,[s*side*2.307,h.floor,0],cy-h.floor-.672,.26,false);
        });
      }
      drumBracket(g,[s*16.365,0,0],s*halfPI,9.37,cy,false);
      for(let i=-1;i<2;i++)screenDoors(g,[s*16.429,h.floor+.926,i*2.91],s*halfPI,2.612,cy-h.floor-2.366,3);
    }
    crown(g,[0,cy,0],36.06,13.19,3.392,{ridge:13.5,gable:4/11,openSoffit:true,scale:1.214,flare:.72,guards:true});
    crown(g,[0,cy+.064,cz],26.691,z-b+4.184,4.243,{exposed:true,ridge:6.127,openSoffit:true,gable:4/11,flare:.875,guards:true});
    // A separate lantern barrel over each arm, and the central great stupa.
    clerestory(g,[0,cy+3.768,0],1.029);
    for(const s of pair){
      clerestory(g,[s*11.68,cy+2.217,0],.816);
      clerestory(g,[0,cy+1.243,s*7.114],.771);
    }
    return;
  }
  cornice(g,cy,10.697,8.392,9.527,7.243,1.953);
  cornice(g,cy+6.903,9.529,7.258,8.911,6.531,1.901);
  cornice(g,cy+14.391,8.901,6.534,8.774,6.448,1.027);
  apron(g,cy,9.357,7.247,2.258,3.739,F.clay);
  upperRoom(g,[0,cy+1.873,0],9.546,7.264,5.018,5,false);
  apron(g,cy+6.921,8.7,6.454,2.224,3.468,F.clay);
  upperRoom(g,[0,cy+8.735,0],8.927,6.547,5.744,5,false);
  crown(g,[0,cy+14.616,0],23.114,18.921,3.638,{ridge:5.312,gable:4/11,scale:1.214,guards:true,flare:.786,openSoffit:true});
  clerestory(g,[0,cy+17.896,0],.354);
}

function wing(g:Model,big:boolean){
  const wing=SKY_LINKS[big?0:1];
  const {w,d,eaves:y}=wing;
  g.bevel(F.slate,[0,.228,0],2*w+.371,.425,2*d+.246,.059);
  g.bevel(F.marble,[0,.427,0],2*w+.52,.209,2*d+.461,.034);
  g.cube(F.wall,[0,y*.5,0],[2*w-.177,y,2*d-.231]);
  for(let j=0;j<4;j++){
    const span=(j&1)?d:w,side=(j&1)?w:d;
    g.place([0,0,0],j*halfPI,()=>{
      for(let k=0;k<3;k++){
        const x=span*((k+.5)/1.5-1);
        column(g,[x-span/3,.516,side],y-1.13,.24,false);
        screenDoors(g,[x,j===0&&k===1?.511:1.118,side+.078],0,2*span/3-.322,
          j===0&&k===1?y-1.817:y-2.44,4,j===0&&k===1);
      }
      drumBracket(g,[0,0,side+.057],0,2*span+.53,y,j===0);
    });
  }
  cornice(g,y,w-.108,d-.108,w-.748,d-.883,1.786);
  apron(g,y,w-.877,d-.958,2.214,2.608,big?F.clay:F.greenTile);
  const high=big?4.89:3.82;
  upperRoom(g,[0,y+1.701,0],w-.747,d-.865,high,3,true,false);
  crown(g,[0,y+1.701+high,0],2*w+3.346,2*d+3.005,big?3.842:3.168,
    {ridge:big?0:2.061,flare:.622,scale:.981,guards:big,glaze:big?F.clay:F.greenTile});
  if(big)clerestory(g,[0,y+high+5.18,0],.35);
}

function airWalk(g:Model){
  const span=11.412,y=8.814;
  g.bevel(F.walnut,[0,y,0],span,.654,3.615,.056);
  for(const x of [-2.067,2.244]){
    tieBeam(g,[x,y-.472,0],4.24,.431,.418,halfPI,F.beam);
    for(const side of pair){
      column(g,[x,0,side*1.621],y-.66,.244);
      spandrel(g,[x,y-.865,side*1.621],0,1.057);
    }
  }
  for(const s of pair){
    tieBeam(g,[0,y-.231,s*1.673],span,.544,.501,0,F.blueDragon);
    railing(g,[0,y+.274,s*1.617],0,span,10,1.423);
    for(let j=-2;j<=2;j++)column(g,[j*2.47,y+.26,s*1.561],3.89,.159,false);
    drumBracket(g,[0,y,s*1.547],s>0?0:Math.PI,span,4.679,false);
  }
  crown(g,[0,y+4.77,0],span+.311,5.31,1.327,{ridge:span*.5-.098,scale:.777,flare:.226,simple:true});
}

function passage(g:Model){
  for(const s of pair){
    const x=s*2.553;
    for(const t of pair){
      column(g,[x,0,t*1.19],4.376,.221);
      spandrel(g,[x,3.931,t*1.193],0,.812);
    }
    tieBeam(g,[x,4.118,0],2.97,.382,.375,halfPI,F.beam);
    g.cube(F.lacquer,[s*2.551,1.994,0],[.26,3.985,2.26]);
    // Close both ends of the masonry behind the door, including the
    // narrower return into the long centre panel.
    g.bevel(F.lacquer,[s*2.731,1.942,0],.266,3.886,1.074,.018);
    g.bevel(F.slate,[s*2.753,.278,0],.374,.567,1.142,.022);
    g.bevel(F.marble,[s*2.753,.566,0],.391,.069,1.173,.014,blueGrey);
    g.place([s*2.419,0,0],-s*halfPI,()=>{
      for(let i=-2;i<=2;i++)for(let j=0;j<7;j++){
        if(i===0&&j===2)continue;
        g.dome(gold,[i*.372,.558+.481*j,.014],[.061,.061,.054],F.brass,9,6);
      }
      for(const y of [.338,3.727])g.bevel(F.brass,[0,y,.004],1.972,.057,.029,.009);
      g.panel(F.knobs,[0,1.577,.025],.566,.57,0,white,.085);
      g.torus(F.brass,[0,1.439,.122],.155,.024,gold,true,24);
      g.dome(gold,[0,1.583,.111],[.054,.048,.061],F.brass,9,6);
    });
    g.bevel(F.slate,[s*2.522,.12,0],.638,.24,3.039,.03);
    drumBracket(g,[0,0,s*1.194],s>0?0:Math.PI,6.751,4.958);
  }
  crown(g,[0,4.96,0],8.161,4.723,1.811,{scale:.908,ridge:2.342,flare:.415,guards:true});
}

function northernMargin(g:Model,len:number){
  g.cube(F.wall,[0,1.766,0],[len,3.531,.618]);
  g.cube(F.slate,[0,.311,0],[len,.621,.741]);
  g.cube(F.marble,[0,.632,0],[len,.069,.771],blueGrey);
  for(const s of pair){
    g.cube(F.painted,[0,3.453,s*.211],[len,.147,.416],jade);
    g.cube(F.brass,[0,3.402,s*.41],[len,.027,.041],gold);
    g.patch(1,4,white,F.clay,(u,v)=>[(u-.5)*len,3.509+v*.534,s*(.683-.683*v),.93+v*.06,u*len*.034,v*.128]);
  }
  g.cube(F.painted,[0,4.051,0],[len,.101,.158],gilt);
  for(let i=0;i<len-.4;i+=7.177){
    g.cube(F.lacquer,[i-len/2,1.979,0],[.646,2.976,.774]);
    g.cube(F.marble,[i-len/2,.38,0],[.739,.761,.815]);
  }
}

function paintedPath(studio:Studio,g:Model,x:number,z:number,w:number,d:number){
  studio.floor.paving(x,z,w,d,thickness);
  g.cube(F.avenue,[x,thickness*.5,z],[w,thickness,d]);
  for(const s of pair){
    g.cube(F.marble,[x+s*(w*.5+.097),.035,z],[.199,.073,d],blueGrey);
    g.cube(F.slate,[x+s*(w*.5+.236),.023,z],[.089,.055,d],blueGrey);
  }
}

export async function northernPrecinct(studio:Studio,plaque:Plaque,step:import("../../ui/arrival").ConstructionStep){
  const port=studio.shape("Passage of the pines",passage);
  const wall=studio.shape("Northern boundary",g=>northernMargin(g,2*NORTH_WALL+.714));
  const high=studio.shape("Imperial cloister",g=>northernMargin(g,(-55.46-NORTH_END)/3+.029));
  studio.landmark(studio.copy("Northern perimeter wall",wall,[0,0,NORTH_END]),0,NORTH_END,104);
  for(const side of pair){
    const x=side*BYPASS_X;
    const gate=studio.landmark(studio.copy("Gate of the northern courts",port,[x,0,-50.8]),x,-50.8,75);
    studio.outline(gate,x,-50.8,22,passage);
    studio.floor.mark(x,-50.8,6.9,2.866,2.571,.597,.884);
    for(let j=0;j<3;j++){
      const z=-55.46+(j+.5)*(NORTH_END+55.46)/3;
      studio.landmark(studio.copy("Side wall",high,[side*NORTH_WALL,0,z],-halfPI*side),side*NORTH_WALL,z,89);
    }
    for(const [idx,p] of SKY_LINKS.entries()){
      const key=idx===0?"Balcony tower":"Side chambers";
      const block=studio.shape(key,g=>wing(g,idx===0));
      const chamber=studio.landmark(studio.copy(key,block,[side*p.x,0,p.z]),side*p.x,p.z,89);
      studio.outline(chamber,side*p.x,p.z,32,g=>wing(g,idx===0));
      if(idx===0){
        const name=side>0?"永康閣":"延綏閣";
        studio.signs.register(chamber,name);
        plaque(name,side*p.x,p.eaves-1.11,p.z+p.d+.852,2.788,.983);
      }
      studio.floor.mark(side*p.x,p.z,2*p.w+.366,2*p.d+.551,3.74,.833,1);
      hanging(studio,"red",pair.map(s=>[side*p.x+s*p.w*.495,p.eaves-1.291,p.z+p.d+.647,.904]));
    }
    await step();
    const bridge=studio.shape("Suspended galleries",airWalk);
    const gallery=studio.landmark(studio.copy("Suspended galleries",bridge,[15.687*side,0,WANFU_Z],side<0?Math.PI:0),15.68*side,WANFU_Z,78);
    studio.shadows.add(gallery,bridge);
    studio.floor.mark(15.687*side,WANFU_Z,10.756,4.168,3.351,.395,.723);
  }
  hanging(studio,"red",pair.flatMap(s=>pair.map(t=>[s*BYPASS_X+t*1.935,3.993,-49.23,.898])));
  const paths=new Model();
  for(const {x,z,w,d} of northPaths)paintedPath(studio,paths,x,z,w,d);
  for(const [i,h] of NORTH.entries()){
    await step();
    const w=h.halfWidth;
    const court=new T.Group();court.name=h.name;court.position.z=h.z;
    studio.root.add(court);studio.landmark(court,0,h.z,109);
    const base=new Model();terrace(base,h);walls(base,h);
    const house=studio.mesh(h.id+" / five bays",base,true,court);
    studio.treads.collect(house,0,h.z+h.platform+h.stairs*.5,2*h.stairWidth+1.141,h.stairs+1.674,h.floor+.02,
      (x,z)=>Math.abs(x)<=4.027&&z>=h.z+h.platform+h.stairs?thickness:0);
    studio.outline(house,0,h.z,34,g=>{terrace(g,h);walls(g,h)});
    await step();
    const cap=new Model();roofs(cap,h);
    const crown=studio.mesh(h.id+" / glazed crown",cap,true,court);
    studio.outline(crown,0,h.z,43,g=>roofs(g,h));
    studio.floor.mark(0,h.z,2*w+2.13,h.platform+h.back+1.18,3.793,.741,1)
      .mark(0,h.z+h.platform+h.stairs*.415,2*h.stairWidth+.961,h.stairs+.918,1.897,.536,.875);
    studio.signs.register(court,h.name);
    if(h.id==="falun_hall")studio.signs.register(court,"五百羅漢山");
    plaque(h.name,0,h.eaves-1.107,h.z+h.front+.745,3.743,1.277);
    if(h.id==="wanfu_pavilion"){
      studio.signs.register(court,"淨域慧因","圓觀並應");
      // Two upper galleries step back independently from the front bay.
      plaque("淨域慧因",0,h.eaves+5.372,h.z+8.581,3.684,1.13);
      plaque("圓觀並應",0,h.eaves+12.877,h.z+7.884,3.427,1.105);
    }
    const gap=(h.posts[0]+h.posts[1])/2;
    hanging(studio,"red",pair.flatMap(s=>[gap,(h.posts[1]+w)/2].map(dx=>[s*dx,h.eaves-1.166,h.z+h.front+.702,1.117])));
    hanging(studio,"ivory",pair.map(s=>[s*(h.posts[0]-.559),h.eaves-1.526,h.z+h.front+.462,1.03]));
    if(i===2)hanging(studio,"bell",pair.flatMap(s=>pair.map(t=>[s*12.78,7.267,h.z+t*10.845,1.327])));
  }
  studio.mesh("Between the courts",paths,false);
}
