import mural from "../assets/palace/soundFolio.webp?inline";
import {arrangeEcho,echoPhrase,songName} from "../audio/echoScore";

type Location={readonly name:string;readonly sound:string};
const sounds=["宫角徵","左中右","轻和重","缓平急"];
const song='"Songti SC","Noto Serif SC","STSong",serif';

// The printed leaf is also a playable transcription. The three marks below
// each illustration give the buttons, in order, needed to recover that phrase.
// Its only inputs are the four short phrases and the names of public places.
export async function printSong(score:number[],sites:readonly Location[]):Promise<Blob>{
  const paint=new Image();
  paint.src=mural;
  await paint.decode();
  const paper=document.createElement("canvas");
  const w=paper.width=1800,h=paper.height=2250;
  const c=paper.getContext("2d")!;
  const gold="#dcb972",ivory="#fff0c9",ink="#18332d",red="#a9391f";
  const grad=c.createLinearGradient(0,0,0,h);
  grad.addColorStop(0,"#114540");grad.addColorStop(.6,"#082825");grad.addColorStop(1,"#081d1f");
  c.fillStyle=grad;c.fillRect(0,0,w,h);
  function type(text:string,x:number,y:number,size:number,col:string,gap=0,weight=500){
    c.font=weight+" "+size+"px "+song;c.fillStyle=col;
    c.textAlign="center";c.textBaseline="middle";
    if(!gap){c.fillText(text,x,y);return}
    [...text].forEach((v,j)=>c.fillText(v,x+(j-(text.length-1)*.5)*(size+gap),y));
  }
  function stroke(x:number,y:number,b:number,t:number,col=gold,line=2){
    c.lineWidth=line;c.strokeStyle=col;c.beginPath();c.moveTo(x,y);c.lineTo(b,t);c.stroke();
  }
  function square(x:number,y:number,w:number,h:number,col:string,r:number){
    c.lineWidth=r;c.strokeStyle=col;c.strokeRect(x,y,w,h);
  }
  function peony(x:number,y:number,r:number,col:string){
    c.save();c.translate(x,y);c.strokeStyle=col;c.lineWidth=2;
    for(let j=0;j<8;j++){
      c.rotate(Math.PI/4);c.beginPath();
      c.moveTo(0,.13*r);c.quadraticCurveTo(-.337*r,.418*r,0,r);
      c.quadraticCurveTo(.337*r,.418*r,0,.13*r);c.stroke();
    }
    c.restore();
  }
  square(39,39,w-78,h-78,gold,3);
  square(51,51,w-102,h-102,"#977441",1.5);
  for(const x of [115,w-115])for(const y of [118,h-118])peony(x,y,31,gold);
  type("雍和拾音",900,141,38,gold,17);
  type(songName(score),900,273,125,ivory,24,600);
  for(const x of [463,w-463]){
    peony(x,268,19,gold);stroke(x-106,268,x-31,268);stroke(x+31,268,x+106,268);
  }
  const tempo=arrangeEcho(score).length;
  const bpm=Math.round(60*32/(tempo-3.6));
  c.fillStyle="#f0dfb8";c.fillRect(118,1408,1564,564);
  square(118,1408,1564,564,gold,3);
  for(let i=0;i<4;i++){
    const left=118+395*i,x=left+189.5;
    const rect=paint.width/4;
    c.drawImage(paint,i*rect+1,0,rect-2,paint.height,left,406,379,988);
    square(left,406,379,988,gold,4);
    c.fillStyle=red;c.beginPath();c.roundRect(x-50,1326,100,111,11);c.fill();
    square(x-42,1335,84,93,ivory,2);
    type(sites[i].sound,x,1385,63,ivory,0,700);
    type(sites[i].name,x,1513,45,ink,6,600);
    const phrase=echoPhrase(score[i]);
    const point=(j:number)=>[x+99*(j-1),1767-62*phrase[j]];
    for(let j=0;j<3;j++){
      const y=1767-j*62;
      stroke(x-143,y,x+143,y,"#b8a078",2);
      if(j){
        const [a,b]=point(j-1),[d,e]=point(j);
        stroke(a,b,d,e,ink,4.7);
      }
    }
    for(let j=0;j<3;j++){
      const [x,y]=point(j);
      c.beginPath();c.fillStyle=ink;c.arc(x,y,28,0,Math.PI*2);c.fill();
      type(String(phrase[j]+1),x,y,31,ivory,0,600);
      type(sounds[i][phrase[j]],x,1873,40,red,0,600);
    }
    if(i>0)stroke(left-8,1464,left-8,1912,"#b8a078",2);
  }
  type("依次轻按每景的三个音，重温这一程。",900,2070,36,ivory,5);
  type("四景合奏   ·   每分钟 "+bpm+" 拍   ·   "+Math.floor(tempo)+" 秒",900,2149,31,gold);
  return new Promise((done,fail)=>paper.toBlob(blob=>blob?done(blob):fail(new Error("Canvas unavailable")),"image/png"));
}
