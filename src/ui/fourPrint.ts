import {KAI} from "../rituals/inscription";
import {inscription} from "./lotCard";
import {SEASON_LABELS} from "../calendar/beijingCalendar";

export const sequence=["spring","summer","autumn","winter"] as const;
export type Mount="screen"|"album"|"scroll";
export const mounts={screen:"四扇屏",album:"册页",scroll:"长卷"} as const;
type Pen=CanvasRenderingContext2D;
type Box={x:number;y:number;w:number;h:number};
const red="#9c3924",jade="#153831",brass="#c69e61",ink="#23352e",dark="#10322e";
const ivory="#ffefc9",bronze="#876236";
const dyes=["#7e382b","#245748","#8c5020","#374f67"];

// Work in units proportional to the short side. The album preserves the
// complete view, including the edges of a tall phone. A screen is a set of
// four portrait crops. The scroll continues one horizon across time.
export function planMount(w:number,h:number,style:Mount,compact=false,wide=false){
  const ratio=w/h;
  const panel=style==="screen"?Math.min(wide?.796:.53,ratio):ratio;
  const span=style==="album"?2:style==="screen"?4:1;
  const gap=style==="album"?.042:.017;
  const contentH=style==="album"?2+gap:1;
  const contentW=panel*span+(span-1)*gap;
  const unit=Math.min(contentH,contentW);
  const x=.061*unit,y=.054*unit;
  const width=contentW+2*x,height=contentH+y+.151*unit;
  const scale=Math.min((compact?2480:3296)/Math.max(width,height),
    Math.sqrt((compact?3570000:7070000)/(width*height)));
  const boxes:Box[]=sequence.map((_,i)=>({
    x:x+(style==="scroll"?0:i%span)*(panel+gap),y:y+(style==="album"&&i>=2?1+gap:0),w:panel,h:1
  }));
  return {scale,unit,x,y,width,height,contentH,contentW,boxes};
}
function rule(g:Pen,b:Box,offset:number,weight:number,shade:string){
  g.strokeStyle=shade;g.lineWidth=weight;
  g.strokeRect(b.x+offset,b.y+offset,b.w-2*offset,b.h-2*offset);
}
function colour(g:Pen,x:number,y:number,w:number,h:number,stops:string[]){
  const ink=g.createLinearGradient(x,y,x+w,y+h);
  stops.forEach((v,i)=>ink.addColorStop(i/(stops.length-1),v));
  return ink;
}
function silk(g:Pen,w:number,h:number,unit:number,lacquer:boolean){
  g.fillStyle=colour(g,0,0,w,h,lacquer?
    ["#123731","#22473c","#163932","#254a43","#0a2827"]:
    ["#e6c997","#fff4d9","#f2debc","#fff6da","#eed093"]);
  g.fillRect(0,0,w,h);
  g.fillStyle=lacquer?"#dceab308":"#8867330c";
  for(let i=0;i<w;i+=.00294*unit)g.fillRect(i,0,.001*unit,h);
  g.fillStyle="#ffffeb0f";
  for(let i=0;i<h;i+=.00241*unit)g.fillRect(0,i,w,.00087*unit);
  // A cut silk pattern, printed into one repeat and laid across the mount.
  const tile=document.createElement("canvas");
  tile.width=tile.height=96;
  const t=tile.getContext("2d")!;
  t.strokeStyle=lacquer?"#e1c47f21":"#8a5e2219";t.lineWidth=1.5;
  for(let j=0;j<=2;j++)for(let i=-1;i<=1;i++){
    const a=96*i+48*(j%2),b=48*j;
    t.beginPath();t.moveTo(a,b-31);
    t.bezierCurveTo(a+32,b-20,a+31,b+17,a,b+31);
    t.bezierCurveTo(a-31,b+17,a-32,b-20,a,b-31);t.stroke();
    t.beginPath();t.arc(a,b,7,0,2*Math.PI);t.stroke();
  }
  g.save();
  const pattern=g.createPattern(tile,"repeat");
  const repeat=.071*unit/96;
  g.scale(repeat,repeat);
  if(pattern){g.fillStyle=pattern;g.fillRect(0,0,w/repeat,h/repeat)}
  g.restore();
}
function corner(g:Pen,x:number,y:number,rx:number,ry:number,u:number,tone:string){
  g.save();g.translate(x,y);g.scale(rx*u,ry*u);g.strokeStyle=tone;g.lineWidth=.0011;
  g.beginPath();
  g.moveTo(.002,.084);g.lineTo(.002,.021);g.lineTo(.034,.021);
  g.lineTo(.034,.009);g.lineTo(.009,.009);g.lineTo(.009,.034);
  g.lineTo(.021,.034);g.lineTo(.021,.002);g.lineTo(.084,.002);
  g.stroke();
  g.beginPath();g.moveTo(.028,.028);g.lineTo(.055,.028);g.lineTo(.028,.055);g.closePath();g.stroke();
  g.restore();
}
function letters(g:Pen,s:string,x:number,y:number,size:number,tone:string,interval=1.085,weight=500){
  g.font=weight+" "+(1000*size)+"px "+KAI;
  g.save();g.scale(.001,.001);
  g.textAlign="center";g.textBaseline="middle";
  g.fillStyle=tone;
  for(const [j,glyph] of [...s].entries())g.fillText(glyph,1000*(x+j*interval*size),1000*y);
  g.restore();
}
function seal(g:Pen,x:number,y:number,r:number){
  g.save();g.translate(x,y);g.rotate(-.021);g.scale(r,r);
  g.fillStyle=red;
  g.beginPath();g.roundRect(0,0,1,1,.081);g.fill();
  g.strokeStyle=ivory;g.lineWidth=.024;
  g.beginPath();g.roundRect(.062,.062,.876,.876,.034);g.stroke();
  letters(g,"雍和",.297,.309,.37,ivory,1.087,600);
  letters(g,"拾音",.297,.722,.37,ivory,1.087,600);
  g.restore();
}
// The inscription sits outside the photographs. Right-aligned date and
// location use the same local calendar as the day of the visit.
function mountText(g:Pen,w:number,bottom:number,u:number,place:string,date:Date,darkPaper:boolean){
  const dye=darkPaper?ivory:ink,sub=darkPaper?"#efcc8c":"#795427";
  const year=inscription(date),span=.0335;
  g.save();g.translate(.063*u,bottom+.036*u);g.scale(u,u);
  const row=w/u-.126;
  seal(g,0,0,.073);
  const title="四时同景";
  letters(g,title,.135,.041,.065,dye,1.19,600);
  const daySpan=Math.min(.0257,(row-.45)/(year.length*1.164));
  const placeSpan=Math.min(span,(row-.448)/(place.length*1.143));
  letters(g,place,row-(place.length-.5)*placeSpan*1.143,.015,placeSpan,dye,1.143,600);
  letters(g,year,row-(year.length-.5)*daySpan*1.164,.061,daySpan,sub,1.164);
  const left=.438,right=row-Math.max(year.length*daySpan*1.164,place.length*placeSpan*1.143)-.03;
  if(right-left>.127){
    g.strokeStyle=darkPaper?brass:bronze;g.lineWidth=.0011;
    g.beginPath();g.moveTo(left,.041);g.lineTo(right,.041);g.stroke();
    for(const x of [left,right]){
      g.save();g.translate(x,.041);g.rotate(Math.PI*.25);
      g.fillStyle=darkPaper?brass:bronze;g.fillRect(-.005,-.005,.01,.01);g.restore();
    }
  }
  g.restore();
}

