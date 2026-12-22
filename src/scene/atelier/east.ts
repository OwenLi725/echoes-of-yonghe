import {ARCHITECTURAL_PLAQUES} from "../../types/sanctuary";
import * as T from "three";
import {Studio,Model,gold,white,jade,blue,pair} from "./studio";
import {finish as F,type Finish} from "./patina";
import {tie,tieBeam,crown,column,spandrel} from "./canopy";
import {hanging} from "./hanging";
import {instrument} from "./armillary";
import {sachet,tablet,pouchPanel,platePanel} from "./ornament";
import {wardrobe,JEWEL,GOLD} from "./wardrobe";
import {jewelTone,sequence,around} from "./bracelet";
import {getKeepsakeById} from "../../rituals/keepsakeCatalog";
import {porcelainVase} from "./tea";
import {tau,type P} from "./carver";

const cinnabar="#b83523",oxblood="#7c1b13",peach="#ffe3ac",scarlet="#db301c";
const pigment=["#d75437","#59a486","#d39037","#285381","#963a64"];
const lightWood="#fff5cd";
const brackets=[[1.953,.639],[3.491,.688]] as const;
export function railing(g:Model,at:P,yaw:number,width:number,count:number,tall=1){
  g.place(at,yaw,()=>{
    const space=width/count;
    for(const y of [.067,.211,.68,.778]){
      g.bevel(F.lacquer,[0,y*tall,0],width+.04,.091*tall,.124,.012);
    }
    g.bevel(F.brass,[0,.811*tall,0],width+.072,.036,.128,.01,gold);
    for(let i=0;i<=count;i++){
      const x=-width*.5+space*i;
      g.cube(F.lacquer,[x,.48*tall,0],[.142,.965*tall,.152]);
      g.bevel(F.brass,[x,.876*tall,0],.176,.058,.181,.009,gold);
      g.dome("#fcc354",[x,.984*tall,0],[.078,.083,.079],F.gilded,8,5);
      if(i===count)continue;
      for(const s of pair){
        g.cube(F.painted,[x+space*(.5+.33*s),.445*tall,0],[.057,.481*tall,.072],oxblood);
        g.cube(F.painted,[x+space*(.5+.136*s),.445*tall,0],[.053,.461*tall,.075],cinnabar,0,0,.641*s);
        g.cube(F.painted,[x+space*(.5+.136*s),.445*tall,0],[.053,.461*tall,.075],cinnabar,0,0,-.641*s);
      }
      g.cube(F.brass,[x+space*.5,.444*tall,0],[.146,.146,.081],gold,0,0,Math.PI/4);
      g.cube(F.painted,[x+space*.5,.444*tall,.047],[.117,.117,.033],jade,0,0,Math.PI/4);
    }
  });
}

export function screenDoors(g:Model,at:P,yaw:number,width:number,h:number,count:number,knocker=false){
  g.place(at,yaw,()=>{
    const step=width/count;
    g.cube(F.walnut,[0,h/2,-.069],[width+.106,h+.052,.127]);
    for(let i=0;i<count;i++){
      const x=step*(i+.5-.5*count);
      g.panel(F.lattice,[x,h/2,0],step,h);
      g.cube(F.lacquer,[x+.493*step,h/2,0],[.032,h,.085]);
      if(knocker&&(i===count/2-1||i===count/2)){
        const pos=x+(Math.sign(-x)||1)*step*.295,Y=h*.454;
        g.panel(F.knobs,[pos,Y,.033],.276,.283,0,white,.057);
        g.torus(F.brass,[pos,Y-.044,.091],.073,.009,gold,true,14,5);
      }
    }
    for(const y of [0,h]){
      g.bevel(F.lacquer,[0,y+.014,.024],width+.107,.103,.177,.016);
      g.cube(F.brass,[0,y+.053,.119],[width+.07,.017,.022]);
    }
  });
}

