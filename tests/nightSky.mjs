// Play through the live site with the actual game camera and the keyboard,
// mouse and touch handlers. Save files and progress in isolated test contexts.
import {chromium} from "playwright";
import {mkdirSync,readFileSync} from "node:fs";
import assert from "node:assert/strict";

const home=new URL(process.argv[2]||"http://127.0.0.1:5190/");
assert(home.hostname==="127.0.0.1"||home.protocol==="file:");
home.search="?e2e=1";
const out=process.argv[3]||".work/atelier/eyepiece";
const modes=(process.argv[4]||"walk,keys,touch,blocked,narrow,landscape,turn,mouse").split(",");
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,args:process.platform==="darwin"?[
  "--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[];
const seals=["sky_north","sky_river","sky_folds","sky_belt"];
const sizes=[3,3,5,3];
const names=["春","夏","秋","冬"];

try{
  for(const mode of modes){
    const [width,height]=mode==="touch"?[391,844]:mode==="narrow"?[320,568]:
      mode==="landscape"?[568,320]:mode==="turn"?[844,391]:[1272,782];
    const touch=width<1000;
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,
      isMobile:touch,hasTouch:touch,locale:"zh-CN",offline:home.protocol==="file:"});
    if(mode==="blocked")await page.addInitScript(()=>Object.defineProperty(window,"indexedDB",{value:undefined}));
    page.on("pageerror",e=>errors.push(e.name+" "+mode));
    page.on("crash",()=>errors.push("crash"));
    page.on("console",m=>{if(m.type()==="error"&&!/ws:|Vite|WebSocket|token/i.test(m.text()))errors.push("console")});
    const act=touch?"tap":"click";
    const cdp=touch?await page.context().newCDPSession(page):null;
    const dialog=page.locator("dialog[open].sky-visit");
    const pick=s=>dialog.locator(s);
    const click=s=>pick(s)[act]();
    const shot=s=>page.screenshot({path:out+"/"+mode+"-"+s+".jpg",quality:92});
    const wait=n=>page.waitForTimeout(n);
    const state=()=>page.evaluate(()=>window.__yongheSanctuary.snapshot());
    const pose=()=>page.evaluate(()=>window.__yongheSanctuary.telescopeFrame());
    const input=(type,touchPoints)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints});
    const tap=async({x,y})=>touch?page.touchscreen.tap(x,y):page.mouse.click(x,y);
    const key=k=>page.keyboard.press(k);
    const point=async j=>{
      const b=await pick("[data-knot='"+j+"']").boundingBox();
      assert(b&&b.width>20,mode+" missing star "+j);
      return {x:b.x+b.width/2,y:b.y+b.height/2};
    };
    const count=async n=>assert.equal(await dialog.getAttribute("data-progress"),String(n),mode+" "+n+" stars");
    const layout=async(label,book=false)=>{
      const bad=await (book?page.locator(".sw-book"):dialog).evaluate(el=>{
        const list=[],rects=[];
        const buttons=el.querySelectorAll("button:not(.sw-knot),.sw-knot span,.nv-dock,.nv-head,p,h2");
        for(const b of buttons){
          const {x,y,right,bottom,height,width}=b.getBoundingClientRect();
          if(!width||!height||getComputedStyle(b).visibility==="hidden")continue;
          const tag=b.matches(".sw-knot span");
          if(x<-.3||right>innerWidth+.3||!el.matches(".sw-book")&&(y<-.3||bottom>innerHeight+.3)||
            !b.matches("h2")&&b.scrollWidth>b.clientWidth+2||b.scrollHeight>b.clientHeight+2||
            (b.matches("button")&&(width<30||height<32))){
            list.push([b.className||b.textContent.trim().slice(0,9),...[x,y,width,height,b.clientWidth,b.scrollWidth].map(Math.round)]);
          }
          if(tag||b.matches("button,h2"))rects.push({x,y,right,bottom,b});
        }
        for(const [i,r] of rects.entries())for(const q of rects.slice(i+1)){
          if(Math.min(r.right,q.right)>Math.max(r.x,q.x)+2.4&&Math.min(r.bottom,q.bottom)>Math.max(r.y,q.y)+2.4)
            list.push(["collision",r.b.textContent.trim().slice(0,10),q.b.textContent.trim().slice(0,10)]);
        }
        return list;
      });
      if(bad.length){console.log(mode,label,"layout",bad.slice(0,8));errors.push(mode+" "+label)}
    };
    const open=async(first=true)=>{
      await page.goto(home.href);
      await page.waitForFunction(()=>window.__yongheSanctuary);
      await page.locator("#arrival").waitFor({state:"detached",timeout:23350});
      page.setDefaultTimeout(7680);
      if(first&&mode==="keys"){
        await page.getByTestId("hud-settings-btn").click();
        await page.locator("#ys-set-reduce-motion").check();
        await key("Escape");await page.locator("dialog[open]").waitFor({state:"hidden"});
      }
      await page.evaluate(mode=>{
        const g=window.__yongheSanctuary;
        const walk=mode==="walk";
        if(walk){
          g.setAtmosphere("dusk","rain");
          g.teleportTo(-34.54,-34.05);
          g.setOrbit(.018,.267,8.074);
          g.openStationDialog("stargazing");
        }else{
          g.setAtmosphere(mode==="touch"||mode==="narrow"?"night":"noon",mode==="blocked"?"rain":"sunny");
          g.teleportTo(-31.555,-51.392);
          g.setOrbit(.43,.273,7.721);
        }
      },mode);
      await wait(606);
      if(mode==="walk"){
        await shot("path");
        await dialog.waitFor({timeout:16911});
        const s=await state();
        assert(Math.hypot(s.playerWorldPos.x+31.555,s.playerWorldPos.z+51.392)<.44);
      }else{
        const launch=page.locator("#ys-station-cta");
        await launch.waitFor();
        assert.match(await launch.innerText(),/观星/);
        if(mode==="keys")await key("e");
        else await launch[act]();
        await dialog.waitFor();
      }
      await wait(702);
    };
    const drag=async(n,cancel=false)=>{
      const stars=await Promise.all(Array.from({length:n},(_,i)=>point(i)));
      const [p]=stars;
      if(touch)await input("touchStart",[p]);
      else {await page.mouse.move(p.x,p.y);await page.mouse.down()}
      for(const q of stars.slice(1)){
        if(touch)await input("touchMove",[q]);else await page.mouse.move(q.x,q.y,{steps:2});
      }
      if(touch)await input(cancel?"touchCancel":"touchEnd",[]);
      else await page.mouse.up();
      await wait(125);
    };
    const begin=async j=>{
      if(mode==="keys")await key(String(j+1));else await click("[data-scroll='"+j+"']");
      await wait(723);
      const a=await pose();
      assert(a.active&&a.light==="night"&&a.weather==="sunny");
      assert((await pick("h2").innerText()).includes(names[j]));
      await count(0);await shot("sky"+j);await layout("sky"+j);
    };
    async function download(action,name){
      const dl=page.waitForEvent("download");
      await page.locator(".sw-book [data-"+action+"]").click();
      await (await dl).saveAs(out+"/"+name);
      return readFileSync(out+"/"+name);
    }
    try{
      await open();await shot("terrace");await layout("terrace");
      assert(!(await pose()).active);
      const initial=await state();
      if(mode==="mouse"||mode==="touch"){
        if(mode==="mouse"){
          await page.mouse.move(511,252);await page.mouse.down();
          await page.mouse.move(790,345,{steps:12});await page.mouse.up();
        }else{
          await input("touchStart",[{x:148,y:221}]);
          await input("touchMove",[{x:269,y:331}]);await input("touchEnd",[]);
        }
        await wait(722);await shot("turned");
        await click("[data-centre]");await wait(475);
      }
      if(mode==="walk"){
        await begin(1);await click("[data-return]");await wait(527);
        const light=await pose();
        assert(!light.active&&light.weather==="rain"&&light.light==="dusk");
        await click("[data-exit]");await wait(572);
        await page.evaluate(()=>{
          const g=window.__yongheSanctuary;
          g.teleportTo(-32.41,-46.04);g.setOrbit(-.12,.247,7.83);
        });
        await wait(833);const p=(await pose()).center;
        await shot("onfoot");
        assert(p.visible,"barrel in shot");
        await tap(p);
        await dialog.waitFor({timeout:8456});
        await shot("tapped");
        await click("[data-exit]");await wait(705);
        const g=await state();
        assert(g.playerWorldPos.z< -48.22,"approach stopped on the stone");
        assert(g.discoveries.filter(id=>seals.includes(id)).length===0);
        console.log(mode,"two arrivals, no false reward",g.playerWorldPos);
        continue;
      }
      assert(!initial.discoveries.some(i=>seals.includes(i)));
      for(let i=0;i<4;i++){
        await begin(i);
        if(i===0){
          await tap(await point(1));await count(0);
          await click("[data-hint]");await wait(121);
          assert(await pick(".sw-knot.next").count());
          if(touch){await drag(3,true);await count(0)}
          if(mode==="turn"){
            await page.setViewportSize({width:391,height:844});await wait(592);
            await shot("portrait");await layout("portrait");
          }
          if(mode==="keys"||mode==="mouse"||mode==="touch"){
            await click("[data-look]");
            assert(await pick(".sw-knot:visible").count()===0);
            const a=await pose();
            if(touch){
              await input("touchStart",[{x:115,y:266,id:1},{x:210,y:285,id:2}]);
              await input("touchMove",[{x:72,y:262,id:1},{x:278,y:294,id:2}]);
              await input("touchEnd",[]);
            }else if(mode==="keys")await key("=");
            else await page.mouse.wheel(0,-266);
            await wait(277);assert((await pose()).zoom>a.zoom+.06,mode+" zoom");
            await key("ArrowLeft");await wait(280);
            assert(Math.abs((await pose()).az-a.az)>.002);
            await shot("clean");
            await key("Escape");await wait(327);
            await click("[data-centre]");await wait(446);await count(0);
          }
        }
        if(mode==="narrow"||mode==="landscape"||mode==="blocked"){
          for(let j=0;j<sizes[i];j++){await tap(await point(j));await wait(81);await count(j+1)}
        }else if(mode==="keys"){
          for(let j=0;j<sizes[i];j++){await key(String(j+1));await count(j+1)}
        }else await drag(sizes[i]);
        await count(sizes[i]);
        await wait(i===3?1394:630);
        await shot("solved"+i);await layout("award"+i);
        const saved=await dialog.getAttribute("data-saved");
        assert.equal(saved,mode==="blocked"?"false":"true");
        const a=await state();
        assert(a.discoveries.includes(seals[i]));
        assert.equal(a.merit,initial.merit+5*(i+1));
        assert.equal(a.wishCount,initial.wishCount);
        if(i===1){
          await click("[data-song]");await wait(228);
          assert.equal(await pick("[data-song]").getAttribute("aria-pressed"),"true");
          await click("[data-song]");
          if(mode==="turn"){
            await page.setViewportSize({width,height});await wait(480);
            await shot("rotated");await layout("rotated");await count(sizes[i]);
          }
        }
        if(i<3)await key("Escape");
      }
      await click("[data-sheet]");
      await wait(317);await shot("book");await layout("paper",true);
      if(mode==="mouse"){
        for(const [target,w,h] of [["leaf",1696,3418],["all",3895,2136]]){
          const png=await download(target,target+".png");
          assert(png.length>120000&&png.readUInt32BE(16)===w&&png.readUInt32BE(20)===h);
        }
        await page.click(".sw-book summary");
        const csv=await download("save-chart","HYG.csv");
        assert(csv.equals(readFileSync("src/assets/sky/HYG.csv")));
      }
      await key("Escape");await click("[data-retry]");
      await wait(726);await count(0);
      await drag(3);await count(3);assert.equal((await state()).merit,initial.merit+20);
      await click("[data-exit]");await wait(528);await shot("out");
      const restored=await pose();
      assert(!restored.active&&restored.light===initial.timeOfDay&&restored.weather===initial.weather);
      if(["mouse","blocked","touch"].includes(mode)){
        await open(false);
        assert.equal((await state()).discoveries.filter(i=>seals.includes(i)).length,mode==="blocked"?0:4);
      }
      console.log(mode,"four seasons, 14 stars, replay, chart and clock checked");
    }catch(e){
      console.log(mode,"FAILED",e.name,e.message.slice(0,165),e.stack.split("\n").find(s=>s.includes("nightSky.mjs:"))?.split("/tests/").pop()?.slice(0,72));
      errors.push(mode);await shot("error");
    }finally{await page.close()}
  }
  console.log("Errors",errors);
  assert.equal(errors.length,0);
}finally{await browser.close()}
