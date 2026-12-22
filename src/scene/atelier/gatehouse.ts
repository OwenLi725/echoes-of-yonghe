import {Model,Studio,pair,gold,jade,blue,white,rose} from "./studio";
import {finish as F} from "./patina";
import {GATE as h,gateSlabs as tiles,entrancePads as posts} from "../../world/gatePlan";
import {mix,tau,type P} from "./carver";
import {column,crown,spandrel,tie,tieBeam} from "./canopy";
import {screenDoors,railing} from "./east";
import {makeGuardian} from "./guardians";
import {hanging} from "./hanging";

const pi=Math.PI,umber="#562819",ochre="#ebae51",tone="#e5ceb0",deep="#8a2116";
const face=h.front-h.z,EAVE=6.611,WALL=5.092;
type Inscribe=(text:string,x:number,y:number,z:number,w:number,d:number,turn?:number)=>void;

function terrace(g:Model){
  const y=h.floor;
  g.bevel(F.marble,[0,.121,0],21.67,.242,7.197,.049,"#c5c3b9");
  g.bevel(F.marble,[0,.309,0],21.799,.156,h.platform*2,.023);
  g.bevel(F.courtyard,[0,.406,0],21.718,.052,2*h.platform-.06,.016,"#e5d8c8");
  for(let i=-tiles.columns;i<=tiles.columns;i++)for(let j=-tiles.rows;j<=tiles.rows;j++){
    const x=i*tiles.across,z=j*tiles.along;
    const lip=Math.abs(j)===tiles.rows?tiles.lip:0;
    g.cube(F.slate,[x,tiles.top-tiles.thick*.5,z+Math.sign(j)*lip*.5],
      [tiles.width,tiles.thick,tiles.depth+lip],(i-j)%3?"#f2e7de":"#e9e2da");
  }
  for(const sign of pair){
    g.place([0,0,sign*h.platform],sign<0?pi:0,()=>{
      for(let i=0;i<3;i++){
        const height=h.floor*(3-i)/3,d=h.steps/3;
        for(let j=-2;j<=2;j++){
          const width=h.halfSteps*2/5;
          const zz=d*(i+.5)-.013;
          g.bevel(F.marble,[j*width,height*.5,zz],width-.009,height,d+.019,.019,i===0?tone:white);
          g.cube(F.slate,[j*width,height-.118,zz+.192],[width-.012,.019,.008],"#a58975");
        }
      }
      for(const s of pair){
        const x=s*(h.halfSteps+.144);
        g.cube(F.marble,[x,.223,.487],[.295,.128,1.329],white,0,.377);
        g.bevel(F.marble,[x,.065,1.079],.339,.126,.224,.025);
        g.cube(F.marble,[s*8.678,.332,-.008],[4.187,.177,.068]);
        g.bevel(F.marble,[s*8.653,.431,-.043],4.361,.091,.179,.013);
      }
    });
  }
}

