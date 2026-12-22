// Re-open the offline player edition from its extracted location. A clean
// desktop browser must reach the same local game through every start link.
import {chromium} from "playwright";
import {strict as assert} from "node:assert";
import {resolve,join} from "node:path";
import {statSync,mkdirSync} from "node:fs";
import {fileURLToPath,pathToFileURL} from "node:url";

const dir=resolve(process.argv[2]||".work/release/雍和拾音");
const out=process.argv[3]||".work/atelier/manual";
const entry=pathToFileURL(join(dir,"遊園手冊.html"));
const widths=(process.argv[4]||"1440,1024,844,720,568,391,320").split(",").map(Number);
const photos=process.argv.includes("--photos");
if(photos)mkdirSync(out,{recursive:true});
const errors=[];
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
try{
 for(const width of widths){
  const touch=width<960;
  const height=({844:390,568:320,391:844,320:568})[width]||910;
  const p=await browser.newPage({viewport:{width,height},offline:true,deviceScaleFactor:1,
    isMobile:touch,hasTouch:touch,locale:"zh-CN"});
  p.on("pageerror",e=>errors.push(e.name));
  p.on("console",m=>{if(m.type()==="error")errors.push("console")});
  p.on("request",r=>{if(!/^(file|data|blob):/.test(r.url()))errors.push("nonlocal")});
  await p.goto(entry.href);
  const links=await p.evaluate(async()=>{
    await Promise.all([...document.images].map(img=>img.decode()));
    await document.fonts.ready;
    return Array.from(document.links,e=>e.href);
  });
  const files=[...new Set(links.filter(l=>new URL(l).pathname.endsWith(".jpg")))];
  await p.evaluate(async photos=>{
    for(const src of photos){
      const picture=new Image();picture.src=src;await picture.decode();
      if(Math.min(picture.naturalWidth,picture.naturalHeight)<560)throw Error("low-resolution plate");
    }
  },files);
  assert.equal(files.length,40);
  assert.deepEqual(files.map(url=>decodeURIComponent(new URL(url).pathname).split("/").pop().slice(0,2)).sort(),
    Array.from({length:40},(_,i)=>String(i+1).padStart(2,"0")));
  const plays=new Map();
  for(const item of new Set(links)){
    const dest=new URL(item);
    const path=fileURLToPath(dest);
    assert.equal(resolve(path,".."),path.endsWith(".jpg")?join(dir,"實機畫面"):dir);
    assert(statSync(path).size>0);
    if(dest.hash)assert.equal(await p.locator(dest.hash).count(),1);
    else if(path.endsWith(".html"))plays.set(dest.search,path);
  }
  assert.deepEqual([...plays.keys()].sort(),["","?day=1","?friend=bridge_painter","?friend=falun_musician","?friend=monk_mingchen","?friend=pilgrim_lin_tea","?friend=suyou","?hall=face","?hall=three","?hall=walk","?play=1","?play=lamps","?portrait=1","?together=1"]);
  for(const target of plays.values())assert.equal(target,join(dir,"雍和拾音.html"));
  await p.evaluate(()=>document.querySelectorAll("details").forEach(el=>el.open=true));
  const stats=await p.evaluate(()=>{
    const wide=[],tall=[],covered=[];
    for(const element of document.querySelectorAll("a,summary,h1,h2,img,p,figcaption,.kicker,header,section,footer")){
      const r=element.getBoundingClientRect();
      if((r.x<-.6||r.right>innerWidth+.6)&&!element.matches(".hero>img"))
        wide.push(element.tagName+" "+element.innerText?.trim().slice(0,5));
      if(element.tagName==="IMG"&&r.height>0&&(r.width<60||!element.naturalWidth))tall.push(element.alt);
    }
    const nav=[...document.querySelectorAll("header a")];
    const stamps=document.querySelectorAll(".marks svg");
    const petals=document.querySelectorAll(".window svg use");
    if(stamps.length!==3||petals.length!==9||[...petals].some(p=>p.getBBox().width<48)) covered.push("ticket");
    const y=a=>Math.round(a.getBoundingClientRect().top);
    if(nav.some(a=>y(a)!==y(nav[0])))covered.push("header");
    return {extra:document.documentElement.scrollWidth-innerWidth,wide,tall,covered,images:document.images.length};
  });
  assert.equal(stats.extra,0);
  assert.deepEqual([stats.wide,stats.tall,stats.covered],[[],[],[]],String(width)+" "+JSON.stringify(stats));
  console.log("read",width,stats.images,"inline",files.length,"linked photos",links.length,"links");
  if(photos)await p.screenshot({path:join(out,width+".jpg"),fullPage:true,quality:93});
  // Test all entrances once. The additional narrow step confirms the
  // document and one touch route on a phone viewport.
  if(!process.argv.includes("--layout")&&(width===1440||width===391)){
    const act=touch?"tap":"click";
    for(const query of (touch?["?day=1","?play=1","?play=lamps","?portrait=1","?friend=monk_mingchen","?friend=pilgrim_lin_tea","?friend=falun_musician","?friend=suyou","?together=1"]:plays.keys())){
      await p.locator('a[href="雍和拾音.html'+query+'"]').first()[act]();
      await p.waitForURL(u=>u.search===query&&fileURLToPath(u)===join(dir,"雍和拾音.html"));
      await p.locator("#arrival").waitFor({state:"detached"});
      await p.locator("#ys-canvas").waitFor();
      if(query==="?day=1")await p.locator(".dy-lens[open]").waitFor();
      else if(query.startsWith("?play=")){
        const ticket=p.locator("dialog.gt-card[open]");
        await ticket.waitFor();
        const lamps=query==="?play=lamps";
        assert.equal(await ticket.locator("nav [aria-pressed=true]").getAttribute("data-tab"),lamps?"lights":"stamps");
        assert.equal(await ticket.locator(lamps?"[data-lamp]":"[data-stop]").count(),9);
        if(lamps){
          await ticket.locator("[data-lamp='4']")[act]();
          assert.equal(await ticket.locator("h2").innerText(),"九灯齐明");
          await ticket.locator("[data-help]")[act]();
          await ticket.locator("[data-save]:enabled").waitFor();
          assert.equal(await ticket.locator("h2").innerText(),"九灯长明");
        }
      }
      else if(query==="?portrait=1")await p.locator('.fs-frame[open] .fs-gesture[aria-pressed="true"]').waitFor();
      else if(query==="?together=1"){
        await p.locator(".gp-photo[open] canvas[data-ready]").waitFor();
        await p.locator(".gp-self")[act]();
        await p.locator(".gp-photo[open] canvas[data-ready]").waitFor();
        assert.equal(await p.locator(".gp-photo .gp-save").innerText(),"存留影");
      }
      else if(query.startsWith("?friend=")){
        const guest=query.split("=")[1];
        await p.locator('.reunions[open] canvas[data-ready]').waitFor();
        assert.equal(await p.locator(".ry-names button[aria-pressed=true]").getAttribute("data-guest"),guest);
        assert.equal(await p.locator(".reunions header span").textContent(),"已遇 0 / 23");
        assert.equal(await p.locator(".reunions [data-snap]").isVisible(),false);
        if(guest!=="suyou"){
          assert.equal(await p.locator(".reunions [data-foot]").innerText(),"走过去");
          assert.equal(await p.locator(".reunions [data-jump]").innerText(),"去聊聊");
        }
      }
      else if(query&&query!=="?hall=walk")await p.locator("#bronze-view[open]").waitFor();
      else await p.getByTestId("hud-map-btn").waitFor();
      assert(await p.evaluate(()=>typeof window.__yongheSanctuary==="undefined"));
      console.log("started",width,query||"court");
      await p.goto(entry.href);
    }
    // Complete a new walk through the extracted file without HTTP,
    // a test bridge or any external image.
    await p.locator('a[href="雍和拾音.html?friend=suyou"]').first()[act]();
    await p.locator("#arrival").waitFor({state:"detached"});
    await p.locator(".reunions[open] canvas[data-ready]").waitFor();
    await p.locator(".reunions [data-jump]")[act]();
    const tag=p.locator('[data-resident="suyou"]');
    await tag.waitFor({state:"visible"});
    await p.waitForTimeout(941);
    const t=await tag.boundingBox();
    assert(t);
    if(touch)await p.touchscreen.tap(t.x+t.width*.5,t.y+t.height*.5);
    else await p.mouse.click(t.x+t.width*.5,t.y+t.height*.5);
    assert.equal(await p.locator("dialog[open] [data-crouch=suyou]").innerText(),"蹲下陪它");
    await p.locator("dialog[open] [data-company=suyou]")[act]();
    const paw=p.getByTestId("cat-book");
    await paw.waitFor();
    await p.waitForTimeout(1785);
    if(touch)await paw.tap();else await p.keyboard.press("h");
    const save=p.locator("dialog.pw-book[open] [data-save]:enabled");
    await save.waitFor();
    const [download]=await Promise.all([p.waitForEvent("download"),save[act]()]);
    assert.equal(download.suggestedFilename(),"雍和拾音 · 与酥油同行.png");
    assert(statSync(await download.path()).size>650000);
    await p.locator(".pw-book [data-home]")[act]();
    await paw.waitFor({state:"hidden"});
    console.log("saved offline walk",width);
  }
  await p.close();
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
