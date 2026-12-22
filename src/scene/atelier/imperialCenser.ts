import * as T from "three";
import {Model,Studio,white,pair} from "./studio";
import {finish as F,type Finish} from "./patina";
import {COURT_DING} from "../../world/worldLayout";
import {lionHead} from "./guardians";
import {tau,smooth,mix,type P} from "./carver";

const pi=Math.PI;
const copper=F.verdigris,bright=F.brass,relief=F.raisedBronze;
const dark="#625049",dusk="#9b8e77",cut="#f9dcaf",buff="#ffdb9b";
export {COURT_DING};
const radial=(a:number,h:number,r:number):P=>[r*Math.sin(a),h,r*Math.cos(a)];
function row(g:Model,n:number,r:number,y:number,pitch:number,make:(i:number)=>void){
  for(let i=0;i<n;i++){
    const a=tau*i/n+pitch;
    g.place(radial(a,y,r),a,()=>make(i));
  }
}
function belt(g:Model,h:number,r:number,height:number,period:number,mat:Finish=relief,swell=.003,c=white){
  g.patch(84,5,c,mat,(u,v)=>{
    const a=tau*u,b=Math.sin(pi*v),d=r+b*swell;
    return [d*Math.sin(a),h+(v-.5)*height,d*Math.cos(a),.66+.43*b,u*period,v];
  },true);
}
function orb(g:Model,y:number,r:number,n:number,mat:Finish=copper){
  g.turned(mat,[0,y,0],[[0,r*.72],[r*.23,r*.8],[r*.31,r*.61],[r*.59,r*.4]],white,23);
  g.dome(cut,[0,y+r*1.19,0],[r,r,r],mat,n,12);
  g.torus(bright,[0,y+r*.217,0],r*.72,r*.041,dusk,false,n,5);
  row(g,12,r*.732,y+r*.501,0,()=>{
    g.dome(white,[0,0,0],[r*.196,r*.264,r*.15],copper,7,4);
  });
}
function petalCrown(g:Model,y:number,r:number,h:number,n:number,side:number){
  row(g,n,0,0,0,()=>{
    const pt=(u:number,v:number):P=>{
      const p=v*(1-.32*Math.abs(u)**2);
      const a=u*pi/n*(.72+.31*Math.sin(v*pi))*(1-smooth(.513,1,v)*.939);
      const b=r-.078*p+.024*Math.sin(v*pi)-.023*Math.abs(u);
      return radial(a,y+side*h*p,b);
    };
    g.patch(6,6,cut,copper,(u,v)=>{
      const a=2*u-1;
      return [...pt(a,v),.62+.48*Math.sin(v*pi)+.156*(1-Math.abs(a))];
    },false,side<0);
    const spine=Array.from({length:6},(_,i)=>pt(0,.043+i*.155));
    g.line(buff,spine,[.004,.007,.009,.007,.005,.001],copper,4);
  });
}

// The pierced lower drum is open all the way through from each side.
// Double S-scrolls roll down onto the plinth between the eight arches.
function plinth(g:Model,fine:boolean){
  g.turned(F.marble,[0,0,0],[[0,.001],[0,1.117],[.035,1.185],[.099,1.174],
    [.124,1.133],[.138,1.14],[.163,1.114],[.163,.001]],"#d1cbbd",32);
  g.turned(copper,[0,0,0],[[.16,.669],[.166,.767],[.197,.774],[.22,.756],
    [.243,.741],[.287,.743],[.31,.779],[.34,.775],[.352,.698],[.349,.001]],white,52);
  belt(g,.255,.746,.067,7);
  g.turned(copper,[0,0,0],[[.612,.001],[.612,.582],[.677,.737],[.702,.771],
    [.759,.766],[.78,.727],[.831,.695],[.887,.62],[.938,.579],[.986,.581],
    [1.024,.63],[1.034,.673],[1.093,.708],[1.113,.711],[1.137,.699]],white,52);
  for(const y of [.336,.712,.746,.784,1.071])g.torus(copper,[0,y,0],y>1?.7:.765,.017,cut,false,48);
  row(g,8,.617,.324,pi/8,()=>{
    g.loft(white,[[0,.188,.071],[.039,.169,.067],[.132,.049,.075],[.228,.078,.067],
      [.309,.18,.071],[.346,.323,.104],[.388,.344,.119]],copper,10);
    for(const s of pair){
      const path:P[]=[[.104*s,.032,.067],[.04*s,.125,.067],[.082*s,.205,.067],
        [.158*s,.209,.043],[.167*s,.154,.04],[.121*s,.123,.055],[.108*s,.16,.061]];
      g.line(white,path,[.046,.039,.045,.045,.036,.027,.013],copper,7,fine?3:1);
      g.line(cut,[[s*.138,.214,.039],[s*.201,.267,.029],[s*.263,.287,.021],
        [s*.286,.329,.014]],[.056,.045,.03,.016],copper,7,2);
      if(fine)g.line(cut,path.map(([x,y,z])=>[x,y,z+.038] as P),.007,copper,5,2);
    }
    if(fine){
      g.dome(cut,[0,.278,.065],[.084,.091,.051],copper,10,6);
      g.torus(copper,[0,.278,.117],.046,.008,white,true,13);
      g.dome(cut,[0,.278,.116],[.016,.016,.013],bright,7,5);
    }
  });
  if(fine)petalCrown(g,.774,.751,.152,27,1);
  belt(g,.966,.606,.123,7,relief,.014);
  for(const h of [.912,1.023])g.torus(copper,[0,h,0],.619,.018,cut,false,41);
  g.place([0,0,0],pi/8,()=>{
    g.turned(copper,[0,0,0],[[1.093,.617],[1.118,.752],[1.14,.758],[1.161,.752],
      [1.177,.718],[1.277,.717],[1.284,.768],[1.326,.778],[1.351,.753],[1.351,.001]],white,8);
  });
  row(g,8,.661,1.231,0,()=>{
    g.panel(relief,[0,0,.002],.548,.102,0,white,.009);
    if(fine)for(const s of pair)g.dome(buff,[s*.234,0,.006],[.022,.021,.017],bright,7,4);
  });
}

