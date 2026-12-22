import {BoxGeometry,BufferGeometry,Float32BufferAttribute} from "three";
import letters from "../../assets/palace/gilded.json";

export type Enamel="imperialBlue"|"vermilion"|"jade";
type Brush=CanvasRenderingContext2D;
type Glyph={x:number;y:number;w:number;h:number;d:string};
const ink:Record<string,Glyph>=letters;
const pi=Math.PI;
const deep="#47220d";
const hues={imperialBlue:["#173562","#0b2142","#07142d"],vermilion:["#97291f","#762315","#411417"],jade:["#225652","#133e38","#0c2628"]};

// Each fixed board occupies one tile. Rotate the narrow doorway tablet
// before packing so the three characters share the tile's long dimension.
export const cellW=768,cellH=240,rows=11,columns=2;
export function tablet(w:number,h:number,slot:number){
  if(slot<0||!Number.isInteger(slot)||slot>=rows*columns)throw Error("Palace plaque atlas is full");
  const board=new BoxGeometry(w,h,.12);
  const {uv,normal}=board.attributes;
  for(let i=0;i<uv.count;i++){
    const face=normal.getZ(i)>.9;
    const u=h>w?uv.getY(i):uv.getX(i),v=h>w?uv.getX(i):1-uv.getY(i);
    // Neither the edge nor the back should carry a mirrored inscription.
    const x=(slot%columns)*cellW+(face?2+(cellW-4)*u:4);
    const y=Math.floor(slot/columns)*cellH+(face?2+(cellH-4)*v:4);
    uv.setXY(i,x/(columns*cellW),1-y/(rows*cellH));
  }
  return board;
}

// Sweep two beads, an ogee and a narrow shadow line around the full
// perimeter. The flat return lies behind the lacquer, not across the text.
export function moulding(width:number,height:number){
  const w=width*.5,h=height*.5;
  const strip=Math.min(.108,.083*Math.min(width,height));
  const section=[
    [-.043,-.114],[-.043,-.012],[-.019,.096],[.016,.143],[.066,.165],[.125,.131],
    [.155,.05],[.21,.026],[.274,.079],[.379,.214],[.431,.25],[.52,.245],
    [.574,.186],[.68,.016],[.758,-.021],[.779,.027],[.832,.119],[.921,.136],
    [.997,.055],[1,-.772],[.847,-1.184],[-.043,-1.184]
  ];
  const corners=6,n=(corners+1)*4;
  const pos:number[]=[],tri:number[]=[];
  for(const [j,[edge,depth]] of section.entries()){
    const pad=strip*edge,r=strip*(.624+edge);
    for(let i=0;i<n;i++){
      const corner=Math.floor(i/(corners+1)),theta=(corner+i%(corners+1)/corners)*pi/2;
      const x=(corner===0||corner===3?1:-1)*(w+pad-r)+r*Math.cos(theta);
      const y=(corner<2?1:-1)*(h+pad-r)+r*Math.sin(theta);
      pos.push(x,y,.06+depth*strip);
      const a=j*n+i,b=j*n+(i+1)%n;
      const c=(j+1)%section.length*n+i,d=(j+1)%section.length*n+(i+1)%n;
      tri.push(a,c,b,c,d,b);
    }
  }
  const geo=new BufferGeometry();
  geo.setAttribute("position",new Float32BufferAttribute(pos,3));
  geo.setIndex(tri);
  geo.computeVertexNormals();
  return geo;
}

const gold="#e9b65e",light="#ffebae";
function medallion(c:Brush,x:number,y:number,r:number,pearl=false){
  const l=c.createRadialGradient(x-.32*r,y-.32*r,.05*r,x,y,r);
  l.addColorStop(0,pearl?"#fff7dd":"#ffffce");
  l.addColorStop(.31,pearl?"#b1e0cf":"#ffd87b");
  l.addColorStop(.65,pearl?"#308b86":"#c88a37");
  l.addColorStop(.83,pearl?"#193f4a":"#713817");
  l.addColorStop(1,"#eeb763");c.fillStyle=l;
  c.beginPath();c.arc(x,y,r,0,2*pi);c.fill();
}

function relief(c:Brush,d:string,w:number,fill=false){
  const p=new Path2D(d);
  c.save();
  c.lineCap=c.lineJoin="round";
  for(const [offset,width,color] of [[2.3,w+2,"#35190d"],[.65,w+1,"#955025"],[0,w,gold],[-.94,w*.43,light]] as const){
    c.save();c.translate(.18*offset,offset);
    c.lineWidth=width;c.fillStyle=c.strokeStyle=color;
    if(fill)c.fill(p);
    c.stroke(p);
    c.restore();
  }
  c.restore();
}

