// Play the relief using the public controls. Cover both ways into the
// east hall, the six visible paths, a handheld screen, and stored returns.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync,readFileSync} from "node:fs";
import {join} from "node:path";

const url=new URL(process.argv[2]||"http://127.0.0.1:5240/");
assert(["localhost","127.0.0.1"].includes(url.hostname)||url.protocol==="file:");
url.searchParams.set("e2e","1");
const dir=process.argv[3]||".work/atelier/cloud";
const modes=(process.argv[4]||"walk,map,keys,tap,blocked,turn,small,show").split(",");
const forms=["column","earth","profile","stride","rain","front"];
const browser=await chromium.launch({channel:"chrome",headless:true,args:process.platform==="darwin"?
  ["--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"]:[]});
mkdirSync(dir,{recursive:true});
const failures=[];
try{
  for(const mode of modes){
    const [w,h]=({walk:[1260,762],map:[1088,643],keys:[932,617],tap:[391,844],blocked:[320,568],
      turn:[844,391],small:[568,320],show:[1280,784],night:[414,896],calm:[899,603]})[mode];
    const touch=w<900,press=touch?"tap":"click";
    const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,
      deviceScaleFactor:w===391?2:1,locale:"zh-CN",offline:url.protocol==="file:",
      reducedMotion:mode==="calm"?"reduce":"no-preference"});
    const errors=[];
    const load=async()=>{
      await page.goto(url.href);
      await page.waitForFunction(()=>!!window.__yongheSanctuary);
      await page.locator("#arrival").waitFor({state:"detached"});
    };
    if(mode==="small")await page.addInitScript(()=>{
      window.crossings=0;window.beadFrames=0;
      const watch=()=>{
        const r=document.querySelector("dialog.fl[open]");
        const bead=r?.querySelector(".fl-pilot:not([hidden])");
        if(bead){
          window.beadFrames++;
          if(r.scrollHeight>innerHeight+1||r.scrollWidth>innerWidth+1)window.crossings++;
        }
        requestAnimationFrame(watch);
      };
      requestAnimationFrame(watch);
    });
    if(mode==="blocked")await page.addInitScript(()=>Object.defineProperty(window,"indexedDB",{value:undefined}));
    page.on("pageerror",e=>errors.push(e.name));
    page.on("console",m=>{
      if(m.type()==="error"&&!/ws:|Vite|WebSocket|token/i.test(m.text()))errors.push(m.text().split("?")[0].slice(0,81));
    });
    page.setDefaultTimeout(29000);
    const get=s=>page.locator(s);
    const act=async s=>get(s)[press]({timeout:6200});
    const room=get("dialog.fl[open]");
    const control=async s=>act(".fl [data-"+s+"]");
    const read=k=>room.getAttribute("data-"+k);
    const count=()=>room.locator('[data-form][data-seen="true"]').count();
    const wait=ms=>page.waitForTimeout(ms);
    const shot=async label=>page.screenshot({path:join(dir,mode+"-"+label+".jpg"),quality:94});
    const cam=()=>page.evaluate(()=>window.__yongheSanctuary.cameraFrame());
    const key=async k=>page.keyboard.press(k);
    const close=async()=>{
      await control("leave");await get(".fl").waitFor({state:"detached"});await wait(384);
      assert(await get(".ys-hud").isVisible());
    };
    const fits=async()=>{
      const bad=await room.evaluate(r=>{
        const clipped=[...r.querySelectorAll("button,.fl-paper,.fl-prompt,.fl-help,.fl-heading")].filter(el=>{
          const a=el.getBoundingClientRect();
          if(!a.height)return false;
          if(el.matches("button")&&(a.height<29||a.width<29||document.elementFromPoint(a.x+a.width/2,a.y+a.height/2)?.closest("button")!==el))return true;
          return a.top<-.5||a.left<-.5||a.right>innerWidth+.5||a.bottom>innerHeight+.5||
            el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1;
        }).map(el=>el.getAttribute("aria-label")||el.className||el.textContent.slice(0,12));
        if(r.scrollHeight>innerHeight+1||r.scrollWidth>innerWidth+1)clipped.push("dialog");
        return clipped;
      });
      assert.deepEqual(bad,[],mode+" "+JSON.stringify(page.viewportSize())+" "+await read("phase")+" "+JSON.stringify(bad));
      assert(!(await get(".ys-hud").isVisible()));
    };
    const viaMap=async walk=>{
      await page.evaluate(()=>window.__yongheSanctuary.openMap());
      await act('[data-testid="map-north"]');await act('[data-testid="map-node-light"]');
      assert.equal(await get(".ya-main h2").innerText(),"照佛楼");
      assert.match(await get(".ya-main p").innerText(),/龙尾/);
      const route=get(".ya-route path").first();
      assert((await route.getAttribute("d"))?.includes("L"));
      await shot("map");
      await act('[data-testid="map-'+(walk?"walk":"go")+'-light"]');
    };
    const album=async n=>{
      await page.evaluate(()=>window.__yongheSanctuary.openJournalTab("discoveries"));
      await act(".yx-tools [data-info]");
      assert((await get(".yx-sun").innerText()).includes(n+" / 6"));
      await act(".yx-sun");await room.waitFor();await wait(672);
    };
    const inspect=async()=>{
      await room.waitFor();await wait(761);await fits();
      const f=await cam();
      assert(f.px>22.98&&f.px<28.64&&Math.abs(f.pz+136.823)<5.71,JSON.stringify(f));
      assert.equal(f.present,false);
      assert(f.x>25.18&&f.x<29.2&&Math.abs(f.z+136.823)<.94,JSON.stringify(f));
      assert.equal(await read("phase"),"seek");
      await shot("view");
    };
    const print=async kind=>{
      const [file]=await Promise.all([page.waitForEvent("download",{timeout:21631}),control("print")]);
      assert(file.suggestedFilename().includes("照佛楼"));
      const path=join(dir,mode+"-"+kind+".png");
      await file.saveAs(path);
      const bytes=readFileSync(path);
      const [width,height]=kind.startsWith("roll")?[3840,1776]:["column","rain","profile"].includes(kind)?[1392,2048]:[2316,kind==="earth"?987:1368];
      assert.equal(bytes.readUInt32BE(16),width);assert.equal(bytes.readUInt32BE(20),height);
      assert(bytes.length>425000,"drawn card");
      return bytes;
    };
    const at=async()=>{
      const [x,y,hit]=await room.locator(".fl-pilot").evaluate(e=>{
        const r=e.getBoundingClientRect(),target=document.elementFromPoint(r.left,r.top);
        const ring=e.querySelector("i").getBoundingClientRect();
        const field=target?.classList.contains("fl-air")&&target.getBoundingClientRect();
        const visible=field&&ring.width>8&&ring.left>=field.left-.25&&ring.right<=field.right+.25&&
          ring.top>=field.top-.25&&ring.bottom<=field.bottom+.25;
        return [r.left,r.top,!e.hidden&&visible];
      });
      assert(hit,"Target blocked "+await read("focus")+" "+await read("step")+" "+x+","+y);
      return [x,y];
    };
    const point=async()=>{
      const [x,y]=await at();
      if(touch)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
    };
    const step=async n=>{
      await page.waitForFunction(n=>document.querySelector(".fl")?.dataset.step===String(n),n,{timeout:3595});
      if(n<6)await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))));
    };
    try{
      await load();
      if(mode==="walk"||mode==="keys"){
        await page.evaluate(s=>{
          const g=window.__yongheSanctuary;
          if(s==="walk")g.teleportZone("wanfu_pavilion");else g.teleportTo(15.933,-136.823);
          g.setOrbit(-Math.PI/2,.145,7.87);
        },mode);
        await wait(786);await shot("street");
        if(mode==="walk"){
          await get("#ys-station-cta").filter({hasText:"走近"}).waitFor({timeout:5692});
          await key("e");
        }else{
          await page.mouse.click(w*.525,h*.326);
        }
        let steps=0;
        for(let i=0;i<128&&!(await room.count());i++){
          const c=await cam();assert(Number.isFinite(c.y)&&Number.isFinite(c.z));
          if(c.px>18.2&&c.px<23.1){if(!steps)await shot("stairs");steps++}
          await wait(127);
        }
        assert(steps>0,"Walk through the open doorway");
      }else{
        if(mode==="map"){
          await page.evaluate(()=>window.__yongheSanctuary.teleportZone("wanfu_pavilion"));
          await act("#ys-view");await wait(486);
        }
        if(mode==="night")await page.evaluate(()=>window.__yongheSanctuary.setAtmosphere("night","rain"));
        await viaMap(mode==="map");
      }
      await inspect();assert.equal(await count(),0);
      if(mode==="keys"){
        await get(".fl-air").focus();
        await key("ArrowLeft");assert.equal(await read("focus"),"front");
        await key("ArrowRight");assert.equal(await read("focus"),"column");
        await key("Enter");await key("Space");
        assert.equal(await read("step"),"1");await key("Escape");
        assert.equal(await read("phase"),"seek");
        assert.equal(await count(),0);
      }
      if(mode==="turn"){
        await control("form=column");await control("go");
        await wait(787);await point();await step(1);
        for(const [width,height] of [[320,568],[375,667],[390,844],[430,932],[844,390],[568,320],
          [640,360],[720,540],[768,1024],[1024,768],[1120,622],[1280,720],[1450,911],[w,h]]){
          await page.setViewportSize({width,height});
          await wait(287);await fits();await at();assert.equal(await read("step"),"1");
          await shot(width+"x"+height);
        }
        await control("all");
      }
      if(mode==="blocked"||mode==="show"){
        await control("go");await control("go");
        await page.waitForFunction(()=>document.querySelector(".fl").dataset.step>0);
        await control("go");await wait(233);
        const paused=await read("step");
        await wait(905);assert.equal(await read("step"),paused);
        await control("go");await page.waitForFunction(()=>document.querySelector(".fl").dataset.step==="6");
        assert.equal(await count(),1);
        if(mode==="blocked")assert.match(await get(".fl-help").textContent(),/本页/);
        await close();await page.evaluate(()=>window.__yongheSanctuary.flush());
        await load();await viaMap(false);await inspect();
        assert.equal(await count(),mode==="blocked"?0:1);
        if(mode==="show"){
          await control("form=column");assert.equal(await read("phase"),"admire");
          await control("again");assert.equal(await read("phase"),"guide");
          await control("all");
        }
      }
      for(const [i,f] of forms.entries()){
        if(mode==="show"&&!i)await control("form=column");
        else{
          await control("form="+f);
          await wait(768);
          assert.equal(await read("focus"),f);await fits();
          if(mode==="tap"||mode==="small"||mode==="show")await point();
          else await control("go");
        }
        if(await read("phase")==="guide"){
          await wait(1030);await fits();
          assert.equal(await read("focus"),f);
          await shot("find-"+f);
          await get(".fl-air").focus();
          for(let n=0;n<6;n++){
            if(mode==="show"&&i===1){
              const [x,y]=await at();
              if(!n){await page.mouse.move(x,y);await page.mouse.down()}
              else await page.mouse.move(x,y,{steps:4});
              if(n===5)await page.mouse.up();
            }else if(mode==="tap"||mode==="small"||mode==="show"||i===0)await point();
            else await key("Space");
            await step(n+1);
            if(n===2&&!i)await shot("light");
          }
        }
        assert.equal(await read("phase"),"admire");
        assert.equal(await read("focus"),f);
        await wait(1182);await fits();await shot(f);
        assert.equal(await count(),i+1);
        if(!i){
          const [x,y]=await room.locator(".fl-air").evaluate(el=>{
            const a=el.getBoundingClientRect();return [a.x+a.width/2,a.y+a.height/2];
          });
          await page.mouse.move(x,y);await page.mouse.down();
          await page.mouse.move(x+84,y-69,{steps:10});await page.mouse.up();
          await control("grow");await wait(462);await shot("turn");
          await control("shrink");await control("reset");
          if(mode==="keys"){await key("+");await key("-");await key("Home");assert.equal(await read("phase"),"seek")}
        }
        if(mode==="show")await print(f);
      }
      assert.equal(await count(),6);
      await control("go");await wait(1234);await fits();
      assert.equal(await read("phase"),"festival");
      await shot("choir");
      const sound=()=>get(".fl [data-go]").getAttribute("aria-pressed");
      assert.equal(await sound(),"true");
      if(mode==="show"||mode==="tap"){
        const bytes=await print("roll");
        if(mode==="show"){
          await page.waitForFunction(()=>document.querySelector(".fl [data-go]").getAttribute("aria-pressed")==="false");
          assert(bytes.equals(await print("roll2")),"Stable print under moving lights");
          await control("go");assert.equal(await sound(),"true");
        }
      }
      await control("go");assert.equal(await sound(),"false");
      await control("all");await fits();
      assert.equal(await read("phase"),"seek");
      if(mode==="keys"){await get(".fl-air").focus();await key("Escape");await get(".fl").waitFor({state:"detached"})}
      else await close();
      await wait(628);await shot("return");
      const after=await cam();assert(after.px>22.89);
      if(mode==="map")assert(after.firstPerson);
      if(mode==="walk"||mode==="tap"||mode==="blocked"||mode==="show"){
        await page.evaluate(()=>window.__yongheSanctuary.flush());
        if(mode!=="blocked")await load();
        await album(6);await fits();
        assert.equal(await count(),6);await control("go");assert.equal(await read("phase"),"festival");
        await close();
      }
      if(mode==="small"){
        const [frames,over]=await page.evaluate(()=>[window.beadFrames,window.crossings]);
        assert(frames>60);assert.equal(over,0,"The moving halo extended the dialog");
      }
      assert.deepEqual(errors,[]);
      console.log(mode,"pass",w,h);
    }catch(e){
      await shot("failure").catch(()=>{});
      const stage=await page.evaluate(()=>{
        const d=document.querySelector("dialog[open]");
        return [d?.className,d?.dataset.phase,d?.dataset.focus,d?.dataset.step];
      }).catch(()=>[]);
      console.log("failure",mode,errors,stage,e.message.split("\n").slice(0,4).join(" ").slice(0,199));
      failures.push(mode);
    }finally{await page.close()}
  }
  assert.deepEqual(failures,[]);
}finally{await browser.close()}
