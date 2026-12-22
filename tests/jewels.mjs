// Cabinet, dressing mirror and saves. Run against Vite, production or a
// local standalone document. The engraving below is synthetic test data.
import assert from "node:assert/strict";
import {chromium} from "playwright";
import {mkdirSync} from "node:fs";

const base=new URL(process.argv[2]||"http://127.0.0.1:5190/");
assert(base.hostname==="127.0.0.1"||base.protocol==="file:");
base.search="?e2e=1";
const out=process.argv[3]||".work/atelier/gold-check";
const widths=(process.argv[4]||"1264,391,568,844,320").split(",").map(Number);
const mode=process.argv[5]||"all";
const sizes={1264:796,391:844,568:320,320:568,844:390,1000:608,682:627,480:330,768:1024,435:943,365:680};
const browser=await chromium.launch({channel:"chrome",args:process.platform==="darwin"?[
  "--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[];
mkdirSync(out,{recursive:true});

try{
  for(const width of widths){
    const height=sizes[width]??764,touch=width<1000;
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,
      isMobile:touch,hasTouch:touch,locale:"zh-CN",offline:base.protocol==="file:"});
    if(mode==="blocked")await page.addInitScript(()=>Object.defineProperty(window,"indexedDB",{value:undefined}));
    page.on("pageerror",e=>errors.push(e.name+" "+e.message.slice(0,92)));
    page.on("crash",()=>errors.push("crash"));
    page.on("console",m=>{if(m.type()==="error"&&!/ws:|Vite|WebSocket|token/i.test(m.text()))errors.push("console")});
    const wait=n=>page.waitForTimeout(n);
    const snap=()=>page.evaluate(()=>window.__yongheSanctuary.snapshot());
    const book=page.locator("dialog[open].handbook");
    const pick=sel=>book.locator(sel);
    const shot=name=>page.screenshot({path:out+"/"+width+"-"+name+".jpg",quality:93});
    const view=async(name,pause=385)=>{
      await pick("canvas[data-ready]").waitFor();
      await wait(pause);
      await shot(name);
      const result=await book.evaluate(el=>{
        const bad=[];
        for(const b of el.querySelectorAll(".jw-left,.jw-case,.jw-right,.jw-drawers,.jw-page,.jw-right footer,.jw-poses,.jw button")){
          if(b.clientWidth<b.scrollWidth-2&&b.clientWidth)bad.push([b.className||b.textContent.slice(0,10),b.clientWidth,b.scrollWidth]);
        }
        for(const tile of el.querySelectorAll(".jw-list button i")){
          const style=getComputedStyle(tile);
          if(tile.clientWidth<23||tile.clientHeight<23||!style.backgroundImage.startsWith('url("data:image/webp'))bad.push(["miniature",tile.clientWidth,tile.clientHeight]);
        }
        return bad;
      });
      if(result.length){console.log("overflow",width,name,result);errors.push(name+" overflow")}
    };
    const click=async(sel)=>pick(sel)[touch?"tap":"click"]();
    const state=async()=>{await wait(145);return (await snap()).equipped};
    const enter=async()=>{
      await page.goto(base.href);
      await page.waitForFunction(()=>window.__yongheSanctuary);
      await page.locator("#arrival").waitFor({state:"detached",timeout:23425});
      page.setDefaultTimeout(7223);
      await page.evaluate(()=>window.__yongheSanctuary.openJournalTab("keepsakes","bracelet"));
      await book.waitFor();
    };
    const exit=async()=>{
      await pick(".ys-dialog-close").click();
      await book.waitFor({state:"hidden"});await wait(397);
    };
    try{
      if(mode==="tray"){
        await enter();await exit();
        for(const [i,id] of ["br-water","br-fire","hd-cats","tl-wisdom","pc-love"].entries()){
          await page.evaluate(i=>{
            const g=window.__yongheSanctuary,x=[-1.846,-.397,.34,1.075,1.841][i];
            const dx=i<2?1:-1;
            g.teleportTo(34+x+1.17*dx,-13.115);
            g.setOrbit(0,.216,5.51);
          },i);
          await wait(730);
          const p=await page.evaluate(i=>window.__yongheSanctuary.trayCenters()[i],i);
          assert(p.visible);
          await shot("counter-"+id);
          if(touch)await page.touchscreen.tap(p.x,p.y);else await page.mouse.click(p.x,p.y);
          await view("chosen-"+id);
          assert.equal(await pick("[data-piece][aria-pressed=true]").getAttribute("data-piece"),id);
          await exit();console.log(width,"counter",id);
        }
        continue;
      }
      await enter();await view("first",554);
      const drawer=x=>click('[data-drawer="'+x+'"]');
      const equip=()=>click(".jw-take");
      const pose=()=>click('[data-mode="try"]');
      const zoom=()=>click("[data-closeup]");
      const engrave=()=>pick("#ys-bs-engrave");
      const piece=id=>click('[data-piece="'+id+'"]');
      const notice=()=>pick("[data-note]").textContent();
      const ready=async()=>pick("canvas[data-ready]").waitFor();
      const unlock=async()=>{
        await exit();
        await page.evaluate(()=>{
          const g=window.__yongheSanctuary;g.lightAllButterLamps();g.openJournalTab("keepsakes","hidden");
        });
        await ready();
      };
      await drawer("hidden");
      await piece("hd-cats");
      await view("locked");
      assert(await pick(".jw-take").isDisabled());assert(await pick('[data-mode="try"]').isDisabled());
      await drawer("talisman");await piece("tl-wisdom");await click("[data-reveal]");await view("reverse",542);
      await pose();await zoom();await view("neck");assert.equal((await state()).talisman,"");
      await equip();assert.equal((await state()).talisman,"tl-wisdom");
      if(mode==="blocked")assert.match(await notice(),/本页/);
      await drawer("pouch");await piece("pc-love");await equip();
      assert.equal((await state()).pouch,"pc-love");
      await drawer("bracelet");await piece("br-fire");await pose();await view("mirror");
      assert.equal((await state()).bracelet,"");
      await equip();assert.equal((await state()).bracelet,"br-fire");
      await zoom();await view("hand");
      await equip();assert.equal((await state()).bracelet,"");
      await zoom();await view("removed");
      await drawer("bespoke");
      await click("[data-mode='inspect']");
      await click("[data-mat='mat-obsidian']");
      await click("[data-spacer='sp-ruyi']");
      await engrave().fill("四时平安好");
      await engrave().blur();
      assert.equal(await engrave().inputValue(),"四时平安");
      await view("new");
      await zoom();await view("engraved");
      if(mode==="all"){
        await click(".jw-loom summary");await wait(161);
        await pick("#ys-bs-year").fill("2014");await pick("#ys-bs-year").blur();
        await pick("#ys-bs-month").fill("0");await pick("#ys-bs-month").blur();
        assert.equal(await pick("#ys-bs-month").inputValue(),"1");
        await pick("#ys-bs-hour").selectOption("11");
        await view("date");
        await click("[data-harmony]");
      }
      await equip();
      const custom=(await state()).bracelet;
      assert(custom.startsWith("bespoke-"));
      await view("made");
      await click("[data-testid='keepsake-lang-toggle']");await view("en");
      assert.match(await book.innerText(),/Free to wear/);
      await drawer("xiexiu");await piece("xx-piancai");await view("tiger");
      await click("[data-testid='keepsake-lang-toggle']");
      if(mode==="light"){await exit();console.log("light",width);continue}
      await unlock();
      await piece("hd-cats");await equip();
      assert.deepEqual(await state(),{bracelet:custom,pouch:"hd-cats",talisman:"tl-wisdom",aura:"hidden-cat"});
      await click("[data-reveal]");await view("walking");
      await click("[data-mode='inspect']");await view("cats");
      await click("[data-picture]");
      const card=page.locator(".ys-postcard[open]");await card.waitFor();
      await wait(286);await shot("photo");
      const url=await card.locator("a").getAttribute("href");assert(url.startsWith("data:image/png;base64,")&&url.length>120000);
      await card.locator("button").click();await card.waitFor({state:"detached"});
      await click('[data-foil="avatar"]');
      await pick("#ys-avatar-preview-canvas").waitFor();await wait(382);await shot("worn");
      await exit();await shot("world");
      await enter();
      const back=await state();
      if(mode==="blocked"){
        assert.equal(back.bracelet,"");assert.equal(back.talisman,"");
      }else{
        assert.equal(back.bracelet,custom);assert.equal(back.aura,"hidden-cat");assert.equal(back.pouch,"hd-cats");
        await drawer("bespoke");await pick("[data-saved]").selectOption(custom);
        await view("reloaded");
        assert.match(await pick("[data-piece-name]").textContent(),/四时平安/);
        await equip();assert.equal((await state()).bracelet,"");
      }
      await exit();console.log("done",width,mode);
    }catch(e){await shot("fail").catch(()=>{});throw e}
    finally{await page.close()}
  }
}finally{await browser.close()}
assert.deepEqual(errors,[]);