// A pair of small gilt dragons rise from the waves towards the lettering.
// Work at a constant stroke scale, including on the two narrower towers.
function dragon(c:Brush){
  c.save();
  c.lineJoin=c.lineCap="round";
  const body="M8 192 C20 210 66 212 64 180 S9 152 13 121 C16 96 53 89 47 67";
  relief(c,body,18);
  relief(c,"M5 176 C10 192 22 189 24 198 Q17 188 28 179 Q27 191 36 198 Q34 207 25 212 Q19 202 7 211 Q14 204 9 196Z",1.3,true);
  relief(c,"M6 138 Q5 165 27 172 Q17 171 10 166 C34 192 54 172 49 196",2.5);
  relief(c,"M74 162 C81 148 72 140 44 131 Q32 128 35 111 Q38 123 61 125 L57 118 Q84 127 79 144",2.6);
  // Overlapping thumbnail scales, with a bright edge and a dark cut.
  for(const [x,y,a] of [[46,88,.78],[34,100,1],[22,111,1.08],[14,124,1.61],[18,136,2.4],[29,146,2.68],[42,154,2.72],[56,163,2.32],[63,176,1.58],[62,189,1.1],[51,199,.36]]){
    c.save();c.translate(x,y);c.rotate(pi/2-a);c.lineWidth=2;c.strokeStyle="#935227";
    const scale=new Path2D("M-7 -4 Q-4 3 0 0 Q4 4 7 -4 M-5 4 Q0 11 5 4");
    c.stroke(scale);c.translate(0,-1.24);c.strokeStyle=light;c.lineWidth=1.3;c.stroke(scale);c.restore();
  }
  relief(c,"M18 127 Q-2 113 3 96 L11 97 L9 84 Q3 85 1 77 M10 86 L16 75",3.3);
  relief(c,"M41 88 Q64 87 70 105 L80 101 M71 104 L76 110 M70 105 L69 114",4);
  relief(c,"M34 59 C8 61 20 76 1 70 Q19 86 31 71 Q22 86 27 90 L41 72Z",1.8,true);
  // Antlers and mane.
  relief(c,"M49 38 Q34 8 7 13 M26 17 Q19 11 19 2 M15 13 L3 6 M54 37 Q49 12 61 4 M52 17 L44 8",3.6);
  relief(c,"M36 29 Q27 32 19 22 Q21 40 36 43 M35 45 Q14 50 6 36 Q13 62 35 54",3.7);
  relief(c,"M29 56 Q24 40 41 33 Q52 25 61 40 L68 44 Q78 36 83 48 L80 57 Q66 52 51 60 L69 64 Q76 60 79 66 Q69 80 46 69 L36 62Z",2,true);
  c.fillStyle=deep;
  c.fill(new Path2D("M51 53 Q56 50 81 53 L70 60 L77 64 Q60 66 51 59Z"));
  c.fill(new Path2D("M45 42 Q53 35 60 46 Q56 53 45 42 M72 46 Q76 41 78 46 Q76 50 72 46"));
  medallion(c,54,44.7,3.8,true);
  relief(c,"M37 39 Q44 30 55 38 M70 55 L68 60 L66 55",2);
  relief(c,"M70 51 C92 43 90 23 79 23 Q68 24 75 32 M61 65 Q95 70 83 84 Q75 91 75 83",2.2);
  relief(c,"M45 69 Q50 105 53 66 M40 71 Q37 82 48 89",2.7);
  c.restore();
}

function cloud(c:Brush,x:number,y:number,scale:number){
  c.save();c.translate(x,y);c.scale(scale,scale);
  relief(c,"M0 10 Q-9 -4 -28 0 C-47 4 -48 25 -31 26 C-12 26 -18 7 -30 16 M0 10 Q10 -4 28 0 C47 4 48 25 31 26 C12 26 18 7 30 16 M-31 26 Q-8 29 0 42 Q8 29 31 26 M0 10 L0 21",3.9);
  c.restore();
}

function lotus(c:Brush){
  c.save();c.translate(42,109);
  for(let i=0;i<8;i++){
    c.rotate(pi/4);
    relief(c,"M0 -10 Q-16 -23 0 -43 Q16 -23 0 -10Z",1.3,true);
    c.fillStyle="#a45820";c.fill(new Path2D("M0 -13 Q-9 -28 0 -35 Q9 -28 0 -13Z"));
  }
  medallion(c,0,0,12,true);
  for(const s of [-1,1]){
    c.save();c.scale(1,s);cloud(c,0,-103,.914);
    relief(c,"M0 -53 Q-31 -71 -29 -48 M0 -53 Q31 -71 29 -48",3);
    c.restore();
  }
  c.restore();
}

