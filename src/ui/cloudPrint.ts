import {formText,type Form} from "../rituals/cloudScroll";
import {inscription} from "./lotCard";

const song='"Songti SC",STSong,"Noto Serif CJK SC",SimSun,serif';
const brush='"Kaiti SC",STKaiti,KaiTi,'+song;
const pine="#102e2d",peat="#231b17",brass="#b68a46",paper="#fff1ce",seal="#912d20";
const tau=2*Math.PI;

// The six studies can stand alone or share one handscroll. Only the
// public carving and the Beijing day go into this print.
export function printCloud(plates:Map<Form,HTMLCanvasElement>,date=new Date()){
  const full=plates.size===6;
  const it=plates.keys().next().value!;
  const standing=["column","rain","profile"].includes(it);
  const sheet=document.createElement("canvas");
  const width=sheet.width=full?3840:standing?1392:2316;
  const height=sheet.height=full?1776:standing?2048:it==="earth"?987:1368;
  const g=sheet.getContext("2d")!;
  const box=(x:number,y:number,w:number,h:number,c:string,n=0)=>{
    if(n){g.lineWidth=n;g.strokeStyle=c;g.strokeRect(x,y,w,h)}
    else{g.fillStyle=c;g.fillRect(x,y,w,h)}
  };
  const line=(t:string,x:number,y:number,n:number,s:number,c=paper,v=false,font=song)=>{
    g.font="600 "+n+"px "+font;
    g.fillStyle=c;
    g.textAlign="center";g.textBaseline="middle";
    [...t].forEach((k,i)=>g.fillText(k,x+(v?0:s*i),y+(v?s*i:0),n*1.18));
  };
  const round=(x:number,y:number,r:number,c:string,l=1)=>{
    g.beginPath();g.arc(x,y,r,0,tau);g.strokeStyle=c;g.lineWidth=l;g.stroke();
  };
  const chop=(text:string,x:number,y:number,w:number)=>{
    g.save();g.translate(x,y);g.rotate(-.032);
    box(-w*.5,-w*.5,w,w,seal);
    box(-w*.454,-w*.454,w*.908,w*.908,paper,w*.024);
    for(let j=0;j<2;j++){
      line(text.slice(j*2,j*2+2),(.205-j*.41)*w,-.193*w,.389*w,.429*w,paper,true,brush);
    }
    g.restore();
  };
  const clouds=(x:number,y:number,size:number,dir:number)=>{
    g.save();g.translate(x,y);g.scale(size*dir,size);
    for(let k=0;k<4;k++){
      g.beginPath();
      g.moveTo(0,0);g.bezierCurveTo(-78,-31,-5,-93,39,-53-k*4.7);
      g.bezierCurveTo(91,-143-6*k,174,-61-5*k,149,-12-4*k);
      g.bezierCurveTo(172,-46-7*k,236,-31-5*k,248,-4*k);
      g.bezierCurveTo(213,-11-3*k,214,36-3*k,131,35-5*k);
      g.bezierCurveTo(68,35-5*k,60,7,14,26-5*k);
      g.bezierCurveTo(-54,57-4*k,-87,22-7*k,-136,83-4*k);
      g.strokeStyle=k===0?"#dead653a":"#cead6221";g.lineWidth=k===0?3:2;g.stroke();
    }
    g.restore();
  };
  const tint=g.createLinearGradient(0,0,width,height);
  tint.addColorStop(0,"#dbc486");tint.addColorStop(.19,"#f4e3be");tint.addColorStop(.57,"#efdaab");tint.addColorStop(1,"#cfb47b");
  g.fillStyle=tint;g.fillRect(0,0,width,height);
  for(let x=7;x<width;x+=5)box(x,0,1,height,"#73431a13");
  for(let y=8;y<height;y+=3)box(0,y,width,1,"#fff8ea2a");
  const band=width-(full?454:351);
  box(57,65,band-57,height-130,pine);
  for(let i=0;i<40;i++){
    const x=64+(i*407.825)%(band-64),y=69+(i*251.43)%(height-138);
    const gradient=g.createRadialGradient(x,y,0,x,y,577);
    gradient.addColorStop(0,i%2?"#305f4b57":"#071d247b");
    gradient.addColorStop(1,"#0f302c00");
    g.fillStyle=gradient;g.fillRect(57,65,band-57,height-130);
  }
  g.save();g.beginPath();g.rect(70,78,band-83,height-156);g.clip();
  for(let y=113;y<height;y+=14){
    g.beginPath();
    g.moveTo(69,y);
    for(let x=73;x<band;x+=16)g.lineTo(x,y+5*Math.sin(.026*x+.003*y)+3*Math.sin(.014*x-.01*y));
    g.lineWidth=1;g.strokeStyle="#d9c5840d";g.stroke();
  }
  for(let y=161;y<height;y+=243)for(let x=134;x<band;x+=469){
    clouds(x+117*Math.cos(y*5+x),y+93*Math.sin(y*181-x),.74+.372*Math.sin(y*x),Math.cos(x-y)>0?1:-1);
  }
  for(let i=0;i<((width*height)/552);i++){
    const size=.61+1.16*Math.cos(i*.823)**2;
    box((23+i*1149.942)%width,(67+i*352.026+i*i*.163)%height,size,size,"#edcf802f");
  }
  g.restore();
  for(const [d,c,n] of [[-6,peat,4],[5,brass,5],[13,"#cfb26c",2],[19,"#7b653f",1]] as const){
    box(57+d,65+d,band-57-2*d,height-130-2*d,c,n);
  }
  for(const s of [-1,1])for(const t of [-1,1]){
    g.save();g.translate(s===1?81:band-24,t===1?89:height-89);g.scale(s,t);
    box(0,0,54,54,brass,4);box(12,12,29,29,brass,2);
    box(23,23,9,9,paper);box(54,5,139,3,brass);box(5,54,3,143,brass);g.restore();
  }

  const piece=(form:Form,x:number,y:number,w:number,h:number)=>{
    const image=plates.get(form)!;
    const fit=Math.min(w/image.width,h/image.height);
    const u=fit*image.width,v=fit*image.height;
    g.save();
    g.shadowBlur=12;g.shadowColor="#160b03f2";g.shadowOffsetX=3;g.shadowOffsetY=11;
    g.drawImage(image,x+.5*(w-u),y+.5*(h-v),u,v);
    g.restore();
  };
  const plaque=(form:Form,x:number,y:number)=>{
    const label=formText[form].name,w=label.length*41+51;
    box(x-w*.5,y-34,w,68,"#612e1e");box(x-w*.5+5,y-29,w-10,58,brass,2);
    line(label,x-(label.length-1)*20.5,y+2,34,41);
  };
  if(full){
    // Side bays hold the two tall profiles. A longer, lower register
    // gives the last horizontal carving its full width.
    const line1=1268;
    box(124,line1,band-190,2,brass);
    for(const x of [745,1394,2838]){
      box(x,144,1,line1-178,"#c39c5d91");
      for(const y of [148,line1-35])round(x,y,7,brass,3);
    }
    piece("rain",139,144,559,971);plaque("rain",421,1184);
    piece("profile",775,144,593,971);plaque("profile",1071,1184);
    piece("front",1445,103,1340,729);plaque("front",2115,851);
    piece("stride",1441,917,1356,223);plaque("stride",2115,1184);
    piece("column",2855,135,482,985);plaque("column",3095,1184);
    piece("earth",183,1281,3086,303);plaque("earth",1734,1629);
  }else{
    piece(it,129,136,band-197,height-384);
    const verse=formText[it].verse;
    const n=Math.min(48,(band-241)/(verse.length*1.25));
    line(verse,(band+57)*.5-(verse.length-1)*n*.589,height-173,n,n*1.178,paper,false,brush);
  }
  const title=full?"云龙六式":formText[it].name;
  const x=width-(full?155:125);
  const type=full?126:Math.min(109,height*.099);
  line(title,x,137+type*.48,type,type*1.294,peat,true,brush);
  const side=x-type*1.037;
  line("雍和拾音",side,121,37,48,pine,true);
  box(side-21,324,42,3,brass);
  line("照佛楼",side,376,34,47,seal,true);
  const day=inscription(date);
  const n=Math.min(36,(height-502)/day.length/1.18);
  line(day,side,height-101-(day.length-1)*n*1.129,n,n*1.129,peat,true,brush);
  chop("引光寻龙",x,height-166,full?137:102);
  box(28,33,width-56,height-66,brass,3);
  box(36,41,width-72,height-82,"#b08d54b7",1);
  return sheet;
}
