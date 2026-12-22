import * as T from "three";
import {WORLD_WOODFISH} from "../../world/worldLayout";
import {Model,Studio,white,pair} from "./studio";
import {mix,smooth,tau,gauss,type P} from "./carver";
import {finish as F} from "./patina";
import {brocade} from "./choir";
import {FishStrike,BowlStrike,type Instrument} from "../../rituals/instrumentMotion";

const amber="#f8ab61",dark="#36151a",ivory="#fff1cd",black="#190c0a",pearl="#fadb9b";
const W=F.rosewood,B=F.brass;
const pi=Math.PI;
const fishX=-.407,bowlX=.526,bodyY=.856;
const xRadius=.416,depth=.402;
type Point=[number,number,number,number,number,number];

// Two halves of a single hollow carving. The slit is an actual gap with
// rounded ends and a wall turning inward to the black resonating chamber.
export function carvedFish(g:Model){
  const slot=(a:number)=>{
    const t=Math.abs(a);
    return (.057+.148*gauss(t-.807,.122))*(1-smooth(.813,.975,t));
  };
  const at=(a:number,b:number,h=0):P=>{
    const c=Math.cos(b),s=Math.sin(b);
    const r=c*(1+.083*s-.033*s*s);
    return [Math.sin(a)*(xRadius+h)*r,s*(s>0?.319+h:.279+h),
      Math.cos(a)*(depth+h)*r-.039*s+.009*c*c];
  };
  for(const sign of pair){
    g.patch(144,28,white,W,(u,v)=>{
      const a=tau*(u-.5),b=sign*mix(slot(a),.5*pi-.00013,v),open=slot(a);
      const p=at(a,b,.0044*gauss(v-.021,.033)*(open>.004?1:0));
      return [...p,.72+.35*smooth(0,.164,v)+sign*.084,u,v] as Point;
    },true,sign<0);
    g.patch(55,5,"#cc8553",W,(u,v)=>{
      const a=mix(-.975,.975,u),b=sign*slot(a);
      const point=at(a,b,.003-.056*v);
      point[1]*=1-.14*v;
      return [...point,.047+.734*(1-v)**2,u,v] as Point;
    });
  }
  g.dome("#0c0403",[0,0,.056],[.333,.226,.238],F.plain,32,16);
  const detail=(a:number,b:number,d:number)=>at(a,b,d);
  const rim:P[]=[];
  for(const s of pair)for(let i=0;i<54;i++){
    const angle=s*(1-2*i/53)*.978;
    rim.push(at(angle,(slot(angle)+.014)*s,.003));
  }
  rim.push(rim[0]);
  g.line("#ffc575",rim,.0061,W,7);
  // The two sides carry nested scale rows beneath a long raised brow.
  for(const s of pair){
    for(const [row,base] of [.116,.294,.478,.657,.828].entries()){
      const last=6-row;
      for(let j=-last;j<=last;j++){
        const mid=1.977+j*.176+row*.039;
        const scallop=(q:number,dy:number)=>{
          const a=mid+q*.088,b=base+.103*(1-q*q)+dy;
          return detail(s*a,b,.011);
        };
        g.patch(8,2,"#f6bf95",W,(u,v)=>{
          const a=u*2-1,p=scallop(a,-.103*v);
          return [...p,.34+.63*Math.sin(v*2.13),u,v];
        });
        g.line("#7b3a24",Array.from({length:8},(_,j)=>scallop(j/3.5-1,0)),.0038,W,5);
      }
    }
    const side=(a:number,b:number,c:number)=>detail(s*a,b,c);
    for(const n of [0,1]){
      const edge=Array.from({length:27},(_,i)=>{
        const t=i/26;return side(.328+t*2.555,.142+.703*Math.sin(t*pi)+.117*t+n*.065,.021);
      });
      g.line(n?"#ffdb92":"#843a24",edge,n?.006:.014,W,6);
    }
    // An eye boss set into the grain, with a small pearl pupil.
    const eye=side(1.037,.24,.014);
    g.place(eye,s*1.037,()=>{
      g.dome("#dda670",[0,0,0],[.069,.064,.019],W,16,8);
      g.torus(W,[0,0,.011],.054,.01,white,true,24,6);
      g.torus(B,[0,0,.018],.038,.004,pearl,true,22,5);
      g.dome(black,[0,0,.019],[.033,.033,.015],F.plain,16,8);
      g.dome(amber,[-.009,.014,.033],[.007,.008,.004],B,7,4);
    },1,-.157);
    // A shallow incised wave across the lower cheek.
    for(let j=0;j<3;j++){
      const path:P[]=[];
      for(let k=0;k<=24;k++){
        const t=k/24,a=.061+1.959*t,b=-.216-j*.089-.107*Math.sin(1.85*t*pi);
        path.push(side(a,b,.003));
      }
      g.line(j===1?"#fed59e":"#6c3425",path,j===1?.005:.0036,W,6);
    }
    // Twin curling beasts spring out of the back of the same piece of wood.
    const body:P[]=[[s*.305,-.066,-.198],[s*.337,.035,-.229],[s*.314,.106,-.304],
      [s*.258,.177,-.368],[s*.162,.205,-.391],[s*.114,.177,-.421]];
    g.line(white,body,[.054,.098,.101,.082,.061,.029],W,12,4);
    for(let j=0;j<5;j++){
      const a=j*.052;
      g.line(j%2?white:"#e9ad72",[[s*(.277-a*.76),.183+a*.4,-.355-.27*a],
        [s*(.308-a*.699),.247+a*.369,-.364-a*.38],[s*(.351-a*.76),.273+a*.465,-.336-.18*a]],
        [.036,.02,.002],W,7,2);
    }
    const head:P=[s*.125,.237,-.443];
    g.dome(white,head,[.097,.084,.079],W,17,10);
    g.dome("#ffdba2",[s*.077,.217,-.449],[.076,.042,.042],W,14,7);
    g.dome("#ffdba2",[s*.107,.257,-.381],[.024,.026,.012],B,9,6);
    g.dome(black,[s*.101,.257,-.37],[.012,.012,.004],F.plain,8,6);
    g.line(white,[[s*.099,.287,-.433],[s*.151,.349,-.416],[s*.218,.379,-.461]],
      [.029,.02,.002],W,9,4);
    g.line("#d06a32",[[s*.056,.184,-.452],[s*.096,.169,-.447],[s*.169,.193,-.451]],
      [.014,.025,.021],W,8,3);
  }
  g.dome("#ffd59b",[0,.207,-.436],[.064,.065,.064],F.amber,20,12);
  g.torus(W,[0,.205,-.444],.064,.008,white,true);
}

