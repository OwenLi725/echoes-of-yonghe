import type {WorldCatPlacement} from "../types/sanctuary";
import {SCENIC_ZONES,worldToMapPct} from "../world/worldLayout";
import {NORTH_ENTRY} from "../world/northPlan";
import {sketchPages,type WalkSheet} from "../world/walkSheet";
import {inscription} from "./lotCard";
import {stamp} from "./seals";
import front from "../assets/sanctum/garden.webp?inline";
import north from "../assets/palace/northFive.webp?inline";

type Pen=CanvasRenderingContext2D;
type Mark={x:number;y:number;cut:boolean};
export type Leaf={back:boolean;canvas:HTMLCanvasElement};
const pine="#164c44",ink="#432b20",wax="#a13120",cream="#fff4d6",gold="#ad7938";
const song='"Songti SC",STSong,"Noto Serif CJK SC",SimSun,serif';
const hand='"Kaiti SC",STKaiti,KaiTi,'+song;
const w=1448,h=1086;

function round(g:Pen,x:number,y:number,r:number,colour:string){
  g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=colour;g.fill();
}
function text(g:Pen,value:string,x:number,y:number,size:number,tint:string,font=song,space=1.09){
  g.font="600 "+size+"px "+font;
  g.fillStyle=tint;g.textAlign="center";g.textBaseline="middle";
  const a=Array.from(value);
  a.forEach((v,i)=>g.fillText(v,x+(i-(a.length-1)*.5)*size*space,y,size*1.04));
}
function paw(g:Pen,x:number,y:number,r:number,a=0){
  g.save();
  g.translate(x,y);g.rotate(a);g.scale(r/20,r/20);
  round(g,0,0,21,cream);round(g,0,0,18,wax);
  g.fillStyle=cream;
  for(const [u,v] of [[-10,-3],[-3.4,-8],[3.4,-8],[10,-3]]){
    g.beginPath();g.ellipse(u,v,2.58,3.54,u/25,0,Math.PI*2);g.fill();
  }
  g.beginPath();g.moveTo(-9,8);g.bezierCurveTo(-9,3,-4,-1,0,-1);
  g.bezierCurveTo(4,-1,9,3,9,8);g.bezierCurveTo(8,14,2,9,0,10);
  g.bezierCurveTo(-2,9,-8,14,-9,8);g.fill();
  g.restore();
}
function stroke(g:Pen,data:Mark[],cat:boolean){
  if(!data.length)return;
  const path=new Path2D();
  for(const p of data){
    if(p.cut)path.moveTo(p.x,p.y);
    else path.lineTo(p.x,p.y);
  }
  g.save();g.lineCap="round";g.lineJoin="round";
  if(cat)g.setLineDash([12,17]);
  g.strokeStyle=cream;g.lineWidth=cat?12:16;g.stroke(path);
  g.strokeStyle=cat?wax:pine;g.lineWidth=cat?7:10;g.stroke(path);
  g.restore();
  // Don't cover the route with a trail of symbols when a visitor
  // circles the same tree or crosses back over the marble bridge.
  const trail:Mark[]=[];
  const end=data[data.length-1];
  for(let i=0;i<data.length;i++){
    const p=data[i];
    if(!cat&&!p.cut)continue;
    const tooClose=(q:Mark,r:number)=>Math.hypot(p.x-q.x,p.y-q.y)<r;
    if(tooClose(end,cat?82:55)||trail.some(q=>tooClose(q,cat?137:64)))continue;
    trail.push(p);
    if(cat){
      const before=p.cut?data[i+1]:data[i-1];
      paw(g,p.x,p.y,19,before?Math.atan2(p.x-before.x,before.y-p.y)+(p.cut?Math.PI:0):0);
    }else{
      round(g,p.x,p.y,16,cream);round(g,p.x,p.y,12,pine);round(g,p.x,p.y,6,cream);
    }
  }
  if(cat)paw(g,end.x,end.y,29);
  else{
    round(g,end.x,end.y,24,cream);round(g,end.x,end.y,20,pine);
    round(g,end.x,end.y,10,"#fbd381");
  }
}

async function paint(back:boolean,self:WalkSheet["person"],cat:WalkSheet["cat"]){
  const image=new Image();
  image.src=back?north:front;
  await image.decode();
  const canvas=document.createElement("canvas");
  canvas.width=w;canvas.height=h;
  const g=canvas.getContext("2d")!;
  const place=(a:typeof self)=>a.map(p=>({...worldToMapPct(p.x,p.z,back),cut:p.cut}));
  const human=place(self),pet=place(cat);
  let minX=100,maxX=0,minY=100,maxY=0;
  for(const {x,y} of [...human,...pet]){
    minX=Math.min(minX,x);maxX=Math.max(maxX,x);
    minY=Math.min(minY,y);maxY=Math.max(maxY,y);
  }
  const span=Math.min(100,Math.max(44,Math.max(maxX-minX,maxY-minY)*1.31+9));
  const cut=(a:number,b:number)=>Math.max(0,Math.min(100-span,(a+b-span)*.5));
  const sx=cut(minX,maxX),sy=cut(minY,maxY);
  g.imageSmoothingQuality="high";
  g.drawImage(image,w*sx/100,h*sy/100,w*span/100,h*span/100,0,0,w,h);
  g.fillStyle="#ffefbc21";g.fillRect(0,0,w,h);
  for(const layer of [human,pet])for(const p of layer){
    p.x=(p.x-sx)*w/span;p.y=(p.y-sy)*h/span;
  }
  stroke(g,human,false);stroke(g,pet,true);
  return {back,canvas};
}

