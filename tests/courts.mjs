import {chromium} from "playwright";
import {strict as assert} from "node:assert";
import {mkdirSync} from "node:fs";
import {join} from "node:path";
const base=new URL(process.argv[2]||"http://127.0.0.1:5190/");
assert(base.protocol==="file:"||base.hostname==="127.0.0.1");
base.search="?e2e=1";
const dir=process.argv[3]||".work/atelier/north-review";
mkdirSync(dir,{recursive:true});
const errors=[];
const browser=await chromium.launch({channel:"chrome",headless:true,args:process.platform==="darwin"?
  ["--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"]:[]});
try{
  for(const [width,height,touch] of [[1290,784,false],[390,844,true],[844,390,true],[320,601,true]]){
    const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,
      deviceScaleFactor:width===390?2:1,locale:"zh-CN",offline:base.protocol==="file:"});
    page.on("pageerror",e=>errors.push(e.name));
    page.on("console",m=>{
      if(m.type()==="error"&&!/ws:|Vite|WebSocket|token/i.test(m.text()))errors.push("console");
    });
    page.setDefaultTimeout(14900);
    const press=touch?"tap":"click";
    const go=async()=>{
      await page.goto(base.href);
      await page.waitForFunction(()=>window.__yongheSanctuary);
      await page.locator("#arrival").waitFor({state:"detached"});
      await page.waitForTimeout(289);
    };
    await go();
    const shot=async(label,delay=187)=>{
      await page.waitForTimeout(delay);
      await page.screenshot({path:join(dir,width+"-"+label+".jpg"),quality:93});
    };
    const state=()=>page.evaluate(()=>window.__yongheSanctuary.snapshot());
    const seen=key=>page.waitForFunction(k=>window.__yongheSanctuary.snapshot().discoveries.includes(k),key);
    const arrival=()=>page.locator("dialog.nv[open]").waitFor();
    const cta=page.locator("#ys-station-cta");
    const act=attr=>page.locator(".nv ["+attr+"]")[press]();
    const tab=id=>act("data-view="+id);
    const fits=async()=>{
      const dimension=await page.evaluate(()=>{
        const card=document.querySelector(".nv-dock");
        const clipped=Array.from(document.querySelectorAll("dialog.nv button")).filter(b=>{
          const r=b.getBoundingClientRect();return r.top<-.3||r.left<-.3||r.bottom>innerHeight+.3||r.right>innerWidth+.3;
        }).map(b=>b.textContent.trim());
        return [card.scrollWidth-card.clientWidth,card.scrollHeight-card.clientHeight,clipped];
      });
      assert.deepEqual(dimension,[0,0,[]],width+" controls stay on screen");
      assert(!(await page.locator(".ys-hud").isVisible()));
    };
    const visit=async(zone,key=false)=>{
      await page.evaluate(z=>window.__yongheSanctuary.teleportZone(z),zone);
      await cta.filter({hasText:"走近"}).waitFor();
      await shot(zone+"-approach");
      if(key)await page.keyboard.press("e");else await cta[press]();
      await arrival();
      await page.waitForTimeout(821);
      assert.equal((await state()).zone,zone);
      await fits();
      return await state();
    };
    const close=async(start)=>{
      if(touch)await act("data-exit");else await page.keyboard.press("Escape");
      await page.locator("dialog.nv").waitFor({state:"detached"});
      await page.waitForTimeout(553);
      assert.deepEqual((await state()).playerWorldPos,start.playerWorldPos);
      assert(await page.locator(".ys-hud").isVisible());
    };
    let start=await visit("yongyou_hall");
    await act("data-cut=plum");await act("data-cut=peony");await act("data-cut=lotus");
    await act("data-turn");await act("data-vessel=celadon");await act("data-present");
    await seen("vase_arranged");
    await shot("arranged",527);
    await act("data-undo");await act("data-vessel=rouge");
    await tab("longevity");
    await tab("flower");
    assert.equal(await page.locator('[data-vessel="celadon"]').getAttribute("aria-pressed"),"true");
    assert.match(await page.locator(".nv-dock p").textContent(),/3 枝/);
    await close(start);
    await page.reload();
    await page.waitForFunction(()=>window.__yongheSanctuary);
    await page.locator("#arrival").waitFor({state:"detached"});
    await seen("vase_arranged");
    await page.evaluate(()=>window.__yongheSanctuary.teleportTo(.5,-71));
    await cta.filter({hasText:"瓶花"}).waitFor();
    await cta[press]();await arrival();start=await state();
    assert.match(await page.locator(".nv-dock p").textContent(),/3 枝/);
    assert.equal(await page.locator('[data-vessel="celadon"]').getAttribute("aria-pressed"),"true");
    await act("data-cut=bamboo");await act("data-cut=chrysanthemum");await act("data-cut=magnolia");
    assert.match(await page.locator(".nv-dock p").textContent(),/五枝/);
    await close(start);
    console.log(width,"flower arrangement restored after changing tabs and reloading. Draft discarded.");
    start=await visit("falun_hall",!touch);
    if(await page.locator("[data-help]").getAttribute("aria-pressed")!=="true")await act("data-help");
    await act("data-hear");await tab("teacher");await page.waitForTimeout(1155);
    assert.equal(await page.locator(".nv").getAttribute("data-study"),"teacher");
    await tab("bells");
    if(await page.locator("[data-help]").getAttribute("aria-pressed")!=="true")await act("data-help");
    for(let i=0;i<3;i++){
      await act("data-hear");
      await page.locator("[data-hear]:enabled").waitFor();
      const notes=(await page.locator(".nv-phrase b").allTextContents()).map(a=>[..."宫商角徵羽"].indexOf(a));
      assert.equal(notes.length,3+i);
      assert(notes.every(n=>n>=0&&n<5));
      if(!i){
        await act(`data-tone="${(notes[0]+1)%5}"`);
        assert.equal(await page.locator(".nv-solved").count(),0);
        await shot("answer");
      }
      for(const n of notes){
        if(touch)await act(`data-tone="${n}"`);
        else await page.keyboard.press(String(n+1));
      }
      assert.equal(await page.locator(".nv-solved").count(),notes.length);
    }
    await seen("five_tones");await fits();await close(start);
    console.log(width,"3 phrases, wrong note, retry and cancelled playback.");
    start=await visit("wanfu_pavilion");
    for(const name of ["lotus","blessing","crown","standing"]){
      await tab(name);await shot(name,1440);await fits();
    }
    await seen("sandalwood");
    await act("data-more");await act("data-reset");await page.waitForTimeout(1496);
    await act("data-pic");await page.locator(".ys-postcard[open]").waitFor();
    const card=page.locator(".ys-postcard");
    assert.match(await card.locator("a").getAttribute("download"),/万福阁/);
    assert(await card.locator("a").evaluate(el=>el.href.startsWith("data:image/png;base64,")&&el.href.length>50000));
    await shot("card");
    await card.locator("button")[press]();await close(start);
    const final=await state();
    for(const key of ["sandalwood","five_tones","vase_arranged"])assert.ok(final.discoveries.includes(key));
    assert.deepEqual(errors,[]);
    console.log(width,"all four balcony views, optical reset, postcard and return.");
    await page.close();
  }
}finally{await browser.close()}
