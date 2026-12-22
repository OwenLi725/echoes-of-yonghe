import * as T from "three";
import {tau} from "./carver";

// Cinnabar under black lacquer. Draw the cracks before the shell and gold
// dust. The fine grain is fixed on the instrument, including at a glancing
// angle. No light, string or bridge is painted onto this panel.
export function inkAndShell(){
  const paper=document.createElement("canvas"),c=paper.getContext("2d")!;
  const W=paper.width=2048,H=paper.height=512;
  const wash=c.createLinearGradient(0,0,0,H);
  for(const [at,color]of [[0,"#773627"],[.044,"#461f1f"],[.19,"#321c22"],[.43,"#201b20"],
    [.61,"#281a1c"],[.78,"#381f20"],[.96,"#311917"],[1,"#612620"]] as const)wash.addColorStop(at,color);
  c.fillStyle=wash;c.fillRect(0,0,W,H);
  let seed=812174;
  const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  c.lineCap=c.lineJoin="round";
  function trace(d:string,ink:string,w:number,a=1){
    c.globalAlpha=a;c.lineWidth=w;c.strokeStyle=ink;c.stroke(new Path2D(d));
  }
  function fill(d:string,ink:string,a=1){
    c.globalAlpha=a;c.fillStyle=ink;c.fill(new Path2D(d));
  }
  function dot(x:number,y:number,r:number,ink:string,a=1){
    c.globalAlpha=a;c.fillStyle=ink;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  for(let i=0;i<957;i++){
    const x=next()*W,y=next()*H;
    c.lineWidth=.25+next()*2.9;
    c.strokeStyle=i%2?"#ef8c45":"#0b070b";c.globalAlpha=.034+.058*next();
    c.beginPath();c.moveTo(x,y);
    c.bezierCurveTo(x+147,y+5,x-248,y+8,x-384,y-2);c.stroke();
  }
  // Alternate broad fractures and hairline branches, broken by wear.
  for(let k=0;k<110;k++){
    let x=k*18.6+next()*29,y=k%2?-2:next()*H;
    const spread=.41+1.6*next();
    const d=new Path2D();d.moveTo(x,y);
    const reach=H*next();
    for(let i=0;i<reach&&y<H;i+=19){
      const a=x-7+14*next(),b=y+10+next()*15;
      d.quadraticCurveTo(x-3+6*next(),y+10,a,b);
      if(next()<.185){d.lineTo(a+17*next(),b-11);d.moveTo(a,b)}
      x=a;y=b;
    }
    c.save();c.lineWidth=spread;c.globalAlpha=.5;c.strokeStyle="#0c0509";c.stroke(d);
    c.translate(1,0);c.globalAlpha=.206;c.strokeStyle="#f79d72";c.lineWidth=spread*.683;c.stroke(d);c.restore();
  }
  const ochre="#c88743",pearl="#b0d1bf",gold="#ebbd79",dark="#763a2d",red="#e45f39";
  for(let i=0;i<7982;i++){
    const x=next()*W,y=next()*H;
    dot(x,y,.23+1.11*next(),i%3?ochre:gold,.08+.486*(Math.abs(y-H/2)/(H/2))**3);
  }
  // Two streams around the tail and shoulder. The reflection of the moon
  // is interrupted by each swell.
  for(const side of [1,-1]){
    c.save();
    if(side<0){c.translate(W,H);c.scale(-1,-1)}
    for(let j=0;j<7;j++){
      const path=new Path2D();
      for(let x=0;x<1831;x+=8){
        const y=461+j*5.7+11*Math.sin(x*.021+j*.07)+Math.cos(x*.037-j*.15)*4-13*Math.cos(x*.009-.57);
        if(!x)path.moveTo(0,y);else path.lineTo(x,y);
      }
      c.lineWidth=j%3===0?2.36:1.04;c.globalAlpha=j%2?.484:.691;
      c.strokeStyle=j%3?ochre:pearl;c.stroke(path);
    }
    c.restore();
  }
  function cloud(){
    trace("M-113 1C-88 30-56 17-52 4C-51-7-72-9-67 3C-58 14-30 1-29-8C-13-40 24-28 15-12C14-4-3-7 2-17C16-28 32-19 31-4Q57-29 86-9Q107 3 117-6",gold,2.1,.843);
    trace("M-106 10Q-72 38-42 12Q-10-14 3 2Q16 10 43-7Q59-19 82-8Q107 5 127-1",pearl,1.44,.63);
    trace("M-42 22Q-26 10-13 9Q14 19 43 2Q56-8 83-1",ochre,1.97,.676);
  }
  for(const [x,y,a,s]of [[372,214,-.45,1.4],[216,386,.11,.874],[1484,371,.08,1.33],[1658,114,.2,.96],[666,417,.08,.723]]){
    c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);cloud();c.restore();
  }
  function crane(x:number,y:number,a:number,k:number){
    c.save();c.translate(x,y);c.rotate(a);c.scale(k,k);
    const plume=c.createLinearGradient(0,-91,53,92);
    for(const [v,col]of [[0,"#efc581"],[.39,"#9cc7c3"],[.64,"#f1e7c7"],[1,"#93a9af"]] as const)plume.addColorStop(v,col);
    for(const side of [1,-1]){
      c.save();c.scale(side===1?1:.882,side*.894);c.rotate(.124*side);
      for(let i=0;i<9;i++){
        c.save();c.translate(-4+4*i,-2);c.rotate(-.05*i);
        const t=53-i*2.08;
        const path="M0 0 Q"+(-t*.45)+" -23 "+(-t*.522)+" -41 Q"+(-t*.67)+" -71 "+(i*.73-5)+" "+(-99+i*2.44)+" Q-6 -75 3 -55 Q21 -24 0 0";
        c.globalAlpha=.95;c.fillStyle=i<2?dark:plume;c.fill(new Path2D(path));
        trace(path,gold,1.3);trace("M0 -7 Q-9 -32 -9 -43 Q-16 -75 -2 -92",i<2?ochre:"#5a787a",1.3,.87);
        c.restore();
      }
      c.restore();
    }
    const body="M-25 -2Q-8 -15 20 -10Q36 -10 59 -19Q79 -27 91 -17L99 -13L81 -10C57 -15 42 -3 25 6Q4 14 -25 2L-46 -1Z";
    c.globalAlpha=1;c.fillStyle=plume;c.fill(new Path2D(body));trace(body,gold,2);
    fill("M81 -16L128 -15L86 -10",ochre);dot(78,-16,3.8,"#352121");dot(76,-17,1.31,gold);
    fill("M63 -22Q78 -30 90 -18Q76 -21 63 -19",red);trace("M-11 0Q-39 -2-88 7L-101 4M-15 2Q-39 6-84 11L-96 15",gold,2.51);
    c.restore();
  }
  crane(261,288,-.419,1.064);crane(415,178,-.246,.706);
  for(let i=0;i<9;i++){
    const x=1294+55*i,y=400-21*i+12*Math.sin(i);
    trace("M"+x+" "+y+"q11 -8 19 1q8 -11 23 -10",i%2?gold:pearl,2.5);
  }
  // Crescent moon in thin, slightly mismatched silver strips.
  fill("M1609 166A74 74 0 1 0 1713 241A80 80 0 0 1 1609 166",pearl,.85);
  trace("M1609 166A74 74 0 1 0 1713 241",gold,2.6,.95);
  for(let i=0;i<7;i++)trace("M"+(1554+i*8)+" "+(323+i*6)+"q34 3 "+(102-14*i)+" -4",gold,1.98,.68);
  const texture=new T.CanvasTexture(paper);
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;
  return texture;
}

