// Exercise the real settings buttons and renderer. Accelerate only the
// wall clock used for Beijing time. Animation and playback keep real time.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
import {join} from "node:path";
const url=new URL(process.argv[2]||"http://127.0.0.1:5240/");
assert(url.hostname==="127.0.0.1"||url.protocol==="file:");
url.search="?e2e=1";
const folder=process.argv[3]||".work/atelier/seasons";
const widths=(process.argv[4]||"1260,391,844,320,568").split(",").map(Number);
const blocked=process.argv[5]==="blocked";
mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[];
const instants={
  winter:Date.parse("2026-02-28T15:59:57Z"),spring:Date.parse("2026-02-28T16:00:02Z"),
  summer:Date.parse("2026-06-11T09:30:00Z"),autumn:Date.parse("2026-09-10T21:59:13Z")
};
try{
 for(const width of widths){
  const height=width===391?844:width===320?568:width===844?390:width===568?320:792;
  const touch=width<960;
  const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:width===391?2:1,locale:"zh-CN",
    timezoneId:"America/Los_Angeles",isMobile:touch,hasTouch:touch,offline:url.protocol==="file:"});
  p.on("pageerror",e=>errors.push(e.name));
  p.on("console",m=>{if(m.type()==="error"&&/THREE|WebGL/.test(m.text()))errors.push("shader")});
  p.on("crash",()=>errors.push("crash"));
  await p.addInitScript(({at,blocked})=>{
    if(blocked)Object.defineProperty(window,"indexedDB",{value:undefined});
    window.clockAt=at;
    Date.now=()=>window.clockAt;
  },{at:instants.winter,blocked});
  if(url.protocol!=="file:")await p.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch(),source=await response.text();
    const text=source.replace(/window\.__yongheSanctuary=\{residentFrames:\(\)=>(\w+)\.residentFrames\(/,
      "window.__yongheSanctuary={stage:$1,residentFrames:()=>$1.residentFrames(");
    assert.notEqual(text,source);
    await route.fulfill({response,body:text});
  });
  const ready=async()=>{
    await p.waitForFunction(()=>window.__yongheSanctuary);
    await p.locator("#arrival").waitFor({state:"detached",timeout:29000});
    p.setDefaultTimeout(5400);
  };
  const photos=async label=>p.screenshot({path:join(folder,width+"-"+label+".jpg"),quality:95});
  const read=async(selector)=>p.locator(selector).getAttribute("aria-pressed");
  const check=async(season,tod,weather)=>{
    await p.waitForFunction(({season,tod,weather})=>{
      const g=window.__yongheSanctuary;
      const frame=g.snapshot(),s=g.stage;
      return frame.season===season&&frame.timeOfDay===tod&&frame.weather===weather&&
        (!s?location.protocol==="file:":s.season===season&&s.timeOfDay===tod&&s.weather===weather);
    },{season,tod,weather});
    for(const [key,value] of Object.entries({season,tod,weather})){
      assert.equal(await read("button[data-"+key+"='"+value+"']"),"true",width+" "+key+" "+value);
      assert.equal(await p.locator("button[data-"+key+"][aria-pressed=true]").count(),1,key);
    }
    const faults=await p.locator(".season-panel").evaluate(card=>{
      const list=[];
      for(const entry of card.querySelectorAll("button")){
        const r=entry.getBoundingClientRect();
        if(r.width<36||r.height<35||entry.scrollWidth>entry.clientWidth+1||
          r.left<0||r.right>innerWidth+1)list.push([entry.textContent.trim(),r.width,r.height,r.left,r.right,entry.scrollWidth-entry.clientWidth]);
      }
      const body=card.closest(".ys-dialog-body");
      if(body.scrollWidth>body.clientWidth+2)list.push("sideways scroll");
      return list;
    });
    assert.deepEqual(faults,[],width+" "+season+" fit "+JSON.stringify(faults));
  };
  const click=async locator=>touch?locator.tap():locator.click();
  const open=async()=>{
    await click(p.getByTestId("hud-settings-btn"));
    await p.locator("dialog[open] .season-panel").waitFor();
    await p.locator("dialog[open]").evaluate(d=>Promise.all(d.getAnimations().map(a=>a.finished)));
  };
  const close=async()=>{await p.keyboard.press("Escape");await p.locator(".season-panel").waitFor({state:"hidden"})};
  const choose=async(key,value)=>{
    const selector="button[data-"+key+"='"+value+"']";
    const button=p.locator(selector);
    await click(button);
    assert.equal(await read(selector),"true");
    assert(await button.evaluate(b=>b===document.activeElement),key+" lost focus");
  };
  const changeClock=async s=>p.evaluate(t=>{window.clockAt=t},instants[s]);
  try{
    await p.goto(url.href);await ready();
    await open();
    await photos("panel");
    await check("autumn","noon","sunny");
    const views=[];
    for(const season of ["spring","summer","winter","autumn"]){
      await choose("season",season);
      await check(season,"noon","sunny");
      await close();
      await p.waitForTimeout(508);
      await photos(season);
      const colour=await p.evaluate(()=>{
        const s=window.__yongheSanctuary.stage;
        if(!s)return null;
        const el=s.drawStill(),temp=document.createElement("canvas");
        temp.width=32;temp.height=18;
        const g=temp.getContext("2d");g.drawImage(el,0,0,32,18);
        return Array.from(g.getImageData(0,0,32,18).data).filter((_,i)=>i%4!==3);
      });
      if(colour){
        assert(colour.reduce((a,b)=>a+b)/colour.length>20);
        for(const v of views){
          const delta=colour.reduce((s,n,i)=>s+Math.abs(n-v[i]),0)/colour.length;
          assert(delta>3.4,width+" "+season+" unchanged "+delta);
        }
        views.push(colour);
      }
      await open();
    }
    await choose("atmo","live");
    await check("winter","night","sunny");
    await changeClock("spring");
    await check("spring","night","sunny");
    await changeClock("summer");
    await check("summer","dusk","sunny");
    await choose("weather","rain");
    assert.equal(await read("[data-atmo=live]"),"true");
    await check("summer","dusk","rain");
    await photos("live");
    await choose("season","winter");
    assert.equal(await read("[data-atmo=custom]"),"true");
    await changeClock("autumn");
    await check("winter","dusk","rain");
    await choose("tod","dawn");
    await choose("weather","mist");
    await check("winter","dawn","mist");
    await close();
    if(!blocked){
      await p.evaluate(()=>window.__yongheSanctuary.flush());
      await p.reload();await ready();
    }
    await open();
    await check("winter","dawn","mist");
    await choose("atmo","sunlit");await check("winter","noon","sunny");
    await choose("atmo","custom");await check("winter","dawn","mist");
    await choose("atmo","live");await changeClock("autumn");await check("autumn","dawn","mist");
    if(touch){
      await p.setViewportSize({width:height,height:width});
      await p.waitForTimeout(340);await check("autumn","dawn","mist");
      await photos("turned");
    }
    await close();
    assert.deepEqual(errors,[]);
    console.log("OK",width,views.length,"sampled views",blocked?"storage unavailable":"restored after reload");
  }catch(error){
    await photos("failed");
    console.log(width,error.message.slice(0,238));
    throw error;
  }finally{await p.close()}
 }
}finally{await browser.close()}
