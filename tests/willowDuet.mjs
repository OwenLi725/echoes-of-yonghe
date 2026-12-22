// Public route: no renderer bridge, microphone, injected storage or network.
import {chromium} from "playwright";
import {join}from"node:path";
import {mkdirSync,readFileSync}from"node:fs";
import assert from "node:assert/strict";
import {createHash}from"node:crypto";

const base=new URL(process.argv[2]||"http://127.0.0.1:8820/");
assert(base.protocol==="file:"||base.hostname==="127.0.0.1");
const dir=process.argv[3]||".work/atelier/duet";
const sizes=(process.argv[4]||"1392,391,568,320").split(",").map(Number);
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
function checkWav(path){
  const b=readFileSync(path),rate=b.readUInt32LE(24),n=(b.length-44)/4;
  assert.equal(b.toString("ascii",0,4),"RIFF");assert.equal(b.readUInt16LE(22),2);
  assert.equal(b.readUInt32LE(40),b.length-44);assert.equal(rate,44100);
  assert(n/rate>11&&n/rate<36);
  let peak=0,l=0,r=0,d=0,tail=0;
  for(let i=0;i<n;i++){
    const a=b.readInt16LE(44+4*i),c=b.readInt16LE(46+4*i);
    peak=Math.max(peak,Math.abs(a),Math.abs(c));
    l+=a*a;r+=c*c;d+=(a-c)**2;
    if(i>n-.026*rate)tail=Math.max(tail,Math.abs(a),Math.abs(c));
  }
  assert.equal(peak,28360);
  assert(Math.min(l,r)>n*780**2&&d>n*156**2);
  assert(tail<163);
  return [createHash("sha256").update(b).digest("hex"),n,Math.round(Math.sqrt(d/n)),tail];
}
try{
 for(const width of sizes){
  const touch=width<880,height=width===320?568:width===568?320:width===844?390:touch?844:734;
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:1,
    locale:"zh-CN",acceptDownloads:true,offline:base.protocol==="file:"});
  const errors=[];
  p.setDefaultTimeout(12800);
  p.on("pageerror",e=>errors.push(e.name));
  p.on("request",r=>{if(/^http/.test(r.url())&&new URL(r.url()).origin!==base.origin)errors.push("external")});
  p.on("console",m=>{if(m.type()==="error"&&/WebGL|shader|THREE/i.test(m.text()))errors.push("GL")});
  const shot=name=>p.screenshot({path:join(dir,width+"-"+name+".jpg"),quality:96});
  const wait=ms=>p.waitForTimeout(ms);
  const el=p.locator("dialog.yw-willow[open]");
  const btn=k=>el.locator("[data-qin="+k+"]");
  const key=i=>el.locator('[data-silk="'+i+'"]');
  const phase=stage=>p.locator('.yw-willow[data-phase="'+stage+'"]').waitFor();
  const act=async k=>touch?btn(k).tap():btn(k).click();
  await p.goto(new URL("?duet=1",base).href,{waitUntil:"networkidle"});
  await p.locator("#arrival").waitFor({state:"detached"});
  await el.waitFor();await wait(331);
  assert(await p.evaluate(()=>typeof window.__yongheSanctuary==="undefined"));
  assert.equal(await el.locator("[data-silk]").count(),7);
  const save=async(name)=>{
    const task=p.waitForEvent("download");
    await act("save");const file=await task;
    assert(file.suggestedFilename().endsWith(".wav"));
    const path=join(dir,width+"-"+name+".wav");
    await file.saveAs(path);return checkWav(path);
  };
  await shot("welcome");
  await act("zoom");await wait(765);
  await act("touch");assert.equal(await btn("touch").getAttribute("aria-pressed"),"true");
  for(const i of [1,3,6,2]){
    if(touch)await key(i).tap();else await p.keyboard.press(String(i+1));
    if(i!==2)await wait(249+i*49);
    if(i===3)await shot("silk");
  }
  assert.deepEqual(await el.locator(".yw-cue i").allTextContents(),["羽","商","羽","宫"]);
  await phase("answer");await wait(187);
  assert.equal(await btn("zoom").getAttribute("aria-label"),"近看琴");
  await shot("answer");
  await phase("join");
  const plain=await save("plain");
  await act("touch");await key(0).click();await key(4).click();
  await el.getByText(/记下了你的伴奏/).waitFor();
  await shot("together");
  const a=await save("first");
  assert.notEqual(a[0],plain[0]);assert.equal(a[1],plain[1]);
  if(width===sizes[0]){await phase("finish");await shot("settled")}
  else if(await el.getAttribute("data-phase")!=="finish")await act("play");
  await phase("finish");
  await act("play");await wait(337);await key(6).click();await act("play");
  await phase("finish");const b=await save("replay");
  assert.deepEqual(b,a,"an audition must not be added to the recording");
  await act("sky");const c=await save("sunset");
  assert.notEqual(c[0],a[0]);await act("sky");
  const d=await save("moon");assert.notEqual(d[0],a[0]);assert.notEqual(d[0],c[0]);
  await wait(257);await shot("moon");
  await act("sky");
  assert.deepEqual(await save("returned"),a);
  await act("mode");await phase("listen");await act("mode");await phase("solo");
  const start=await key(0).boundingBox(),end=await key(6).boundingBox();
  await p.mouse.move(start.x+8,start.y+12);await p.mouse.down();
  await p.mouse.move(end.x+14,end.y+14,{steps:10});await p.mouse.up();
  assert.equal(await el.locator(".yw-cue .yw-lit").count(),0);
  assert.equal(await btn("save").isVisible(),false);
  await act("mode");
  await act("zoom");await wait(121);await act("photo");
  const card=p.locator(".ys-postcard[open]");
  await card.locator("canvas").first().waitFor();
  await shot("postcard");await p.keyboard.press("Escape");await wait(140);
  await act("sound");assert.equal(await btn("sound").getAttribute("aria-label"),"恢复声音");
  await act("sound");await wait(141);assert.equal(await btn("sound").getAttribute("aria-label"),"静音");
  await act("leave");await wait(342);assert.equal(await p.locator("dialog[open]").count(),0);
  await shot("leave");
  await p.keyboard.press("q");await el.waitFor();await phase("listen");
  assert.equal(await el.locator(".yw-cue .yw-lit").count(),0);
  await btn("play").click();await wait(327);
  await p.keyboard.press("Escape");await wait(243);
  await p.keyboard.press("m");await p.locator('[data-testid="map-duet"]').click();
  await phase("listen");await p.keyboard.press("Escape");await wait(267);
  assert.equal(await p.locator("dialog[open]").count(),0);
  assert.equal(await p.evaluate(()=>localStorage.length),0);
  assert.deepEqual(errors,[]);
  console.log("PASS",width,"frames",a[1],c[1],d[1],"stereo",a[2],"tail",a[3],"repeat",a[0].slice(0,12));
  await p.close();
 }
}finally{await browser.close()}
