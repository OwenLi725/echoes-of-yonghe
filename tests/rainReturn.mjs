// Check walking up, staying, interrupting and restarting in the
// compiled rain scene. The only hook exposes the already-running stage.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
import {join} from "node:path";
const target=new URL(process.argv[2]||"http://127.0.0.1:5244/");
assert.equal(target.hostname,"127.0.0.1");
target.search="?e2e=1";
const dir=process.argv[3]||".work/atelier/rainReturn";
const sizes=(process.argv[4]||"1230,391").split(",").map(Number);
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[];
try{
 for(const width of sizes){
  const touch=width<900;
  const height=width===320?568:width===568?320:touch?844:734;
  const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:touch,isMobile:touch,locale:"zh-CN"});
  p.on("pageerror",e=>errors.push(e.name));
  p.on("console",m=>{if(m.type()==="error"&&/GL|THREE|shader/i.test(m.text()))errors.push(m.text().split("?")[0].slice(0,262))});
  await p.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch(),source=await response.text();
    const text=source.replace(/window\.__yongheSanctuary=\{residentFrames:\(\)=>(\w+)\.residentFrames\(/,
      "window.__yongheSanctuary={stage:$1,residentFrames:()=>$1.residentFrames(");
    assert.notEqual(text,source);
    await route.fulfill({response,body:text});
  });
  const shot=async name=>p.screenshot({path:join(dir,width+"-"+name+".jpg"),quality:95});
  const wait=ms=>p.waitForTimeout(ms);
  await p.goto(target.href);
  await p.waitForFunction(()=>window.__yongheSanctuary?.stage);
  await p.locator("#arrival").waitFor({state:"detached"});


  const q=s=>p.locator(s),tap=s=>q(s)[touch?"tap":"click"]({timeout:6400});
  const near="button.ys-hear:not([hidden])",d=".rw-path[open]",line=d+" .rw-voice:not([hidden])",
    card="dialog.ys-postcard[open]",npc='dialog[data-mode="npc"][open]';
  const guided=()=>p.evaluate(()=>{
    const {pair}=window.__yongheSanctuary.stage.stroll;
    return [pair.story.key,pair.sharingRain,pair.still];
  });
  const leave=async()=>{
    if(touch)await tap(d+" [data-exit]");
    else await p.keyboard.press("Escape");
    await q(d).waitFor({state:"detached",timeout:4666});
    await p.waitForFunction(()=>!window.__yongheSanctuary.stage.stroll,null,{timeout:4407});
  };
  const meet=async part=>{
    await wait(747);
    assert(await p.evaluate(()=>window.__yongheSanctuary.stage.findResident("lin_uncle",false)));
    await q(npc).waitFor({timeout:4444});
    await tap(npc+" [data-"+part+"=home]");
    await q(d).waitFor({timeout:5811});
  };
  await p.evaluate(()=>{
    const g=window.__yongheSanctuary;
    g.setAtmosphere("noon","rain");g.setCoPresenceMode("solo");
    g.teleportTo(12.46,-16.92);g.setOrbit(0,.18,6.44);
  });
  await q(near).waitFor({timeout:62000});
  assert(await q(near).evaluate(b=>{
    const r=b.getBoundingClientRect();
    return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest(".ys-hear")===b;
  }));
  console.log(width,"heard",await q(near).textContent());
  await shot("nearby");
  await tap(near);
  await q(line).waitFor({timeout:17767});
  assert.deepEqual(await guided(),["home",true,false]);
  await tap(d+" [data-wait]");
  assert.deepEqual(await guided(),["home",true,true]);
  await shot("pause");await tap(d+" [data-wait]");
  assert.deepEqual(await guided(),["home",true,false]);
  await leave();
  await meet("showers");
  await q(line).waitFor({timeout:18211});
  assert.deepEqual(await guided(),["home",true,false]);
  await tap(d+" [data-photo]");
  await q(card).waitFor({timeout:6800});
  assert.deepEqual(await guided(),["home",true,true]);
  await wait(733);await shot("card");
  await tap(card+" footer button");
  await q(card).waitFor({state:"detached",timeout:4366});
  await wait(232);assert.deepEqual(await guided(),["home",true,false]);
  await leave();
  await meet("stroll");
  assert.deepEqual(await guided(),["home",false,false]);
  await leave();await p.close();
  console.log(width,"pause, exit, restart, postcard, original promenade and exit passed");
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
