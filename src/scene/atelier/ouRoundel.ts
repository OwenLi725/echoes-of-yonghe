import * as T from "three";
import {tau} from "./carver";

// Cobalt and copper-red underglaze. All five roundels share a single
// sheet. Work from washes to outlines, leaving the porcelain as white.
export function underglaze(){
  const tile=512;
  const paper=document.createElement("canvas");
  paper.width=tile*5;paper.height=tile;
  const c=paper.getContext("2d")!;
  c.lineCap=c.lineJoin="round";
  const blue="#184b7b",sky="#5390a0",ocean="#0a495a",reef="#71782b";
  const coral="#cb4837",ruby="#9f3021",gold="#c58e34",ivory="#fff4cc";
  const mark=(path:string,fill:string,alpha=1,line="",w=1)=>{
    const p=new Path2D(path);
    c.globalAlpha=alpha;
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(line){c.lineWidth=w;c.strokeStyle=line;c.stroke(p)}
  };
  const arc=(x:number,y:number,r:number,fill:string,a=1,line="",w=1)=>{
    c.globalAlpha=a;c.beginPath();c.arc(x,y,r,0,tau);
    if(fill){c.fillStyle=fill;c.fill()}
    if(line){c.lineWidth=w;c.strokeStyle=line;c.stroke()}
  };
  const stem=(path:string,ink:string,w:number,a=1)=>mark(path,"",a,ink,w);
  const rotate=(n:number,artist:(i:number)=>void)=>{
    for(let i=0;i<n;i++){c.save();c.rotate(tau*i/n);artist(i);c.restore()}
  };
  const fish=(k:number)=>{
    const tone=k?coral:blue,dark=k?ruby:ocean;
    mark("M-9-53Q14-75 21-55L1-43Q22-35 22-23Q1-24-11-40",tone,.864,dark,1.8);
    mark("M-40-28C-46-55-23-62 7-46C-2-42-10-25-40-28Z",tone,.93,dark,2);
    mark("M-38-31Q-43-55-12-47Q-34-39-29-32Z",ivory,.74);
    mark("M-23-32Q-14-14-2-18L-12-36",tone,.83,dark,1.1);
    stem("M-27-50Q-12-42-24-31",dark,2.1);
    for(let j=0;j<3;j++)stem("M"+(-18+j*6)+" -48q5 4 0 9",ivory,1.22,.71);
    arc(-33,-39,3,ivory);arc(-33,-39,1.83,dark);
    stem("M-40-30Q-50-25-47-19M-43-36Q-59-37-52-23",dark,1.29);
    for(let j=0;j<4;j++)arc(-41-j*6,-15+j*6,2.5-j*.42,"",.86,tone,1.08);
  };
  const bamboo=()=>{
    c.rotate(-.227);
    for(let i=0;i<2;i++){
      const flip=i?-1:1;
      c.save();c.scale(flip,i?.71:1);c.translate(i?0:-17,i?19:0);
      stem("M-16 67Q-6 28-10 6Q-10-31 6-59",ocean,i?3.11:5,.79);
      for(const [x,y,a] of [[-13,42,-1],[-9,9,1],[-8,-19,-1],[-1,-46,1]]){
        c.save();c.translate(x,y);
        stem("M-4 0L4 0",ivory,2);
        c.scale(a,1);
        stem("M0-2Q19-12 30-8",ocean,1.7);
        c.translate(25,-8);
        for(let j=-1;j<3;j++){
          c.save();c.rotate(j*.679+.071);
          mark("M0 0Q8-7 32-2Q14 5 0 0",j%2?ocean:reef,.848);
          c.restore();
        }
        c.restore();
      }
      c.restore();
    }
  };
  const lotus=()=>{
    const blooms=["M0 33C-36 29-34-9 0-58C30-11 38 31 0 33Z",
      "M0 33Q-55 38-54-26Q-11-28 0 33","M0 33Q-36 51-69 7Q-34 2 0 33"];
    mark(blooms[0],coral,.866,ruby,1.88);
    for(const s of [-1,1]){
      c.save();c.scale(s,1);
      stem("M2 25Q-16-3-1-49",gold,1.88);
      mark(blooms[1],ivory,.935,ruby,2.75);
      mark("M-5 30Q-42 26-51-20Q-21-19-5 30",coral,.803);
      mark(blooms[2],ruby,.91,gold,2.39);
      stem("M-4 31Q-37 33-61 10",ivory,1.8);
      mark("M-2 42Q-35 32-47 50Q-10 60-2 42",ocean,.792);
      c.restore();
    }
    arc(0,22,10,gold);
    for(let j=0;j<6;j++)arc(Math.cos(j*tau/6)*6,22+Math.sin(j*tau/6)*6,1.16,ruby);
    stem("M0 35Q-8 43-2 65",ocean,3.8);
  };
  const flower=()=>{
    for(let j=0;j<3;j++){
      c.rotate(.248);
      rotate(12,()=>{
        mark("M-4 4Q-28-43 0-72Q24-47 5 4",j%2?ivory:"#ebc276",.918,ocean,2.2);
        stem("M1 0Q-7-40 0-60",gold,1.6);
      });
      c.scale(.702,.702);
    }
    arc(0,0,31,gold,1,ocean,5);
    rotate(8,()=>arc(0,24,3.1,ruby));
  };
  function swallow(){
    c.rotate(-.293);
    mark("M-5-12Q-18-54-63-62Q-28-42-34-8L-11 8L-30 52L-1 25L31 52L11 7L30-3Q21-33 56-57Q22-49 6-12",blue,1,ocean,1.634);
    arc(0,-11,11,ocean);arc(-3,-8,6,coral);arc(-5,-15,2,ivory);
    mark("M-7-10L-21-17L-8-16",ruby);
    mark("M-5-1Q-14 3-2 22Q14 1 4-2Q0 3-5-1",ivory);
    for(let j=0;j<4;j++){
      c.save();c.rotate(.92+j*.428);c.translate(0,-57);
      rotate(5,()=>arc(0,6,4.2,coral,.813));arc(0,0,2,gold);c.restore();
    }
  }
  for(const [i,picture] of [()=>rotate(2,fish),bamboo,lotus,flower,swallow].entries()){
    c.save();c.translate((i+.5)*tile,tile*.5);c.scale(2.56,2.56);
    const ink=i===0||i===2?blue:i===4?ruby:ocean;
    arc(0,0,91,"",.939,ink,3.1);arc(0,0,83,"",.857,gold,1.74);
    rotate(32,j=>arc(0,87,1.41,j%4?ink:gold,.77));
    c.save();c.beginPath();c.arc(0,0,81,0,tau);c.clip();picture();c.restore();
    c.restore();
  }
  const paint=new T.CanvasTexture(paper);
  paint.colorSpace=T.SRGBColorSpace;paint.flipY=false;paint.anisotropy=4;
  return paint;
}