function foot(g:Model,fine:boolean){
  g.turned(copper,[0,0,0],[[0,.087],[.011,.116],[.028,.129],[.062,.133],
    [.166,.11],[.24,.092],[.317,.122],[.431,.102]],white,15);
  g.torus(copper,[0,.081,0],.123,.014,cut,false,16);
  g.dome(dusk,[0,.333,-.046],[.141,.189,.144],copper,11,7);
  if(fine){
    g.place([0,.348,.012],0,()=>lionHead(g,true,copper),.306,-.163);
    for(const s of pair){
      g.line(cut,[[0,.116,.113],[s*.083,.163,.092],[s*.122,.262,.01]],
        [.012,.016,.009],copper,6,3);
    }
    g.dome(cut,[0,.132,.117],[.042,.04,.038],copper,10,8);
  }else g.dome(cut,[0,.3,.032],[.148,.163,.122],copper,10,6);
}

function handle(g:Model,fine:boolean){
  // A continuous hollow court-cap ear with a flat, fluted outer face and
  // bands of key pattern following the sides of the turned-over crown.
  const rail:P[]=[[.482,2.08,0],[.565,2.144,0],[.601,2.207,0],[.587,2.444,0],
    [.603,2.571,0],[.676,2.673,0],[.641,2.716,0],[.551,2.777,0],
    [.529,2.827,0],[.471,2.893,0],[.352,2.807,0],[.357,2.675,0]];
  const curve=new T.CatmullRomCurve3(rail.map(p=>new T.Vector3(...p)));
  const count=fine?56:26;
  const lineAt=(v:number,d:number,z:number):P=>{
    const u=curve.getPoint(v),t=curve.getTangent(v);
    return [u.x+t.y*d,u.y-t.x*d,z];
  };
  g.patch(12,count,white,copper,(u,v)=>{
    const a=tau*u,cos=Math.cos(a),sin=Math.sin(a);
    const pt=lineAt(v,.051*Math.sign(sin)*Math.sqrt(Math.abs(sin)),.115*Math.sign(cos)*Math.sqrt(Math.abs(cos)));
    return [...pt,.765+.25*v];
  },true);
  for(const s of pair){
    g.patch(3,count,white,relief,(u,v)=>[...lineAt(v,(u-.5)*.076*s,.116*s),1,v*5,u],false,s<0);
    for(const k of pair)g.line(k===s?cut:white,Array.from({length:count+1},(_,i)=>lineAt(i/count,k*.042,s*.101)),
      .011,copper,6);
  }
  g.line(cut,Array.from({length:count+1},(_,i)=>lineAt(i/count,.052,0)),.01,copper,6);
  if(fine)for(const t of [.206,.258,.314,.477,.552,.627]){
    g.dome(buff,lineAt(t,.053,0),[.026,.026,.026],copper,9,6);
  }
}