function facade(g:Model){
  g.bevel(F.slate,[0,.109,0],8.981,.205,6.7,.049);
  g.bevel(F.marble,[0,.269,0],8.83,.149,6.674,.039);
  g.bevel(F.marble,[0,.143,3.42],5.661,.283,.573,.038);
  g.bevel(F.slate,[0,.068,3.725],5.936,.135,.526,.021);
  g.cube(F.walnut,[0,.361,0],[8.734,.039,6.47],lightWood);
  g.cube(F.wall,[0,2.067,-2.89],[8.465,3.967,.368]);
  for(const s of pair){
    g.cube(F.wall,[s*4.082,2.049,-.069],[.361,3.861,5.862]);
    for(let j=0;j<2;j++){
      screenDoors(g,[4.271*s,.919,1.238*(2*j-1)],s*Math.PI/2,2.302,2.317,3);
    }
    // Seat the front lanterns on gilded outriggers at the eaves. The
    // old low cords crossed the keeper's eyeline from the west approach.
    for(const [offset] of brackets){
      const x=s*offset;
      g.bevel(F.lacquer,[x,4.331,3.396],.146,.146,.724,.015);
      g.bevel(F.gilded,[x,4.331,3.739],.157,.159,.059,.009,gold);
      g.drum(F.gilded,[x,4.241,3.614],.054,.061,gold,10);
      if(!g.simple){
        g.dome("#f2c573",[x,4.331,3.772],[.044,.044,.024],F.brass,8,4);
        g.shaft(F.painted,[x,4.306,3.647],[x,4.063,3.133],.047,jade,7);
      }
    }
    for(const dx of [4.092,2.339]){
      column(g,[s*dx,.341,2.921],3.443,.207);
      spandrel(g,[s*dx,3.476,2.921],s>0?Math.PI:0,.807,dx<3);
    }
    for(const z of [.9,-1.1,-2.9])column(g,[s*4.086,.346,z],3.438,.196);
    screenDoors(g,[3.218*s,.459,2.819],0,1.625,2.984,2,true);
    tieBeam(g,[0,3.705,2.962*s],8.657,.487,.452,s>0?0:Math.PI);
    tieBeam(g,[4.067*s,3.705,0],5.84,.438,.443,s*Math.PI/2,F.lotusBand);
    for(let i=-5;i<=5;i++)tie(g,[i*.805,3.923,s*3.043],s>0?0:Math.PI,.789,false);
    for(let i=-3;i<=3;i++)tie(g,[4.181*s,3.923,.935*i],s*Math.PI/2,.789,false);
    tieBeam(g,[0,4.482,3.286*s],9.201,.241,.31,s<0?Math.PI:0,F.phoenixBand);
    tieBeam(g,[4.409*s,4.482,0],6.553,.241,.31,s*Math.PI/2,F.phoenixBand);
    // Return wall and clerestory behind the overhanging balcony.
    column(g,[2.764*s,.367,-2.653],3.47,.231);
    screenDoors(g,[2.717*s,.523,-2.679],0,2.253,2.69,3);
    g.cube(F.lacquer,[1.988*s,1.95,-.35],[.17,3.467,.169]);
  }
  g.cube(F.painted,[0,4.38,0],[8.561,.209,6.267],"#412720");
  for(let i=-4;i<=4;i++)g.cube(F.walnut,[i*.926,4.163,0],[.163,.252,6.276]);
  crown(g,[0,4.744,0],10.44,8.01,1.338,{ridge:2.197,flare:.443,guards:true});
  // The upper floor has recessed windows behind a projecting gallery.
  g.cube(F.wall,[0,6.873,0],[6.46,2.766,4.413]);
  g.bevel(F.lacquer,[0,5.733,0],7.431,.22,5.591,.054);
  for(const s of pair){
    const yaw=s>0?0:Math.PI;
    g.cube(F.gilded,[0,5.724,2.795*s],[7.462,.038,.046]);
    railing(g,[0,5.84,2.687*s],yaw,6.978,8,.809);
    railing(g,[s*3.465,5.84,0],s*Math.PI/2,5.366,6,.809);
    for(let i=-1;i<=1;i++){
      screenDoors(g,[i*2.044,5.88,s*2.231],yaw,1.87,1.941,3);
    }
    screenDoors(g,[3.254*s,5.906,0],s*Math.PI/2,3.994,1.893,6);
    for(const x of [-3.218,-1.023,1.023,3.218])column(g,[x,5.78,s*2.432],2.201,.161,false);
    for(const z of [-.803,.803])column(g,[s*3.276,5.78,z],2.201,.158,false);
    tieBeam(g,[0,8.016,s*2.432],7.12,.344,.426,yaw,F.lotusBand);
    tieBeam(g,[3.274*s,8.016,0],4.845,.344,.426,s*Math.PI/2);
    for(let i=-4;i<=4;i++)tie(g,[i*.796,8.169,2.571*s],yaw,.681,false);
    for(let i=-2;i<=2;i++)tie(g,[s*3.426,8.169,i*.874],s*Math.PI/2,.677,false);
  }
  crown(g,[0,8.784,0],8.78,6.849,1.906,{ridge:1.846,flare:.524,guards:true});
  // A ring of five inlaid lotus bosses above the open counter.
  for(let i=-2;i<=2;i++){
    const x=i*.818;
    g.cube(F.brass,[x,3.128,2.879],[.611,.611,.167],gold,0,0,.785);
    g.panel(F.lotus,[x,3.128,2.991],.508,.507,0,"#ffca7a",.038);
    g.line("#a42b1d",[[x,3.416,2.844],[x,3.729,2.844]],.024,F.painted,6);
    g.drum(F.painted,[x,2.738,2.865],.046,.208,pigment[i+2],9);
    g.torus(F.gilded,[x,2.644,2.866],.056,.012,gold,false,8);
  }
}

