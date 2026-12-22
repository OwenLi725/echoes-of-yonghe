// Use both normal entrances. All discoveries, including the last mark,
// go through the public buttons, pointer handler or keyboard equivalent.
import {chromium} from "playwright";
import {strict as assert} from "node:assert";
import {join} from "node:path";
import {createHash} from "node:crypto";
import {mkdirSync,readFileSync} from "node:fs";

const root=new URL(process.argv[2]||"http://127.0.0.1:8820/");
const file=root.protocol==="file:";
assert(file||root.hostname==="127.0.0.1");
const dir=process.argv[3]||".work/atelier/hall";
const widths=(process.argv[4]||"1380,391,568,320").split(",").map(Number);
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[],inks=new Map();
try{
  for(const width of widths){
    const touch=width<900;
    const height=width===568?320:width===320?568:touch?844:762;
    const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:touch?2:1,isMobile:touch,hasTouch:touch,
      locale:"zh-CN",offline:file,serviceWorkers:"block",reducedMotion:width===391?"reduce":"no-preference"});
    const p=await context.newPage();
    p.setDefaultTimeout(15500);
    p.on("pageerror",e=>errors.push(e.message.split("?")[0].slice(0,141)));
    p.on("console",m=>{if(m.type()==="error")errors.push(m.text().split("?")[0].slice(0,120))});
    p.on("request",r=>{
      const u=new URL(r.url());
      if((u.protocol==="https:"||u.protocol==="http:")&&(file||r.method()!=="GET"||u.origin!==root.origin))errors.push("Network");
    });
    p.on("websocket",()=>errors.push("Unexpected socket"));
    const hit=async selector=>{
      const loc=typeof selector==="string"?p.locator(selector):selector;
      if(touch)await loc.tap();else await loc.click();
    };
    const screen=key=>p.screenshot({path:join(dir,width+"-"+key+".jpg"),quality:96});
    const url=new URL(root);
    url.search="?hall=dragon";
    await p.goto(url.href,{waitUntil:"domcontentloaded"});
    await p.locator("#arrival").waitFor({state:"detached"});
    assert(await p.evaluate(()=>typeof window.__yongheSanctuary==="undefined"));
    const room=p.locator('#bronze-view[open][data-craft="true"]');
    await room.waitFor();
    const card=p.locator(".hp-paper[open]");
    const guided=p.locator(".hs-guide");
    const count=async()=>p.locator(".hs-got").count();
    const check=async(i)=>{
      assert.equal(await count(),i);
      assert.equal((await p.locator(".hs-heading span").textContent()).trim(),i+" / 6");
    };
    const wait=ms=>p.waitForTimeout(ms);
    const settled=()=>p.locator('.hs-tray[aria-busy="false"]').waitFor();
    const safe=async selector=>{
      const blocked=await p.evaluate(selector=>{
        const out=[];
        for(const el of document.querySelectorAll(selector)){
          const {x,y,width:w,height:h}=el.getBoundingClientRect();
          if(!w||!h)continue;
          if(x<-.5||y<-.5||x+w>innerWidth+.5||y+h>innerHeight+.5||
             !el.contains(document.elementFromPoint(x+w/2,y+h/2)))out.push(el.className||"link");
        }
        return out;
      },selector);
      assert.deepEqual(blocked,[]);
    };
    const study=async(step,method="tap")=>{
      await check(step);
      if(method==="key")await p.keyboard.press("h");else await hit(".hs-help");
      await guided.waitFor();
      await wait(246);
      const {x,y,width:w,height:h}=await guided.boundingBox();
      const a=x+w/2,b=y+h/2;
      if(method==="key")await p.keyboard.press("h");
      else if(method==="slide"){
        if(touch){
          const cdp=await context.newCDPSession(p);
          const slide=(type,d)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:d===null?[]:[{x:a+d,y:b,id:1}]});
          await slide("touchStart",60);await slide("touchMove",4);await slide("touchEnd",null);await cdp.detach();
        }else{
          await p.mouse.move(a+95,b);await p.mouse.down();await p.mouse.move(a,b,{steps:10});await p.mouse.up();
        }
      }else if(touch)await p.touchscreen.tap(a,b);else await p.mouse.click(a,b);
      await check(step+1);
    };
    const escape=()=>p.keyboard.press("Escape");
    await safe("#bronze-view button");
    await check(0);
    assert.equal(await p.locator(".hs-bay").nth(2).getAttribute("aria-pressed"),"true");
    await screen("well");
    await hit(".hs-zoom");
    await wait(633);await screen("face");
    if(touch)await hit(".bv-picture");else await p.keyboard.press("p");
    await p.locator(".ys-postcard[open] a").waitFor();
    assert.match(await p.locator(".ys-postcard a").getAttribute("download"),/盘龙藻井/);
    await escape();await p.locator(".ys-postcard[open]").waitFor({state:"detached"});
    await study(0);
    await study(1,"slide");
    await hit(".hs-help");await settled();
    assert.equal(await p.locator(".hs-bay").nth(0).getAttribute("aria-pressed"),"true");
    await screen("foot");await study(2);
    await hit(".bv-back");await room.waitFor({state:"detached"});
    await safe("#bronze-view button");
    if(touch)await hit(".bv-craft");else await p.keyboard.press("g");
    await room.waitFor();await settled();await check(3);
    await study(3,"key");
    if(touch)await hit(p.locator(".hs-bay").nth(1));else await p.keyboard.press("ArrowRight");
    await settled();await screen("bracket");await study(4);
    await hit(".hs-zoom");await wait(842);
    await study(5);
    await hit(".hs-help");await card.waitFor();await escape();
    await card.waitFor({state:"detached"});await check(6);
    await hit(".hs-help");await card.waitFor();
    const save=async index=>{
      const dye=["青金","朱砂","墨拓"][index];
      const link=p.locator(".hp-paper a");
      await link.waitFor();
      assert.equal(await link.getAttribute("download"),"雍和拾音·盘龙衔珠·"+dye+".png");
      assert.deepEqual(await p.locator(".hp-sheet canvas").evaluate(v=>[v.width,v.height]),[1800,2496]);
      await safe(".hp-paper footer :is(a,button)");
      const event=p.waitForEvent("download");
      await hit(link);
      const dl=await event;
      const path=join(dir,width+"-"+index+".png");
      await dl.saveAs(path);
      const data=readFileSync(path);
      assert.equal(data.readUInt32BE(16),1800);assert.equal(data.readUInt32BE(20),2496);
      const key=createHash("sha256").update(data).digest("hex");
      if(inks.has(index))assert.equal(key,inks.get(index),"Different print on a different screen");
      inks.set(index,key);
      return key;
    };
    await save(0);await screen("sheet");
    await hit(".hp-sheet");await screen("close");await escape();
    assert.equal(await card.count(),1);
    for(const i of [1,2,1])await hit(p.locator(".hp-dye").nth(i));
    await save(1);
    await p.keyboard.press("3");await save(2);
    assert.equal(new Set(inks.values()).size,3);
    await hit(".hp-back");await check(6);
    await escape();await room.waitFor({state:"detached"});
    await escape();await p.getByTestId("hud-journal-btn").waitFor();
    if(touch)await hit("#inspect-bronzes");else await p.keyboard.press("v");
    await hit(".bv-craft");await room.waitFor();await check(6);
    await p.reload({waitUntil:"domcontentloaded"});
    await p.locator("#arrival").waitFor({state:"detached"});
    await room.waitFor();await check(0);
    await context.close();
    assert.deepEqual(errors,[]);
    console.log("PASS",file?"file":"http",width,height,"six finds, light drag, camera, cut, three inks, exit, reset",[...inks.values()].join(" "));
  }
}finally{await browser.close()}
