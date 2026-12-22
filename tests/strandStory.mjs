// A real touch round, a blocked save, keyboard-only play and the evening
// walk to find the keeper. No assignments to the collection or counter.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
const base=new URL(process.argv[2]||"http://127.0.0.1:5190/");
assert(base.hostname==="127.0.0.1"||base.protocol==="file:");
base.search="?e2e=1";
const out=process.argv[3]||".work/atelier/east-desk";
const modes=(process.argv[4]||"touch,keys,blocked,dusk,hint,night").split(",");
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,args:process.platform==="darwin"?[
  "--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[];
try{
  for(const mode of modes){
    const clip=mode==="touch"||mode==="dusk",width=clip?391:1272,height=clip?844:782;
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,
      isMobile:clip,hasTouch:clip,locale:"zh-CN",offline:base.protocol==="file:"});
    if(mode==="blocked")await page.addInitScript(()=>Object.defineProperty(window,"indexedDB",{value:undefined}));
    page.on("pageerror",e=>errors.push(e.name));
    page.on("crash",()=>errors.push("crash"));
    page.on("console",m=>{if(m.type()==="error"&&!/ws:|Vite|WebSocket|token/i.test(m.text()))errors.push("console")});
    const act=clip?"tap":"click";
    const dialog=page.locator("dialog[open].bead-room");
    const book=page.locator('dialog[open][data-mode="npc"]');
    const shot=(suffix)=>page.screenshot({path:out+"/"+mode+"-"+suffix+".jpg",quality:92});
    const wait=n=>page.waitForTimeout(n);
    const state=()=>page.evaluate(()=>window.__yongheSanctuary.snapshot());
    const begin=async()=>{
      await page.goto(base.href);
      await page.waitForFunction(()=>window.__yongheSanctuary);
      await page.locator("#arrival").waitFor({state:"detached",timeout:23522});
      page.setDefaultTimeout(6620);
    };
    const enter=async()=>{
      await page.getByTestId("dock-beads-btn")[act]();
      await dialog.waitFor();await wait(174);
    };
    const leave=async()=>{
      await page.keyboard.press("Escape");
      await dialog.waitFor({state:"detached"});
      await wait(258);
    };
    await begin();
    if(mode==="dusk"||mode==="hint"||mode==="night"){
      await page.evaluate(mode=>{
        const g=window.__yongheSanctuary;
        g.setAtmosphere(mode==="dusk"?"dusk":mode==="hint"?"noon":"night","sunny");
        if(mode==="night"){g.teleportTo(10.4,-32.8);g.setOrbit(0,.188,6.312)}
        if(mode==="hint")g.teleportTo(-24.6,-30.72);
      },mode);
      await wait(673);
    }
    if(mode==="keys"){
      await page.getByTestId("hud-settings-btn").click();
      await page.locator("#ys-set-reduce-motion").check();
      await page.keyboard.press("Escape");
      await page.locator("dialog[open]").waitFor({state:"hidden"});
      await page.keyboard.press("2");
      await dialog.waitFor();
    }else await enter();
    const before=await state();
    if(mode==="keys"||mode==="touch"||mode==="blocked"){
      if(mode==="touch"){
        const cdp=await page.context().newCDPSession(page);
        const send=(type,y=0)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:
          /Cancel|End/.test(type)?[]:[{x:width/2,y,id:1}]});
        await send("touchStart",315);await send("touchMove",321);
        await send("touchCancel");await wait(200);
        assert.equal((await state()).beadCount,0);
        // Cross the screen in twelve comfortable sweeps of nine positions.
        await dialog.locator("[data-macro]").tap();
        for(let i=0;i<12;i++){
          await send("touchStart",241);
          for(let j=1;j<=9;j++)await send("touchMove",241+j*25);
          await send("touchEnd");
          await wait(143);
          const s=await state();
          console.log("stroke",i+1,s.beadCount,s.beadRounds);
          assert.equal(s.beadCount,((i+1)*9)%108);
          if([2,4,5,8,11].includes(i))await shot("marker-"+(i+1));
        }
        await dialog.locator("[data-macro]").tap();
      }else{
        for(let i=0;i<27;i++)await page.keyboard.press("Space");
        await wait(343);
        assert.equal((await state()).beadCount,27);
        if(mode==="blocked")assert.match(await dialog.locator(".bd-note").innerText(),/保存/);
        else assert.match(await dialog.locator(".bd-note").innerText(),/27/);
      }
      await shot("done");
      const after=await state();
      const expect=mode==="touch"?[0,1,125]:[27,0,29];
      assert.deepEqual([after.beadCount,after.beadRounds,after.merit-before.merit],expect);
      await leave();await enter();
      assert.equal((await state()).beadCount,expect[0]);
      await leave();
      if(mode!=="blocked"){
        await begin();
        assert.equal((await state()).beadRounds,expect[1]);
        assert.equal((await state()).beadCount,expect[0]);
      }
      console.log(mode,"passed",...expect);
    }else{
      await dialog.locator("[data-mineral=obsidianGold]")[act]();
      await wait(343);
      await shot("locked");
      const route=dialog.locator("[data-keeper]");
      await route[act]();
      await dialog.waitFor({state:"detached"});
      const start=Date.now();
      if(mode==="dusk"){
        await wait(2237);
        await shot("interrupted");
        await page.keyboard.down("s");await wait(317);await page.keyboard.up("s");
        await wait(523);
        const stopped=(await state()).playerWorldPos;await wait(418);
        const next=(await state()).playerWorldPos;
        assert(Math.hypot(stopped.x-next.x,stopped.z-next.z)<.078);
        assert.equal(await book.count(),0);
        await enter();
        await dialog.locator("[data-mineral=obsidianGold]").tap();
        await dialog.locator("[data-keeper]").tap();
      }
      let n=0;
      while(Date.now()-start<44200&&!await book.count()){
        await wait(2849);
        if(!await book.count())await shot("walk-"+ ++n);
        const a=(await state()).playerWorldPos;
        console.log(mode,"pos",Math.round(a.x),Math.round(a.z));
      }
      await book.waitFor();await wait(616);
      assert.equal(await book.locator("h1").textContent(),"奇门居士");
      await shot("keeper");
      const offer=book.getByRole("button",{name:"试拨黑曜"});
      if(mode==="hint"){
        assert.equal(await offer.count(),0);
        assert.match(await book.locator(".yc-story").innerText(),/掌灯/);
        await page.keyboard.press("Escape");
        await book.waitFor({state:"hidden"});
        await enter();
        assert.equal(await dialog.locator("[data-sealed]").count(),1);
      }else{
        await offer[act]();await dialog.waitFor();
        assert.equal(await dialog.locator("[data-sealed]").count(),0);
        assert.equal(await dialog.locator("[data-mineral=obsidianGold]").getAttribute("aria-pressed"),"true");
        await wait(335);await shot("ink");
        await dialog.locator("[data-macro]")[act]();
        await dialog.getByTestId("beads-count-btn")[act]();await wait(373);
        assert.equal((await state()).beadMaterial,"obsidianGold");
        await shot("black");
        await leave();await begin();
        assert.equal((await state()).beadMaterial,"obsidianGold");
        await enter();
        assert.equal(await dialog.locator("[data-sealed]").count(),0);
        await shot("kept");
      }
      console.log(mode,"kept", (await state()).beadMaterial);
    }
    await page.close();
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