export function knotBag(g:Model,at:P,i:number){
  const color=pigment[i%5];
  g.place(at,0,()=>{
    g.loft(color,[[0,.02,.02],[.028,.119,.05],[.073,.144,.062],[.171,.127,.071],[.225,.071,.04],
      [.25,.055,.03],[.285,.078,.035],[.296,.069,.04]],F.painted,14,.039);
    g.line(gold,[[-.046,.242,.02],[0,.324,.028],[.052,.244,.02]],.009,F.gilded,5,3);
    g.torus(F.brass,[0,.124,.067],.067,.011,gold,true,13,5);
    g.cube(F.gilded,[0,.122,.068],[.053,.053,.014],gold,0,0,.785);
    g.cube(F.brass,[0,.241,.032],[.128,.021,.016],gold);
  });
}
function bracelets(g:Model,at:P,i:number){
  const color=pigment[i%5];
  g.place(at,0,()=>{
    g.bevel(F.walnut,[0,.061,0],.447,.122,.294,.025,lightWood);
    g.bevel(F.brass,[0,.127,0],.441,.026,.291,.01,gold);
    g.torus(F.painted,[0,.321,0],.172,.019,"#ad6945",true,22,5);
    for(let j=0;j<18;j++){
      const a=tau*j/18;
      g.dome(j%6===0?gold:color,[Math.sin(a)*.174,.32+.174*Math.cos(a),.011],
        [.031,.032,.031],j%6===0?F.gilded:F.enamel,7,5);
    }
    g.drum(F.gilded,[0,.37,0],.015,.129);
    g.dome(color,[0,.29,0],[.035,.048,.033],F.painted,8,5);
  })
}

// The five objects are present at the same positions in the courtyard
// and in the picking pass. Restrict the latter to the public side of the
// rail, so that a visitor behind the pavilion cannot touch its stock.
const tray=["br-water","br-fire","hd-cats","tl-wisdom","pc-love"].map(id=>getKeepsakeById(id)!);
// A break between the two bracelet trees leaves Shen's face and hands
// visible, even with a low camera on the other side of the counter.
const peg=[-1.846,-.397,.34,1.075,1.841];
const height=(j:number)=>j<2?1.473:1.621;
export const placeOnTray=(j:number):P=>[34+peg[j],height(j),-16.372];

