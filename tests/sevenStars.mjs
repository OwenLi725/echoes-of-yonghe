// Real ray hits on the three enamel leaves, a cancelled drag, unlock,
// daylight and night inspections, garment, reload and a denied save.
import {chromium} from "playwright";
import {mkdirSync} from "node:fs";
import assert from "node:assert/strict";
const base=new URL(process.argv[2]||"http://127.0.0.1:5190/");
assert(base.hostname==="127.0.0.1"||base.protocol==="file:");
base.search="?e2e=1";
const out=process.argv[3]||".work/atelier/stars";
const modes=(process.argv[4]||"mouse,touch,keys,blocked,narrow,landscape").split(",");
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,args:process.platform==="darwin"?[
  "--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[];
const names=["天枢","天璇","天玑","天权","玉衡","开阳","摇光"];
try{
  for(const mode of modes){
    const [width,height]=mode==="touch"?[391,844]:mode==="narrow"?[320,568]:
      mode==="landscape"?[568,320]:mode==="turn"?[844,391]:[1272,782];
    const touch=width<1000;
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,
      isMobile:touch,hasTouch:touch,locale:"zh-CN",offline:base.protocol==="file:"});
    if(mode==="blocked")await page.addInitScript(()=>Object.defineProperty(window,"indexedDB",{value:undefined}));
    page.on("pageerror",e=>errors.push(e.name));
    page.on("crash",()=>errors.push("crash"));
    page.on("console",m=>{if(m.type()==="error"&&!/ws:|Vite|WebSocket|token/i.test(m.text()))errors.push("console")});
    const act=touch?"tap":"click";
    const cdp=touch?await page.context().newCDPSession(page):null;
    const dialog=page.locator("dialog[open].star-room");
    const pick=s=>dialog.locator(s);
    const click=s=>pick(s)[act]();
    const shot=s=>page.screenshot({path:out+"/"+mode+"-"+s+".jpg",quality:94});
    const wait=n=>page.waitForTimeout(n);
    const state=()=>page.evaluate(()=>window.__yongheSanctuary.snapshot());
    const count=async n=>assert.equal(await dialog.getAttribute("data-locked"),String(n),mode+" "+n+" stars");
    const safe=async n=>{
      const bad=await dialog.evaluate(el=>{
        const list=[];
        for(const b of el.querySelectorAll("button,.nv-dock,.nv-head,.st-thread,p,h2")){
          const {x,y,right,bottom,height,width}=b.getBoundingClientRect();
          if(!width||!height)continue;
          if(x<-.2||y<-.2||right>innerWidth+.2||bottom>innerHeight+.2||
            b.scrollWidth>b.clientWidth+2||
            b.scrollHeight>b.clientHeight+(b.matches(".st-thread")?12:2)||
            (b.matches("button")&&(width<30||height<33))){
            list.push([b.className||b.textContent.trim().slice(0,12),...[x,y,width,height,b.clientWidth,b.scrollWidth].map(Math.round)]);
          }
        }
        return list;
      });
      if(bad.length){console.log(mode,n,"layout",bad);errors.push(mode+" "+n)}
    };
    const open=async(first=true)=>{
      await page.goto(base.href);
      await page.waitForFunction(()=>window.__yongheSanctuary);
      await page.locator("#arrival").waitFor({state:"detached",timeout:23350});
      page.setDefaultTimeout(6840);
      if(first&&mode==="keys"){
        await page.getByTestId("hud-settings-btn").click();
        await page.locator("#ys-set-reduce-motion").check();
        await page.keyboard.press("Escape");
        await page.locator("dialog[open]").waitFor({state:"hidden"});
      }
      await page.evaluate(mode=>{
        const g=window.__yongheSanctuary;
        g.setAtmosphere(["touch","narrow","blocked"].includes(mode)?"night":"noon","sunny");
        g.teleportTo(38.8,-8.576);g.setOrbit(.43,.273,7.721);
      },mode);
      await wait(573);
      const launch=page.locator("#ys-station-cta");
      await launch.waitFor();
      assert.match(await launch.innerText(),/北斗/);
      if(mode==="keys")await page.keyboard.press("e");else await launch[act]();
      await dialog.waitFor();await wait(791);
    };
    const drag=async(band,by,cancel=false)=>{
      const top=(await pick(".nv-head").boundingBox());
      const dock=await pick(".nv-dock").boundingBox();
      const a=top.y+top.height+3,b=dock.y-7;
      const {width}=page.viewportSize();
      const px=Math.min((b-a)/2.182,width/2.175);
      const r=[.181,.394,.635][band]*px;
      const pos=t=>({x:width/2+r*Math.cos(t*Math.PI/6),y:(a+b)/2+r*Math.sin(t*Math.PI/6)});
      const start=5.71;
      const p=pos(start);
      if(touch)await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[p]});
      else {await page.mouse.move(p.x,p.y);await page.mouse.down()}
      for(let j=1;j<=12;j++){
        const q=pos(start+by*j/12);
        if(touch)await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[q]});
        else await page.mouse.move(q.x,q.y);
      }
      if(touch)await cdp.send("Input.dispatchTouchEvent",{type:cancel?"touchCancel":"touchEnd",touchPoints:[]});
      else await page.mouse.up();
      await wait(244);
    };
    try{
      await open();
      await count(0);await shot("start");await safe("start");
      assert(!(await state()).discoveries.includes("dipper"));
      if(mode==="mouse"){
        await click("[data-drawer]");
        await page.locator(".jw-take").waitFor();
        assert(await page.locator(".jw-take").isDisabled());
        await page.keyboard.press("Escape");
        await page.locator("dialog[open]").waitFor({state:"hidden"});await wait(528);
        await page.locator("#ys-station-cta").click();await dialog.waitFor();await wait(854);
      }
      if(touch){await drag(2,-4,true);await count(0)}
      await click("[data-hint]");
      assert.match(await pick("[role=status]").innerText(),/外环逆时针再转 4 格/);
      const initial=(await state()).merit;
      for(const [band,by,n] of [[2,-4,3],[1,3,5],[0,-2,7]]){
        if(mode==="keys"||mode==="blocked"){
          for(let j=0;j<Math.abs(by);j++){
            if(mode==="keys")await page.keyboard.press(by<0?"ArrowLeft":"ArrowRight");
            else await click(by<0?'[data-turn="-1"]':'[data-turn="1"]');
          }
        }else await drag(band,by);
        await count(n);await safe("band"+band);
        if(band===1)await shot("five");
      }
      await wait(264);await shot("solved");
      const after=await state();
      assert(after.discoveries.includes("dipper"));assert.equal(after.merit,initial+7);
      if(mode==="blocked")assert.match(await pick("[role=status]").innerText(),/无法保存/);
      if(mode==="keys"){
        await wait(1221);assert.equal(await dialog.getAttribute("data-where"),"dial");
        await click("[data-rise]");
      }
      await page.locator(".star-room[data-where='globe']").waitFor();await wait(934);
      await safe("globe");await shot("globe");
      if(mode==="turn"){
        await page.setViewportSize({width:391,height:844});await wait(542);
        await shot("portrait");await safe("portrait");
      }
      if(mode==="touch"){
        for(let i=1;i<7;i++){
          await pick('[data-star="'+i+'"][aria-pressed="true"]').waitFor({timeout:1806});
          await pick(".st-thread:visible").waitFor({timeout:551});
          assert.equal(await pick(".st-thread").innerText(),names[i]);
        }
        await wait(1642);assert.equal(await pick("[data-listen]").innerText(),"听七星");
      }
      if(mode==="mouse"){
        await page.mouse.move(365,350);await page.mouse.down();
        await page.mouse.move(1054,450,{steps:15});await page.mouse.up();await wait(363);
        await shot("reverse");
      }
      for(let k=0;k<7;k++){
        if(mode==="keys")await page.keyboard.press(String(k+1));
        else await click('[data-star="'+k+'"]');
        await wait(k?72:452);
        await pick(".st-thread:visible").waitFor({timeout:1198});
        assert.equal(await pick(".st-thread").innerText(),names[k]);
        await safe("label"+k);
      }
      await shot("seventh");
      if(mode==="mouse"||mode==="narrow"){
        await click("[data-photo]");
        await page.locator(".ys-postcard canvas").waitFor();
        assert.match(await page.locator(".ys-postcard a").getAttribute("download"),/七星浑仪/);
        await shot("card");await page.locator(".ys-postcard button")[act]();
      }
      await click("[data-drawer]");
      const wear=page.locator(".jw-take");
      await wear.waitFor();assert(await wear.isEnabled());
      await wear[act]();await wait(365);
      assert.equal((await state()).equipped.aura,"xiexiu-crimson");
      await shot("wear");
      await page.keyboard.press("Escape");
      await page.locator("dialog[open]").waitFor({state:"hidden"});
      if(mode==="keys"||mode==="blocked"||mode==="touch"){
        await open(false);
        await count(mode==="blocked"?0:7);
        if(mode!=="blocked"){
          assert.equal((await state()).equipped.aura,"xiexiu-crimson");
          const start=(await state()).merit;
          await click("[data-replay]");await wait(869);await count(0);
          await click("[data-hint]");
          assert.match(await pick("[role=status]").innerText(),/外环顺时针再转 2 格/);
          for(const step of [2,-5,4]){
            for(let i=0;i<Math.abs(step);i++)await page.keyboard.press(step<0?"ArrowLeft":"ArrowRight");
          }
          await count(7);assert.equal((await state()).merit,start);
          await click("[data-exit]");await wait(1617);
          assert.equal(await dialog.count(),0);
        }
      }
      console.log(mode,"seven stars",after.merit-initial);
    }catch(e){
      await shot("error").catch(()=>{});
      errors.push(mode+" "+e.message.split("\n").slice(0,4).join(" ")+" "+e.stack.split("\n").find(s=>s.includes("Stars.mjs:")));
      console.log(errors.at(-1));
    }finally{await page.close()}
  }
}finally{await browser.close()}
assert.deepEqual(errors,[]);