// Joinery for an ogee opening. The crown grows from a broad round arch,
// turns inwards twice, then closes to a point between two gold volutes.
// Solid inside returns keep the opening readable on the way back out.
function doorway(g:Model,x:number,w:number,top:number,spring:number,sill:number,small=false){
  const shade="#8e4020",lit="#ffe694",depth=.297;
  const contour=[
    [0,1],[.045,.899],[.146,.803],[.291,.735],[.361,.704],[.436,.62],
    [.444,.568],[.543,.535],[.692,.454],[.829,.332],[.911,.205],[.944,.125],
    [.93,.071],[.988,.036],[1,0]
  ];
  const path=contour.slice(1).reverse().map(([u,v])=>[-u,v]).concat(contour).map(([u,v])=>[u*w,mix(spring,top,v)]);
  const at=(i:number)=>path[i];
  const floorAt=(p:number)=>{
    if(Math.abs(p)>=w)return 0;
    let y=top;
    for(let i=0;i<path.length-1;i++){
      const [a,b]=path[i],[c,d]=path[i+1];
      if(p>=a&&p<=c)y=Math.min(y,mix(b,d,(p-a)/(c-a)));
    }
    return y;
  };
  const each=small?1.795:x===0?2.35:2.199;
  g.place([x,0,face],0,()=>{
    for(const sign of pair){
      const a=sign*(w+each)*.5;
      g.cube(F.lacquer,[a,WALL*.5,0],[each-w+.027,WALL,depth]);
      const lintel=sign*depth*.5;
      g.patch(path.length-1,1,white,F.lacquer,(_u,v,i)=>[at(i)[0],mix(at(i)[1],WALL,v),lintel,.809+.187*v],false,sign===-1);
    }
    g.patch(path.length-1,1,white,F.lacquer,(_u,v,i)=>[at(i)[0],at(i)[1],depth*(v-.5),.69+.24*v]);
    // Individually edged plank screen above the arch shoulders.
    const n=Math.ceil(each*2/.137);
    for(let j=0;j<n;j++){
      const p=each*(2*(j+.5)/n-1),bottom=floorAt(p);
      const len=WALL-bottom-.031;
      if(len>.05)g.cube(F.lacquer,[p,bottom+len*.5+.031,.158],[.031,len,.031],j%4?"#ebcfb7":tone);
    }
    if(sill>.01){
      g.cube(F.lacquer,[0,sill*.5,0],[2.01*w,sill,depth]);
      g.bevel(F.slate,[0,sill*.5,.192],each*1.971,sill,.33,.021);
      g.bevel(F.marble,[0,sill-.018,.156],each*1.984,.14,.414,.023);
      g.cube(F.walnut,[0,(top+sill)*.5,-.184],[w*2+.02,top-sill,.047],umber);
      for(let k=-5;k<=5;k++)for(const s of pair){
        g.cube(F.lacquer,[0,(sill+top)*.5+k*.319,-.098],[w*2.574,.042,.039],tone,0,0,s*.918);
      }
    }
    const thick=small?.67:1;
    const wire=(z:number,margin:number):P[]=>{
      const side=w+margin;
      return [[-side,sill,z],[-side,spring-.06,z],...path.map(([x,y]):P=>
        [x*side/w,y+margin*(y-spring)/(top-spring),z]),[side,spring-.06,z],[side,sill,z]];
    };
    g.line(shade,wire(.154,.044),.082*thick,F.brass,8);
    g.line(lit,wire(.214,.097),.027*thick,F.gilded,7);
    g.line(lit,wire(.207,.016),.021*thick,F.gilded,7);
    g.line(gold,wire(-.161,.022),.029*thick,F.gilded,6);
    for(const sign of pair){
      g.place([0,top,.203],0,()=>{
        g.line(gold,[[0,.399,0],[.078,.197,.02],[.213,.044,.022],[.218,-.082,0],[.125,-.096,0],
          [.091,-.026,.015],[.143,.01,.034]],[.014,.025,.033,.033,.024,.018,.009],F.gilded,6,3);
        g.line(lit,[[.12,.019,.031],[.246,-.063,0],[.352,-.138,0],[.49,-.163,0],[.507,-.245,0],
          [.431,-.269,.011],[.407,-.212,.011]],[.012,.026,.033,.029,.028,.021,.007],F.gilded,6,3);
        g.dome(gold,[.291,-.152,.007],[.04,.06,.03],F.brass,9,6,.75);
        g.line(gold,[[.059,.082,.03],[.006,.218,.036],[.053,.306,.019]],[.012,.029,.008],F.gilded,7,3);
      },small?.519:.874,0,0,sign<0);
      const xx=sign*w;
      const num=small?3:8;
      for(let j=0;j<num;j++)g.dome(gold,[xx+sign*.052,mix(sill,spring,(j+.5)/num),.241],
        [.019,.027,.016],F.gilded,6,4);
      g.place([xx,spring,.187],0,()=>{
        g.line(gold,[[.021,-.158,0],[.143,-.081,.028],[.252,.016,0],[.192,.12,0],[.102,.079,.013],[.169,.023,.013]],
          [.036,.041,.033,.031,.024,.009],F.gilded,6,3);
        g.dome(gold,[.056,-.15,.012],[.097,.082,.051],F.gilded,8,6);
        g.dome(jade,[.054,-.142,.058],[.031,.038,.017],F.painted,8,6);
      },thick,0,0,sign<0);
    }
  });
}

function hall(g:Model){
  g.place([0,h.floor,0],0,()=>{
    doorway(g,0,1.874,4.465,2.139,0);
    for(const s of pair){
      doorway(g,s*h.side,1.778,3.914,1.946,0);
      doorway(g,s*8.502,.931,3.673,2.462,1.17,true);
      const x=10.189*s;
      g.cube(F.wall,[x,2.782,0],[.483,5.564,6.216]);
      g.bevel(F.slate,[x,.442,0],.634,.895,6.433,.061);
      for(const z of [face,-face]){
        for(const p of posts)column(g,[s*p,0,z-.057],5.45,.217);
      }
      g.cube(F.lacquer,[s*8.492,2.556,-face],[3.589,5.112,.249]);
      screenDoors(g,[s*8.47,1.114,-face-.18],pi,3.124,3.351,4);
      g.bevel(F.slate,[s*8.498,.534,-face-.031],3.522,1.065,.443,.044);
      screenDoors(g,[s*8.47,1.114,-face+.188],0,3.168,3.323,4);
      // One leaf returns against the inner jamb, the other lies flat
      // against the outer bay so all four hanging paintings remain visible.
      screenDoors(g,[s*(h.side-1.829),0,-face+.708],s*pi*.5,1.529,3.505,2,true);
      screenDoors(g,[s*7.297,0,-face+.316],0,1.351,3.582,2,true);
      spandrel(g,[s*2.37,4.516,-face-.136],s===1?0:pi,.973);
      g.bevel(F.slate,[s*6.508,.096,-face],.341,.196,.61,.036);
      g.bevel(F.slate,[s*6.509,.241,-face],.291,.128,.413,.038);
    }
    for(const [x,w] of [[-4.5,3.938],[0,4.456],[4.5,3.938]]){
      g.cube(F.lacquer,[x,4.24,-face],[w,1.57,.266]);
      for(const s of pair)g.panel(F.lotusBand,[x,3.73,-face+s*.155],w,.344,s<0?pi:0);
      screenDoors(g,[x,4.041,-face-.136],pi,w,.934,5);
      screenDoors(g,[x,4.041,-face+.136],0,w,.934,5);
    }
    // Square beams and open ceiling coffers visible from below the arches.
    g.cube(F.painted,[0,5.631,0],[20.417,.22,6.616],blue);
    const unit=1.488;
    for(let j=0;j<4;j++)for(let i=0;i<14;i++){
      const p=(i-6.5)*unit,q=(j-1.5)*unit;
      g.place([p,5.459,q],0,()=>g.panel(F.coffer,[0,0,0],unit,unit),1,pi/2);
      g.cube(F.painted,[p,5.435,q+unit*.5],[unit,.123,.073],jade);
      g.cube(F.painted,[p+unit*.5,5.435,q],[.063,.123,unit],jade);
    }
    for(const side of pair)for(const p of posts)tieBeam(g,[side*p,5.286,.0],6.04,.267,.285,pi/2);
  });
}