export function singingBowl(g:Model){
  g.turned(F.cymbal,[0,0,0],[[0,.001],[.003,.162],[.014,.184],[.044,.197],[.067,.224],
    [.09,.251],[.132,.298],[.195,.343],[.249,.363],[.296,.377],[.356,.38],[.409,.376],
    [.438,.369],[.454,.365],[.457,.35],[.446,.345],[.419,.351],[.378,.357],[.32,.358],
    [.263,.35],[.214,.319],[.149,.273],[.11,.217],[.086,.132],[.074,.066],[.074,.001]],white,74);
  for(const [y,r,d] of [[.029,.188,.007],[.069,.225,.004],[.204,.348,.005],[.239,.364,.004],
    [.402,.375,.007],[.423,.372,.003],[.451,.357,.011],[.096,.175,.004],[.12,.222,.004]]){
    g.torus(B,[0,y,0],r,d,pearl,false,62,6);
  }
  g.patch(112,8,white,F.arabesque,(u,v)=>{
    const a=u*tau,r=.377+.009*Math.sin(v*2.31);
    return [r*Math.sin(a),.269+.119*v,r*Math.cos(a),.96+.27*Math.sin(v*pi),u*12,v]
  },true);
  for(let j=0;j<20;j++){
    const a=tau*j/20;
    for(const s of pair){
      const path:P[]=[];
      for(let i=0;i<7;i++){
        const v=i/6,t=a+s*.131*Math.sin(pi*v),r=.233+.119*(1-(1-v)**1.449);
        path.push([r*Math.sin(t),.073+.134*v,r*Math.cos(t)]);
      }
      g.line(amber,path,.0044,B,5);
    }
    g.dome(goldDot,[.364*Math.sin(a),.244,.364*Math.cos(a)],[.009,.009,.009],B,7,4);
  }
  g.drum(F.lotus,[0,.078,0],.094,.004,pearl,36);
}
const goldDot="#ffe4b3";

