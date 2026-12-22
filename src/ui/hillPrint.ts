import {scenes} from "../rituals/lanternHill";
import {inscription} from "./lotCard";

const ink="#132e31",pine="#28443f",gold="#a17439",pearl="#fff4cd",wash="#ead19c",seal="#9c361e";
const song='"Songti SC",STSong,"Noto Serif CJK SC",SimSun,serif';
const hand='"Kaiti SC",STKaiti,KaiTi,'+song;
export const pitches=["商","角","徵","羽","宫"];
const lines=["半日闲谈过小桥","松阴深处一身轻","鳞上金光随云走","吹箫人静引凤来","留得清风送鹤归"];
const number="一二三四五";

// A leaf for a single scene or a handscroll for the entire visit.
// Only the public artwork, its inscription and the local day are printed.
export function mountPictures(photos:HTMLCanvasElement[],selected=-1,date=new Date()){
  const whole=photos.length===6;
  const card=document.createElement("canvas");
  const w=card.width=whole?4024:1440,h=card.height=whole?1606:1252;
  const g=card.getContext("2d")!;
  const box=(x:number,y:number,w:number,h:number,color:string,n=0)=>{
    if(n){g.strokeStyle=color;g.lineWidth=n;g.strokeRect(x,y,w,h)}
    else{g.fillStyle=color;g.fillRect(x,y,w,h)}
  };
  const caption=(line:string,x:number,y:number,px:number,c:string,space=px*1.211,font=song)=>{
    g.fillStyle=c;g.font="600 "+px+"px "+font;
    g.textAlign="center";g.textBaseline="middle";
    const chars=Array.from(line);
    chars.forEach((s,i)=>g.fillText(s,x+(i-.5*(chars.length-1))*space,y,px*1.042));
  };
  const chop=(word:string,x:number,y:number,r:number,c=seal)=>{
    box(x-r/2,y-r/2,r,r,c);
    box(x-r*.434,y-r*.434,.868*r,.868*r,pearl,r*.0241);
    caption(word,x,y,r*.703,pearl,r*.75,hand);
  };
  const frame=(image:HTMLCanvasElement,x:number,y:number,w:number,h:number)=>{
    box(x-12,y-12,w+24,h+24,pine,5);
    box(x-4,y-4,w+8,h+8,gold,3);
    g.drawImage(image,x,y,w,h);
    for(const a of [-1,1])for(const b of [-1,1]){
      const u=x+(a>0?w:0),v=y+(b>0?h:0);
      g.save();g.translate(u,v);g.scale(-a,-b);
      box(-17,-17,30,30,ink);box(-13,-13,22,22,wash,3);
      box(-6,-6,8,8,gold);
      g.restore();
    }
  };
  const hills=(width:number,height:number)=>{
    // Four layered outlines of the ridge behind the colophon.
    g.save();g.beginPath();g.rect(0,0,width,height);g.clip();
    for(let i=0;i<4;i++){
      g.beginPath();g.moveTo(-1,height);
      for(let k=0;k<=200;k++){
        const v=k*.005,a=Math.cos(v*6.28+i*.812);
        const b=Math.sin(v*15+i*4.59)+.71*Math.cos(v*28.6-i*.19)+.316*Math.cos(v*86.32+i*4.21);
        g.lineTo(width*v,height*(.589+.123*i-.169*a+.0217*b));
      }
      g.lineTo(width+1,height);g.closePath();
      g.fillStyle=["#e4d4a1","#c4bea0","#99a997","#708c80"][i];g.fill();
    }
    g.restore();
  };
  box(0,0,w,h,ink);box(15,15,w-30,h-30,wash,3);
  const silk=g.createLinearGradient(0,h*.51,w,h*.43);
  for(const [i,v] of [wash,pearl,"#f8e5b4","#fff7da",wash].entries())silk.addColorStop(i/4,v);
  g.fillStyle=silk;g.fillRect(34,34,w-68,h-68);
  g.save();g.globalAlpha=.092;
  for(let k=36;k<w-32;k+=6)box(k,35,1,h-70,gold);
  for(let k=36;k<h-32;k+=5)box(35,k,w-70,1,pearl);
  g.restore();
  box(50,50,w-100,h-100,gold,3);box(58,58,w-116,h-116,pine,1.7);
  if(whole){
    frame(photos[0],106,113,1035,1380);
    const dx=928,dy=710,X=1219,Y=116;
    g.save();g.translate(X,Y);
    hills(856,633);
    g.fillStyle="#af422b";g.beginPath();g.arc(734,115,51,0,Math.PI*2);g.fill();
    caption("雍和拾音   法轮殿",393,97,37,pine,54,hand);
    caption("借灯看山",411,246,126,ink,156,hand);
    caption("五百罗汉山",414,371,48,seal,71);
    caption(inscription(date),413,486,35,ink,45);
    g.restore();
    for(let i=0;i<5;i++){
      const x=X+((i+1)%3)*dx,y=Y+Math.floor((i+1)/3)*dy;
      frame(photos[i+1],x,y,855,570);
      const by=y+638;
      chop(number[i],x+26,by,50);
      caption(scenes[i].name,x+201,by,44,ink,55,hand);
      caption(lines[i],x+507,by,32,pine,40);
      box(x+681,by-23,1.72,46,gold);
      caption(scenes[i].alloy+" · "+pitches[i],x+772,by,29,seal,31);
    }
  }else{
    const i=selected,m=scenes[i];
    frame(photos[0],132,106,1176,784);
    chop(m.alloy,214,1032,95);
    caption(m.name,532,995,74,ink,97,hand);
    caption(lines[i],532,1096,40,pine,52);
    box(823,962,2,151,gold);
    caption("雍和拾音",1068,990,50,seal,73,hand);
    caption("法轮殿 · 五百罗汉山",1068,1058,31,ink,36);
    caption(inscription(date),1068,1123,25,pine,31);
  }
  return card;
}
