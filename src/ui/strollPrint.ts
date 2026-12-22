import across from "../assets/palace/longBridge.webp?inline";
import shores from "../assets/palace/twoShores.webp?inline";
import bloom from "../assets/palace/lowBlossom.webp?inline";
import type {Promenade,Stroll} from "../data/promenades";
import type {DiscoveryId} from "../types/sanctuary";
import {inscription,keepLotCard} from "./lotCard";
import {impression} from "./seals";

export interface Keepsake{
  illustration:string;
  stamp:DiscoveryId;
  silk:string;
  place:string;
  names:string;
  lead:string;
  caption:[string,string];
  description:[string,string];
}

export const keepsakes:Record<Stroll,Keepsake>={
  home:{
    illustration:across,stamp:"realm_bridge",silk:"#223f57",place:"金水桥",names:"周姨和陆伯",
    lead:"经筒转了一圈又一圈，周姨还在等一个人。",
    caption:["今年，换陆伯送她过桥。","走到桥心，她倒盼着路再长些。"],
    description:["周姨在香炉旁招手，陆伯捧着念珠，身后是一排经筒。","银杏树下，白发夫妻挽着手，慢慢走过白石桥。"],
  },
  willow:{
    illustration:shores,stamp:"pond_visit",silk:"#295347",place:"柳渡",names:"小苏和阿沅",
    lead:"一个带着画册，一个摇着团扇。她们画的是同一座桥吗？",
    caption:["阿沅画桥，也画了柳树下的小苏。","小苏画荷，也画了桥上的阿沅。"],
    description:["红衣的小苏坐在柳树下，桥影落在身前的水里，翠鸟掠过荷花。","穿白衣的阿沅站在桥上画画，水里游过几尾锦鲤。"],
  },
  magnolia:{
    illustration:bloom,stamp:"vase_arranged",silk:"#792d28",place:"永佑殿",names:"乔师傅和阿禾",
    lead:"乔师傅挑了一枝玉兰，阿禾却惦记着花瓶的高矮。",
    caption:["阿婆看不清花瓣，还认得玉兰香。","花插进矮瓶，阿婆就不用踮脚了。"],
    description:["殿前的台阶旁，乔师傅拿着三朵白玉兰，阿禾俯身听她说话。","阿禾和乔师傅站在灯前，三朵白花已插进青花瓶。"],
  },
};

const paper="#fff3d6",gold="#aa7434",ink="#412719",red="#a12f1b";
const song='"Songti SC",STSong,"Noto Serif CJK SC",SimSun,serif';
const brush='"Kaiti SC",STKaiti,KaiTi,'+song;

// This page contains the two paintings and the same two lines shown in
// the game. The date belongs to the print, not to a visit or a local wish.
export function printWalk(story:Promenade,picture:HTMLImageElement,date=new Date()){
  const card=document.createElement("canvas");
  const w=card.width=2520,h=card.height=1560;
  const g=card.getContext("2d")!;
  const {silk,caption,place,names,stamp}=keepsakes[story.key];
  const box=(x:number,y:number,dx:number,dy:number,tone:string,line=0)=>{
    if(line>0){g.strokeStyle=tone;g.lineWidth=line;g.strokeRect(x,y,dx,dy)}
    else{g.fillStyle=tone;g.fillRect(x,y,dx,dy)}
  };
  const words=(s:string,x:number,y:number,px:number,tone:string,step:number,font=brush)=>{
    g.textAlign="center";g.textBaseline="middle";
    g.font="600 "+px+"px "+font;g.fillStyle=tone;
    const chars=Array.from(s);
    chars.forEach((char,i)=>g.fillText(char,x+(i-(chars.length-1)*.5)*step,y,step*1.079));
  };
  const lozenge=(x:number,y:number,n:number)=>{
    g.save();g.translate(x,y);g.rotate(Math.PI/4);
    box(-n,-n,n*2,n*2,gold,2);box(-.56*n,-.56*n,n*1.12,n*1.12,silk);g.restore();
  };
  box(0,0,w,h,silk);box(16,16,w-32,h-32,"#e8c383",2.4);
  box(24,24,w-48,h-48,"#e7c68c",1.8);
  const wash=g.createLinearGradient(0,36,w-42,h);
  wash.addColorStop(0,"#e8ca91");wash.addColorStop(.13,paper);
  wash.addColorStop(.38,"#f6e8c3");wash.addColorStop(.75,"#fff7e2");wash.addColorStop(1,"#ead19e");
  g.fillStyle=wash;g.fillRect(36,36,w-72,h-72);
  for(let i=37;i<w-36;i+=5)box(i,36,1,h-72,"#9c682010");
  for(let j=37;j<h-36;j+=5)box(36,j,w-72,1,"#fffffc32");
  box(53,53,w-106,h-106,gold,2);
  box(61,61,w-122,h-122,gold,1.5);
  const side=1110,half=Math.floor(picture.naturalWidth/2),top=164;
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";
  for(const i of [0,1]){
    const x=i?1294:116;
    box(x-11,top-11,side+22,side+22,silk,4);
    box(x-4,top-4,side+8,side+8,gold,3);
    g.drawImage(picture,i*half,0,half,picture.naturalHeight,x,top,side,side);
    words(caption[i],x+side*.5,top+side+82,51,ink,59);
    for(const y of [102,1422]){
      const c=x+side/2;
      const outset=y===102?354:26;
      for(const s of [-1,1]){
        box(c+s*outset,y,s*(side/2-outset),2,gold);
        lozenge(c+s*(side/2-2),y+1,9);
      }
    }
    lozenge(x+side/2,1423,9);
  }
  // The hinge lies between, never over, the two paintings.
  const seam=g.createLinearGradient(1227,0,1293,0);
  seam.addColorStop(0,"#5f2a0e00");seam.addColorStop(.45,"#6e381827");seam.addColorStop(.51,"#571f0559");
  seam.addColorStop(.56,"#fffdeb90");seam.addColorStop(.67,"#fdf3df6c");seam.addColorStop(1,"#ffefd600");
  g.fillStyle=seam;g.fillRect(1227,36,66,h-72);
  for(let i=0;i<6;i++){
    const y=143+i*238;
    box(w/2-2,y,4,79,"#48240f54");
    for(let k=0;k<2;k++){
      g.fillStyle="#724421";g.beginPath();g.arc(w/2,y+k*79,5,0,2*Math.PI);g.fill();
    }
    box(w/2-1.8,y,3.6,79,"#d9a959");box(w/2-2.6,y,1.2,79,"#ffe8b5");
  }
  const day=inscription(date);
  words("雍和拾音  ·  同行笺",671,106,39,silk,47,song);
  words(story.title,1849,105,53,silk,72);
  words(place+"  ·  "+names,671,1462,36,silk,43,song);
  words(day+"  印",1849,1462,34,silk,40,song);
  const seal=impression(stamp,true,228);
  g.drawImage(seal,2280,1327,135,135);
  box(117,1335,85,108,red);box(123,1342,73,94,paper,2);
  words("雍和",160,1372,30,paper,31);words("拾音",160,1407,30,paper,31);
  const name="雍和拾音·同行笺·"+story.title+"·"+day;
  card.setAttribute("aria-label",name+"。"+caption.join(""));
  keepLotCard(card,name+".png");
}
