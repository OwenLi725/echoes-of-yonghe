// Random, unmodified draws from the three in-world vessels. Use fresh
// Chrome profiles only. Never inspect the private journal or its database.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
import {rolldown} from "rolldown";
async function logic(input){
  const b=await rolldown({input});
  try{
    const {output}=await b.generate({format:"esm"});
    return import("data:text/javascript;base64,"+Buffer.from(output[0].code).toString("base64"));
  }finally{await b.close()}
}
const {WORLD_STATIONS}=await logic("src/world/worldLayout.ts");
const {HALL_VERSES}=await logic("src/data/fortuneLots.ts");
const {poemWalk}=await logic("src/rituals/lotWalk.ts");
const base=new URL(process.argv[2]||"http://127.0.0.1:5190/");
assert(base.hostname==="127.0.0.1"||base.protocol==="file:");
base.search="?e2e=1";
const out=process.argv[3]||".work/atelier/poem-path";
const cases=process.argv[4]?.split(",")||["cancel","touch","blocked","quiet"];
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,args:process.platform==="darwin"?[
  "--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[];
try{
  for(const kind of cases){
    const touch=kind==="touch",width=touch?391:1250,height=touch?844:763;
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:touch,hasTouch:touch,
      locale:"zh-CN",offline:base.protocol==="file:"});
    if(kind==="blocked")await page.addInitScript(()=>Object.defineProperty(window,"indexedDB",{value:undefined}));
    page.on("pageerror",e=>errors.push(e.name));
    page.on("crash",()=>errors.push("crash"));
    page.on("console",m=>{if(m.type()==="error"&&!/ws:|Vite|WebSocket|token/i.test(m.text()))errors.push("console")});
    const stop=kind==="touch"?"career":kind==="quiet"?"luck":"love";
    const activate=touch?"tap":"click";
    const hall=WORLD_STATIONS.find(s=>s.kind==="fortune"&&s.hallKey===(stop==="luck"?"main":stop));
    const dialog=page.locator("dialog[open].lot-room");
    const button=s=>dialog.locator(s)[activate]();
    const wait=ms=>page.waitForTimeout(ms);
    const shot=label=>page.screenshot({path:out+"/"+kind+"-"+label+".jpg",quality:94});
    const stats=()=>page.evaluate(()=>{
      const s=window.__yongheSanctuary.snapshot();return [s.merit,s.wishCount,s.discoveries.includes("fortune_drawn")];
    });
    async function load(){
      await page.goto(base.href);
      await page.waitForFunction(()=>window.__yongheSanctuary);
      await page.locator("#arrival").waitFor({state:"detached",timeout:19000});
      page.setDefaultTimeout(6800);
    }
    async function visit(remote=false){
      const offset=stop==="career"?-1.19:1.29;
      await page.evaluate(([x,z,a])=>{
        const g=window.__yongheSanctuary;
        g.teleportTo(x,z);g.setOrbit(a,.202,7.134);
      },[hall.x+offset,hall.z+(remote?5.649:1.12),offset*.045]);
      await wait(882);
      if(remote){
        const point=await page.evaluate(h=>window.__yongheSanctuary.lotFrame(h),stop);
        assert(point.visible);
        await page.mouse.click(point.x,point.y);
      }else await page.locator("#ys-station-cta")[activate]();
      await dialog.waitFor();
      await wait(178);
    }
    await load();
    if(kind==="quiet"){
      await page.getByTestId("hud-settings-btn").click();
      await page.locator("#ys-set-reduce-motion").check();
      await page.keyboard.press("Escape");
      await page.locator("dialog[open]").waitFor({state:"hidden"});
    }
    await visit(kind==="cancel");
    const before=await stats();
    if(kind==="cancel"){
      await button("[data-photo]");
      const photo=page.locator("dialog.ys-postcard[open]");
      await photo.waitFor();await shot("photo");
      await photo.getByRole("button").click();
      await page.keyboard.press("r");await wait(637);
      await page.keyboard.press("Escape");
      await dialog.waitFor({state:"detached"});
      await wait(2088);assert.deepEqual(await stats(),before,"cancel awards nothing");
      await page.locator("#ys-station-cta")[activate]();
      await dialog.waitFor();
      await button("[data-list]");assert.equal(await dialog.locator("[data-read]").count(),0);
      await page.keyboard.press("Escape");await wait(250);
    }
    const t0=Date.now();
    if(kind==="quiet"||kind==="blocked"){
      await page.keyboard.press("r");
    }else if(touch){
      const session=await page.context().newCDPSession(page);
      const send=(type,x=0)=>session.send("Input.dispatchTouchEvent",{type,touchPoints:
        /End|Cancel/.test(type)?[]:[{x,y:height/2,id:1}]});
      await send("touchStart",164);await send("touchMove",212);await send("touchCancel");
      await wait(679);
      assert.equal(await dialog.getByTestId("fortune-shake-btn").isEnabled(),true);
      await send("touchStart",184);
      for(const x of [223,263,234,164,111,192,281,112,191])await send("touchMove",x);
      await send("touchEnd");
    }else{
      await page.mouse.move(width*.49,height*.49);
      await page.mouse.down();
      for(const x of [.563,.602,.34,.609])await page.mouse.move(x*width,height*.514,{steps:12});
      await page.mouse.up();
    }
    if(kind!=="quiet"){await wait(368);await shot("gesture")}
    await dialog.locator("[data-print]:enabled").waitFor();
    const ms=Date.now()-t0;
    if(kind==="quiet")assert(ms<1290,"reduce motion");
    const title=await dialog.locator("h3").innerText();
    const verse=HALL_VERSES[stop].find(v=>v.name===title);
    assert(verse);
    const walk=poemWalk(verse);
    const place=WORLD_STATIONS.find(s=>s.id===walk.station);
    await shot("poem");
    assert((await dialog.locator("[data-walk]").innerText()).includes(walk.place));
    const after=await stats();
    assert(after[0]>=before[0]+4&&after[1]===before[1]&&after[2]);
    if(kind==="blocked"){
      await dialog.locator("[data-caution]").waitFor();
      await shot("warning");
      await button("[data-list]");
      assert.equal(await dialog.locator("[data-read]").count(),1);
      await button("[data-read]");
      await dialog.locator("[data-caution]").waitFor();
      assert.deepEqual(await stats(),after,"no second credit");
    }else{
      assert(!await dialog.locator("[data-caution]").isVisible());
      if(kind==="cancel"||kind==="touch"){
        await load();
        await visit();
        const baseState=await stats();
        await button("[data-list]");
        await shot("reread");
        assert.equal(await dialog.locator("[data-read]").count(),1);
        await button("[data-read]");
        assert.equal(await dialog.locator("h3").innerText(),title);
        assert.deepEqual(await stats(),baseState,"no duplicate award on rereading");
      }
      await button("[data-walk]");
      await dialog.waitFor({state:"detached"});
      await wait(845);
      if(kind==="cancel"){
        await page.keyboard.down("s");await wait(374);await page.keyboard.up("s");await wait(581);
        const point=()=>page.evaluate(()=>window.__yongheSanctuary.snapshot().playerWorldPos);
        const u=await point();await wait(873);const v=await point();
        assert(Math.hypot(u.x-v.x,u.z-v.z)<.19,"interrupted");
        await visit();await button("[data-list]");await button("[data-read]");await button("[data-walk]");
      }
      await page.waitForFunction(({x,z,radius})=>{
        const s=window.__yongheSanctuary.snapshot(),p=s.playerWorldPos;
        return Math.hypot(p.x-x,p.z-z)<radius&&(s.inPondMode||!!document.querySelector("dialog[open]"));
      },place,{timeout:53400}).catch(async e=>{await shot("stuck");throw e});
      await wait(651);await shot("arrival");
    }
    console.log(kind,stop,ms,title,walk.station,kind==="blocked"?"volatile only":"arrived");
    await page.close();
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
