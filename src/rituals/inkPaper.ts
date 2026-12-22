import {imprint,KAI,letter} from "./inscription";
import {inks,plants,plates,type Ink,type Plant,type InkSheet,type PrintBook} from "./gardenPress";
import {gardenLetter,signature} from "./gardenCarving";
type Paper=CanvasRenderingContext2D;
export const width=786,height=1120,left=120,top=62,iw=546,ih=995;
function surface(w=width,h=height,fixed=false){
  const c=document.createElement("canvas");c.width=w;c.height=h;
  return c.getContext("2d",{willReadFrequently:fixed})!;
}
function random(seed:number){
  return ()=>{seed=seed*16807%2147483647;return seed/2147483647};
}

// The dry edges of the ink pad are visible on individual strokes.
// The grain is fixed to the sheet even where successive strokes overlap.
function pad(){
  const c=surface(384,384),r=random(102),dots=c.createImageData(384,384);
  for(let i=0;i<384*384;i++){
    const a=(i%384-192)/192,b=(Math.floor(i/384)-192)/192;
    const d=Math.hypot(a,b)+.06*Math.sin(22*a)*Math.sin(14*b)+.026*Math.sin(71*a+55*b);
    const f=Math.max(0,Math.min(1,(1-d)*2.16));
    dots.data[4*i+3]=Math.min(255,(f*.74+Number(r()<f*f)*.32)*(r()<.067?.49:1)*255);
  }
  c.putImageData(dots,0,0);return c.canvas;
}

function paperAndStone(paper:Paper,stone:Paper,k:Plant,ink:Ink,old:boolean){
  paper.reset();stone.reset();
  const pigment=inks[ink];
  const legacy=old&&ink==="soot";
  const r=random(21);
  for(const [i,c] of [paper,stone].entries()){
    const pat=c.createLinearGradient(0,0,width,height);
    pat.addColorStop(0,i?legacy?"#3d3830":pigment.edge:"#e6c591");
    pat.addColorStop(.39,i?legacy?"#171e21":pigment.dark:"#fff4d7");
    pat.addColorStop(.72,i?legacy?"#242726":pigment.dye:"#f2dfb6");
    pat.addColorStop(1,i?legacy?"#302725":pigment.dark:"#dfbd86");
    c.fillStyle=pat;c.fillRect(0,0,width,height);
    const tex=c.getImageData(0,0,width,height);
    for(let k=0;k<tex.data.length;k+=4){
      const p=(r()-.5)*(i?25:16)+(r()<(i?.039:.012)?(i?118:-71)*r():0);
      for(let j=0;j<3;j++)tex.data[k+j]+=p;
    }
    c.putImageData(tex,0,0);
    c.fillStyle=i?"#e8d6b261":"#6e4a3052";
    for(let j=0;j<8200;j++){
      const y=r()*height,x=r()*width;
      c.fillRect(x,y,r()*2+.56,r()*2+.32);
      if(j%9===0){
        c.save();c.translate(x,y);c.rotate(3.14*r());
        c.fillRect(0,0,r()*19+3,.62);c.restore();
      }
    }
  }
  paper.strokeStyle="#97663899";paper.lineWidth=2;paper.strokeRect(23,23,width-46,height-46);
  paper.strokeStyle="#97663855";paper.strokeRect(30,30,width-60,height-60);
  paper.font="500 25px "+KAI;
  paper.textAlign="center";paper.textBaseline="middle";paper.fillStyle="#79533c";
  for(const [x,str,y] of [[717,"雍和拾音",98],[717,"御碑亭",289],[72,old?"月下竹影":plates[k].title,755]] as const){
    for(let j=0;j<str.length;j++)paper.fillText(str[j],x,y+35*j);
  }
  paper.fillRect(716,245,2,20);
  const picture=(pen:Paper,dx:number,hue:string)=>old?
    letter(pen,left+11+dx,top+14+dx,iw-22,ih-28,hue,true):
    gardenLetter(pen,k,left+11+dx,top+14+dx,iw-22,ih-28,hue);
  picture(paper,0,legacy?"#7e5a302b":"#7754394d");
  picture(stone,2,legacy?"#050808":"#0508089c");
  const face=surface();
  picture(face,0,legacy?"#f8e5ba":"#fff1d1");
  face.globalCompositeOperation="destination-out";
  face.fillStyle="#0000007a";
  for(let j=0;j<17000;j++)face.fillRect(r()*iw+left,r()*ih+top,1.8,1.7);
  stone.drawImage(face.canvas,0,0);
}


let padTexture:HTMLCanvasElement|undefined;

// Use the same fixed paper, marks, seal and ink for the desk, download,
// restored sessions and finished mount. The pointer itself lives in the DOM.
export class RubbingPaper{
  private paper!:Paper;
  private stone!:Paper;
  private readonly mask=surface();
  private readonly layer=surface();
  private route="";
  private index=0;
  private marks:readonly number[]|null=null;
  private patina=0;
  constructor(private c:Paper){}