const belly:[number,number][]=[
  [1.711,.001],[1.726,.174],[1.76,.301],[1.817,.419],[1.876,.489],
  [1.978,.537],[2.057,.552],[2.137,.541],[2.212,.512],[2.274,.453],
  [2.307,.403],[2.329,.384],[2.415,.389],[2.434,.429],[2.458,.448],
  [2.621,.441],[2.646,.468],[2.677,.469],[2.69,.425],[2.69,.001]
];
function radius(h:number){
  for(let i=1;i<belly.length;i++){
    if(h>belly[i][0])continue;
    const [lo,r]=belly[i-1], [hi,s]=belly[i];
    return mix(r,s,(h-lo)/Math.max(.0001,hi-lo));
  }
  return 0;
}
function scroll(g:Model){
  // Curl the relief around the belly, keeping each raised strand a constant
  // distance from its changing cross section.
  const point=(x:number,y:number,d=.009):P=>radial(x/.543,2.087+y,radius(2.087+y)+d);
  for(const sign of pair){
    const turn=(x:number,y:number,d?:number)=>point(x*sign,y,d);
    const path:P[]=[];
    for(let i=0;i<=27;i++){
      const t=i/27,angle=3.49-7.34*t,d=.127-.115*t;
      path.push(turn(.131+Math.cos(angle)*d,.022+Math.sin(angle)*d));
    }
    g.line(cut,path,.016,copper,6);
    g.line(cut,[[.06,-.089],[.099,-.119],[.164,-.117],[.192,-.066],[.245,.026],[.301,.018]]
      .map(([x,y])=>turn(x,y,.017)),[.011,.018,.023,.018,.013,.011],copper,6,2);
    g.line(white,[turn(.012,.118),turn(.056,.151),turn(.137,.159),turn(.193,.12),turn(.246,.107)],
      [.014,.012,.011,.013,.017],copper,6,2);
    for(let i=0;i<4;i++)g.dome(buff,turn(.191+i*.022,-.126+.023*i),[.011,.013,.011],copper,6,4);
  }
  g.dome(cut,point(0,.054,.018),[.053,.054,.037],copper,13,8);
  g.torus(bright,point(0,.054,.024),.053,.006,dusk,true,16,5);
  g.line(cut,[point(0,-.105),point(0,-.176),point(0,-.131)],[.044,.006,.014],copper,6);
}

function basin(g:Model,fine:boolean){
  row(g,3,.411,1.352,0,()=>foot(g,fine));
  g.turned(copper,[0,0,0],belly,white,fine?80:40);
  row(g,2,0,0,0,()=>handle(g,fine));
  for(const y of [1.866,1.907,1.934,2.27,2.306,2.421,2.443,2.549,2.641,2.679]){
    g.torus(copper,[0,y,0],radius(y),y===1.907?.018:.011,cut,false,48);
  }
  if(fine){
    row(g,6,0,0,0,()=>scroll(g));
    petalCrown(g,1.889,.508,.108,21,-1);
    row(g,12,.401,2.366,0,()=>{
      g.dome(cut,[0,0,0],[.036,.034,.034],copper,8,6);
      g.torus(copper,[0,.001,.012],.033,.006,dusk,true,14,5);
    });
  }
  belt(g,2.496,.449,.097,7,relief,.004);
  belt(g,2.596,.446,.089,5,relief,.004);
}

function twinDragons(g:Model,side:number){
  const body:P[]=[[.248,.009,0],[.174,.039,.061],[.211,.116,.032],[.134,.173,.038],
    [.161,.243,.045],[.21,.309,.02],[.202,.373,.024],[.112,.383,.063]];
  g.place([0,0,0],0,()=>{
    g.line(white,body,[.009,.032,.034,.031,.042,.044,.049,.033],copper,7,3);
    for(let j=0;j<5;j++){
      const [x,y,z]=body[j+1];
      g.line(cut,[[x-.016,y-.025,z+.012],[x-.012,y,z+.044],[x+.017,y+.02,z+.017]],
        [.005,.009,.006],copper,5,2);
    }
    g.dome(cut,[.112,.371,.058],[.058,.051,.048],copper,11,6);
    g.dome(white,[.071,.348,.082],[.043,.021,.024],copper,9,5);
    g.dome(dark,[.093,.383,.101],[.023,.023,.014],copper,8,5);
    g.dome(buff,[.09,.384,.114],[.01,.009,.008],bright,7,4);
    g.line(cut,[[.141,.374,.061],[.137,.405,.079],[.11,.429,.059],[.085,.434,.033]],
      [.011,.015,.009,.001],copper,5,2);
    g.line(white,[[.114,.331,.065],[.044,.322,.057]],[.011,.004],copper,6);
    for(let i=0;i<2;i++){
      const x=.144+i*.026,y=.141+.126*i;
      g.line(cut,[[x,y,.067],[x-.044,y+.034,.074],[x-.088,y+.022,.043]],
        [.019,.013,.005],copper,6,2);
    }
  },1,0,0,side<0);
}