function tilework(g:Model){
  const z=face+.039;
  for(const s of pair) {
    const angle=s>0?0:pi;
    tieBeam(g,[0,5.74,s*z],20.95,.514,.714,angle);
    for(let j=-9;j<=9;j++){
      const x=j*1.131;
      tie(g,[x,5.978,z*s],angle,.841,true);
      if(s>0||Math.abs(x)>7){
        g.dome(gold,[x,5.107,s*(z+.157)],[.039,.039,.039],F.gilded,7,5);
      }
    }
    tieBeam(g,[s*10.193,5.744,0],6.211,.497,.699,s*pi*.5);
    for(let j=-2;j<=2;j++)tie(g,[s*10.171,5.969,j*1.014],s*pi*.5,.841,true);
    g.cube(F.lacquer,[0,5.44,s*(z+.011)],[20.911,.099,.579]);
    g.cube(F.gilded,[0,5.381,s*(z+.274)],[20.948,.014,.026],gold);
    tieBeam(g,[0,6.482,s*3.446],21.71,.224,.481,angle,F.beam);
    g.cube(F.lacquer,[0,EAVE-.052,s*3.513],[21.952,.115,.618],deep);
  }
  for(const s of pair)g.cube(F.wall,[s*10.12,6.051,0],[.53,1.367,5.821]);
  // Keep the entire upright board below the projecting rafter tips.
  g.bevel(F.walnut,[0,5.678,4.057],.831,1.239,.213,.036,umber);
  g.cube(F.walnut,[0,5.731,3.702],[.656,.932,.673]);
  crown(g,[0,EAVE,0],23.537,9.103,3.71,{exposed:true,flare:.84,scale:1.042,guards:true,gable:.53,ridge:8.221,glaze:F.clay});
}

export function welcomeGate(studio:Studio,inscribe:Inscribe){
  for(const [name,make,range] of [["Yonghemen / paving",terrace,72],["Yonghemen / doorways",hall,72],["Yonghemen / ridge",tilework,104]] as const){
    const door=studio.landmark(studio.copy(name,studio.shape(name,make),[0,0,h.z]),0,h.z,range);
    if(make===terrace)door.material=studio.workshop.paving();
    if(make===hall)studio.signs.register(door,"雍和門");
    if(make===terrace)for(const s of pair){
      studio.treads.collect(door,0,h.z+s*(h.platform+h.steps*.5),2*h.halfSteps+1.454,h.steps+1.461,h.floor+.013,
        x=>Math.abs(x)<3.6?.055:0);
    }
    studio.outline(door,0,h.z,31,make);
  }
  studio.floor.mark(0,h.z,11.04,3.766,1.201,.438,1,.696);
  inscribe("雍和門",0,5.652,h.z+4.254,.681,1.134);
  for(const s of pair){
    const x=s*7.522,z=.453;
    hanging(studio,"red",[[s*6.722,6.076,-.713,1.109],[s*2.328,6.076,-.713,.985]],56);
    hanging(studio,"bell",[[s*11.29,7.268,-.349,1.089],[s*11.29,7.268,-8.651,1.089]],42);
    const name=s<0?"Bronze guardian / cub":"Bronze guardian / ball";
    const guard=(g:Model)=>{
      makeGuardian(g,s<0);
      for(let i=0;i<g.positions.length;i+=3){
        if(g.surface[i+2]!==F.marble||g.positions[i+1]<.844)continue;
        g.surface[i+2]=F.verdigris;
        for(let j=0;j<3;j++)g.tint[i+j]*=1.28;
      }
    };
    const shape=studio.shape(name,guard);
    studio.outline(studio.limit(studio.copy(name,shape,[x,0,z],-.111*s,.926),x,z,45),x,z,16,guard);
    studio.floor.pier(x,z,.76).mark(x,z,1.172,1.485,.349,.441);
  }
}