  invalidate(){this.route=""}
  render(sheet:InkSheet,old=false){
    const k=sheet.book.open,{ink,stamp}=sheet.page;
    const route=k+"/"+ink+"/"+old;
    if(this.route!==route){
      // A Canvas2D context may change its gradient and antialiasing path
      // after a readback. Give every sheet the very same first drawing.
      this.paper=surface(width,height,true);
      this.stone=surface(width,height,true);
      paperAndStone(this.paper,this.stone,k,ink,old);
      this.route=route;
    }
    const {c,mask,layer}=this;
    const {base,marks}=sheet.lines;
    if(this.marks!==marks||this.index>marks.length||base!==this.patina){
      this.marks=marks;
      this.index=0;
      this.patina=base;
      mask.clearRect(0,0,width,height);
      if(base>0){mask.fillStyle="#000";mask.fillRect(left,top,iw,ih*base)}
    }
    if(!sheet.done)while(this.index<marks.length){
      const n=marks[this.index],x=left+(n&255)/255*iw,y=top+(n>>8)/255*ih;
      mask.save();mask.translate(x,y);mask.rotate(this.index*2.125);
      mask.drawImage(padTexture??=pad(),-155,-155,310,310);
      mask.restore();
      this.index++;
    }
    c.drawImage(this.paper.canvas,0,0);
    c.save();c.beginPath();c.rect(left,top,iw,ih);c.clip();
    if(sheet.done)c.drawImage(this.stone.canvas,0,0);
    else{
      layer.clearRect(0,0,width,height);layer.drawImage(this.stone.canvas,0,0);
      layer.globalCompositeOperation="destination-in";layer.drawImage(mask.canvas,0,0);
      layer.globalCompositeOperation="source-over";
      c.drawImage(layer.canvas,0,0);
    }
    c.restore();
    if(sheet.done){
      if(old)imprint(c,73,986,66);
      else signature(c,k,stamp,73,986,66);
    }
  }

  // Assembly is intentionally separate from the live canvas. Saving a
  // four-leaf screen cannot turn a page or reset unfinished work.
  static screen(book:PrintBook){
    // Use the same raster path as the four sheets. The subpixel grain
    // and gilt lines on the mount must survive a fresh export too.
    const w=3480,h=1440,screen=surface(w,h,true),r=random(71);
    const {canvas}=screen;
    const bg=screen.createLinearGradient(0,0,1220,h);
    bg.addColorStop(0,"#201816");bg.addColorStop(.39,"#54332c");bg.addColorStop(1,"#261713");
    screen.fillStyle=bg;screen.fillRect(0,0,w,h);
    for(let j=0;j<8100;j++){
      screen.fillStyle=r()>.5?"#fbca6912":"#3f110e22";
      screen.fillRect(r()*w,r()*h,.3+r()*2,14+92*r());
    }
    screen.lineWidth=3;screen.strokeStyle="#aa8350";screen.strokeRect(22,22,w-44,h-44);
    screen.lineWidth=1.5;screen.strokeRect(30,30,w-60,h-60);
    for(const [i,k] of plants.entries()){
      const a=book.sheets[k];
      if(a.progress!==1)throw Error("A panel still needs ink");
      // A seasonal scroll reads right to left, with spring at the viewer's right.
      const x=480+(3-i)*840;
      screen.save();screen.translate(x,0);
      const bolts=screen.createLinearGradient(-413,0,418,0);
      bolts.addColorStop(0,"#61321f");bolts.addColorStop(.014,"#ac7644");bolts.addColorStop(.026,"#37261a");
      bolts.addColorStop(.05,"#786846");bolts.addColorStop(.58,"#ba9d65");
      bolts.addColorStop(.965,"#775132");bolts.addColorStop(.977,"#cfa45d");bolts.addColorStop(1,"#4d271a");
      screen.fillStyle=bolts;screen.fillRect(-414,58,828,h-116);
      screen.strokeStyle="#fff1c44a";
      for(let j=0;j<11;j++)for(const y of [81,1275]){
        const dx=j*74-370;
        screen.beginPath();
        for(let a=0;a<9;a++){
          const t=a*Math.PI/4;
          screen.lineTo(dx+32*Math.sin(t),y+43+(a%2?24:34)*Math.cos(t));
        }
        screen.stroke();
        screen.beginPath();screen.arc(dx,y+43,13,0,Math.PI*2);screen.stroke();
      }
      const binding=surface(width,height,true),tile=surface(width,height,true);
      paperAndStone(tile,binding,k,a.ink,false);
      tile.drawImage(binding.canvas,left,top,iw,ih,left,top,iw,ih);
      signature(tile,k,a.stamp,73,986,66);
      screen.fillStyle="#442b1c";
      screen.fillRect(-399,154,798,1132);
      screen.drawImage(tile.canvas,-393,160);
      screen.lineWidth=3;screen.strokeStyle="#e3cc8b";screen.strokeRect(-398,155,796,1130);
      if(i>0)for(const y of [232,1208]){
        screen.fillStyle="#775739";screen.fillRect(388,y-39,64,78);
        screen.fillStyle="#daba70";screen.fillRect(409,y-45,22,90);
        for(const x of [399,441])for(const dy of [-28,28]){
          screen.beginPath();screen.arc(x,y+dy,4,0,Math.PI*2);screen.fill();
        }
      }
      screen.restore();
    }
    return canvas;
  }
}
