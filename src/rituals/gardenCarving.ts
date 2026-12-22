import cuts from "../assets/palace/blockInk.bin?url&inline";
import {leafWidth,leafHeight,openBlocks} from "./blockLines";
import {KAI} from "./inscription";
import {plants,plates,type Plant,type Chop} from "./gardenPress";
type Pen=CanvasRenderingContext2D;

let ink:Uint8Array[]|undefined;
const outlines=new Map<Plant,HTMLCanvasElement>();

// Share each translucent stencil across the stone, the mounted
// impressions and the visitor's paper. Draw all inscriptions live.
function coverage(index:number){
  if(!ink){
    const payload=atob(cuts.slice(cuts.indexOf(",")+1));
    const data=new Uint8Array(payload.length);
    for(let i=0;i<data.length;i++)data[i]=payload.charCodeAt(i);
    ink=openBlocks(data);
  }
  return ink[index];
}

function frieze(c:Pen){
  c.save();
  c.lineWidth=4;
  c.strokeRect(6,6,500,928);
  c.lineWidth=1.65;c.strokeRect(13,13,486,914);
  for(const a of [-1,1])for(const b of [-1,1]){
    c.save();
    c.translate(256,470);c.scale(a,b);c.translate(-256,-470);
    c.beginPath();c.lineWidth=2.75;
    c.moveTo(104,21);c.lineTo(43,21);c.lineTo(43,43);c.lineTo(21,43);c.lineTo(21,21);
    c.lineTo(35,21);c.lineTo(35,35);c.lineTo(28,35);c.lineTo(28,28);
    c.moveTo(21,43);c.lineTo(21,113);c.stroke();
    c.restore();
  }
  c.restore();
}
function cloud(c:Pen,x:number,y:number,s:number){
  c.save();c.translate(x,y);c.scale(s,s);c.lineWidth=2.05;
  c.beginPath();c.moveTo(56,0);
  c.bezierCurveTo(25,-3,5,5,0,-7);c.bezierCurveTo(-5,-18,9,-24,16,-16);
  c.bezierCurveTo(12,-45,56,-46,56,-20);
  c.bezierCurveTo(65,-30,81,-24,81,-16);
  c.bezierCurveTo(84,-3,71,-7,52,-7);
  c.lineTo(-9,-7);c.moveTo(-44,0);c.lineTo(-14,0);
  c.moveTo(35,-31);c.bezierCurveTo(43,-34,51,-23,47,-17);
  c.bezierCurveTo(43,-11,34,-13,37,-20);c.stroke();c.restore();
}
function stencil(k:Plant){
  if(outlines.has(k))return outlines.get(k)!;
  const p=plants.indexOf(k),entry=plates[k];
  const canvas=document.createElement("canvas");
  canvas.width=512;canvas.height=940;
  const c=canvas.getContext("2d")!;
  const source=coverage(p),bytes=c.createImageData(leafWidth,leafHeight);
  for(let i=0;i<source.length;i++)bytes.data[4*i+3]=source[i];
  c.putImageData(bytes,27,221);
  outlines.set(k,canvas);
  frieze(c);
  c.textAlign="center";c.textBaseline="middle";c.fillStyle=c.strokeStyle="#000";
  // Keep the first two poem columns in the open sky above the boughs.
  c.font="600 67px "+KAI;
  for(const [j,line] of entry.verse.entries()){
    for(let r=0;r<4;r++)c.fillText(line[r],423-j*84,95+r*77+j*36,73);
  }
  c.beginPath();
  c.lineWidth=2.45;
  c.roundRect(66,56,58,113,23);
  c.stroke();
  c.lineWidth=1.34;c.beginPath();c.roundRect(71,61,48,103,19);c.stroke();
  c.font="600 37px "+KAI;c.fillText(entry.season,95,93,40);c.fillText(entry.plant,95,136,40);
  cloud(c,209,99,.86);cloud(c,164,186,.57);
  c.fillRect(153,104,46,1.6);c.fillRect(212,181,75,1.7);
  return canvas;
}

export function gardenLetter(c:Pen,k:Plant,x:number,y:number,w:number,h:number,hue:string){
  const line=stencil(k),copy=document.createElement("canvas");
  copy.width=line.width;copy.height=line.height;
  const t=copy.getContext("2d")!;
  t.drawImage(line,0,0);
  t.globalCompositeOperation="source-in";t.fillStyle=hue;
  t.fillRect(0,0,line.width,line.height);
  c.drawImage(copy,x,y,w,h);
}

// The three cinnabar impressions are cut in relief, intaglio and free
// outline. None uses a personal name or any part of the visitor's wishes.
export function signature(c:Pen,k:Plant,stamp:Chop,x:number,y:number,size:number){
  c.save();c.translate(x,y);c.scale(size/100,size/100);
  const red="#b43323",rice="#f9e6bd",round=stamp==="round",leaf=stamp==="leaf";
  c.rotate(leaf?.061:round?-.073:-.045);
  c.fillStyle=round?rice:red;c.strokeStyle=red;c.lineWidth=5;
  c.beginPath();
  if(round)c.arc(0,0,47,0,2*Math.PI);
  else if(leaf){
    c.moveTo(-29,60);c.bezierCurveTo(-56,27,-51,-35,32,-63);
    c.bezierCurveTo(54,1,32,43,-29,60);c.closePath();
  }else c.roundRect(-46,-46,92,92,7);
  c.fill();c.stroke();
  c.save();c.scale(.916,.916);c.strokeStyle=round?red:rice;c.lineWidth=2;
  if(round){c.beginPath();c.arc(0,0,44,0,2*Math.PI);c.stroke()}
  else if(!leaf){c.beginPath();c.roundRect(-44,-44,88,88,5);c.stroke()}
  else {
    c.beginPath();c.moveTo(-25,50);c.bezierCurveTo(-47,20,-37,-32,27,-48);
    c.bezierCurveTo(43,-2,28,29,-25,50);c.stroke();
  }
  c.restore();
  c.fillStyle=round?red:rice;c.textAlign="center";c.textBaseline="middle";
  if(!round&&!leaf){
    c.font="700 37px "+KAI;
    for(const [i,ch] of [..."雍和拾音"].entries())c.fillText(ch,19-(i>>1)*38,-17+(i%2)*37,39);
  }else{
    c.font=(leaf?"700 27px ":"700 34px ")+KAI;
    c.fillText(plates[k].mark[0],leaf?7:0,-15,36);
    c.fillText(plates[k].mark[1],leaf?-7:0,16,36);
  }
  c.restore();
}