function arcade(g:Model,fine:boolean){
  // Pierced flame arches in the six facets of the lantern. The inner
  // hexagonal well is open, so the far windows transmit daylight.
  row(g,6,.359,2.677,0,()=>{
    for(const sign of pair){
      const profile:P[]=[[.087*sign,0,0],[.133*sign,.071,.011],[.152*sign,.159,.009],
        [.126*sign,.229,.005],[.065*sign,.254,.003],[0,.311,0]];
      g.line(cut,profile,.018,copper,7,2);
      const c=new T.CatmullRomCurve3(profile.map(v=>new T.Vector3(...v)));
      g.patch(3,16,white,relief,(u,v)=>{
        const p=c.getPoint(v);
        return [mix(p.x,.209*sign,u),p.y,p.z,.63+.37*u,u,v];
      },false,sign<0);
      g.patch(1,16,dusk,copper,(u,v)=>{
        const p=c.getPoint(v);
        return [p.x,p.y,p.z-u*.032,.548+.27*(1-u)];
      },false,sign>0);
      if(fine)twinDragons(g,sign);
    }
    g.cube(copper,[0,.39,-.013],[.416,.168,.046],dusk);
    g.panel(relief,[0,.406,.011],.409,.129,0,white);
    g.dome(cut,[0,.352,.051],[.031,.031,.029],bright,11,7);
    g.turned(copper,[.206,0,0],[[.003,.027],[.054,.04],[.176,.023],[.401,.031],[.492,.045]],cut,9);
  });
  g.turned(copper,[0,0,0],[[3.129,.393],[3.159,.448],[3.183,.451],[3.211,.437],[3.248,.441]],white,40);
  belt(g,3.196,.451,.076,4);
}

function eave(g:Model,y:number,r:number,high:boolean,fine:boolean){
  const rise=high?.358:.169;
  const top=high?.211:.399;
  const under=high?.357:.437;
  const roof=(p:number,t:number):P=>{
    const w=mix(r,top,t);
    return radial(p,y+rise*(.286*t+.714*t**2.25),w);
  };
  const count=high?48:54;
  g.turned(copper,[0,y,0],[[0,under*.92],[.011,r*.843],[.023,r],[.046,r]],dusk,54);
  row(g,18,under,y-.044,0,()=>{
    g.cube(copper,[0,0,.023],[.064,.074,.076],white);
    g.bevel(copper,[0,.041,.051],.083,.041,.171,.009);
    if(fine)for(const s of pair)g.shaft(copper,[0,-.023,.029],[s*.053,.043,.092],.016,cut,6);
  });
  g.place([0,.04,0],0,()=>{
    g.patch(count*2,7,white,copper,(u,v)=>{
      const pt=roof(u*tau,v);
      return [...pt,v>.82?.641:.81+.133*Math.cos(u*tau*count),u*9,v];
    },true);
    if(fine)for(let i=0;i<count;i++){
      const a=tau*i/count;
      const rib=Array.from({length:8},(_,j)=>roof(a,j/7));
      g.line(cut,rib,[.021,.02,.019,.017,.015,.014,.012,.01],copper,6);
      g.dome(white,roof(a,0),[.023,.024,.024],copper,6,4);
      g.dome(cut,radial(a,y,r+.018),[.011,.011,.011],copper,6,4);
    }
    g.torus(copper,[0,y-.019,0],r,.014,cut,false,52);
    g.torus(copper,[0,y+rise,0],top,.023,white,false,44);
  });
}
function top(g:Model,fine:boolean){
  g.turned(copper,[0,0,0],[[3.337,.438],[3.439,.403],[3.488,.361],[3.533,.342],[3.681,.349]],dusk,44);
  eave(g,3.29,.696,false,fine);
  belt(g,3.577,.355,.105,5);
  g.torus(copper,[0,3.536,0],.363,.014,cut,false,40);
  eave(g,3.681,.614,true,fine);
  g.turned(copper,[0,0,0],[[4.043,.214],[4.099,.221],[4.147,.206],[4.187,.151],[4.206,.091]],white,40);
  belt(g,4.126,.217,.048,3);
  orb(g,4.135,.158,26);
}

export function pavilionCenser(g:Model,fine=true){
  plinth(g,fine);basin(g,fine);arcade(g,fine);top(g,fine);
}

export function imperialCenser(studio:Studio){
  const {x,z}=COURT_DING;
  const detail=studio.shape("Bronze and stone",g=>pavilionCenser(g,true));
  const mid=studio.shape("Censer silhouette",g=>pavilionCenser(g,false),true);
  const object=studio.copy("Censer with six flame arches",detail,[x,0,z]);
  studio.shadows.add(object,mid);
  const region=studio.limit(object,x,z,65);
  studio.floor.mark(x,z,1.358,1.36,1.377,.74,1,.384);
  studio.onMove(()=>{
    if(!region.visible)return;
    const d=studio.distanceSquared(x,z);
    if(d<15.54**2)object.geometry=detail;
    else if(d>18.47**2)object.geometry=mid;
  });
  return object;
}
