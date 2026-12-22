import art from "../assets/palace/verso.webp?inline";
export const poemPaper=art;
import {subjects,type SavedLot} from "../rituals/lotWalk";
const colors={love:"#7f3028",career:"#184f4c",luck:"#343e68"};
const dateStamp=new Intl.DateTimeFormat("zh-CN",{
  day:"numeric",month:"long",year:"numeric",timeZone:"Asia/Shanghai"
});
export function inscription(date:Date){
  const ch="〇一二三四五六七八九";
  const digits=(s:string)=>[...s].map(d=>ch[+d]).join("");
  return dateStamp.formatToParts(date).map(({type,value})=>{
    if(type==="year")return digits(value);
    if(type!=="day"&&type!=="month")return value;
    const n=+value,tens=Math.floor(n/10);
    return (tens?(tens===1?"":ch[tens])+"十":"")+(n%10?ch[n%10]:"");
  }).join("");
}
const width=1024,height=2048;
const ink="#422217",red="#a02e20",gold="#b48c50",pale="#fff0c7";
const song='"Songti SC","STSong","Noto Serif CJK SC","SimSun",serif';
const brush='"Kaiti SC",STKaiti,KaiTi,"Noto Serif CJK SC",'+song;
let paper:Promise<HTMLImageElement|null>|undefined;
export function warmPaper(){
  return paper??=new Promise<HTMLImageElement|null>(resolve=>{
    const p=new Image();
    p.onload=()=>resolve(p);
    p.onerror=()=>resolve(null);
    p.src=art;
  });
}

// The only variable data on the paper are a catalogue entry and the date.
// Draw glyphs one at a time to retain a vertical reading order on any OS.
export async function drawLotCard(page:HTMLCanvasElement,lot:SavedLot){
  const image=await warmPaper();
  const {hall,verse,date}=lot;
  const ctx=page.getContext("2d")!;
  page.height=height;page.width=width;
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
  ctx.fillStyle="#f8e0b9";ctx.fillRect(0,0,width,height);
  if(image){
    const part=image.naturalWidth/3,which=hall==="love"?0:hall==="career"?1:2;
    ctx.drawImage(image,which*part,0,part,image.naturalHeight,0,0,width,height);
  }
  const color=colors[hall];
  ctx.textAlign="center";ctx.textBaseline="middle";ctx.lineJoin="round";
  const box=(x:number,y:number,w:number,h:number,stroke:string,n=2)=>{
    ctx.strokeStyle=stroke;ctx.lineWidth=n;ctx.strokeRect(x,y,w,h);
  };
  const line=(x:number,y:number,a:number,b:number,c=gold,n=2)=>{
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.strokeStyle=c;ctx.lineWidth=n;ctx.stroke();
  };
  const row=(str:string,x:number,y:number,size:number,gap:number,paint:string,font=song,weight=500)=>{
    ctx.fillStyle=paint;ctx.font=weight+" "+size+"px "+font;
    const chars=[...str];
    for(let i=0;i<chars.length;i++)ctx.fillText(chars[i],x+(i-(chars.length-1)/2)*gap,y,size*1.11);
  };
  const seal=(str:string,x:number,y:number,size:number)=>{
    const w=size+24,h=str.length*(size+3)+18;
    ctx.fillStyle=red;ctx.fillRect(x-w/2,y-h/2,w,h);
    box(x-w/2+5,y-h/2+5,w-10,h-10,pale,2.6);
    for(let i=0;i<str.length;i++)row(str[i],x,y+3+(i-(str.length-1)/2)*(size+3),size,0,pale,brush,700);
  };
  box(22,22,width-44,height-44,color,5);
  box(32,32,width-64,height-64,gold,3);
  box(48,48,width-96,height-96,color,1.7);
  for(const i of [-1,1])for(const j of [-1,1]){
    ctx.save();
    ctx.translate(i<0?width:0,j<0?height:0);ctx.scale(i,j);
    ctx.beginPath();ctx.moveTo(38,200);ctx.lineTo(38,84);ctx.lineTo(83,84);
    ctx.lineTo(83,64);ctx.lineTo(63,64);ctx.lineTo(63,110);
    ctx.lineTo(110,110);ctx.lineTo(110,38);ctx.lineTo(192,38);
    ctx.lineWidth=5;ctx.strokeStyle=color;ctx.stroke();
    box(89,91,9,9,color,5);ctx.restore();
  }
  ctx.save();ctx.translate(width/2,108);
  for(const s of [-1,1]){
    line(s*204,0,s*325,0,color,2);
    line(s*183,-10,s*192,0,color,3);line(s*192,0,s*183,10,color,3);
    line(s*183,10,s*174,0,color,3);line(s*174,0,s*183,-10,color,3);
  }
  ctx.restore();
  row("雍和拾音",512,110,44,79,color,song,600);
  row(verse.name,512,241,106,146,ink,brush,700);
  const tag=subjects[hall]+" · "+verse.number;
  ctx.fillStyle=color;ctx.font="600 42px "+song;
  ctx.fillText(tag,512,349,496);
  line(225,349,308,349);line(716,349,799,349);
  for(let i=0;i<5;i++){
    const x=512+(2-i)*158;
    line(x,420,x,1113,"#b48c5085",2);
  }
  for(const [col,verseLine] of verse.poem.entries()){
    const x=512+(1.5-col)*158;
    const letters=[...verseLine.replace(/[。！？，]/gu,"")];
    const pitch=letters.length>7?81:91;
    for(const [n,char] of letters.entries()){
      row(char,x,750+(n-(letters.length-1)/2)*pitch,77,0,ink,brush);
    }
    ctx.beginPath();
    if(/[，、]$/u.test(verseLine)){
      ctx.moveTo(x+12,1078);ctx.quadraticCurveTo(x+20,1091,x+7,1097);
    }else ctx.arc(x+10,1081,7,0,Math.PI*2);
    ctx.lineWidth=4.5;ctx.strokeStyle=ink;ctx.stroke();
  }
  seal(verse.grade,888,489,43);
  seal("拾音",128,959,45);
  ctx.save();ctx.translate(128,0);
  const stamp=inscription(date);
  ctx.font="500 32px "+song;ctx.fillStyle=color;
  ctx.textBaseline="middle";
  for(let i=0;i<stamp.length;i++)ctx.fillText(stamp[i],0,456+34*i);
  ctx.restore();
  page.setAttribute("aria-label",subjects[hall]+"签，"+verse.number+"，"+verse.grade+"，"+verse.name+"。"+verse.poem.join(""));
  return "雍和拾音·"+subjects[hall]+"签·"+verse.name+"·"+dateStamp.format(date)+".png";
}

export function keepLotCard(page:HTMLCanvasElement,filename:string){
  const link=document.createElement("a");
  link.download=filename;link.href=page.toDataURL("image/png");
  document.body.appendChild(link);link.click();link.remove();
}