export function onTray(ray:T.Ray){
  if(ray.direction.z>=-.44||ray.origin.z< -16.20)return;
  const d=(-16.372-ray.origin.z)/ray.direction.z;
  if(d<=.2||d>24)return;
  const x=ray.origin.x+d*ray.direction.x-34;
  const j=peg.findIndex(dx=>Math.abs(x-dx)<.342);
  if(j<0)return;
  const y=ray.origin.y+d*ray.direction.y;
  if(Math.abs(y-height(j))>(j<2?.24:.372))return;
  return tray[j];
}

function displayObjects(studio:Studio){
  const g=new Model(false,true);
  for(const [j,piece] of tray.entries()){
    g.place(placeOnTray(j),0,()=>{
      if(piece.slot==="bracelet"){
        const {tone,thread}=jewelTone(piece.primaryHex);
        const at=(i:number):P=>[Math.sin(tau*i/around),-Math.cos(tau*i/around),0];
        g.line(thread,Array.from({length:around+1},(_,i)=>at(i)),.06,0,6);
        for(let k=1;k<around;k++){
          const dye=sequence(tone,k);
          g.dome(dye.tint,at(k),[.169,.169,.169],JEWEL,10,6);
          if(dye.rim)g.dome(gold,at(k+.5),[.077,.086,.088],GOLD,7,6);
        }
        g.dome(gold,at(0),[.227,.223,.099],GOLD,12,8);
        g.dome(jade,[0,-1,.073],[.131,.135,.062],JEWEL,9,6);
      }else if(piece.slot==="pouch")sachet(g,pouchPanel(piece.primaryHex));
      else tablet(g,platePanel(piece.primaryHex));
    },j<2?.177:.212);
  }
  const material=studio.track(wardrobe({value:new T.Vector4()},{value:[new T.Vector4(),new T.Vector4()]}));
  studio.limit(studio.mesh("Five keepsakes",g,false,studio.root,material),34,-16.372,23);
}

function counter(g:Model){
  g.bevel(F.walnut,[0,.752,2.897],4.222,.705,.778,.036,lightWood);
  g.bevel(F.lacquer,[0,1.097,2.925],4.39,.116,.908,.019);
  g.bevel(F.brass,[0,1.124,2.93],4.408,.029,.917,.008,gold);
  g.bevel(F.walnut,[0,.409,2.881],4.341,.119,.864,.017);
  for(let i=-2;i<=2;i++){
    const xx=i*.82;
    g.panel(F.lotusWood,[xx,.752,3.29],.777,.465);
    for(const h of [.509,1.013])g.cube(F.brass,[xx,h,3.299],[.789,.032,.031],gold);
    const stand=peg[i+2];
    g.place([stand,1.161,2.989],0,()=>g.panel(F.knot,[0,0,0],.632,.531,0,white,.008),1,-Math.PI/2);
    if(g.simple){
      if(i<0)g.place([stand,1.179,3.142],0,()=>bracelets(g,[0,0,0],i+2),.725);
      else knotBag(g,[stand,1.172,3.089],i+2);
    }else{
      const y=i<0?1.649:1.929;
      g.bevel(F.walnut,[stand,1.202,3.079],.532,.069,.343,.018,lightWood);
      g.bevel(F.brass,[stand,1.24,3.079],.522,.012,.335,.005,gold);
      g.turned(F.brass,[stand,1.247,3.017],[[0,.096],[.04,.088],[.048,.05],[.094,.027],[y-1.232,.019]],gold,12);
      g.line(gold,[[stand,y-.083,3.017],[stand,y,3.017],[stand,y,3.15],[stand,y+.027,3.188]],.016,F.brass,8,4);
      g.dome(jade,[stand,y+.029,3.19],[.029,.03,.029],F.glaze,11,6);
    }
  }
  g.panel(F.knot,[0,2.066,-2.635],2.394,2.279);
  for(const s of pair){
    const x=1.609*s;
    g.cube(F.walnut,[x,1.693,1.015],[1.1,2.71,.531],lightWood);
    g.panel(F.painted,[x,1.683,1.317],1.048,2.688,0,"#3b2319");
    for(let j=0;j<5;j++){
      const y=.731+j*.524;
      g.bevel(F.lacquer,[x,y,1.381],1.227,.079,.51,.022);
      g.cube(F.brass,[x,y,1.637],[1.218,.024,.019]);
      if(j===4)continue;
      for(let k=-1;k<=1;k++)knotBag(g,[x+k*.34,y+.048,1.428],(j+k+4)%5);
    }
    porcelainVase(g,[s*1.606,2.866,1.418],.977);
  }
  g.bevel(F.walnut,[0,.825,-2.17],2.735,.914,.688,.044);
  for(let i=-3;i<=3;i++)g.turned(F.brass,[i*.324,1.278,-2.081],
    [[0,.128],[.084,.069],[.161,.089],[.232,.145],[.276,.168],[.298,.001]],gold,10);
}

