import {LIGHT_HALL as plan,LIGHT_AVENUE as lane,lightPoint} from "../../world/lightHall";
import {paving} from "../../world/footing";
import {Model,Studio,white,gold,pair} from "./studio";
import {finish as F} from "./patina";
import {column,crown,tieBeam,spandrel} from "./canopy";
import {screenDoors} from "./east";
import {apron,upperRoom,balustrade,drumBracket,transom} from "./northern";
import {hanging} from "./hanging";

const {half:w,depth:d,front:front,stair:sw,door:jamb,run,floor:y,eaves:high}=plan;
const quarter=Math.PI/2;
const stone="#c5c2b3",edge="#ced2c5",glint="#f3cb87",lamp="#b8986b",shade="#662417";

function porch(g:Model){
  const base=(front-d-.34)/2,total=d+front+.34;
  g.cube(F.slate,[0,.211,base],[w*2+.43,.493,total-.034]);
  g.bevel(F.marble,[0,y-.092,base],2*w+.608,.18,total,.031,stone);
  g.bevel(F.marble,[0,.076,base],2*w+.665,.162,total+.08,.031,edge);
  g.cube(F.floorboards,[0,y-.008,0],[2*w-.27,.02,2*d-.01],"#debfa6");
  // The landing at the top of the stairs is shared with the open door.
  for(let i=0;i<4;i++){
    const end=y*(4-i)/4,dz=front+run*(i+.5)/4;
    g.bevel(F.marble,[0,end-.064,dz],2*sw+.13,.128,run/4+.048,.015,edge);
    if(i<3)g.cube(F.slate,[0,(end-.123)/2,dz],[2*sw+.152,end-.118,run/4+.014],stone);
    g.cube(F.marble,[0,end-.038,dz+run/8+.031],[2*sw,.014,.019],white);
  }
  for(const side of pair){
    const tilt=Math.atan2(y,run);
    g.cube(F.marble,[side*sw,.405,front+run/2],[.425,.28,Math.hypot(run,y)+.187],white,0,tilt);
    const offset=.097,foot=sw+.016;
    // The west-facing staircase descends in local +Z, all the way
    // out to the end of the curb. Both rails meet on the landing.
    for(let i=0;i<4;i++){
      const dz=run*(i+.5)/4,level=.195+y*(1-dz/run);
      g.cube(F.slate,[side*sw,level*.5-.018,front+dz],[.351,level,run/4+.018],stone);
    }
    balustrade(g,[side*foot,y+.174,front+(run-offset)*.5],-quarter,run+offset,2,y,.79);
    balustrade(g,[side*(foot+w)*.5,y+.014,front-offset],side>0?0:Math.PI,w-foot,3,0,.79,"first");
  }
  // Fine three-colour borders run to the centre of the court. The stone
  // side strips meet the central avenue without a raised trip edge.
  const len=lane.w,centre=plan.x-lane.x;
  g.cube(F.avenue,[0,lane.y-.011,centre],[lane.d,.022,len]);
  for(const s of pair){
    g.cube(F.marble,[s*2.48,.01,centre],[.12,.027,len],edge);
    g.cube(F.slate,[s*2.601,.009,centre],[.129,.029,len]);
  }
}