function seasonLabel(g:Pen,idx:number,x:number,y:number,scale:number){
  g.save();g.translate(x,y);g.scale(scale,scale);
  const c=dyes[idx],label=SEASON_LABELS[sequence[idx]];
  g.fillStyle=c;
  g.beginPath();g.moveTo(-.031,0);g.lineTo(.031,0);
  g.lineTo(.031,.083);g.lineTo(0,.071);g.lineTo(-.031,.083);g.closePath();g.fill();
  g.lineWidth=.0011;g.strokeStyle=brass;
  g.beginPath();g.moveTo(-.026,0);g.lineTo(-.026,.076);g.lineTo(0,.066);g.lineTo(.026,.076);g.lineTo(.026,0);g.stroke();
  letters(g,label,0,.037,.039,ivory,1,600);
  g.restore();
}
type Band={left:number;right:number};

// Two wide side views, one view of the central action and a return in
// winter light. Search for nearby framing that doesn't cut through a head.
export function screenCuts(ratio:number,bands:readonly Band[]){
  const cover=Math.min(1,.53/ratio),room=1-cover;
  const targets=[.031,.446,.966,.513];
  const windows:{at:number;cover:number}[]=[];
  for(const a of targets){
    let best=Infinity,at=0;
    for(let i=0;i<=400;i++){
      const left=i*room/400,right=left+cover;
      let loss=11*(left-a*room)**2;
      for(const b of bands){
        const margin=(b.right-b.left)*.5;
        if(margin<.001||margin>.49*cover)continue;
        for(const cut of [left,right]){
          if(cut===0||cut>=1-.000001)continue;
          const clearance=Math.max(b.left-cut,cut-b.right);
          loss+=Math.max(0,.026-clearance)**2*.81;
          if(clearance<0)loss+=2.5+Math.min(1,-clearance/margin);
        }
      }
      if(loss<best){best=loss;at=left}
    }
    windows.push({at,cover});
  }
  return windows;
}

