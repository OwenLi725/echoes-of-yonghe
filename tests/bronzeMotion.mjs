// A timed, normal-entry camera test. Browser frame intervals are a proxy for
// animation scheduling. No game bridge, synthetic timing or forced quality.
import assert from "node:assert/strict";
import {chromium} from "playwright";
const base=new URL(process.argv[2]||"http://127.0.0.1:8820/");
assert.equal(base.hostname,"127.0.0.1");
base.search="?hall=face";
const duration=Number(process.argv[3]||120);
assert(duration>=10&&duration<=3600);
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const stats=[];
try{
  const p=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2,locale:"zh-CN"});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message.slice(0,120)));
  p.on("console",m=>{if(m.type()==="error")errors.push(m.text().slice(0,120));});
  p.on("crash",()=>errors.push("Renderer crash"));
  await p.goto(base.href);
  await p.locator("#arrival").waitFor({state:"detached"});
  await p.locator(".bv-details").waitFor();
  await p.evaluate(()=>{
    let previous=0,losses=0;
    const view=document.querySelector("#ys-canvas"), samples=[];
    view.addEventListener("webglcontextlost",()=>losses++);
    requestAnimationFrame(function frame(t){
      if(previous)samples.push(t-previous);
      previous=t;
      requestAnimationFrame(frame);
    });
    window.bronzeFrames=()=>{
      const a=samples.splice(0).sort((x,y)=>x-y);
      const round=n=>Math.round(n*10)/10;
      const ms=a.reduce((t,n)=>t+n,0);
      return {frames:a.length,ms:round(ms),fps:round(a.length*1000/ms),
        p95:round(a[Math.floor(.95*a.length)]),p99:round(a[Math.floor(.99*a.length)]),
        worst:round(a.at(-1)),over50:a.filter(v=>v>50).length,
        dom:document.querySelectorAll("*").length,losses,render:[view.width,view.height]};
    };
  });
  const delay=ms=>p.waitForTimeout(ms);
  const start=Date.now();
  let cycle=0,checkpoint=30;
  while((Date.now()-start)/1000 < duration){
    const seat=1+[1,0,2][cycle%3];
    await p.locator('[data-seat="'+seat+'"]').click();
    await p.keyboard.press("1");
    await delay(410);
    await p.mouse.move(780,435);
    await p.mouse.down();
    await p.mouse.move(cycle%2?318:1160,422,{steps:62});
    await p.mouse.up();
    await delay(240);
    await p.keyboard.press("2");
    await delay(735);
    await p.keyboard.press("3");
    await delay(710);
    await p.keyboard.press("l");
    await delay(650);
    const next=p.locator(".bo-next");
    if(await next.isVisible())await next.click();
    await delay(353);
    await p.keyboard.press("Escape");
    await p.locator('[data-seat="0"]').click();
    await delay(710);
    if(cycle%3===1){
      await p.keyboard.press("v");
      await delay(760);
      await p.keyboard.press("v");
      await delay(720);
    }
    cycle++;
    const elapsed=(Date.now()-start)/1000;
    if(elapsed>=checkpoint||elapsed>=duration){
      const s=await p.evaluate(()=>window.bronzeFrames());
      stats.push(s);
      console.log(JSON.stringify({cycle,sec:Math.round(elapsed),...s}));
      checkpoint+=30;
    }
  }
  const total=stats.reduce((a,s)=>a+s.frames,0),ms=stats.reduce((a,s)=>a+s.ms,0);
  const fps=Math.round(total*10000/ms)/10;
  const over50=stats.reduce((a,s)=>a+s.over50,0);
  console.log("TOTAL",JSON.stringify({cycles:cycle,frames:total,seconds:Math.round(ms/100)/10,
    fps,over50,worst:Math.max(...stats.map(s=>s.worst)),errors:errors.length}));
  assert.deepEqual(errors,[]);
  assert(stats.every(s=>s.losses===0));
  assert(stats.every(s=>s.fps>45&&s.p95<34),"Review scheduling on this device");
}finally{await browser.close();}
