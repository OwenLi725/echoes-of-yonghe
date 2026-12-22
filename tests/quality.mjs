// Measure UI changes at the same time as finished WebGL frames.
// No e2e flag, simulated slowdowns, instrumented renderer or internal timer.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync,writeFileSync} from "node:fs";
const base=new URL(process.argv[2]||"http://127.0.0.1:5191/");
assert(base.hostname==="127.0.0.1"||base.protocol==="file:");
const out=process.argv[3]||".work/atelier/quality";
const width=+(process.argv[4]||1280),mobile=width<780;
const browser=await chromium.launch({channel:"chrome",headless:true,args:process.platform==="darwin"?[
  "--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[];
mkdirSync(out,{recursive:true});
try{
 const page=await browser.newPage({viewport:{width,height:mobile?844:800},deviceScaleFactor:2,
   isMobile:mobile,hasTouch:mobile,locale:"zh-CN",offline:base.protocol==="file:"});
 page.on("pageerror",e=>errors.push(e.name));
 page.on("crash",()=>errors.push("crash"));
 await page.goto(base.href);
 await page.locator("#arrival").waitFor({state:"detached"});
 const wait=ms=>page.waitForTimeout(ms);
 await page.getByTestId("hud-settings-btn").click();
 await wait(776);
 await page.evaluate(()=>{
   const c=document.querySelector("#ys-canvas"),f=[],events=[],changes=[];
   const record=()=>f.push([performance.now(),c.width,c.height]);
   const start=performance.now();
   function frame(){record();requestAnimationFrame(frame)}
   frame();
   const update=new MutationObserver(m=>changes.push([performance.now(),c.width,c.height,m.length]));
   update.observe(c,{attributes:true,attributeFilter:["width","height"]});
   document.addEventListener("click",e=>{
     const control=e.target.closest("[data-qual]");
     if(control)events.push([performance.now(),control.dataset.qual]);
   },true);
   new PerformanceObserver(list=>{
     for (const entry of list.getEntries())changes.push(["long",entry.startTime,entry.duration]);
   }).observe({type:"longtask"});
   window.profile=()=>({f,events,changes,start});
 });
 for(const key of ["balanced","mobile","high","high","mobile","auto"]) {
   await page.locator('[data-qual="'+key+'"]').click();
   await wait(931);
 }
 await page.keyboard.press("Escape");
 await page.keyboard.down("w");await wait(1116);await page.keyboard.up("w");
 const {f,events,changes,start}=await page.evaluate(()=>window.profile());
 writeFileSync(out+"/"+width+".json",JSON.stringify({f,events,changes,start}));
 const results=events.map(([a,tier],i)=>{
   const b=(events[i+1]||[Infinity])[0];
   const gaps=f.slice(1).map(([t],j)=>t<b&&t>=a?t-f[j][0]:0).filter(n=>n).sort((a,b)=>a-b);
   return {tier,p95:Math.round(gaps[Math.floor(gaps.length*.95)]),max:Math.round(gaps.at(-1)),frames:gaps.length,
    changes:changes.filter(v=>typeof v[0]==="number"&&v[0]>=a&&v[0]<b).length}
 });
 console.log(width,results.map(x=>x.tier+" "+x.p95+"/"+x.max+"ms "+x.frames+"f "+x.changes+"r").join(", "));
 console.log("long",changes.filter(v=>v[0]==="long").map(v=>v[2]).slice(0,13));
 await page.screenshot({path:out+"/"+width+".jpg",quality:91});
 assert.equal(events.length,6);
 assert.deepEqual(errors,[]);
 assert.equal(results[3].changes,0);
 assert(results.every(r=>r.frames>10&&r.max<250),"review any long pause at a setting change");
}finally{await browser.close()}