// Brocade under the sound box, two interlaced gilt vines and eight-petal
// blossoms. Keep the warp in the same direction along the full length.
export function riverCloth(){
  const o=document.createElement("canvas");
  o.width=2048;o.height=660;
  const c=o.getContext("2d")!,W=o.width,H=o.height;
  const fill=c.createLinearGradient(0,0,0,H);
  for(const [d,colour] of [[0,"#122a38"],[.11,"#10474c"],[.27,"#233743"],[.49,"#0e2429"],
    [.68,"#0f3441"],[.90,"#194a56"],[.997,"#23272f"]] as const)fill.addColorStop(d,colour);
  c.fillStyle=fill;c.fillRect(0,0,W,H);
  c.lineCap=c.lineJoin="round";
  function trace(colour:string,width:number){
    c.globalAlpha=1;c.lineWidth=width;c.strokeStyle=colour;c.stroke();
  }
  for(const lower of [false,true]){
    c.save();
    if(lower){c.translate(W,H);c.rotate(Math.PI)}
    for(let i=0;i<16;i++){
      c.save();c.translate(i*128,0);
      for(const s of [-1,1]){
        c.beginPath();c.moveTo(0,90);c.bezierCurveTo(32,90-s*44,96,90-s*44,128,90);
        c.bezierCurveTo(94,90-s*20,42,90-s*28,0,90);
        c.fillStyle=s===1?"#417c71":"#396977";c.fill();
        trace(s===1?"#c6924e":"#ae733d",1.82);
      }
      c.translate(64,91);
      for(let j=0;j<8;j++){
        c.rotate(Math.PI/4);c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-12,-7,-9,-18,0,-23);
        c.bezierCurveTo(10,-18,11,-7,0,0);
        c.fillStyle=i%2?"#c06141":"#3f7d76";c.fill();
        trace("#d1a462",2.4);
      }
      c.fillStyle=i%2?"#6aab98":"#e6b75a";c.beginPath();c.arc(0,0,7,0,tau);c.fill();
      c.restore();
    }
    for(const y of [5,11,45,138,143]){
      c.fillStyle=y===45?"#a46836":"#d4b674";c.fillRect(0,y,W,3);
    }
    c.restore();
  }
  for(let i=0;i<W;i+=2){
    c.globalAlpha=.095;c.fillStyle=i%12?"#edd4a1":"#172676";c.fillRect(i,0,.7,H);
  }
  c.globalAlpha=.19;
  for(let i=0;i<H;i+=3){c.fillStyle="#130c11";c.fillRect(0,i,W,1.3)}
  const t=new T.CanvasTexture(o);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
  return t;
}
