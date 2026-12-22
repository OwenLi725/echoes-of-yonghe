// Record the actual lens and feet on every rendered frame. A route test
// alone cannot catch a doorway forcing the camera forward for one frame.
import assert from "node:assert/strict";
import {mkdirSync,writeFileSync} from "node:fs";
import {chromium} from "playwright";
const url=new URL(process.argv[2]||"http://127.0.0.1:5191/");
assert(url.hostname==="127.0.0.1"||url.protocol==="file:");
url.search="?e2e=1";
const dir=process.argv[3]||".work/atelier/gate";
mkdirSync(dir,{recursive:true});
const widths=(process.argv[4]||"1260,391").split(",").map(Number);
const shots=process.argv[5]==="shots";
const trace=process.argv[6]==="trace";
const route=process.argv[7]||"north,south,reverse";
const b=await chromium.launch({channel:"chrome",headless:true,args:process.platform==="darwin"?[
  "--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[];
try{
 for(const width of widths){
  const touch=width<940;
  const height=width<605?844:width<941?391:Math.round(width*.593);
  const p=await b.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:touch,hasTouch:touch,locale:"zh-CN",offline:url.protocol==="file:"});
  p.on("pageerror",e=>errors.push(e.name));
  p.on("crash",()=>errors.push("crash"));
  p.on("console",m=>{if(m.type()==="error"&&m.text().includes("THREE"))errors.push("shader")});
  await p.goto(url.href);
  await p.waitForFunction(()=>window.__yongheSanctuary);
  await p.locator("#arrival").waitFor({state:"detached"});
  for(const mode of route.split(",")){
    const ford=mode==="ford"||mode==="return";
    const bank=mode==="bank"||mode==="fish";
    const up=mode==="north"||mode==="left"||mode==="tall"||mode==="ford"||mode==="fish",reverse=mode==="reverse";
    const [x,z,yaw]=bank?
      [up?-11.572:-26.43,9.496,up?Math.PI/2:-Math.PI/2]:
      [ford?29.5:mode==="left"?-.723:up?0:2.474,ford?up?26:7:up?17.6:-17.6,up||reverse?0:Math.PI];
    const limit=bank?up?-26.37:-11.65:ford?up?7.4:26:up?-17:15;
    const distance=touch?10.6:9.4;
    const prefix=dir+"/"+width+"-"+mode;
    await p.evaluate(({mode,x,z,yaw,distance})=>{
      const g=window.__yongheSanctuary;
      g.teleportTo(x,z);
      g.setOrbit(yaw,mode==="tall"?.366:.155,distance);
    },{mode,x,z,yaw,distance});
    await p.waitForTimeout(730);
    await p.evaluate(({up,bank,x,z,limit,shots})=>{
      const g=window.__yongheSanctuary,screen=document.querySelector("#ys-canvas");
      const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");
      const scale=Math.min(1,856/Math.max(screen.width,screen.height));
      canvas.width=Math.round(screen.width*scale);canvas.height=Math.round(screen.height*scale);
      let next=Math.round(bank?x:z);
      window.capture={frames:[],views:{},running:true};
      const loop=now=>{
        const camera=g.cameraFrame();
        window.capture.frames.push({...camera,now});
        const at=bank?camera.px:camera.pz;
        if((up?at<next&&next>=limit:at>next&&next<=limit)&&shots){
          ctx.drawImage(screen,0,0,canvas.width,canvas.height);
          window.capture.views[next]=canvas.toDataURL("image/jpeg",.89).split(",")[1];
          next+=up?-1:1;
        }
        if(window.capture.running)requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    },{up,bank,x,z,limit,shots});
    await p.keyboard.down(reverse?"s":"w");
    await p.waitForFunction(({up,bank,limit})=>{
      const f=window.__yongheSanctuary.cameraFrame(),v=bank?f.px:f.pz;
      return up?v<limit:v>limit;
    },{up,bank,limit},{timeout:16000}).catch(()=>{errors.push("stuck "+mode)});
    await p.keyboard.up(reverse?"s":"w");
    await p.waitForTimeout(149);
    const {frames,views}=await p.evaluate(()=>{window.capture.running=false;return window.capture});
    writeFileSync(prefix+".json",JSON.stringify(frames));
    for(const [k,blob] of Object.entries(views))writeFileSync(prefix+"-"+k+".jpg",Buffer.from(blob,"base64"));
    const lowest=k=>Math.min(...frames.map(f=>f[k]));
    const highest=k=>Math.max(...frames.map(f=>Math.abs(f[k])));
    const jumps=frames.slice(1).map((f,i)=>{
      const a=frames[i],step=Math.hypot(f.px-a.px,f.pz-a.pz);
      const change=Math.hypot(f.x-a.x,f.y-a.y,f.z-a.z);
      return {step,change,jerk:change-step,pz:bank?f.px:f.pz,ms:f.now-a.now,fov:Math.abs(f.fov-a.fov)}
    }).sort((a,b)=>b.jerk-a.jerk);
    const r=a=>+a.toFixed(3);
    console.log(width,mode,frames.length,"distance",r(lowest("d")),"bottom",r(lowest("bottom")),"off-center",r(highest("center")),"abrupt",...jumps.slice(0,3).map(({pz,jerk})=>r(pz)+":"+r(jerk)));
    if(!trace){
      assert(lowest("d")>=3.7,"unexpected closeup");
      assert(lowest("bottom")>-.985,"feet out of frame");
      assert(highest("center")<.91,"actor outside frame");
      assert(jumps[0].jerk<.465,"discontinuous camera track");
    }
  }
  await p.close();
 }
 assert.deepEqual(errors,[]);
}finally{await b.close()}
