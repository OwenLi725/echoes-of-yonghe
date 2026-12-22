import spring from "../assets/palace/visitSpring.webp?inline";
import summer from "../assets/palace/visitSummer.webp?inline";
import autumn from "../assets/palace/visitAutumn.webp?inline";
import winter from "../assets/palace/visitWinter.webp?inline";
import {ribbons,outings} from "../rituals/nineLanterns";
import {impression} from "./seals";

const paper=[autumn,spring,winter,spring,autumn,summer,summer,winter,winter];
const enamel=["#763624","#823534","#203557","#655335","#6c3b23","#285242","#21403e","#3f3656","#5b2530"];
const columns=[.74,.34,.58,.64,.31,.59,.22,.33,.79];

export function windowPaper(i:number){return paper[i]}

// No date, visitor name, wish or profile data enters this export.
export async function makeBookmark(i:number){
  const [cells,title,verse]=ribbons[i];
  const photo=new Image();
  photo.src=paper[i];
  await photo.decode();
  const c=document.createElement("canvas");
  c.width=960;c.height=2160;
  const g=c.getContext("2d")!,ink=enamel[i];
  const gold="#e0b970",cream="#fff4d4";
  g.fillStyle=ink;g.fillRect(0,0,960,2160);
  const stroke=(color:string,width:number)=>{g.strokeStyle=color;g.lineWidth=width;g.stroke()};
  const line=(x:number,y:number,a:number,b:number,color:string,w:number)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(a,b);stroke(color,w);
  };
  const arc=(x:number,y:number,r:number)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2)};
  const letters=(s:string,y:number,size:number,space:number,colour:string,weight=600)=>{
    const glyphs=Array.from(s);
    g.font=weight+" "+size+'px "Songti SC","STSong","Noto Serif SC",serif';
    g.textAlign="center";g.textBaseline="middle";g.fillStyle=colour;
    glyphs.forEach((v,j)=>g.fillText(v,480+(j-(glyphs.length-1)/2)*(size+space),y));
  };
  for(let n=0;n<97;n++){
    const x=(n*89)%962,y=(n*223)%2160;
    for(const r of [42,51,60]){arc(x,y,r);stroke("#ffe8b217",1.3)}
  }
  g.strokeStyle=gold;g.lineWidth=4;g.strokeRect(32,32,896,2096);
  g.lineWidth=1.5;g.strokeRect(44,44,872,2072);
  for(const x of [70,890])for(const y of [70,2090]){
    g.save();g.translate(x,y);g.rotate(Math.PI/4);g.strokeRect(-18,-18,36,36);g.restore();
  }
  letters("雍和拾音",139,43,22,cream);
  for(const r of [396,409,425]){arc(480,662,r);stroke(gold,r===409?6:1.75)}
  g.save();arc(480,662,397);g.clip();
  const side=Math.min(photo.width,photo.height)*.72;
  const left=Math.max(0,Math.min(photo.width-side,columns[i]*photo.width-side*.5));
  g.drawImage(photo,left,0,side,side,82,264,796,796);
  const wash=g.createLinearGradient(0,871,0,1064);
  wash.addColorStop(0,"#30190d00");wash.addColorStop(1,"#30190d88");
  g.fillStyle=wash;g.fillRect(0,870,960,206);
  g.restore();

  for(const y of [196,1155,1995]){
    line(110,y,424,y,gold,2);line(536,y,850,y,gold,2);
    for(let j=0;j<8;j++){
      g.save();g.translate(480,y);g.rotate(j*Math.PI/4);
      g.beginPath();g.ellipse(0,-17,5,12,0,0,Math.PI*2);stroke(gold,2);g.restore();
    }
  }
  letters(title,1293,114,32,cream);
  const clauses=verse.replace(/。$/,"").split("，");
  for(const [j,s]of clauses.entries())letters(s,1448+j*68,42,4,cream,500);
  g.fillStyle=cream;g.fillRect(86,1615,788,304);
  g.strokeStyle="#956a36";g.lineWidth=2;g.strokeRect(100,1629,760,276);
  if(cells.length)cells.forEach((cell,j)=>{
    g.drawImage(impression(outings[cell][0],true,338),137+j*236,1660,214,214);
  });
  else{
    for(let k=0;k<9;k++){
      const x=184+k*74;
      const y=1782-Math.pow(k-4,2)*4.46;
      line(x,1629,x,y-37,ink,2.4);line(x,y+21,x,y+72,gold,7);
      g.beginPath();g.ellipse(x,y,30,39,0,0,Math.PI*2);
      g.fillStyle="#a63223";g.fill();stroke("#7c2d1f",3);
      g.beginPath();g.ellipse(x,y,15,37,0,0,Math.PI*2);stroke(gold,3);
      for(const h of [-1,1])line(x-17,y+h*37,x+17,y+h*37,ink,7);
    }
  }
  letters("九宫游帖　"+"壹贰叁肆伍陆柒捌玖"[i],2065,37,12,gold);
  return c;
}
