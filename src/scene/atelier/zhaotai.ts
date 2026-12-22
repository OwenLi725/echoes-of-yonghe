import {Model,Studio,white,blue,pair,gold,jade} from "./studio";
import {finish as F} from "./patina";
import {crown,column,tie,spandrel,tieBeam} from "./canopy";
import {hanging} from "./hanging";
import {paving} from "../../world/footing";
import {BRIDGE_BOUNDS} from "../../world/worldLayout";
import {ZHAOTAI as gate} from "../../world/gatePlan";

const pi=Math.PI,rouge="#a5341f",yellow="#ffbd49",burnt="#6c2917";
type Sign=(text:string,x:number,y:number,z:number,w:number,h:number,turn?:number)=>void;

// An open plank door with iron straps, domed bosses, a pair of studs for
// a pull and a loose bronze ring on a scalloped escutcheon.
function leaf(g:Model,w:number,h:number,rows:number){
  g.bevel(F.lacquer,[0,h*.5,0],w,h,.135,.022);
  g.cube(F.walnut,[0,.098,0],[w+.056,.161,.148]);
  for(const s of pair){
    g.cube(F.lacquer,[s*(w*.5-.039),h*.5,.04],[.106,h+.028,.123],rouge);
    for(const j of [.048,.959])g.cube(F.lacquer,[0,j*h,.053],[w,.142,.102],rouge);
  }
  const cols=rows-2;
  for(let j=0;j<rows;j++){
    const y=h*(.104+.802*j/(rows-1));
    g.cube(F.painted,[0,y,-.079],[w-.06,.063,.033],j%3?rouge:burnt);
    if(!g.simple)for(let k=0;k<cols;k++){
      const x=w*(.817*k/(cols-1)-.411);
      if(j===Math.floor(rows/2)&&k===cols-2)continue;
      g.dome(gold,[x,y,.087],[.041,.041,.038],F.gilded,7,5);
    }
  }
  const x=w*(.817*(cols-2)/(cols-1)-.411),y=h*.505;
  for(let i=0;i<8;i++){
    const a=pi*i/4;
    g.dome("#c2ac80",[x+.109*Math.sin(a),y+.109*Math.cos(a),.089],[.061,.062,.026],F.brass,8,6);
  }
  g.dome(gold,[x,y,.126],[.132,.139,.069],F.gilded,12,8);
  g.dome(gold,[x,y,.188],[.06,.06,.057],F.brass,12,8);
  g.torus(F.gilded,[x,y-.121,.215],.109,.018,gold,true,17,6);
}

function pavilion(g:Model,big:boolean){
  const half=big?2.677:1.648,pier=big?.242:.189,through=big?1.674:gate.jambDepth;
  const gap=big?4.351:3.195,cast=big?.95:.662,w=big?8.782:5.972,depth=big?5.661:4.253;
  const y=gap+gate.floor,H=y+cast*1.598;
  g.bevel(F.lacquer,[0,y+.28,0],half*2+.565,.714,through*2-.136,.061);
  g.cube(F.painted,[0,y+.891*cast,0],[half*2+.479,.77*cast,through*2-.085],blue);
  const n=big?5:3,unit=half*2/n;
  for(let i=0;i<n;i++)for(let j=0;j<3;j++){
    const p=(i+.5)*unit-half,q=(j-1)*through*2/3;
    g.place([p,y-.114,q],0,()=>g.panel(F.coffer,[0,0,0],unit,through*2/3),1,pi/2);
    g.cube(F.painted,[p,y-.122,q+through/3],[unit+.015,.102,.082],jade);
    g.cube(F.painted,[p+unit*.5,y-.122,q],[.082,.102,through*2/3],jade);
    g.cube(F.gilded,[p+unit*.5,y-.178,q],[.016,.012,through*2/3],gold);
  }
  for(const s of pair){
    const turn=s===1?0:pi,x=s*half;
    g.bevel(F.wall,[s*(half+.477),y*.5,0],.986,y-.003,through*2-.102,.039);
    g.bevel(F.slate,[s*(half+.49),.419,0],1.043,.84,through*2+.074,.031);
    for(const p of pair){
      column(g,[x,gate.floor,p*through],gap+.381,pier);
      g.place([x,y-.197,p*through],p===-1?pi:0,()=>{
        g.place([0,0,0],0,()=>spandrel(g,[0,0,0],0,big?.93:.686),1,0,0,s===p);
      });
    }
    const doorW=half*.871;
    g.place([s*(half-.214),gate.floor+.052,-through+.22+doorW*.5],-s*pi/2,()=>{
      g.place([0,0,0],0,()=>leaf(g,doorW,gap-.224,big?9:7),1,0,0,s===-1);
    });
    tieBeam(g,[0,y+.19,s*through],2*half+.46,cast*.546,cast*.466,turn);
    tieBeam(g,[0,y+.717*cast,s*through],2*half+.68,cast*.267,cast*.533,turn,F.lotusBand);
    tieBeam(g,[x,y+.274*cast,0],2*through,cast*.677,cast*.386,s*pi/2);
    for(let i=-3;i<=3;i++)tie(g,[i*half/3,y+.861*cast,s*through],turn,cast);
    for(let i=-1;i<=1;i++)tie(g,[x,y+.861*cast,i*through*.493],s*pi/2,cast);
    tieBeam(g,[0,H-.154,s*(through+.43*cast)],half*2+.854,cast*.191,cast*.244,turn);
    g.cube(F.painted,[0,H-.002,s*(through+.45*cast)],[half*2+.918,.098*cast,.392*cast],yellow);
  }
  crown(g,[0,H,0],w,depth,big?2.563:1.594,{exposed:true,ridge:big?2.615:1.627,scale:cast,
    gable:.546,guards:true,flare:big?.699:.411,glaze:F.clay});
}

