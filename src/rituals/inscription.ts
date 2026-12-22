import prayer from "../assets/palace/mantra.png?inline";

// Keep the exact single-sheet print for visitors with earlier progress.
// The verse is an original composition for this garden.
export const VERSE=["清风入怀","明月在心"];
export const KAI='"Kaiti SC","Kaiti TC","STKaiti","KaiTi","Noto Serif CJK SC","Songti SC",serif';
type Pen=CanvasRenderingContext2D;
let mantra:HTMLImageElement|null=null;
export function onLetteringReady(render:()=>void){
  if(!mantra){mantra=new Image();mantra.src=prayer}
  if(mantra.complete&&mantra.naturalWidth)return;
  mantra.addEventListener("load",render,{once:true});
}

function rosette(c:Pen,x:number,y:number,s:number){
  c.save();
  c.translate(x,y);
  c.scale(s,s);
  c.lineWidth=2.9;
  for(let j=0;j<8;j++){
    c.beginPath();
    c.moveTo(-3.5,6);c.bezierCurveTo(-14,17,-3,22,0,31);
    c.bezierCurveTo(3,22,14,17,3.5,6);c.stroke();
    c.beginPath();c.ellipse(0,15,1.77,5,0,0,Math.PI*2);c.fill();
    c.rotate(Math.PI/4);
  }
  c.beginPath();c.arc(0,0,5.4,0,6.29);c.fill();
  c.restore();
}

export function letter(c:Pen,x:number,y:number,w:number,h:number,ink:string,detail=false){
  c.save();c.translate(x,y);c.scale(w/512,h/940);
  c.strokeStyle=ink;c.fillStyle=ink;c.lineWidth=4;
  c.strokeRect(6,6,500,928);
  c.lineWidth=1.9;c.strokeRect(14,14,484,912);
  for(const i of [-1,1])for(const j of [-1,1]){
    c.save();
    c.translate(256,470);c.scale(i,j);c.translate(-256,-470);
    c.lineWidth=3;c.strokeRect(23,23,18,18);
    c.beginPath();c.moveTo(23,152);c.lineTo(23,55);c.lineTo(56,55);c.lineTo(56,23);c.lineTo(152,23);
    c.moveTo(32,133);c.lineTo(32,66);c.lineTo(66,66);c.lineTo(66,32);c.lineTo(133,32);
    c.stroke();c.restore();
  }
  if(mantra?.naturalWidth){
    const mask=document.createElement("canvas");mask.width=960;mask.height=304;
    const m=mask.getContext("2d")!;
    m.drawImage(mantra,0,0);m.globalCompositeOperation="source-in";m.fillStyle=ink;m.fillRect(0,0,960,304);
    c.drawImage(mask,57,55,398,126);
  }
  c.lineWidth=2.5;
  for(const lineY of [208,860]){
    for(const x of [54,284]){
      c.beginPath();c.moveTo(x,lineY);c.lineTo(x+174,lineY);c.stroke();
      c.beginPath();c.moveTo(x+46,lineY-6);c.lineTo(x+128,lineY-6);c.stroke();
    }
    rosette(c,256,lineY,.7);
  }
  c.textAlign="center";c.textBaseline="middle";
  c.font=(detail?"500":"600")+" 139px "+KAI;
  for(const [i,line] of VERSE.entries()){
    for(let r=0;r<4;r++)c.fillText(line[r],347-i*182,314+142*r,149);
  }
  for(const x of [41,471]){
    c.beginPath();c.moveTo(x,262);c.lineTo(x,491);
    c.moveTo(x,574);c.lineTo(x,805);c.stroke();
    rosette(c,x,533,.591);
  }
  c.restore();
}

export function imprint(c:Pen,x:number,y:number,size:number){
  c.save();c.translate(x,y);c.scale(size/100,size/100);c.rotate(-.052);
  c.fillStyle="#b33224";c.fillRect(-50,-50,100,100);
  c.strokeStyle="#f8e6bc";c.lineWidth=2.2;c.strokeRect(-44,-44,88,88);
  c.textAlign="center";c.textBaseline="middle";c.font="600 39px "+KAI;c.fillStyle=c.strokeStyle;
  for(const [i,ch] of [..."雍和拾音"].entries())c.fillText(ch,19-(i>>1)*38,-18+(i%2)*38,41);
  c.restore();
}
