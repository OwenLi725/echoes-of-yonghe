import assert from "node:assert/strict";
import {chromium} from "playwright";
import {mkdirSync,readFileSync} from "node:fs";
import {join} from "node:path";
const base=new URL(process.argv[2]||"http://127.0.0.1:8820/");
assert(base.protocol==="file:"||base.hostname==="127.0.0.1");
const dir=process.argv[3]||".work/atelier/drop";
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const quality=[],omissions=[];
try{
 for(const width of (process.argv[4]||"1412,391,568,320").split(",").map(Number)){
  const height=width===320?568:width===568?320:width===844?390:width<600?844:788;
  const touch=width<900;
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:1,
    locale:"zh-CN",offline:base.protocol==="file:",acceptDownloads:true});
  p.on("pageerror",e=>omissions.push(e.name));
  p.on("console",m=>{if(m.type()==="error"&&/WebGL|THREE|shader/i.test(m.text()))omissions.push("render")});
  p.on("request",r=>{if(/^http/.test(r.url())&&new URL(r.url()).origin!==base.origin)omissions.push("external")});
  p.on("response",r=>{if(r.status()>=400)omissions.push(r.status())});
  const wait=ms=>p.waitForTimeout(ms),action=touch?"tap":"click";
  const shot=async label=>{await p.screenshot({path:join(dir,width+"-"+label+".jpg"),quality:96})};
  p.setDefaultTimeout(4860);
  const el=p.locator("dialog.ev-sky[open]");
  const btn=n=>el.locator('[data-ev="'+n+'"]');
  const use=async item=>item[action]();
  const act=async n=>use(btn(n));
  const edge=async name=>{
   const r=await p.evaluate(()=>{
      const ui=document.querySelector(".ev-sky[open]")??document.querySelector(".ys-map-dialog[open]"),faults=[];
      if(!ui)return [["no dialog"]];
      const labels=a=>a?.dataset.ev??a?.dataset.testid??a?.dataset.tone??a?.getAttribute("class")??a?.tagName;
      const all=[...ui.querySelectorAll("button:not([data-beast])")].filter(a=>a.offsetWidth&&a.offsetHeight);
      const rect=a=>a.getBoundingClientRect();
      for(const a of all){
        const r=rect(a),x=.5*(r.left+r.right),y=.5*(r.top+r.bottom);
        if(!a.closest(".ys-dialog-head")&&a.closest(".ys-map-dialog"))continue;
        const el=document.elementFromPoint(x,y);
        if(!a.contains(el)||r.left<-.51||r.right>innerWidth+.51||r.top<-.51||r.bottom>innerHeight+.51)
          faults.push(["outside",labels(a),labels(el),x,y]);
        if(r.width<36||r.height<36||a.scrollWidth>a.offsetWidth+1)
          faults.push(["button",labels(a),r.width,r.height,a.scrollWidth]);
      }
      const top=ui.querySelector(".ev-crest");
      const items=top?[top,ui.querySelector("header nav"),ui.querySelector(".ev-string"),ui.querySelector(".ev-poem"),ui.querySelector("footer nav")]:
       [ui.querySelector(".ya-spread"),ui.querySelector(".ys-dialog-close")];
      if(!top){
        const spread=items[0];
        if(spread.scrollWidth>spread.clientWidth+1)faults.push(["clip",spread.scrollWidth,spread.clientWidth]);
      }
      for(let i=0;i<items.length;i++){
        const a=items[i];if(!a?.offsetWidth)continue;
        const r=rect(a);
        for(let j=0;j<i;j++){
          const b=items[j];if(!b?.offsetWidth)continue;
          const s=rect(b);
          if(Math.min(r.right,s.right)>Math.max(r.left,s.left)+.5&&Math.min(r.bottom,s.bottom)>Math.max(r.top,s.top)+.5)faults.push(["overlap",labels(a),labels(b)]);
        }
      }
      return faults;
   });
   if(r.length)quality.push([width,name,r]);
  };
  await p.goto(new URL("?roof=1",base).href,{waitUntil:"networkidle"});
  await p.locator("#arrival").waitFor({state:"detached"});
  await el.waitFor();await wait(436);await shot("open");await edge("arrival");
  assert(await p.evaluate(()=>typeof window.__yongheSanctuary==="undefined"));
  const text=async()=>await el.locator(".ev-poem").textContent();
  assert.match(await text(),/两匹马/);
  const note=i=>el.locator('[data-beast="'+i+'"]');
  await use(note(4));await wait(177);
  assert.match(await text(),/两匹马/);
  await shot("wrong");
  for(const [j,i] of [3,5,4,0,6,2,1].entries()){
    if(j){
      await act("act");await wait(437);
      await act("act");await wait(936);
    }
    await edge("clue"+j);
    if(j===0||j===3||j===5)await shot("ask"+i);
    await use(note(i));await wait(725);
    const got=await el.locator(".ev-found").count();
    assert.equal(got,j+1,width+" step "+j+" got "+got);
    await edge("won"+i);
    if(j===0||j===3||j===5||j===4||j===6)await shot("won"+i);
  }
  assert.equal(await btn("act").innerText(),"停一停");
  const file=join(dir,width+".wav");
  const saved=p.waitForEvent("download",{timeout:16811});
  await act("save");const song=await saved;
  assert.equal(song.suggestedFilename(),"雍和拾音·檐风.wav");
  await song.saveAs(file);
  const bytes=readFileSync(file);
  assert.equal(bytes.toString("ascii",0,4),"RIFF");
  assert.equal(bytes.readUInt16LE(22),2);
  assert.equal(bytes.readUInt32LE(24),44100);
  assert(bytes.length>2900000&&bytes.length<3200000);
  let squares=0,difference=0,peak=0;
  for(let j=44;j<bytes.length;j+=4){
    const l=bytes.readInt16LE(j),r=bytes.readInt16LE(j+2);
    squares+=l*l+r*r;difference+=(l-r)*(l-r);peak=Math.max(peak,Math.abs(l),Math.abs(r));
  }
  assert(Math.sqrt(2*squares/bytes.length)>901);
  assert(difference/squares>.019);
  assert(peak>22184&&peak<32502);
  await act("act");
  await p.keyboard.press("8");await wait(312);await act("sound");
  assert.equal(await btn("sound").getAttribute("aria-label"),"恢复声音");
  await act("sound");await wait(122);
  assert.equal(await btn("sound").getAttribute("aria-label"),"静音");
  await act("gallery");await wait(326);await edge("scenery");
  await shot("north");await act("sky");await wait(578);await shot("snow");
  await act("right");await wait(193);await act("sky");await wait(641);await shot("dawn");
  await act("right");await wait(263);await act("sky");await wait(471);await shot("gable");
  await act("photo");await p.locator(".ys-postcard a[download]").waitFor({timeout:10845});
  await shot("photo");await p.keyboard.press("Escape");await wait(252);
  assert(await el.isVisible());assert.match(await text(),/山花/);
  await p.keyboard.press("ArrowRight");await wait(163);assert.match(await text(),/瓦当/);
  await p.keyboard.press("ArrowRight");await wait(166);assert.match(await text(),/斗拱/);
  await p.keyboard.press("ArrowRight");await wait(191);assert.match(await text(),/鸱吻/);
  await p.keyboard.press("ArrowRight");await wait(205);assert.match(await text(),/雍和门/);
  await p.keyboard.press("ArrowRight");await wait(205);assert.match(await text(),/中轴/);
  await act("act");await wait(386);await shot("song");
  for(let i=0;i<7;i++){
    await use(el.locator('[data-tone="'+i+'"]'));
    assert.match(await text(),new RegExp(["押鱼","狻猊","海马","天马","狮子","凤","龙"][i]));
  }
  await act("leave");await wait(421);
  assert.equal(await p.locator("dialog[open]").count(),0);
  await p.keyboard.press("m");await wait(267);await shot("map");await edge("map");
  await use(p.locator("[data-testid=map-north]"));await wait(235);
  await edge("north map");
  await use(p.locator("[data-testid=map-roof]"));await el.waitFor();
  assert.equal(await el.locator(".ev-found").count(),7);
  await act("again");await wait(223);assert.match(await text(),/两匹马/);
  await p.keyboard.press("Escape");await wait(227);
  await p.keyboard.press("b");await el.waitFor();await wait(311);
  await p.keyboard.press("4");await wait(395);
  assert.match(await text(),/天马/);
  await p.keyboard.press("Escape");await wait(391);
  assert.equal(await p.locator("dialog[open]").count(),0);
  assert.equal(await p.evaluate(()=>localStorage.length),0);
  assert.deepEqual(omissions,[]);
  console.log("Finished",width,bytes.length,peak,Math.round(Math.sqrt(2*squares/bytes.length)),Math.round(1000*difference/squares));
  console.log("Inspect",width,JSON.stringify(quality.filter(row=>row[0]===width).slice(0,3)));
  await p.close();
 }
 assert.deepEqual(quality,[]);
}finally{await browser.close()}