// Plate edges overlap only along a narrow strip. The eye, eaves, masonry
// and walkers all fall on the same rays so the season can pass over a
// person cleanly without a dark upright across their face.
function longView(g:Pen,images:readonly HTMLCanvasElement[],b:Box,u:number,scale:number){
  const seams=[0,.251,.516,.766,1];
  const blend=.048;
  const ribbon=document.createElement("canvas");
  const width=ribbon.width=Math.ceil(2*blend*b.w*scale);
  const height=ribbon.height=Math.ceil(b.h*scale);
  const join=ribbon.getContext("2d")!;
  const fade=join.createLinearGradient(0,0,width,0);
  for(const [x,a] of [[0,0],[.21,.089],[.5,.5],[.79,.911],[1,1]])
    fade.addColorStop(x,"rgba(0,0,0,"+a+")");
  const {x,y,w,h}=b;
  for(let i=0;i<4;i++){
    const image=images[i],a=seams[i],end=i===3?1:seams[i+1]+blend+.001;
    const start=i===0?0:a+blend-.00036;
    g.drawImage(image,image.width*start,0,image.width*(end-start),image.height,x+w*start,y,w*(end-start),h);
    if(i>0){
      join.globalCompositeOperation="copy";
      join.drawImage(image,image.width*(a-blend),0,image.width*blend*2,image.height,0,0,width,height);
      join.globalCompositeOperation="destination-in";join.fillStyle=fade;
      join.fillRect(0,0,width,height);
      g.drawImage(ribbon,x+w*(a-blend),y,2*blend*w,h);
    }
  }
  for(let i=0;i<4;i++)seasonLabel(g,i,x+w*(seams[i]+seams[i+1])/2,y,.939*u);
}
export function fourPrint(frames:readonly HTMLCanvasElement[],place:string,date:Date,style:Mount,compact=false,bands:readonly Band[]=[],posed=false,wide=false){
  if(frames.length!==4)throw new Error("Four exposures required");
  const {width:w,height:h}=frames[0];
  const {scale,unit:u,width,height,x,y,contentW,contentH,boxes}=planMount(w,h,style,compact,wide);
  const sheet=document.createElement("canvas");
  sheet.width=Math.round(width*scale);sheet.height=Math.round(height*scale);
  sheet.setAttribute("role","img");
  sheet.setAttribute("aria-label",place+" · 四时同景 · "+mounts[style]);
  const g=sheet.getContext("2d",{alpha:false});
  if(!g)throw new Error("Mount unavailable");
  g.setTransform(sheet.width/width,0,0,sheet.height/height,0,0);
  g.imageSmoothingQuality="high";
  const lacquer=style==="screen",line=lacquer?brass:bronze;
  silk(g,width,height,u,lacquer);
  const outside={x:0,y:0,w:width,h:height};
  const frame={x,y,w:contentW,h:contentH};
  rule(g,outside,.009*u,.005*u,lacquer?dark:jade);
  rule(g,outside,.014*u,.0023*u,line);
  rule(g,outside,.022*u,.0011*u,line);
  rule(g,frame,-.009*u,.0034*u,line);
  rule(g,frame,-.014*u,.001*u,line);
  const right=x+contentW,bottom=y+contentH;
  for(const a of [-1,1])for(const b of [-1,1]){
    corner(g,a>0?.019*u:width-.019*u,b>0?.018*u:bottom+.035*u,a,b,u,line);
  }
  if(style==="scroll")longView(g,frames,frame,u,scale);
  else{
    // Repeat the central portrait on every screen so the four small
    // objects in the hand are all legible, with an identical eyeline.
    const cover=boxes[0].w/(w/h);
    const cuts=posed?sequence.map(()=>({at:(1-cover)/2,cover})):screenCuts(w/h,bands);
    for(let i=0;i<4;i++){
      const image=frames[i],b=boxes[i];
      const {at,cover}=style==="screen"?cuts[i]:{at:0,cover:1};
      const cut=image.width*cover;
      g.drawImage(image,image.width*at,0,cut,image.height,b.x,b.y,b.w,b.h);
      rule(g,b,-.003*u,.004*u,lacquer?brass:ink);
      rule(g,b,.001*u,.0014*u,lacquer?jade:brass);
      seasonLabel(g,i,b.x+.057*Math.min(1,u),b.y,Math.min(u*.88,1.05));
    }
  }
  mountText(g,width,bottom,u,place,date,lacquer);
  return sheet;
}