function lettering(c:Brush,text:string,w:number,h:number,vertical:boolean){
  const count=Array.from(text).length;
  // A seal hanging above a door reads down, with horizontal headings
  // beginning at the right. Use the actual ink bounds of each letter.
  const advance=vertical?(h-164)/count:Math.min(220,(w-298)/count);
  const height=vertical?advance*.81:count<=3?183:163;
  const gradient=c.createLinearGradient(0,vertical?40:72,0,h-(vertical?34:49));
  gradient.addColorStop(0,"#fff9c1");gradient.addColorStop(.31,"#ffdf84");
  gradient.addColorStop(.73,"#f0aa3c");gradient.addColorStop(1,"#ffdd77");
  c.lineJoin=c.lineCap="round";
  const letters=Array.from(text,(character,i)=>{
    const glyph=ink[character];
    if(!glyph)throw Error("Missing inscription "+character);
    const {x,y,w:width,h:tall,d}=glyph;
    const k=Math.min(height/477,(vertical?w*.686:advance*.862)/width,height/tall);
    const cx=w*.5+(vertical?0:(count*.5-i-.5)*advance);
    const cy=h*.5+(vertical?(i+.5-count*.5)*advance:-2);
    const p=new Path2D();
    p.addPath(new Path2D(d),{a:k,d:k,e:cx-x*k,f:cy-y*k});
    return p;
  });
  const border=vertical?1.39:.66;
  for(const [x,y,t,color] of [[1.7,5.8,2,"#100e0a"],[.86,3.1,.95,"#5a240a"],[.4,1.45,.42,"#a35718"],
    [-.15,-.6,.07,"#fff7b4"],[0,0,0,gradient]] as const){
    c.save();c.translate(x,y);c.fillStyle=c.strokeStyle=color;c.lineWidth=border+t;
    for(const p of letters){if(t>0)c.stroke(p);c.fill(p)}
    c.restore();
  }
}

// Draw into the final shared atlas. Temporary glyph masks and a separate
// canvas/texture per board are unnecessary.
export function inscribe(c:Brush,slot:number,text:string,variant:Enamel,ratio:number){
  const vertical=ratio<1;
  const w=vertical?1024*ratio:320*ratio,h=vertical?1024:320;
  c.save();
  c.translate(slot%columns*cellW,Math.floor(slot/columns)*cellH);
  c.beginPath();c.rect(0,0,cellW,cellH);c.clip();
  if(vertical)c.transform(0,cellH/w,-cellW/h,0,cellW,0);
  else c.scale(cellW/w,cellH/h);
  const tone=hues[variant];
  const base=c.createLinearGradient(0,0,0,h);
  base.addColorStop(0,tone[2]);base.addColorStop(.31,tone[0]);base.addColorStop(.7,tone[1]);base.addColorStop(1,tone[2]);
  c.fillStyle=base;c.fillRect(0,0,w,h);
  // Fine cloud scrolls in the lacquer remain behind the gold.
  c.save();c.globalAlpha=.089;c.strokeStyle="#86cacf";c.lineWidth=1.6;
  for(let j=0;j<h+42;j+=62)for(let i=-16+(j%124)*.65;i<w+40;i+=111){
    c.beginPath();c.moveTo(i,j);
    c.bezierCurveTo(i-12,j-15,i-30,j-7,i-27,j+8);
    c.bezierCurveTo(i-61,j+7,i-61,j+29,i-39,j+29);
    c.lineTo(i+33,j+29);c.bezierCurveTo(i+11,j+22,i+33,j-7,i,j);c.stroke();
  }
  c.restore();
  const rim=vertical?1.67:1;
  for(const [a,b,color] of [[4,8,deep],[14,9,"#a56724"],[11,2,light],[27,2,"#eab15f"],[37,2,"#aa7228"]] as const){
    const t=a*rim;
    c.lineWidth=b*rim;c.strokeStyle=color;c.strokeRect(t,t,w-2*t,h-2*t);
  }
  const major=variant==="imperialBlue"&&!["天機閣","鼓樓","鐘樓","御碑亭"].includes(text);
  if(!vertical){
    for(const side of [1,-1]){
      c.save();c.translate(side===1?52:w-52,51);c.scale(side,1);
      const k=Math.min(1,(w-100-(text.length>3?w-290:text.length*206))/197);
      c.scale(Math.max(.659,k),1);
      if(major)dragon(c);else lotus(c);
      c.restore();
    }
  }else{
    for(const s of [1,-1]){
      c.save();c.translate(w/2,s===1?67:h-67);c.scale(1,s);
      cloud(c,0,0,1.23);c.restore();
    }
  }
  for(const x of [22*rim,w-22*rim])for(const y of [22*rim,h-22*rim]){
    medallion(c,x,y,15*rim);medallion(c,x,y,9*rim,true);
  }
  lettering(c,text,w,h,vertical);
  c.restore();
}
