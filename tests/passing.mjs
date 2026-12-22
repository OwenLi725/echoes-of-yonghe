// Cross a moving actor with real keys. Save the whole distance history and
// the closest approach, including the frames just before and just after it.
import {mkdirSync,writeFileSync} from "node:fs";
import assert from "node:assert/strict";
import {chromium} from "playwright";
const url=new URL(process.argv[2]||"http://127.0.0.1:5190/");
assert(url.hostname==="127.0.0.1"||url.protocol==="file:");
url.search="?e2e=1";
const out=process.argv[3]||".work/atelier/passing";
mkdirSync(out,{recursive:true});
const examples=[
  ["yinxing",-10.16,9.51,1.571,8.7],
  ["monk_qingfeng_court",4.19,-15.124,0,9.06],
  ["suyou",null,null,0,7.73],
  ["xuanmo",-35.4,-26.6,0,7.34],
  ["bridge_painter",-2.037,22.14,0,10.67],
  ["hermit_qimen",-30,-27.3,0,8.8],
  ["falun_keeper",null,null,0,7.1],
  ["monk_mingchen",null,null,0,7.1],
];
const browser=await chromium.launch({channel:"chrome",headless:true,args:process.platform==="darwin"?
  ["--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[];
try{
 for(const width of (process.argv[4]||"1260").split(",").map(Number)){
  const touch=width<1000;
  const height=width<620?844:width<970?390:Math.ceil(width*.606);
  const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:1,offline:url.protocol==="file:"});
  p.on("pageerror",e=>errors.push(e.name));
  p.on("console",m=>{if(m.type()==="error"&&m.text().includes("THREE"))errors.push("shader")});
  await p.goto(url.href);
  await p.waitForFunction(()=>window.__yongheSanctuary);
  await p.locator("#arrival").waitFor({state:"detached"});
  for(const [id,x,z,yaw,run] of examples){
   if(process.argv[5]&&process.argv[5]!=="all"&&!process.argv[5].split(",").includes(id))continue;
   const prefix=out+"/"+width+"-"+id;
   await p.evaluate(({id,x,z,yaw})=>{
     const g=window.__yongheSanctuary;
     const a=g.residentFrames().find(v=>v.id===id);
     g.teleportTo(x??a.x,z??a.z+3.875);
     g.setOrbit(yaw,.346,6.719);
   },{id,x,z,yaw});
   await p.waitForTimeout(373);
   await p.evaluate(({id,run})=>{
     const g=window.__yongheSanctuary,screen=document.querySelector("#ys-canvas");
     const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");
     const scale=Math.min(1,856/Math.max(screen.width,screen.height));
     canvas.width=Math.round(screen.width*scale);
     canvas.height=Math.round(screen.height*scale);
     window.capture={frames:[],views:[],running:true,done:false};
     const f=g.cameraFrame();
     let next=.571;
     const loop=now=>{
       const a=g.residentFrames().find(v=>v.id===id);
       const {px,pz}=g.cameraFrame();
       const d=Math.hypot(a.x-px,a.z-pz),s=Math.hypot(px-f.px,pz-f.pz);
       const frames=window.capture.frames,views=window.capture.views;
       if(s>=next){
         ctx.drawImage(screen,0,0,canvas.width,canvas.height);
         views.push(canvas.toDataURL("image/jpeg",.916).split(",")[1]);
         next+=.48;
       }
       frames.push({now,px,pz,d,s,x:a.x,z:a.z,yaw:a.heading,seen:a.seen,moving:a.moving,k:views.length-1});
       if(s>run)window.capture.done=true;
       if(window.capture.running)requestAnimationFrame(loop);
     };
     requestAnimationFrame(loop);
   },{id,run});
   if(process.argv[6]==="fast")await p.keyboard.down("Shift");
   await p.keyboard.down("w");
   await p.waitForFunction(()=>window.capture.done,null,{timeout:4312}).catch(()=>{});
   await p.keyboard.up("w");
   if(process.argv[6]==="fast")await p.keyboard.up("Shift");
   const {frames,views}=await p.evaluate(()=>{window.capture.running=false;return window.capture});
   const near=frames.reduce((q,f)=>q.d<f.d?q:f);
   const phase=frames.map(f=>Math.abs(f.s-near.s)<1.2&&f.k>=0?f.k:-1);
   writeFileSync(prefix+".json",JSON.stringify(frames));
   views.forEach((v,i)=>{if(phase.includes(i))writeFileSync(prefix+"-"+(i-near.k)+".jpg",Buffer.from(v,"base64"))});
   const round=n=>n.toFixed(3);
   console.log(width,id,frames.length,"travel",round(frames.at(-1).s),"near",round(near.d),"at",round(near.px),round(near.pz),"seen",near.seen);
   if(near.d<.817)errors.push(width+" crossed "+id+" "+round(near.d));
   if(frames.at(-1).s<run*.77)errors.push(width+" short "+id);
  }
  await p.close();
 }
 if(process.argv[7]!=="trace")assert.deepEqual(errors,[]);
}finally{await browser.close()}
