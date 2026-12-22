import titles from "../assets/palace/printTitles.json";
import type {HallPlates,Plate} from "../scene/atelier/plateRelief";

type Pen=CanvasRenderingContext2D;
type Dye={name:string;paper:string;edge:string;leaf:string;light:string;shade:string;mark:string};
export const palettes:readonly Dye[]=[
  {name:"青金",paper:"#143338",edge:"#091d27",leaf:"#edbf72",light:"#ffffcd",shade:"#aa6b33",mark:"#a63b23"},
  {name:"朱砂",paper:"#952d20",edge:"#571918",leaf:"#ffcc75",light:"#fff2b6",shade:"#dc8c38",mark:"#441616"},
  {name:"墨拓",paper:"#f4e3ba",edge:"#d5b994",leaf:"#3e2720",light:"#1b1314",shade:"#805943",mark:"#b43522"}
];
const W=1800,H=2496;
const outlines=titles as Record<string,{x:number;y:number;w:number;h:number;d:string}>;
function cloth(w:number,h:number){
  const c=document.createElement("canvas");c.width=w;c.height=h;
  return c.getContext("2d",{willReadFrequently:true})!;
}

function oldPaper(c:Pen,seed:number){
  const roll=()=>{seed=seed*16807%2147483647;return seed/2147483647};
  const bits=cloth(448,448),dust=bits.createImageData(448,448);
  for(let i=0;i<dust.data.length;i+=4){
    const value=roll()<.48?12:255;
    dust.data[i]=dust.data[i+1]=dust.data[i+2]=value;
    dust.data[i+3]=roll()>.824?roll()*17:0;
  }
  bits.putImageData(dust,0,0);
  c.fillStyle=c.createPattern(bits.canvas,"repeat")!;
  c.fillRect(0,0,W,H);
  for(let j=0;j<20;j++){
    c.strokeStyle=j%2?"#fff1c021":"#1c130a1a";c.lineWidth=.2+roll()*.8;c.beginPath();
    for(let k=0;k<343;k++){
      const x=roll()*W,y=roll()*H,a=roll()*Math.PI,size=2+roll()*14;
      c.moveTo(x,y);c.lineTo(x+Math.sin(a)*size,y+Math.cos(a)*size);
    }
    c.stroke();
  }
}

function script(c:Pen,text:string,x:number,y:number,sz:number,gap:number,ink:string|CanvasGradient){
  const run=[...text];
  for(let i=0;i<run.length;i++){
    const ch=outlines[run[i]];
    const k=sz/Math.max(411,ch.w,ch.h);
    c.save();c.translate(x+(i-(run.length-1)*.5)*gap,y);c.scale(k,k);
    c.translate(-ch.x,-ch.y);c.fillStyle=ink;c.fill(new Path2D(ch.d));
    c.restore();
  }
}

function frame(c:Pen,d:Dye){
  c.strokeStyle=d.leaf;
  for(const [x,b] of [[43,3.8],[54,1.3],[88,2],[97,1.2]]){
    c.lineWidth=b;c.strokeRect(x,x,W-x*2,H-x*2);
  }
  c.save();
  c.translate(W/2,H/2);
  for(const s of [-1,1])for(const v of [-1,1]){
    c.save();c.scale(s,v);
    c.translate(-W/2,-H/2);
    c.lineWidth=3.3;
    c.stroke(new Path2D("M70 249V71H249 M110 305V162H159V110H306 M129 191V130H201 M151 182H181V151H151Z"));
    c.restore();
  }
  c.restore();
  for(const [y,b] of [[343,4],[352,1.4],[1906,1.4],[1915,4],[2208,2]]){
    c.lineWidth=b;c.beginPath();c.moveTo(132,y);c.lineTo(W-132,y);c.stroke();
  }
  c.lineWidth=2;c.strokeRect(125,353,1550,1551);
}

function gild(block:Plate,d:Dye){
  const {width:w,height:h,ink}=block;
  const c=cloth(w,h),pixels=c.createImageData(w,h);
  for(let i=0;i<ink.length;i++)pixels.data[4*i+3]=ink[i];
  c.putImageData(pixels,0,0);
  const gold=c.createLinearGradient(w*.07,0,w*.91,h*.8);
  gold.addColorStop(0,d.leaf);gold.addColorStop(.159,d.light);
  gold.addColorStop(.309,d.leaf);gold.addColorStop(.524,d.light);
  gold.addColorStop(.67,d.leaf);gold.addColorStop(.754,d.shade);
  gold.addColorStop(.868,d.light);gold.addColorStop(1,d.leaf);
  c.globalCompositeOperation="source-in";c.fillStyle=gold;c.fillRect(0,0,w,h);
  return c.canvas;
}

