// Check guided dialogue, motion preferences and page turns in the
// compiled rain scene. The only hook exposes the already-running stage.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
import {join} from "node:path";
const target=new URL(process.argv[2]||"http://127.0.0.1:5244/");
assert.equal(target.hostname,"127.0.0.1");
target.search="?e2e=1";
const dir=process.argv[3]||".work/atelier/rainVisits";
const animated=process.argv[5]!== "pages";
const stories=(process.argv[6]||"home,magnolia,willow").split(",");
const sizes=(process.argv[4]||"1230,391,568,320").split(",").map(Number);
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[];
try{
 for(const width of sizes){
  const touch=width<900;
  const height=width===320?568:width===568?320:width===844?391:touch?844:734;
  const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:animated?"no-preference":"reduce",hasTouch:touch,isMobile:touch,locale:"zh-CN"});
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


  const q=s=>p.locator(s),tap=s=>q(s)[touch?"tap":"click"]({timeout:6600});
  const open=".rw-path[open]",npc='dialog[data-mode="npc"][open]';
  const actor={home:"lin_uncle",willow:"bridge_painter",magnolia:"florist_qiao"};
  const park={home:[12.46,-16.92],willow:[.041,11.683],magnolia:[-.316,-65.464]};
  await p.evaluate(()=>{
    const g=window.__yongheSanctuary;g.setAtmosphere("noon","rain");
    g.setCoPresenceMode("solo");
  });
  for(const story of stories){
    await p.evaluate(([x,z])=>{
      const g=window.__yongheSanctuary;g.teleportTo(x,z);
      g.setOrbit(0,.164,6.44);
    },park[story]);
    await wait(930);
    const ok=await p.evaluate(id=>window.__yongheSanctuary.stage.findResident(id,false),actor[story]);
    assert(ok);await q(npc).waitFor({timeout:4100});
    await q(npc+" [data-showers="+story+"]").waitFor({timeout:4800});
    await wait(400);await shot(story+"-dialog");
    const inBounds=await p.evaluate(()=>{
      const b=[...document.querySelectorAll(".yc-responses button")].filter(b=>!b.hidden);
      const check=b=>{const r=b.getBoundingClientRect();
        return r.width&&r.height&&r.x>=0&&r.y>=0&&r.right<=innerWidth&&r.bottom<=innerHeight
          &&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b};
      return [b.length,b.filter(k=>!check(k)).map(b=>b.textContent)];
    });
    console.log(width,story,"buttons",JSON.stringify(inBounds));
    assert.deepEqual(inBounds,[4,[]]);
    await tap(npc+" [data-showers="+story+"]");
    await q(open).waitFor({timeout:5400});
    const play=await p.evaluate(()=>{
      const g=window.__yongheSanctuary,s=g.stage,pair=s.stroll.pair;
      window.cues=[];
      const d=document.querySelector(".rw-path"),phrase=d.querySelector(".rw-voice p");
      function watch(){
        if(!d.open)return;
        const text=phrase.textContent;
        if(text&&text!==window.cues.at(-1))window.cues.push(text);
        requestAnimationFrame(watch);
      }
      watch();
      return {idle:s.stroll.reduced,weather:s.weather,lines:pair.current.lines.map(c=>c[2]),title:d.getAttribute("aria-label"),rain:pair.sharingRain};
    });
    console.log(width,story,play.weather,play.title,"still",play.idle,"rain",play.rain);
    assert(play.rain);assert.equal(play.idle,!animated);
    if(animated){
      await p.waitForFunction(()=>window.cues.length>=1,null,{timeout:12744});
      await tap(open+" [data-wait]");
      await wait(685);await shot(story+"-first");
      const a=await p.evaluate(()=>window.__yongheSanctuary.stage.stroll.pair.clock);
      await wait(380);
      assert.equal(await p.evaluate(()=>window.__yongheSanctuary.stage.stroll.pair.clock),a);
      await tap(open+" [data-wait]");
      await p.waitForFunction((t)=>window.__yongheSanctuary.stage.stroll.pair.clock>=t,story==="magnolia"?8.818:story==="willow"?10.284:6.011,{timeout:31893});
      await shot(story+"-second");
      await q(open+" .rw-memory:not([hidden])").waitFor({timeout:19526});
    }else{
      for(let i=0;i<4;i++){
        await wait(246);if(i===0||i===2)await shot(story+(i?"-second":"-first"));
        await tap(open+" [data-wait]");
      }
    }
    await q(open+" .rw-memory:not([hidden])").waitFor({timeout:2219});
    await wait(436);await shot(story+"-end");
    const end=await p.evaluate(()=>{
      const s=window.__yongheSanctuary.stage;
      return {words:window.cues,flowers:s.meetings.get("magnolia").blossom};
    });
    console.log(width,story,"end",end.words.length,end.flowers,JSON.stringify(end.words));
    assert.deepEqual(end.words,play.lines);assert.equal(end.flowers,false);
    assert.equal(await q(open+" [data-unfold]").count(),0);
    await tap(open+" [data-return]");await q(open).waitFor({state:"detached"});
    await wait(390);
    await p.waitForFunction(()=>!window.__yongheSanctuary.stage.stroll,null,{timeout:3280});
  }
  await p.close();
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