export async function paintedWalk(sheet:WalkSheet){
  const player=sketchPages(sheet.person),cat=sketchPages(sheet.cat);
  const pages=sheet.person[0]?.z<NORTH_ENTRY?[1,0]:[0,1];
  return Promise.all(pages.filter(i=>player[i].length||cat[i].length)
    .map(i=>paint(!!i,player[i],cat[i])));
}

export function printWalk(leaves:readonly Leaf[],photo:HTMLCanvasElement,cat:WorldCatPlacement,sheet:WalkSheet,date:Date){
  const card=document.createElement("canvas");
  const pair=leaves.length===2;
  const width=card.width=2460,height=card.height=pair?2710:1568;
  const g=card.getContext("2d")!;
  const rect=(x:number,y:number,a:number,b:number,c:string,n=0)=>{
    if(n){g.strokeStyle=c;g.lineWidth=n;g.strokeRect(x,y,a,b)}
    else{g.fillStyle=c;g.fillRect(x,y,a,b)}
  };
  // Mount the two leaves in reading order. Their projections differ,
  // so even the long scroll has a separate frame for each garden.
  rect(0,0,width,height,pine);rect(14,14,width-28,height-28,"#deb373",3);
  const silk=g.createLinearGradient(37,34,width-34,height);
  for(const [at,tone] of [[0,"#edd3a1"],[.25,"#fff4d9"],[.56,"#f3e5bd"],[.84,"#fff6dc"],[1,"#e7cc91"]] as const)
    silk.addColorStop(at,tone);
  g.fillStyle=silk;g.fillRect(30,30,width-60,height-60);
  g.globalAlpha=.084;
  for(let i=32;i<width-30;i+=5)rect(i,31,1,height-62,"#af7c39");
  for(let i=32;i<height-30;i+=4)rect(31,i,width-62,1,"#fffef7");
  g.globalAlpha=1;
  rect(55,55,width-110,height-110,gold,3);
  rect(63,63,width-126,height-126,pine,1.8);
  const framed=(photo:HTMLCanvasElement,x:number,y:number,a:number,b:number)=>{
    rect(x-13,y-13,a+26,b+26,pine,4);
    rect(x-5,y-5,a+10,b+10,gold,3);
    g.drawImage(photo,x,y,a,b);
  };
  text(g,"与"+cat.name+"同行",401,154,83,ink,hand,1.29);
  rect(737,145,807,2,gold);
  text(g,"雍和拾音",1769,151,46,pine,song,1.42);
  text(g,inscription(date),2137,152,34,ink,hand,1.08);
  const column=1966;
  for(let i=0;i<leaves.length;i++){
    const leaf=leaves[i],top=252+1142*i;
    framed(leaf.canvas,122,top,w,h);
    rect(103,top+67,63,143,wax);rect(109,top+73,51,131,cream,2);
    text(g,leaf.back?"北":"前",134,111+top,38,cream,hand);
    text(g,"院",134,166+top,38,cream,hand);
  }
  framed(photo,1606+12,252,720,600);
  stamp(g,cat.discoveryId,true,2253,913,141);
  text(g,"走过的地方",1840,954,51,ink,hand,1.21);
  const imprints=sheet.places.map(id=>SCENIC_ZONES[id]);
  const cols=pair?2:imprints.length>6?4:3;
  const count=imprints.length,rows=Math.ceil(count/cols);
  const maxY=pair?2439:1328;
  for(let i=0;i<count;i++){
    const {id,discoveryId,shortName}=imprints[i];
    // Two gardens use activity carvings as geographical emblems.
    // Printing them never awards the corresponding achievements.
    const seal=id==="southeast_pine_tea"?"three_teas":id==="southwest_willow_lotus"?"pond_lantern":discoveryId;
    const row=Math.floor(i/cols),col=i%cols;
    const n=Math.min(cols,imprints.length-row*cols);
    const x=column+(col-(n-1)*.5)*(pair?322:cols===4?182:233);
    const cell=(maxY-1013)/rows;
    const size=Math.min(pair?196:132,cell*.633);
    const y=1013+(row+.5)*cell;
    if(seal)stamp(g,seal,true,x,y-23,size);
    text(g,shortName,x,y+size*.5+9,pair?41:cols===4?29:32,ink);
  }
  const info=height-141;
  rect(116,info-9,90,16,pine);
  round(g,161,info-1,16,cream);round(g,161,info-1,12,pine);
  text(g,"我的脚步",354,info,42,pine);
  paw(g,554,info-1,26);
  text(g,cat.name+"的爪印",737,info,42,wax);
  rect(943,info-1,571,2,gold);
  const trail=sheet.steps>0?sheet.steps+" 步":Math.round(sheet.metres)+" 米";
  g.textAlign="center";g.font="600 45px "+hand;g.fillStyle=pine;
  g.fillText("同行 "+trail+"   ·   "+imprints.length+" 处风景",column,info,700);
  return card;
}