function puzzle(g:Model){
  g.turned(F.bronze,[0,0,0],[[0,.803],[.089,.823],[.177,.668],[.262,.586],[.331,.433],
    [.688,.694],[.712,.773],[.785,.84],[.84,.812],[.918,.892],[1.064,.911],[1.113,.978],
    [1.161,.978],[1.171,.847],[1.061,.778],[.971,.74],[.96,.002]],white,32);
  for(const [y,r] of [[.192,.649],[.318,.471],[.795,.841],[1.066,.927],[1.145,.973]])
    g.torus(F.brass,[0,y,0],r,.031,gold);
  for(let i=0;i<20;i++){
    const a=tau*i/20;
    g.place([0,0,0],a,()=>{
      g.dome(gold,[0,.951,.893],[.048,.052,.036],F.gilded,9,5);
      g.dome(i%4===0?gold:jade,[0,.57,.581],[.094,.153,.088],i%4===0?F.brass:F.painted,9,5);
    });
  }
  for(const s of pair){
    g.torus(F.brass,[0,.847,s*.76],.201,.029,gold,true,20,6);
    g.panel(F.knobs,[0,.973,s*.849],.257,.251,s<0?Math.PI:0,white,.064);
  }
  g.drum(F.enamel,[0,1.078,0],.814,.029,"#316d69",36);
}
// Long strands are tied at the beam. The moving ends share the same
// low-frequency gust while each strip ripples independently along its length.
export function silkTies(studio:Studio,from:P,direction:number,n:number,span:number,seed:number){
  const [x,y,z]=from;
  const g=new Model();
  const cord=(u:number)=>.323*(1-4*(u-.5)**2);
  g.line("#875431",Array.from({length:23},(_,i)=>[span*i/22,-cord(i/22),0]),.019,F.painted,6);
  let k=seed;
  const rand=()=>((k=Math.imul(k,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<n;i++){
    const u=(i+.1+rand()*.8)/n,dx=span*u,dy=-cord(u);
    const h=.342+rand()*.669,ax=(rand()-.32)*.38,az=(rand()-.5)*.2;
    g.line("#f2aa4d",[[dx,dy+.023,-.056],[dx,dy+.044,0],[dx,dy-.099,.034]],.011,F.painted,5);
    g.dome(gold,[dx,dy-.084,.041],[.042,.056,.044],F.brass,7,4);
    g.patch(2,7,i%5===2?"#ed9d41":i%4===1?scarlet:i%3?"#a71e18":"#db4127",F.painted,(a,b)=>{
      const q=1-b;
      return [dx+.125*(a-.5)+q*ax,dy-.094-q*h+.069*(1-q)*a,.033+.036*Math.sin(q*6+i)+q*az,.76+.236*Math.sin(7*q+i)];
    });
    if(i%3===0){
      g.cube(F.walnut,[dx,dy-.187,.091],[.213,.326,.045],lightWood);
      g.panel(F.knot,[dx,dy-.174,.118],.17,.195);
    }
  }
  const obj=studio.mesh("Silk wish ties",g,false,studio.root,studio.workshop.terrace);
  obj.position.set(...from);
  obj.rotation.y=direction;
  studio.limit(obj,x,z,43);
  const position=obj.geometry.getAttribute("position");
  if(position instanceof T.BufferAttribute)position.setUsage(T.DynamicDrawUsage);
  const rest=position.array.slice();
  let prev=-1;
  studio.onMove((time,air)=>{
    if(!obj.visible||!air&&prev===0)return;
    const t=time*air;
    if(t>prev&&t-prev<.024)return;
    prev=t;
    for(let i=0;i<position.count;i++){
      const a=rest[i*3],b=rest[i*3+1],q=Math.max(0,-b-cord(a/span)-.19);
      position.setXYZ(i,a+q*air*.053*Math.sin(t*2.11-.54*a+b*2),b,
        rest[i*3+2]+q*q*air*(.16+.21*Math.sin(t*2.52-1.82*a+3.26*b)+.042*Math.cos(7*t-a*1.6+11*b)));
    }
    position.needsUpdate=true;
  });
}

export function eastCourt(studio:Studio){
  const x=34,z=-19.5;
  displayObjects(studio);
  for(const [name,sketch,limit] of [["Tianji gallery",facade,83],["Five elements counter",counter,39]] as const){
    const obj=studio.copy(name,studio.shape(name,sketch),[x,0,z]);
    studio.limit(obj,x,z,limit,sketch===facade);
    if(sketch===facade){
      studio.signs.register(obj,ARCHITECTURAL_PLAQUES.tianjiPavilion);
      studio.treads.collect(obj,x,z+3.578,7.816,1.98,.389);
      studio.outline(obj,x,z,26,sketch);
    }
    else{
      const full=obj.geometry,far=studio.shape(name+" / distant",sketch,true);
      studio.onMove((_time,_air,px,pz)=>{
        obj.geometry=(px-34)**2+(pz+16.372)**2<23**2?full:far;
      });
    }
  }
  studio.floor.mark(x,z,8.91,6.933,1.69,.888,1,.488);
  for(const s of pair){
    studio.floor.mark(x+s*2.801,z+3.47,2.537,1.32,1.98,.45,.376,.38);
  }
  hanging(studio,"red",pair.flatMap(s=>[
    ...brackets.map(([offset,size]):[number,number,number,number]=>[x+offset*s,4.239,z+3.614,size]),
    [x+2.392*s,7.803,z+2.684,.671] as [number,number,number,number]]));
  hanging(studio,"bell",pair.map(s=>[x+5.03*s,4.822,z+3.836,.914]));
  hanging(studio,"ivory",[[x+.707,3.649,z+.787,.89],[x-.707,3.649,z+.787,.89]]);
  const base=studio.copy("Basin",studio.shape("Basin",puzzle),[38.6,0,-10.6]);
  studio.limit(base,38.6,-10.6,55);
  studio.floor.pier(38.6,-10.6,1.12);
  const pole=new Model();
  for(const xx of [24.5,29.5,38.5,43.5]){
    column(pole,[xx,0,-.428],3.193,.105,false);
    pole.turned(F.gilded,[xx,3.151,-.428],[[0,.124],[.061,.071],[.142,.109],[.196,.077],[.322,.006]],gold,10);
  }
  studio.limit(studio.mesh("Cord supports",pole),34,-4,54);
  for(const [start,stop,n] of [[24.5,29.5,22],[38.5,43.5,25]]){
    silkTies(studio,[start,3.065,-.428],0,n,stop-start,n*51);
  }
  return instrument(studio);
}
