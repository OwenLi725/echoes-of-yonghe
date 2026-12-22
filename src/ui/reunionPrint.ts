import {type Sitting,seasonNames} from "../data/reunions";
import {inscription,keepLotCard} from "./lotCard";
import {stamp} from "./seals";

const paper="#fff4d7",gold="#ae7931",ink="#452618",chop="#9e2f1d";
const colours=["#893f3e","#285947","#845011","#233e59","#89331d"];
const song='"Songti SC",STSong,"Noto Serif CJK SC",SimSun,serif';
const hand='"Kaiti SC",STKaiti,KaiTi,'+song;

function mount(photo:HTMLCanvasElement,season:number,close=false){
  const card=document.createElement("canvas");
  const full=photo.height;
  const h=close?Math.round(full*.75):full,top=close?Math.round(.0733333*full):0;
  const w=photo.width+248,H=h+560;
  card.width=w;card.height=H;
  const g=card.getContext("2d")!;
  const tone=colours[season];
  const rect=(x:number,y:number,w:number,h:number,c:string,n=0)=>{
    if(n){g.lineWidth=n;g.strokeStyle=c;g.strokeRect(x,y,w,h)}
    else{g.fillStyle=c;g.fillRect(x,y,w,h)}
  };
  const text=(s:string,x:number,y:number,px:number,c:string,space:number,font=song)=>{
    g.font="600 "+px+"px "+font;
    g.fillStyle=c;g.textAlign="center";g.textBaseline="middle";
    const a=Array.from(s);
    a.forEach((letter,i)=>g.fillText(letter,x+(i-(a.length-1)*.5)*space,y,px*1.05));
  };
  rect(0,0,w,H,tone);
  rect(15,15,w-30,H-30,"#ecc585",3);
  const silk=g.createLinearGradient(39,0,w-34,H);
  silk.addColorStop(0,"#ecd5a0");silk.addColorStop(.149,paper);
  silk.addColorStop(.507,"#f8e9bf");silk.addColorStop(.782,"#fff8df");silk.addColorStop(1,"#ead39f");
  g.fillStyle=silk;g.fillRect(30,30,w-60,H-60);
  // The alternating warp and weft are a property of the card stock.
  g.save();g.globalAlpha=.083;
  for(let x=34;x<w-33;x+=5)rect(x,31,1,H-62,"#b68342");
  for(let y=34;y<H-33;y+=4)rect(31,y,w-62,1,"#fffcf4");
  g.restore();
  rect(49,49,w-98,H-98,gold,3.2);rect(57,57,w-114,H-114,tone,1.9);
  for(const i of [-1,1])for(const j of [-1,1]){
    g.save();g.translate(i>0?50:w-50,j>0?50:H-50);g.scale(i,j);
    rect(16,16,33,33,tone,4);rect(26,26,13,13,gold);
    g.beginPath();g.moveTo(63,150);g.lineTo(63,7);g.lineTo(151,7);
    g.moveTo(7,151);g.lineTo(7,63);g.lineTo(150,63);g.lineWidth=3;
    g.strokeStyle=gold;g.stroke();g.restore();
  }
  rect(104,104,w-208,h+40,tone,6);
  rect(116,116,w-232,h+16,gold,3);
  g.drawImage(photo,0,top,photo.width,h,124,124,photo.width,h);
  const y=h+310;
  return {card,g,tone,text,rect,y,w};
}

// The two lines and the companion's name are from the printed cast list.
// No profile, local wish, or display name is needed to make a postcard.
export function printSitting(photo:HTMLCanvasElement,visit:Sitting,season:number,close:boolean,date=new Date()){
  const {card,g,tone,text,rect,y,w}=mount(photo,season,close);
  const {subject,words}=visit;
  const day=inscription(date);
  // The pet and visitor impressions are the ones from the travel album.
  stamp(g,"coatKind" in subject?subject.discoveryId:"pilgrim_bond",true,296,y-17,174);
  text("雍和拾音",296,y+103,38,tone,51,hand);
  text(words[0],w*.5-74,y-50,73,ink,87,hand);
  text(words[1],w*.5-74,y+46,73,ink,87,hand);
  text("与"+subject.name+"同游",w-352,y-4,45,tone,56);
  text(day,w-352,y+81,30,ink,35);
  rect(w-417,y-137,130,72,chop);rect(w-411,y-131,118,60,paper,2);
  text(seasonNames[season],w-352,y-99,44,paper,56,hand);
  for(const x of [471,w-619]){
    for(const side of [-1,1])rect(x-1,y+side*60-40,2,80,gold);
    g.save();g.translate(x,y);g.rotate(Math.PI/4);
    rect(-9,-9,18,18,tone,3);rect(-4,-4,8,8,gold);g.restore();
  }
  const label="雍和拾音·"+seasonNames[season]+"·与"+subject.name+"同游·"+day;
  card.setAttribute("aria-label",label+"。"+words.join("，")+"。");
  keepLotCard(card,label+".png");
}

const phrases=[
  "花从桥上过，人向画中来",
  "风吹一庭竹，凉意入衣襟",
  "金叶落肩头，钟声停在这一刻",
  "灯火映雪，笑起来就暖了",
  "千里万里，在这座院子里相逢",
];

// The photographic mount never takes a roster. Its inscription uses
// the garden, composition and date. The page carries no visitor names.
export function mountGroup(photo:HTMLCanvasElement,season:number,place:string,count:number,cats:number,date=new Date()){
  const {card,g,tone,text,rect,y,w}=mount(photo,season);
  const day=inscription(date),single=count===1;
  const title=single?"庭前留影":"庭前合影";
  const location=season===4?place:seasonNames[season];
  const poem=single?"行至花阴里，回头看一眼":
    cats>=2?"排好队，还要给尾巴留个空":cats?"小爪轻轻一抬，也来道声好":phrases[season];
  const theme=["春","夏","秋","冬","游"][season];
  const centre=w*.5;
  stamp(g,"pilgrim_bond",true,330,y-21,180);
  text("雍和拾音",330,y+110,38,tone,56,hand);
  text(title,centre-89,y-56,103,ink,133,hand);
  const chopX=centre+211;
  rect(chopX-42,y-111,86,96,chop);rect(chopX-36,y-105,74,84,"#ffdda0",3);
  text(theme,chopX,y-58,58,paper,63,hand);
  text(poem,centre-49,y+67,55,tone,65,hand);
  text(location,w-393,y-34,64,tone,79,hand);
  text(day,w-393,y+62,33,ink,37);
  for(const x of [557,w-692]){
    for(const sign of [-1,1])rect(x-1,y+sign*64-43,2,86,gold);
    g.save();g.translate(x,y);g.rotate(Math.PI/4);
    rect(-9,-9,18,18,tone,3);rect(-4,-4,8,8,gold);g.restore();
  }
  return {card,label:"雍和拾音·"+title+"·"+location+"·"+day+".png"};
}
