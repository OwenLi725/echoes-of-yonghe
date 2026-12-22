import {CanvasTexture} from "three";

// A line of pearls and two courses of chased petals. One sheet of
// monochrome ink serves every size and light colour in the courtyard.
export function lotusLight(){
  const paper=document.createElement("canvas");
  paper.width=paper.height=512;
  const c=paper.getContext("2d");
  if(!c)throw new Error("Cannot paint the lotus");
  c.translate(256,256);
  c.fillStyle=c.strokeStyle="white";
  c.lineJoin=c.lineCap="round";
  const bead=(x:number,y:number,r:number,a:number)=>{
    c.globalAlpha=a;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  };
  const lip=(radius:number,w:number,a:number)=>{
    c.globalAlpha=a;c.lineWidth=w;c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.stroke();
  };
  const light=c.createRadialGradient(0,0,97,0,0,242);
  for(const [t,a] of [[0,0],[.4,.122],[.621,.186],[1,0]])
    light.addColorStop(t,"rgba(255,255,255,"+a+")");
  c.save();
  c.fillStyle=light;
  c.fillRect(-256,-256,512,512);
  c.restore();
  lip(103,2.1,.42);lip(117,4,.79);lip(123,1.52,.62);
  for(let i=0;i<80;i++){
    c.rotate(Math.PI/40);
    bead(0,-110,i%5?1.763:2.667,i%5?.704:1);
  }
  for(let i=0;i<16;i++){
    c.rotate(Math.PI/8);
    c.beginPath();c.moveTo(0,-123);
    for(const s of [-1,1]){
      if(s>0)c.moveTo(0,-123);
      c.bezierCurveTo(s*40,-150,s*27,-175,s*10,-192);
      c.quadraticCurveTo(s*2,-202,0,-214);
    }
    c.globalAlpha=.157;c.fill();
    c.globalAlpha=.879;c.lineWidth=3.186;c.stroke();
    for(const s of [-1,1]){
      c.beginPath();c.moveTo(s*5,-138);
      c.bezierCurveTo(s*24,-153,s*19,-169,s*5,-186);
      c.lineWidth=1.976;c.globalAlpha=.844;c.stroke();
    }
    c.beginPath();c.moveTo(0,-183);
    c.quadraticCurveTo(-11,-167,0,-151);
    c.quadraticCurveTo(11,-167,0,-183);
    c.globalAlpha=.932;c.fill();
    bead(0,-144,2.74,.94);
    c.save();c.rotate(Math.PI/16);
    c.beginPath();c.moveTo(-14,-182);
    c.quadraticCurveTo(-4,-202,0,-223);
    c.quadraticCurveTo(4,-202,14,-182);
    c.lineWidth=2.603;c.globalAlpha=.758;c.stroke();
    bead(0,-181,3.713,.829);
    bead(0,-232,3.254,.911);
    c.restore();
  }
  lip(243,2.63,.547);lip(249,1.86,.381);
  const texture=new CanvasTexture(paper);
  texture.anisotropy=4;
  return texture;
}

const ease=(t:number)=>t<=0?0:t>=1?1:t*t*(3-2*t);
export function lotusProfile(t:number,size:number,reduced:boolean){
  const scale=reduced?.52+.362*size:.514+size*(.061+.423*(1-(1-t)**3)+.269*t);
  const opacity=.886*ease(t/.222)*(1-ease((t-.257)/.743));
  return {scale,opacity};
}
