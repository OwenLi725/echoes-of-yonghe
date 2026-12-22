// Normal public URL and UI only. Run every cut to the end in Chrome.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
import {join} from "node:path";
const target=new URL(process.argv[2]||"http://127.0.0.1:5292/");
assert(target.protocol==="file:"||target.hostname==="127.0.0.1");
target.search="?day=1";
const dir=process.argv[3]||".work/atelier/watch";
const width=Number(process.argv[4]||1140),touch=width<720,height=touch?844:Math.round(width*.61);
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,args:["--mute-audio",...(process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[])]});
try{
  const p=await browser.newPage({offline:target.protocol==="file:",viewport:{width,height},deviceScaleFactor:1,hasTouch:touch,isMobile:touch,locale:"zh-CN"});
  const errors=[],foreign=[];
  p.on("pageerror",e=>errors.push(e.name));
  p.on("request",r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(target.origin+"/"))foreign.push(new URL(r.url()).hostname)});
  p.on("console",m=>{if(m.type()==="error"&&/GL|THREE|shader/i.test(m.text()))errors.push(m.type())});
  await p.goto(target.href);
  const view=p.locator("dialog.dy-lens[open]");
  await view.waitFor({timeout:17000});
  await p.locator("#arrival").waitFor({state:"detached"});
  const act=touch?"tap":"click";
  const speaker=view.locator("[data-sound]");
  await speaker[act]({timeout:4100});
  await speaker.waitFor({state:"hidden"});
  const before=Date.now(),timeline=[];
  for(;;){
    const here=await view.evaluate(el=>[el.dataset.take,+el.querySelector("input").value,el.classList.contains("dy-end")]);
    if(timeline.at(-1)?.id!==here[0]){
      timeline.push({id:here[0],at:here[1]});console.log(here[0],here[1],Date.now()-before);
      await p.waitForTimeout(here[0]==="lotus"?7517:1756);
      await p.screenshot({path:join(dir,width+"-"+here[0]+".jpg"),quality:94});
    }
    if(here[2])break;
    assert(Date.now()-before<195000);
    await p.waitForTimeout(167);
  }
  const duration=Date.now()-before;
  assert.equal(timeline.length,18);
  assert.equal(new Set(timeline.map(t=>t.id)).size,18);
  assert.equal(timeline[0].id,"gate");assert.equal(timeline.at(-1).id,"sky");
  await view.locator("[data-play]")[act]();
  await p.waitForFunction(()=>document.querySelector(".dy-lens")?.dataset.take==="gate");
  await view.locator("[data-leave]")[act]();
  await view.waitFor({state:"detached"});
  await p.getByTestId("hud-map-btn")[act]();
  await p.getByTestId("map-day")[act]();
  await view.waitFor();
  await p.keyboard.press("Escape");
  await view.waitFor({state:"detached"});
  assert.deepEqual(errors,[]);assert.deepEqual(foreign,[]);
  console.log("end and replayed",duration,"ms",timeline.length,"cuts");
}finally{await browser.close()}