function doors(g:Model){
  const open=high-y-1.827,span=w-jamb;
  for(const s of pair){
    const mid=s*(w+jamb)/2;
    g.cube(F.wall,[mid,.5*open,d-.136],[span,open+.28,.21]);
    transom(g,[mid,0,d+.035],0,span-.29,open);
    screenDoors(g,[mid,.384,d-.316],Math.PI,span-.352,open-.407,4);
    for(const x of [jamb,w])column(g,[s*x,0,d+.011],high-y-.733,x===w?.27:.312);
    g.place([s*(jamb-.197),0,d-.045],-s*1.435,()=>{
      const cx=-s*.997;
      g.bevel(F.lacquer,[cx,open*.5,0],2.012,open,.168,.031);
      for(const sign of pair){
        g.panel(F.lotusWood,[cx,open*.577,sign*.096],1.72,open*.721,sign<0?Math.PI:0,white,.008);
        for(const yy of [.107,.813,open-.148]){
          g.bevel(F.brass,[cx,yy,sign*.128],2.022,.094,.044,.008,gold);
        }
        for(const turn of pair){
          g.shaft(F.brass,[cx+turn*.887,.183,.116*sign],[cx+turn*.887,open-.147,.116*sign],.019,glint,6);
          if(!g.simple)for(let i=0;i<9;i++){
            g.dome(glint,[cx+turn*.879,.295+i*.551,sign*.119],[.043,.043,.038],F.gilded,9,5);
          }
        }
        const x=cx-s*.536;
        g.panel(F.knobs,[x,1.529,.109*sign],.431,.427,sign>0?0:Math.PI,white,.05);
        g.dome(glint,[x,1.534,.177*sign],[.077,.063,.071],F.gilded,9,5);
        g.torus(F.brass,[x,1.431,.211*sign],.125,.019,gold,true,18,6);
      }
    });
  }
  g.cube(F.lacquer,[0,open+.387,d-.07],[2*w+.23,1.01,.443]);
  g.panel(F.phoenixBand,[0,open+.206,d+.18],2*w,.395);
  g.panel(F.beam,[0,open+.421,d-.32],2*w,.76,Math.PI);
  for(const s of pair)spandrel(g,[s*(jamb-.17),open-.07,d+.143],s<0?0:Math.PI,.886);
}

function room(g:Model){
  porch(g);
  g.place([0,y,0],0,()=>{
    const e=high-y;
    doors(g);
    drumBracket(g,[0,0,d+.27],0,w*2+.934,e,!g.simple);
    for(const s of pair){
      g.cube(F.wall,[s*w,e*.49,0],[.431,e,2*d+.49]);
      for(let k=-1;k<=1;k++){
        const z=k*d*2/3;
        const length=d*2/3-.241;
        transom(g,[s*(w+.234),0,z],s*quarter,length,e-1.34);
        transom(g,[s*(w-.246),0,z],-s*quarter,length,e-1.34,true);
        if(k<1){
          const span=z+d/3;
          column(g,[s*(w+.185),0,span],e-.863,.213,false);
          column(g,[s*(w-.283),0,span],e-.923,.171,false);
        }
      }
      drumBracket(g,[s*w,0,0],s*quarter,2*d+.862,e,false);
    }
    g.cube(F.wall,[0,e*.5,-d],[w*2+.191,e,.422]);
    g.cube(F.walnut,[0,e*.47,-d+.245],[w*2-.44,e*.94,.071],shade);
    for(let i=-2;i<=2;i++){
      const length=2*w/5;
      screenDoors(g,[i*length,1.144,-d-.234],Math.PI,length-.241,e-2.495,3);
      column(g,[(i+.5)*length,.134,-d-.13],e-.746,.219,false);
    }
    drumBracket(g,[0,0,-d],Math.PI,w*2+.77,e,false);
    // The gallery has a double-height well above the standing bronze.
    const roof=e-.671;
    for(const s of pair){
      const front=s>0;
      g.cube(F.walnut,[0,roof+.132,front?3.894:-4.424],[w*2+.098,.242,front?2.159:1.031]);
      g.cube(F.walnut,[s*5.792,roof+.132,-.558],[2.547,.242,6.852]);
    }
    for(let i=-4;i<=4;i++)for(let k=-2;k<=2;k++){
      if(Math.abs(i)<3&&k<2)continue;
      const dw=w*2/9,dd=d*2/5;
      g.place([i*dw,roof,k*dd],0,()=>{
        g.cube(F.walnut,[dw*.5,-.043,0],[.144,.183,dd+.024],shade);
        g.cube(F.lacquer,[0,-.047,dd*.5],[dw,.193,.154],shade);
        g.place([0,0,0],0,()=>g.panel(F.coffer,[0,0,0],dw-.113,dd-.109,0,lamp),1,quarter);
      });
    }
    const upper=high+1.759-y,mid=.5*(upper+roof),loft=upper-roof;
    for(const sign of pair){
      for(let i=0;i<2;i++){
        const span=i?3.438:4.609,edge=i?4.644:sign>0?2.991:4.128;
        const len=span*2;
        g.place([0,0,i?-.562:0],(i?quarter:0)+(sign<0?Math.PI:0),()=>{
          g.cube(F.lacquer,[0,mid,edge],[len+.437,loft+.078,.247],shade);
          for(let k=-2;k<=2;k++) {
            const sx=k*len/5;
            g.panel(F.carving,[sx,mid,edge-.14],len/5-.111,loft-.342,Math.PI,lamp);
            g.bevel(F.lacquer,[sx+len/10,mid,edge-.197],.124,loft+.275,.178,.034);
          }
          tieBeam(g,[0,roof+.037,edge-.054],len+.342,.47,.391,0,F.phoenixBand);
          tieBeam(g,[0,upper-.071,edge-.127],len+.48,.532,.536,0,F.beam);
          for(const yy of [roof+.327,upper-.418])g.cube(F.brass,[0,yy,edge-.166],[len,.042,.067],gold);
        });
      }
      tieBeam(g,[0,roof-.21,sign>0?3.292:-4.284],w*2-.27,.405,.347,0,F.phoenixBand);
      tieBeam(g,[sign*5.824,roof-.389,0],2*d-.261,.364,.318,quarter,F.beam);
    }
  });
}