function landing(g:Model){
  const h=gate.floor,l=gate.platform;
  g.bevel(F.marble,[0,h*.5,0],17.335,h,2*l,.029);
  for(let j=0;j<14;j++){
    const p=(j-6.5)*1.229;
    for(const s of pair){
      g.cube(F.slate,[p,h+.003,s*l*.5],[1.218,.011,l-.011],(j+(s>0?1:0))%3?"#f1e7da":"#f5e9d5");
      g.bevel(F.marble,[p,h*.237,s*(l+.177)],1.224,h*.474,.379,.019);
    }
  }
  for(const s of pair){
    g.bevel(F.wall,[s*8.731,2.044,0],1.167,4.053,1.911,.032);
    g.bevel(F.slate,[s*8.731,.401,0],1.233,.799,1.962,.022);
    g.cube(F.lacquer,[s*8.731,4.129,0],[1.21,.186,2.33]);
    g.bevel(F.wall,[s*3.91,2.182,0],1.199,4.346,2.399,.046);
    g.bevel(F.slate,[s*3.91,.413,0],1.233,.82,2.477,.025);
    for(const t of pair){
      g.place([s*3.916,2.587,t*1.256],t<0?pi:0,()=>{
        g.bevel(F.brass,[0,0,0],.961,2.856,.143,.032,gold);
        g.panel(F.blueDragon,[0,.542,.084],.879,1.667,0,white,.05);
        g.panel(F.lotus,[0,-.858,.078],.889,.948);
      });
    }
  }
}

export function zhaotai(studio:Studio,inscribe:Sign,name:string){
  const carve=(g:Model)=>{
    landing(g);
    pavilion(g,true);
    for(const side of pair)g.place([side*gate.side,0,0],0,()=>pavilion(g,false));
  };
  const model=studio.shape("Zhaotai, three roofs",carve);
  const hall=studio.landmark(studio.copy(name,model,[0,0,gate.z]),0,gate.z,79);
  studio.signs.register(hall,name);
  studio.treads.collect(hall,0,gate.z,18.3,5.729,gate.floor+.012,
    (x,z)=>z>=BRIDGE_BOUNDS.minZ?paving(x,z):z<=7.7&&Math.abs(x)<3.6?.055:0);
  studio.outline(hall,0,gate.z,26,carve);
  for(const sign of pair){
    inscribe(name,0,4.998,gate.z+sign*2.236,3.313,1.082,sign===1?0:pi);
    for(const s of pair){
      studio.floor.pier(s*2.677,gate.z+sign*1.674,.691);
      studio.floor.pier(s*gate.side,gate.z+sign*gate.jambDepth,.454);
    }
    hanging(studio,"red",pair.flatMap(s=>[
      [s*2.619,4.465,gate.z+sign*2.141,.961] as [number,number,number,number],
      [s*7.916,3.407,gate.z+sign*(gate.jambDepth+.458),.697] as [number,number,number,number]
    ]),56);
    hanging(studio,"bell",pair.map(s=>[s*4.176,6.599,gate.z+sign*2.655,.823]),48);
  }
}
