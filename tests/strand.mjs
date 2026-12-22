import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
const base=new URL(process.argv[2]||"http://127.0.0.1:5190/");
assert(base.hostname==="127.0.0.1"||base.protocol==="file:");
base.search="?e2e=1";
const out=process.argv[3]||".work/atelier/thread-review";
const widths=(process.argv[4]||"1260,391,844,320,568").split(",").map(Number);
const mode=process.argv[5]||"full";
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,args:process.platform==="darwin"?[
  "--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[];
try{
 for(const width of widths){
  const height=width===568?320:width===844?390:width===320?568:width===391?844:795;
  const touch=width<980;
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:width===391?2:1,
    isMobile:touch,hasTouch:touch,locale:"zh-CN",offline:base.protocol==="file:"});
  page.on("pageerror",e=>{errors.push(e.name);console.log("page",e.name,e.message.split("?")[0].slice(0,129))});
  page.on("console",m=>{if(m.type()==="error"&&!/ws:|Vite|WebSocket|token/i.test(m.text())){errors.push("console");console.log(m.text().split("?")[0].slice(0,411))}});
  page.on("crash",()=>errors.push("crash"));
  const ready=async()=>{
    await page.goto(base.href);
    await page.waitForFunction(()=>window.__yongheSanctuary);
    await page.locator("#arrival").waitFor({state:"detached",timeout:23500});
    page.setDefaultTimeout(5600);
  };
  await ready();
  const dialog=page.locator("dialog.bead-room[open]");
  const tap=touch?"tap":"click";
  const hit=s=>dialog.locator(s)[tap]();
  const coords=async(x,y)=>touch?page.touchscreen.tap(x,y):page.mouse.click(x,y);
  const wait=ms=>page.waitForTimeout(ms);
  const snap=async(name,ms=0)=>{
    if(ms)await wait(ms);
    const screen=await page.screenshot({path:out+"/"+width+"-"+name+".jpg",quality:93});
    const dev=await page.evaluate(async b64=>{
      const img=await createImageBitmap(new Blob([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],{type:"image/jpeg"}));
      const c=new OffscreenCanvas(36,26).getContext("2d",{willReadFrequently:true});
      c.drawImage(img,0,0,36,26);img.close();
      const data=c.getImageData(6,8,24,10).data;
      let first=0,second=0,n=0;
      for(let i=0;i<data.length;i+=4){
        const value=(data[i]+data[i+1]*2+data[i+2])*.25;
        first+=value;second+=value*value;n++;
      }
      return Math.sqrt(second/n-(first/n)**2);
    },screen.toString("base64"));
    assert(dev>3,width+" uniform frame "+name);
  };
  const state=()=>page.evaluate(()=>window.__yongheSanctuary.snapshot());
  const open=async()=>{
    await page.getByTestId("dock-beads-btn")[tap]();
    await dialog.waitFor();await wait(266);
  };
  const safe=async name=>{
    const bad=await dialog.evaluate(node=>{
      const issues=[];
      for(const el of node.querySelectorAll(".nv-head,.nv-dock,h2,.nv-nav,.nv-actions,.bd-lower,button,.bd-number,.bd-note")){
        const r=el.getBoundingClientRect();
        if(r.x< -1||r.y< -1||r.right>innerWidth+1||r.bottom>innerHeight+1||
           el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2)issues.push([el.className||el.dataset,el.clientWidth,el.scrollWidth,r.x,r.y]);
      }
      const bs=Array.from(node.querySelectorAll("button,h2,.bd-number,.bd-note"));
      for(let i=0;i<bs.length;i++)for(let j=i+1;j<bs.length;j++){
        const a=bs[i].getBoundingClientRect(),b=bs[j].getBoundingClientRect();
        if(a.right>b.x+.1&&a.x<b.right-.1&&a.bottom>b.y+.1&&a.y<b.bottom-.1)issues.push([i,j,"overlap"]);
      }
      return issues;
    });
    if(bad.length)console.log("layout",width,name,JSON.stringify(bad).slice(0,306));
    if(mode==="full")assert.deepEqual(bad,[],"layout "+width+" "+name);
  };
  const close=async()=>{
    await hit("[data-exit]");
    await dialog.waitFor({state:"detached"});await wait(250);
  };
  const prior=(await state()).playerWorldPos;
  await open();
  await snap("desk");await safe("desk");
  const action='[data-testid="beads-count-btn"]';
  for(let i=0;i<3;i++)await hit(action);
  assert.equal((await state()).beadCount,3);
  await page.keyboard.press("Space");
  await snap("touch",83);
  assert.equal((await state()).beadCount,4);
  await hit("[data-macro]");await snap("sandal",589);await safe("sandal");
  await hit("[data-mineral=incenseAsh]");await snap("ash",242);await safe("ash");
  await hit("[data-mineral=jade]");await snap("jade",251);
  await hit("[data-macro]");await snap("wide",412);
  await hit("[data-mineral=obsidianGold]");await snap("lock",149);await safe("lock");
  assert.equal((await state()).beadMaterial,"jade");
  assert((await dialog.locator(".bd-note").textContent()).includes("奇门"));
  await hit("[data-breathe]");
  await snap("free",145);await safe("free");
  assert.equal((await dialog.locator("[data-breathe]").getAttribute("aria-pressed")),"false");
  await coords(width*.5,height*.5);
  assert.equal((await state()).beadCount,5);
  await close();
  assert.deepEqual((await state()).playerWorldPos,prior);
  if(mode==="full"){
    await page.reload();await page.waitForFunction(()=>window.__yongheSanctuary);
    await page.locator("#arrival").waitFor({state:"detached",timeout:23000});
    assert.equal((await state()).beadCount,5);
    assert.equal((await state()).beadMaterial,"jade");
    await page.evaluate(()=>{const g=window.__yongheSanctuary;g.teleportTo(9.45,-31.355);g.setOrbit(-.131,.225,5.57)});
    await snap("window",876);
    const aim=await page.evaluate(()=>window.__yongheSanctuary.beadFrame());
    assert(aim.visible);
    console.log("ray",width,Math.round(aim.x),Math.round(aim.y),(await state()).mainHallRoofOpacity,
      await page.evaluate(p=>document.elementFromPoint(p.x,p.y)?.id,aim));
    await coords(aim.x,aim.y);
    await snap("tapped",321);
    if(!await dialog.count())console.log("miss",await page.evaluate(()=>[document.querySelector("dialog[open]")?.getAttribute("aria-label"),
      document.querySelector("#ys-station-cta")?.textContent,window.__yongheSanctuary.snapshot().playerWorldPos]));
    await dialog.waitFor();
    await snap("direct",340);
    await close();
    await page.evaluate(()=>{const g=window.__yongheSanctuary;g.countPrayerBeads(101);g.setAtmosphere("night","snow")});
    await wait(237);
    await page.locator("#ys-station-cta")[tap]();
    await dialog.waitFor();await hit(action);await snap("night",170);
    const before=await state();
    assert.equal(before.beadCount,107);
    await hit(action);await snap("circle",205);await safe("circle");
    const after=await state();
    assert.equal(after.beadCount,0);assert.equal(after.beadRounds,1);
    assert.equal(after.merit,before.merit+12);
    await close();await open();
    await snap("stored",184);
    await close();
  }
  console.log(width,"done",(await state()).beadCount,(await state()).beadRounds);
  await page.close();
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
