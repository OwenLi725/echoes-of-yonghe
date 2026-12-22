import silk from "../assets/palace/seasonOfStars.webp?inline";
import {catalogue,dataCredit,frameStars,landmarks,onHorizon,position,reference,scrolls,stories,
  type Scroll} from "../rituals/starPaths";

// The same projection as the live view, with a fixed margin for the bindery.
// No nickname, device clock, private notes or save data enter a print.
export async function nightPaper(index:Scroll|"all"):Promise<Blob>{
  const paint=new Image();paint.src=silk;
  await paint.decode();
  const fold=index==="all";
  const leaves=fold?scrolls:[index as Scroll];
  const W=756,H=1506,width=leaves.length*W+92,height=H+203;
  const canvas=document.createElement("canvas");
  const scale=fold?1.25:2;
  canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);
  const g=canvas.getContext("2d")!;
  g.scale(scale,scale);
  const cream="#fff3d5",gold="#e7bd83",wax="#b04232",light="#efd9ae",ink="#192442";
  function type(t:string,x:number,y:number,size:number,col=cream,gap=0,weight=500){
    g.font=weight+' '+size+'px "Songti SC","Noto Serif SC","STSong",serif';
    g.textAlign="center";g.textBaseline="middle";
    g.fillStyle=col;
    if(!gap){g.fillText(t,x,y);return}
    [...t].forEach((p,i)=>g.fillText(p,x+(i-(t.length-1)/2)*(size+gap),y));
  }
  function line(x:number,y:number,u:number,v:number,tone=gold,w=1.6){
    g.strokeStyle=tone;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  }
  function mark(x:number,y:number,w:number,h:number,tone=gold,b=1.6){
    g.strokeStyle=tone;g.lineWidth=b;g.strokeRect(x,y,w,h);
  }
  function dot(x:number,y:number,r:number,tone:string){
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=tone;g.fill();
  }
  function ornament(x:number,y:number,size:number){
    g.save();g.translate(x,y);g.rotate(Math.PI/4);
    mark(-size,-size,size*2,size*2,gold,2);
    g.fillStyle=gold;g.fillRect(-size*.51,-size*.51,size*1.02,size*1.02);
    g.restore();
  }
  function chart(i:Scroll){
    g.save();
    const s=stories[i];
    const w=666,h=376;
    g.translate((W-w)/2,829);
    const r=onHorizon(s.sidereal);
    const frame=frameStars(i,w,h,0,16,0,16,true);
    g.save();
    g.beginPath();g.rect(0,0,w,h);g.clip();
    for(const p of catalogue()){
      if(s.hip.includes(p.hip))continue;
      const a=position(frame,p.sky.clone().applyMatrix4(r));
      if(!a.visible||a.x>666||a.x<0||a.y>h||a.y<0)continue;
      const heat=Math.max(.417,(7.339-p.mag)*.425);
      dot(a.x,a.y,heat,p.colour>.75?"#ffc5747a":"#e2eeff86");
    }
    g.restore();
    const dots=landmarks(i).map(v=>position(frame,v));
    for(const [a,b] of [...s.before,...s.after,...s.stroke]){
      const p=dots[a],q=dots[b];
      const main=a<s.n&&b<s.n;
      g.setLineDash(i===0&&a===1&&b===2?[8,6]:[]);
      line(p.x,p.y,q.x,q.y,main?"#efbc77":"#aac5e4",main?2.6:1.5);
    }
    g.setLineDash([]);
    for(const [j,p] of dots.entries()){
      const d=Math.min(8,7.3-reference(s.hip[j]).mag);
      const fog=g.createRadialGradient(p.x,p.y,1,p.x,p.y,24);
      fog.addColorStop(0,"#fdda99c7");fog.addColorStop(1,"#ead38600");
      g.fillStyle=fog;g.fillRect(p.x-25,p.y-25,50,50);
      dot(p.x,p.y,d,cream);
      if(j<s.n){
        g.lineWidth=1.5;g.strokeStyle=gold;g.beginPath();g.arc(p.x,p.y,10.7,0,2*Math.PI);g.stroke();
      }
    }
    // Names in the margin avoid covering Orion’s three close central stars.
    if(i===3){
      line(dots[0].x-13,dots[0].y+4,117,245,"#e6cb99a8",1);
      type("腰带三星",70,245,21,gold,2);
    }else{
      dots.slice(0,s.n).forEach((p,j)=>{
        const off=i===1?(j===2?29:-29):i===0?j===0?-27:26:j%2?-31:31;
        const half=s.names[j].length*11.5;
        const x=Math.min(w-half,Math.max(half,p.x));
        const y=Math.min(h-9,Math.max(10,p.y+off));
        g.save();g.shadowColor="#010615";g.shadowBlur=6;
        type(s.names[j],x,y,21,light);
        g.restore();
      });
    }
    g.restore();
  }
  function leaf(i:Scroll){
    const {name,season,learn}=stories[i];
    const gradient=g.createLinearGradient(0,0,W,H);
    gradient.addColorStop(0,"#172d46");gradient.addColorStop(.62,"#10213a");gradient.addColorStop(1,"#0d172a");
    g.fillStyle=gradient;g.fillRect(8,3,W-16,H-6);
    mark(13,8,W-26,H-16,gold,2);mark(20,15,W-40,H-30,"#c9a46d91",1);
    for(const x of [38,W-38])for(const y of [33,H-33])ornament(x,y,8);
    line(64,82,188,82);line(W-188,82,W-64,82);
    g.fillStyle=wax;g.fillRect(209,53,51,55);mark(213,57,43,47,cream,1.4);
    type(season,234,82,32,cream,0,600);
    type(name,423,84,53,cream,14,600);
    const d=paint.naturalWidth*.5;
    const x=72,y=149,n=W-2*x;
    g.drawImage(paint,(i%2)*d+5,Math.floor(i/2)*d+5,d-10,d-10,x,y,n,n);
    mark(x,y,n,n,gold,2.5);mark(x-9,y-9,n+18,n+18,"#e2ba80bd",1.44);
    for(const a of [x-9,x+n+9])for(const b of [y-9,y+n+9])ornament(a,b,5.5);
    line(73,798,W/2-20,798);line(W/2+20,798,W-73,798);ornament(W/2,798,7);
    chart(i);
    const names=stories[i].names.slice(0,stories[i].n).join("  ·  ");
    type(names,W/2,1257,i===2?28:30,gold);
    line(75,1306,W-75,1306,"#d0ad71a6",1);
    const split=Math.floor(learn.length/2);
    const mid=[...learn].map((v,j)=>v==="，"?j+1:0).filter(x=>x>learn.length-23&&x<24)
      .sort((a,b)=>Math.abs(a-split)-Math.abs(b-split))[0]||split;
    const text=[learn.slice(0,mid),learn.slice(mid)];
    text.forEach((t,j)=>type(t,W/2,1369+j*49,Math.min(28,592/t.length),cream,1));
  }
  g.fillStyle="#091428";g.fillRect(0,0,width,height);
  mark(22,22,width-44,height-44,gold,2);
  mark(29,29,width-58,height-58,"#baa17f9b",1.5);
  const title=fold?"雍和拾音 · 四时星图":"雍和拾音 · 望山云台";
  type(title,width/2,80,37,gold,11,500);
  line(62,79,width/2-284,79);line(width/2+284,79,width-62,79);
  leaves.forEach((s,i)=>{
    g.save();g.translate(46+i*W,123);leaf(s);g.restore();
  });
  type(dataCredit,width/2,height-51,19,"#d7c5a7");
  return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error("No paper")),"image/png"));
}
