import * as T from "three";
import type {WearableAuraId} from "../../types/sanctuary";
import {tau} from "./carver";

const glazes={
  "hidden-cat":["#fac459","#ff7f18"],"hidden-gold":["#fff2a7","#ffb725"],
  "hidden-dragon":["#95ffe6","#20d782"],"xiexiu-void":["#dcc4ff","#9c62fd"],
  "xiexiu-crimson":["#ffd871","#ff341a"]
};
const wheel=new Map<string,T.Texture>();

// The five public motifs are shared across visitors. The transparent
// centre leaves the feet, their contact shadow and step direction clear.
export function aureole(id:Exclude<WearableAuraId,"">){
  if(typeof document==="undefined")return null;
  const prior=wheel.get(id);if(prior)return prior;
  const size=768;
  const paper=document.createElement("canvas");paper.width=paper.height=size;
  const ctx=paper.getContext("2d")!;
  const [gold,ink]=glazes[id];
  const seal=id==="hidden-gold"||id==="xiexiu-crimson";
  const lotus=id==="hidden-cat";
  ctx.translate(size/2,size/2);
  const light=ctx.createRadialGradient(0,0,87,0,0,382);
  light.addColorStop(0,ink+"00");light.addColorStop(.49,ink+"3b");
  light.addColorStop(.704,ink+"64");light.addColorStop(1,ink+"00");
  ctx.fillStyle=light;
  ctx.fillRect(-384,-384,768,768);
  ctx.strokeStyle=ink;ctx.lineWidth=4;
  ctx.shadowColor=ink;ctx.shadowBlur=14;
  const ring=(radius:number,width:number,hue:string)=>{
    ctx.beginPath();ctx.lineWidth=width;ctx.strokeStyle=hue;
    ctx.arc(0,0,radius,0,tau);ctx.stroke();
  };
  ring(294,14,ink);ring(294,4,"#fff8d6");ring(209,5,gold);ring(196,2,gold);
  ring(309,2,gold);
  ctx.strokeStyle=gold;
  ctx.lineWidth=6;
  const n=seal?8:lotus?12:16;
  for(let i=0;i<n;i++){
    ctx.save();ctx.rotate(i*tau/n);
    ctx.fillStyle=gold;
    if(seal){
      const lines=[7,3,5,1,0,4,2,6][i];
      for(let j=0;j<3;j++){
        const y=-236-j*19;
        if((lines&(1<<j))===0){
          ctx.fillRect(-55,y,43,9);ctx.fillRect(12,y,43,9);
        }else ctx.fillRect(-55,y,110,9);
      }
    }else{
      ctx.beginPath();
      ctx.moveTo(0,-212);
      ctx.bezierCurveTo(-18,-224,-42,-246,0,-284);
      ctx.bezierCurveTo(42,-246,18,-224,0,-212);
      ctx.stroke();
      ctx.beginPath();ctx.ellipse(0,-246,6,18,0,0,tau);ctx.fill();
    }
    ctx.beginPath();ctx.moveTo(-16,-312);ctx.lineTo(0,-353);ctx.lineTo(16,-312);
    ctx.lineTo(0,-320);ctx.closePath();ctx.fill();
    ctx.rotate(.5*tau/n);
    for(const side of [-1,1]){
      ctx.beginPath();ctx.moveTo(0,-352);
      ctx.quadraticCurveTo(side*13,-320,side*44,-316);ctx.stroke();
    }
    ctx.beginPath();ctx.arc(0,-271,8,0,tau);ctx.fill();
    ctx.restore();
  }
  const t=new T.CanvasTexture(paper);
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  t.name="Light on the path";
  wheel.set(id,t);
  return t;
}