function signature(c:Pen,d:Dye){
  c.save();c.translate(1205,2308);c.rotate(-.048);
  c.fillStyle=d.mark;c.fillRect(-57,-57,114,114);
  c.strokeStyle="#ffe19f";c.lineWidth=2.7;c.strokeRect(-51,-51,102,102);
  for(const [i,t] of [..."雍和拾音"].entries()){
    script(c,t,22-(i>>1)*44,-22+(i%2)*44,42,45,"#ffe7a4");
  }
  c.restore();
}

function bloom(page:HTMLCanvasElement,d:Dye){
  const c=page.getContext("2d")!,s=310;
  const pixels=c.getImageData(384-s/2,192-s/2,s,s).data;
  const ink=new Uint8ClampedArray(s*s);
  for(let j=0;j<s;j++)for(let i=0;i<s;i++){
    if(Math.hypot(i-155,j-155)>145)continue;
    const p=j*s+i;
    ink[p]=(pixels[p*4]-26)*1.21;
  }
  return gild({width:s,height:s,ink},d);
}

function corner(c:Pen,x:number,y:number,rotation:number,flower:HTMLCanvasElement,d:Dye){
  c.save();
  c.translate(x,y);
  c.rotate(rotation);
  c.fillStyle=d.edge;c.fillRect(-94,-45,188,90);
  c.strokeStyle=d.leaf;c.lineWidth=2.8;
  c.strokeRect(-92,-43,184,86);
  c.lineWidth=1.5;c.strokeRect(-84,-36,168,72);
  for(const s of [-1,1]){
    c.save();c.scale(s,1);
    c.beginPath();c.arc(69,0,5,0,Math.PI*2);c.stroke();
    c.stroke(new Path2D("M29 0Q52 0 52-14C52-29 69-30 69-16C69-11 60-10 60-17 M36 9Q56 28 62 14 M32-10Q42-13 44-28"));
    c.restore();
  }
  c.drawImage(flower,-33,-33,66,66);
  c.restore();
}

// The pearl sits forward of the engraved jaws. Its pale glaze is
// reserved from the dark ink and overprinted with a small glint.
function pearl(c:Pen,d:Dye){
  c.save();c.translate(900,1129+.24*(1536/6.324));
  const wash=c.createRadialGradient(-13,-17,2,0,0,38);
  wash.addColorStop(0,d.name==="墨拓"?d.paper:"#fffce1");
  wash.addColorStop(.58,d.name==="青金"?"#bcd9ae":d.leaf);
  wash.addColorStop(1,d.name==="朱砂"?"#cd8541":d.name==="青金"?"#729b82":d.light);
  c.beginPath();c.arc(0,0,37.7,0,Math.PI*2);
  c.fillStyle=wash;c.fill();c.strokeStyle=d.light;c.lineWidth=1.8;c.stroke();
  c.beginPath();c.arc(-12,-16,5.5,0,Math.PI*2);
  c.fillStyle=d.name==="墨拓"?"#fff4d8":"#ffffff";c.fill();
  c.restore();
}

const nextSheet=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
export async function printHall(plates:HallPlates,d:Dye,band:HTMLCanvasElement,cancelled:()=>boolean){
  await nextSheet();
  if(cancelled())return;
  const c=cloth(W,H);
  const paper=c.createRadialGradient(W*.52,H*.431,90,W*.46,H*.43,1750);
  paper.addColorStop(0,d.paper);paper.addColorStop(1,d.edge);
  c.fillStyle=paper;c.fillRect(0,0,W,H);
  frame(c,d);
  script(c,"盘龙衔珠",900,227,124,159,d.light);
  await nextSheet();
  if(cancelled())return;
  const ornament=gild(plates.cloud,d);
  for(const s of [-1,1]){
    c.save();c.translate(900,0);c.scale(s,1);
    c.drawImage(ornament,-677,140,364,168);c.restore();
  }
  await nextSheet();
  if(cancelled())return;
  const dragon=gild(plates.dragon,d);
  await nextSheet();
  if(cancelled())return;
  c.drawImage(dragon,132,361);
  pearl(c,d);
  c.drawImage(gild(plates.petals,d),132,1921);
  const flower=bloom(band,d);
  for(const x of [-1,1])for(const y of [-1,1])corner(c,900+x*614.5,1129+y*614.5,-x*y*Math.PI/4,flower,d);
  await nextSheet();
  if(cancelled())return;
  for(const s of [-1,1]){
    for(let i=0;i<3;i++){
      const radius=i===1?52:33;
      const x=900+(428+93*i)*s;
      c.drawImage(flower,x-radius,2308-radius,2*radius,2*radius);
    }
  }
  script(c,"殿中寻纹",833,2308,68,109,d.leaf);
  signature(c,d);
  await nextSheet();
  if(cancelled())return;
  oldPaper(c,19387);
  return c.canvas;
}
