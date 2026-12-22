import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync,writeFileSync} from "node:fs";
const base=new URL(process.argv[2]||"http://127.0.0.1:5191/");
assert(base.hostname==="127.0.0.1"||base.protocol==="file:");
base.search="?e2e=1";
const out=process.argv[3]||".work/atelier/hall-walk";
const width=+(process.argv[4]||391);
const mode=process.argv[5]||"cross";
const touch=width<780,height=touch?844:Math.round(width*.625);
const browser=await chromium.launch({channel:"chrome",headless:true,args:process.platform==="darwin"?[
  "--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[];
mkdirSync(out,{recursive:true});
try{
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:2,isMobile:touch,hasTouch:touch,locale:"zh-CN",offline:base.protocol==="file:"});
  page.on("pageerror",e=>errors.push(e.name));
  page.on("crash",()=>errors.push("crash"));
  await page.goto(base.href);
  await page.waitForFunction(()=>window.__yongheSanctuary);
  await page.locator("#arrival").waitFor({state:"detached"});
  const wait=ms=>page.waitForTimeout(ms);
  const side=mode==="back"?-1:1;
  await page.evaluate(s=>{
    const g=window.__yongheSanctuary;
    g.teleportTo(-10.43*s,-32.65);g.setOrbit(0,.155,7.812);
    g.setCoPresenceMode("festive");
  },side);
  await wait(891);
  const file=name=>out+"/"+width+"-"+mode+"-"+name;
  const grab=index=>page.screenshot({path:file(index)+".jpg",quality:92});
  await grab(0);
  await page.evaluate(()=>{
    const log=window.samples=[];
    const read=t=>{
      log.push({t,...window.__yongheSanctuary.cameraFrame()});
      if(log.length<3350&&!window.done)requestAnimationFrame(read);
    };
    requestAnimationFrame(read);
  });
  assert(await page.evaluate(s=>window.__yongheSanctuary.walkPathTo(10.4*s,-32.8),side));
  let reached=false;
  for(let i=1;i<=28;i++){
      await wait(538);
      const position=await page.evaluate(()=>window.__yongheSanctuary.cameraFrame().px);
      if(position*side>9.89){reached=true;break}
      await grab(i);
  }
  await wait(741);
  const log=await page.evaluate(()=>{window.done=true;return window.samples});
  writeFileSync(file("positions")+".json",JSON.stringify(log));
  await grab("last");
  let missing=0,overs=0,bare=0,jump=0,maxHeight=0,minHeight=9,rate=0,worst,prev;
  for(const p of log){
    if(!p.present||p.opacity<.995)missing++;
    if(!Number.isFinite(p.fov)||p.top>.998||Math.abs(p.center)>.875||p.bottom< -1.06)overs++;
    if(p.top< -1||p.bottom>1)bare++;
    if(prev){
      const d=Math.hypot(p.x-prev.x,p.y-prev.y,p.z-prev.z);
      if(d>jump){jump=d;worst=p.px}
      const time=Math.max(16,p.t-prev.t);
      rate=Math.max(rate,d/time*1000);
    }
    maxHeight=Math.max(p.y,maxHeight);minHeight=Math.min(p.d,minHeight);prev=p;
  }
  console.log("hall",JSON.stringify({width,mode,reached,n:log.length,last:prev.px,missing,overs,bare,jump,worst,rate,maxHeight,minHeight}));
  assert(reached);assert.equal(missing,0);assert.equal(bare,0);
  assert.equal(overs,0);assert(jump<.82);
  assert(rate<15);assert(minHeight>2.56);assert(maxHeight<6.28);
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