function table(g:Model){
  const red="#ec9672";
  for(const s of pair)for(const t of pair){
    const x=s*.935,z=t*.394;
    g.bevel(F.walnut,[x,.207,z],.128,.327,.127,.018);
    g.bevel(F.lacquer,[x,.059,z],.182,.09,.169,.019,red);
    for(const y of [.093,.276])g.bevel(B,[x,y,z],.143,.029,.139,.008);
    g.bevel(F.lacquer,[x,.327,z],.21,.075,.191,.014,red);
    g.bevel(F.painted,[s*1.007,.366,t*.4],.215,.09,.22,.018,dark);
  }
  for(const s of pair){
    g.bevel(F.walnut,[s*.933,.244,0],.086,.21,.773,.017);
    g.bevel(F.walnut,[0,.303,s*.39],1.898,.115,.118,.018);
    g.panel(F.phoenixBand,[0,.309,s*.451],1.784,.096,s<0?pi:0,ivory);
    for(const t of pair){
      for(let j=0;j<3;j++){
        const x=.87*t,z=.413*s;
        g.bevel(F.lacquer,[x-t*.078*j,.213+j*.018,z],.123,.057,.048,.011,red);
        g.bevel(B,[x-t*.081*j,.181+j*.018,z],.129,.013,.043,.004,amber);
      }
    }
  }
  for(const [y,w,d,h,r,f] of [[.369,2.18,1.01,.067,.023,F.lacquer],[.407,2.254,1.124,.039,.009,F.brass],
    [.452,2.296,1.163,.079,.023,F.walnut],[.488,2.244,1.13,.014,.005,F.lacquer]] as const){
    g.bevel(f,[0,y,0],w,h,d,r);
  }
  g.bevel(F.blue,[.017,.498,0],1.889,.013,1.09,.004,"#ffdda9");
  for(const s of pair){
    g.bevel(F.lotusBand,[.019,.427,.578*s],1.833,.07,.007,.002);
    for(const d of [.462,.488]){
      g.cube(B,[.017,.507,s*d],[1.885,.003,.011],pearl);
    }
    for(let j=0;j<4;j++){
      const x=.017+.603*(j-1.5),z=.495*s;
      g.line(pearl,[[x,.504,z],[x,.501,s*.579],[x,.432,.603*s]],.007,B,6,3);
      g.dome("#389b85",[x,.421,.603*s],[.019,.026,.019],F.painted,8,5);
      g.turned(F.red,[x,.274,.607*s],[[0,.039],[.09,.029],[.113,.009],[.132,.022],[.139,.009]],white,13);
    }
  }
  for(const [x,s,h] of [[-1.044,1,1.077],[1.042,-1,.574]]){
    g.turned(F.lacquer,[x,.488,0],[[0,.076],[.024,.081],[.068,.061],[h-.488,.033]],white,14);
    for(const y of [.521,h-.077])g.torus(B,[x,y,0],h<.6?.064:.042,.008);
    for(const k of pair){
      const b=.057*k;
      g.shaft(B,[x,.525,b],[x,h,b],.021,amber);
      if(s>0)g.dome(amber,[x,.686,b],[.049,.075,.036],W,12,6);
    }
    g.shaft(B,[x,h,-.095],[x,h,.095],.027,ivory,14);
    g.dome("#42ad96",[x,h,.098],[.023,.023,.017],F.painted,10,8);
  }
  g.place([fishX,.505,0],0,()=>brocade(g,F.red),.742);
  g.place([bowlX,.505,0],0,()=>brocade(g,F.brocade),.56);
}

const arm=(g:Model,rod:FishStrike|BowlStrike)=>{
  const r=rod.radius,l=rod.length;
  g.place([0,0,0],0,()=>{
    g.shaft(W,[0,-.128,0],[0,l,0],.023,white,13);
    g.turned(W,[0,0,0],[[-.169,.008],[-.154,.029],[-.122,.027],[-.089,.021],
      [-.026,.026],[.004,.043],[.056,.031],[.124,.02]],white);
    g.dome("#b44d21",[0,-.169,0],[.013,.017,.013],B,10,6);
    for(const y of [-.124,.078,l-r-.012])g.drum(B,[0,y,0],.029,.02,pearl,13);
    g.drum(F.red,[0,l-r-.064,0],.024,.074,white,17);
    for(let j=0;j<3;j++)g.torus(B,[0,l-r-.098+j*.024,0],.024,.003,white,false,12);
    g.dome(rod.upright?"#713820":"#e9bf8f",[0,l,0],[r,r,r],rod.upright?W:F.hide,23,15);
    if(!rod.upright)g.torus(F.painted,[0,l-r*.63,0],r*.77,.005,amber);
  },1,0,rod.upright?0:-pi/2);
};

export function woodenFish(studio:Studio,interior:T.Group){
  const root=new T.Group();
  root.position.set(WORLD_WOODFISH.x,0,WORLD_WOODFISH.z);
  interior.add(root);
  const sculpt=(name:string,draw:(g:Model)=>void)=>{
    const sketch=new Model();draw(sketch);
    return studio.mesh(name,sketch,true,root);
  };
  sculpt("Carved rosewood table",table);
  const fish=sculpt("Wooden fish with twin dragon backs",carvedFish);
  const bowl=sculpt("Hammered bronze bowl",singingBowl);
  fish.position.set(fishX,bodyY,0);bowl.position.set(bowlX,.607,0);
  const left=new FishStrike(),right=new BowlStrike();
  const mount=(name:string,rod:FishStrike|BowlStrike)=>{
    const obj=sculpt(name,g=>arm(g,rod));
    obj.position.set(...rod.origin,0);obj.rotation.z=rod.home;
    return obj;
  };
  const padded=mount("Felt tip",left);
  const rim=mount("Rim striker",right);
  const parts=[fish,padded,bowl,rim];
  return {
    tap(instrument:Instrument){(instrument==="woodfish"?left:right).hit()},
    pick(ray:T.Raycaster):Instrument|undefined{
      root.updateWorldMatrix(true,true);
      const item=ray.intersectObjects(parts,false)[0]?.object;
      if(!item)return undefined;
      return item===bowl||item===rim?"bowl":"woodfish";
    },
    step(dt:number,reduce:boolean){
      if(!interior.visible)return;
      left.update(dt,reduce);right.update(dt,reduce);
      padded.rotation.z=left.angle;rim.rotation.z=right.angle;
      // The thin vessel rocks on its fabric ring, without changing volume.
      bowl.rotation.x=reduce?0:.03*right.pulse*Math.sin(31*right.pulse);
      fish.rotation.z=reduce?0:.011*left.pulse*Math.sin(21*left.pulse);
    }
  };
}
