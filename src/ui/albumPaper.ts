import jade from "../assets/palace/jadeAlbum.webp?inline";
import moon from "../assets/palace/moonAlbum.webp?inline";
import {sections} from "../data/album";
import {DISCOVERY_BY_ID as byId,type DiscoveryId} from "../data/discoveries";
import {inscription} from "./lotCard";
import {impression} from "./seals";

export const paintings=[jade,moon];
export const scrollRoom=(page:number)=>page<3?0:1;
export function paintLeaf(el:HTMLElement,page:number){
  const img=new Image();
  img.alt="";img.draggable=false;
  img.src=paintings[scrollRoom(page)];
  el.style.setProperty("--crop",page<3?"207cqh":"281cqh");
  img.style.setProperty("--leaf",String(page%3));
  el.replaceChildren(img);
}

let stock:Promise<HTMLImageElement[]>|undefined;
function ready(){
  return stock??=Promise.all(paintings.map(src=>new Promise<HTMLImageElement>((resolve,reject)=>{
    const img=new Image();
    img.onload=()=>resolve(img);
    img.onerror=reject;img.src=src;
  }))).catch(e=>{stock=undefined;throw e});
}
const song='"Songti SC",STSong,"Noto Serif CJK SC",SimSun,serif';
const kai='"Kaiti SC",STKaiti,KaiTi,'+song;
const ink="#432b1c",gold="#ad7d39",lake="#193d37",red="#a33c24",paper="#ffeecc";
const hues=["#853928","#613828","#17483c","#2c5354","#254069"];
const W=832,H=1944,width=5*W+338;
type Book=Partial<Record<DiscoveryId,number>>;

// A right-to-left concertina. No names, message text or tracking code are
// transferred to this print. The only inputs are the impression flags and
// the day on which this copy is made.
export async function spread(canvas:HTMLCanvasElement,book:Book,date=new Date()){
  const images=await ready();
  const day=inscription(date);
  canvas.width=width;canvas.height=H;
  const g=canvas.getContext("2d")!;
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";
  const box=(x:number,y:number,w:number,h:number,color:string,n=0)=>{
    if(n){g.lineWidth=n;g.strokeStyle=color;g.strokeRect(x,y,w,h)}
    else{g.fillStyle=color;g.fillRect(x,y,w,h)}
  };
  function text(s:string,x:number,y:number,px:number,color:string,space=px*1.24,vertical=false,font=song){
    g.fillStyle=color;g.font=`600 ${px}px ${font}`;
    g.textAlign="center";g.textBaseline="middle";
    const chars=[...s];
    chars.forEach((c,i)=>{
      const d=(i-(chars.length-1)*.5)*space;
      g.fillText(c,x+(vertical?0:d),y+(vertical?d:0),px*1.08);
    });
  }
  const stamp=(x:number,y:number,name:string)=>{
    box(x-41,y-40,82,80,red);box(x-35,y-34,70,68,paper,2.5);
    text(name,x,y+3,55,paper,60,false,kai);
  };
  box(0,0,width,H,lake);
  box(13,13,width-26,H-26,gold,4);box(24,24,width-48,H-48,paper,1.8);
  for(let i=0;i<5;i++){
    const section=sections[i],c=W*.5,hue=hues[i];
    g.save();
    g.translate(35+(4-i)*W,0);
    const linen=g.createLinearGradient(0,0,W,0);
    for(const [x,v] of [[0,"#bb9b6f"],[.027,"#f6e6c2"],[.39,"#fff3d9"],[.95,"#fae6bd"],[1,"#c9ad7c"]] as const){
      linen.addColorStop(x,v);
    }
    g.fillStyle=linen;g.fillRect(0,36,W,H-72);
    box(18,54,W-36,H-108,hue,4.4);box(29,65,W-58,H-130,gold,2.5);
    stamp(133,164,section.key);
    text(section.title,475,166,89,hue,123,false,kai);
    const pic=images[scrollRoom(i)];
    const h=pic.naturalHeight/3;
    const pw=Math.min(pic.naturalWidth-4,h*2);
    g.drawImage(pic,(pic.naturalWidth-pw)*.5,(i%3)*h+5,pw,h-10,49,248,W-98,363);
    box(45,244,W-90,371,gold,4);
    const line=section.line;
    text(line,c,676,34,ink,Math.min(42,696/line.length));
    box(84,735,W-168,3,gold);
    box(412,764,1.8,948,"#a477434f");
    const sheet=section.list;
    let owned=0;
    for(const [k,id] of sheet.entries()){
      const v=byId[id];
      const x=k<4?593:239,y=862+239*(k%4);
      const has=!!book[id];
      if(has)owned++;
      const art=impression(id,has,267);
      g.drawImage(art,x-78,y-78,156,156);
      text(v.title,x,y+110,39,has?ink:"#917654",53);
    }
    box(99,1741,W-198,2,gold);
    text(owned===8?"八印齐全":`收印 ${owned} / 8`,c,1810,37,hue,43);
    for(const s of [1,-1]){
      g.save();g.translate(c+s*216,1807);
      g.rotate(Math.PI/4);
      box(-13,-13,26,26,gold,3);box(-5,-5,10,10,hue);
      g.restore();
    }
    g.restore();
  }
  const x=width-150;
  box(x-98,86,196,H-172,gold,4);box(x-89,96,178,H-192,paper,1.3);
  text("雍和拾音",x,398,95,paper,126,true,kai);
  box(x-61,736,122,503,"#f4d291");
  text("五卷印谱",x,992,73,lake,104,true,kai);
  text(day,x,1550,34,paper,40,true);
  let seed=109;
  const rand=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  for(let i=0;i<184000;i++){
    g.fillStyle=i%3?"#4b2a1111":"#ffefc630";
    g.fillRect(rand()*width,rand()*H,.63+rand()*3.44,.71+rand()*1.9);
  }
  return "雍和拾音·五卷印谱.png";
}