function roof(g:Model){
  apron(g,high,w-.832,d-.854,2.071,2.455,F.greenTile);
  const level=high+1.759,top=4.129;
  upperRoom(g,[0,level,0],w-.964,d-.74,top,3,false,false);
  const soffit=plan.loft;
  g.cube(F.lacquer,[0,soffit+.17,0],[2*w,.341,2*d],shade);
  // A grid of thirty-five lotus panels catches the top of the fire halo.
  for(let i=-3;i<=3;i++)for(let j=-2;j<=2;j++){
    const pitchX=(2*w-1.92)/7,pitchZ=(2*d-1.43)/5;
    const cx=i*pitchX,cz=j*pitchZ;
    g.place([cx,soffit-.018,cz],0,()=>g.panel(F.coffer,[0,0,0],pitchX-.074,pitchZ-.074,0,lamp),1,quarter);
    g.cube(F.walnut,[cx,soffit-.077,cz+pitchZ*.5],[pitchX,.187,.138],shade);
    g.cube(F.lacquer,[cx+pitchX*.5,soffit-.069,cz],[.162,.224,pitchZ],shade);
  }
  crown(g,[0,level+top,0],2*w+2.872,2*d+2.868,3.111,
    {ridge:3.492,flare:.642,scale:.904,guards:!g.simple,glaze:F.clay});
}

export function lightHall(studio:Studio,plaque:(name:string,x:number,y:number,z:number,w:number,h:number,angle:number)=>void){
  const {x,z}=plan;
  for(const [label,build,radius] of [["Pavilion / open doors",room,28],["Pavilion / glazed eaves",roof,34]] as const){
    const stone=studio.shape(label,build);
    const mesh=studio.landmark(studio.copy(label,stone,[x,0,z],-quarter),x,z,81);
    // Include the raised stone borders all the way to the central path.
    if(build===room){
      studio.signs.register(mesh,"照佛樓");
      const start=lane.x-lane.w*.5;
      studio.treads.collect(mesh,lane.x+run*.5,z,lane.w+run+1.477,2*sw+1.117,y+.004,
        (x,z)=>x<start?paving(x,z):0);
    }
    studio.outline(mesh,x,z,radius,build);
  }
  studio.floor.paving(lane.x,lane.z,lane.w,lane.d,lane.y);
  studio.floor.mark(x,z,2*d+.981,2*w+.39,3.08,.712,.93);
  studio.floor.mark(x-front-run*.5,z,run+1.013,2*sw+.918,1.8,.44,.88);
  for(const s of pair)for(const p of [jamb,w])studio.floor.pier(x-d,z+p*s,.517);
  plaque("照佛樓",x-d-1.076,high-1.164,z,3.637,1.064,-quarter);
  hanging(studio,"ivory",pair.map(s=>[...lightPoint(s*(w+jamb)*.5,high-1.421,d+.792),1.25]));
  hanging(studio,"red",pair.map(s=>[...lightPoint(s*(jamb-.571),high-1.659,d+.547),.854]));
  hanging(studio,"jade",pair.map(s=>[...lightPoint(s*(w+1.446),high+.062,d+1.517),.944]));
  hanging(studio,"ivory",pair.map(s=>[...lightPoint(s*5.21,high-1.323,2.386),.882]));
}
