// Exercise the walk and the visible sculpture, including an orientation
// change, returning through the journal and an interrupted performance.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync,readFileSync} from "node:fs";
import {join} from "node:path";

const url=new URL(process.argv[2]||"http://127.0.0.1:5190/");
assert(["localhost","127.0.0.1"].includes(url.hostname)||url.protocol==="file:");
url.searchParams.set("e2e","1");
const dir=process.argv[3]||".work/atelier/hill";
const modes=(process.argv[4]||"walk,map,keys,tap,blocked,turn,small,show").split(",");
const browser=await chromium.launch({channel:"chrome",headless:true,args:process.platform==="darwin"?
  ["--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"]:[]});
mkdirSync(dir,{recursive:true});
const errors=[];
try{
  for(const mode of modes){
    const [w,h]=({walk:[1260,762],map:[1088,643],keys:[932,617],tap:[391,844],blocked:[320,568],
      turn:[844,391],small:[568,320],show:[1280,768],night:[414,896],all:[1382,815]})[mode];
    const touch=w<900,press=touch?"tap":"click";
    const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,
      deviceScaleFactor:w===391?2:1,locale:"zh-CN",offline:url.protocol==="file:"});
    const load=async()=>{
      await page.goto(url.href);
      await page.waitForFunction(()=>!!window.__yongheSanctuary);
      await page.locator("#arrival").waitFor({state:"detached"});
    };
    if(mode==="blocked")await page.addInitScript(()=>Object.defineProperty(window,"indexedDB",{value:undefined}));
    page.on("pageerror",e=>errors.push([mode,e.name,e.message.slice(0,97)]));
    page.on("console",m=>{
      if(m.type()==="error"&&!/ws:|Vite|WebSocket|token/i.test(m.text()))errors.push([mode,"console",m.text().slice(0,91)]);
    });
    page.setDefaultTimeout(20300);
    const get=s=>page.locator(s);
    const act=async s=>get(s)[press]({timeout:3510});
    const room=get("dialog.mh[open]");
    const control=async s=>act(".mh ["+s+"]");
    const read=k=>room.getAttribute("data-"+k);
    const wait=ms=>page.waitForTimeout(ms);
    const shot=async label=>page.screenshot({path:join(dir,mode+"-"+label+".jpg"),quality:93});
    const cam=()=>page.evaluate(()=>window.__yongheSanctuary.cameraFrame());
    const where=()=>page.evaluate(()=>window.__yongheSanctuary.hillFrames());
    const select=async i=>room.locator('[data-cast="'+i+'"]')[press]();
    const close=async()=>{
      await control("data-exit");await get(".mh").waitFor({state:"detached"});await wait(195);
      assert(await get(".ys-hud").isVisible());
    };
    const fits=async()=>{
      const data=await room.evaluate(r=>{
        const note=r.querySelector(".mh-note"),a=r.querySelector(".mh-space").getBoundingClientRect();
        const clipped=[...r.querySelectorAll("button")].filter(b=>{
          const q=b.getBoundingClientRect();if(!q.width)return false;
          return q.top<-.51||q.left<-.51||q.bottom>innerHeight+.51||q.right>innerWidth+.51||
            b.scrollWidth-b.clientWidth>1||b.scrollHeight-b.clientHeight>1;
        }).map(b=>b.textContent.trim());
        return [note.scrollWidth-note.clientWidth,note.scrollHeight-note.clientHeight,clipped,
          a.width>140&&a.height>141];
      });
      assert.deepEqual(data,[0,0,[],true],mode+" study fits, "+(await read("selected"))+" selected");
      assert(!(await get(".ys-hud").isVisible()));
    };
    const at=async i=>{
      const a=(await where())[i];
      assert(a.visible,"casting "+i+" projects to screen");
      if(touch)await page.touchscreen.tap(Math.round(a.x),Math.round(a.y));
      else await page.mouse.click(a.x,a.y);
    };
    const viaMap=async walk=>{
      await page.evaluate(()=>window.__yongheSanctuary.openMap());
      await act('[data-testid="map-north"]');await act('[data-testid="map-node-falun_hall"]');
      const line=()=>get(".ya-route path").first().getAttribute("d");
      const front=await line();
      await act('[data-testid="map-aisle"]');
      assert.notEqual(await line(),front);
      assert.equal(await get(".ya-main h2").innerText(),"五百罗汉山");
      await wait(120);await shot("route");
      const box=await get(".ya-go").evaluate(b=>b.getBoundingClientRect().bottom-b.closest(".ys-dialog-body").getBoundingClientRect().bottom);
      assert(box<=1,"maps within visible area, overflow "+box);
      await act('[data-testid="map-'+(walk?"walk":"go")+'-wood-hill"]');
    };
    const album=async()=>{
      await page.evaluate(()=>window.__yongheSanctuary.openJournalTab("discoveries"));
      await act(".yx-tools [data-info]");
      assert.match(await get(".yx-hill").innerText(),/5\s*\/\s*5/);
      await act(".yx-hill");await room.waitFor();
    };
    const inspect=async()=>{
      await room.waitFor();await wait(465);await fits();
      const live=await cam();
      assert(Math.abs(live.px)<1&&Math.abs(live.pz+120.888)<1.06);
      assert.equal(live.present,false);
      assert(live.z>-122.6&&live.z< -118.25);
      await shot("view");
    };
    const print=async (kind,width,height)=>{
      const [file]=await Promise.all([page.waitForEvent("download",{timeout:7391}),control("data-print")]);
      assert(file.suggestedFilename().startsWith("雍和拾音·"));
      const path=join(dir,mode+"-"+kind+".png");
      await file.saveAs(path);
      const bytes=readFileSync(path);
      assert.equal(bytes.readUInt32BE(16),width);assert.equal(bytes.readUInt32BE(20),height);
      assert(bytes.length>425000,"drawn card");
    };
    try{
      await load();
      if(mode==="walk"){
        await page.evaluate(()=>window.__yongheSanctuary.teleportZone("falun_hall"));
        await get("#ys-station-cta").filter({hasText:"走近"}).waitFor();
        await page.keyboard.press("e");
        await get('dialog.nv[data-mode="roof_bells"][open]').waitFor();
        await wait(813);await shot("front");await act(".nv [data-aisle]");
        let around=false;
        for(let i=0;i<110&&!(await room.count());i++){
          const f=await cam();assert(Number.isFinite(f.y)&&Number.isFinite(f.z));
          if(Math.abs(f.px)>6&&f.pz< -113&&!around){around=true;await shot("bend")}
          await wait(128);
        }
        assert(around,"walk around screen");
      }else if(mode==="keys"){
        await page.evaluate(()=>{const g=window.__yongheSanctuary;g.teleportTo(0,-124.58)});
        await wait(192);assert(!await get("#ys-station-cta").filter({hasText:"看山"}).isVisible());
        await page.evaluate(()=>{const g=window.__yongheSanctuary;g.teleportTo(0,-120.888);g.setOrbit(Math.PI,.155,9)});
        await wait(495);await at(2);
      }else{
        if(mode==="map"){
          await page.evaluate(()=>window.__yongheSanctuary.teleportZone("falun_hall"));
          await act("#ys-view");await wait(460);
        }
        if(mode==="night")await page.evaluate(()=>window.__yongheSanctuary.setAtmosphere("night","rain"));
        await viaMap(mode==="map");
      }
      await inspect();
      assert.equal(await read("seen"),"0");
      if(mode==="keys"){
        await get(".mh-space").focus();
        await page.keyboard.press("ArrowLeft");
        assert.equal(await read("guide"),"4");assert.equal(await read("seen"),"0");
        await page.keyboard.press("Enter");
        assert.equal(await read("selected"),"4");
        await page.keyboard.press("Escape");
        assert.equal(await read("selected"),"-1");
      }
      if(mode==="turn"||mode==="all"){
        for(const [width,height] of [[320,568],[375,667],[390,844],[430,932],[844,390],[568,320],
          [640,360],[720,540],[768,1024],[1024,768],[1120,622],[1280,720],[1450,911],[w,h]]){
          await page.setViewportSize({width,height});
          await wait(237);await fits();
          const a=await where();assert(a.every(p=>p.visible),"visible on "+width+"x"+height);
          await shot(width+"x"+height);
        }
      }
      if(mode==="blocked"||mode==="show"||mode==="tap"){
        await control("data-more");await wait(411);await fits();
        await control("data-whole");await wait(614);
        await control("data-next");assert.equal(await read("guide"),"0");
        await control("data-next");assert.equal(await read("seen"),"1");
        if(mode==="show")await print("single",1440,1252);
        await close();
        await page.evaluate(()=>window.__yongheSanctuary.flush());
        await load();await viaMap(false);await inspect();
        assert.equal(await read("seen"),mode==="blocked"?"0":"1");
      }
      let seen=Number(await read("seen"));
      for(const i of [0,1,2,3,4]){
        await wait(637);await at(i);seen|=1<<i;
        assert.equal(await read("selected"),String(i),mode+" actual projected target "+i);
        assert.equal(await read("seen"),String(seen));
        await wait(736);await fits();await shot("cast"+i);
        if(i===2){
          const a=(await where())[i];
          await page.mouse.move(a.x,a.y);
          await page.mouse.down();await page.mouse.move(a.x+79,a.y-29,{steps:10});await page.mouse.up();
          await wait(436);await shot("angle");
          assert.equal(await read("selected"),"2");
        }
        if(i!==4)await control("data-whole");
      }
      assert.equal(await read("seen"),"31");
      await select(0);await wait(286);assert.equal(await read("seen"),"31");
      if(mode==="show"||mode==="tap")await print("scroll",4024,1606);
      await control("data-tune");await wait(348);
      assert.equal(await read("playing"),"true");
      if(mode==="show"){
        const order=new Set();
        for(let i=0;i<69&&await read("playing")==="true";i++){
          order.add(await read("selected"));await wait(323);
        }
        assert.deepEqual([...order],["0","1","2","3","4","-1"]);assert.equal(await read("playing"),"false");
      }else if(mode!=="turn"){
        await control("data-tune");assert.equal(await read("playing"),"false");
      }
      await close();
      const after=await cam();
      assert(Math.abs(after.pz+120.888)<1);
      if(mode==="map")assert(after.firstPerson);
      await wait(437);await shot("return");
      if(mode==="walk"||mode==="blocked"||mode==="show"){
        await page.evaluate(()=>window.__yongheSanctuary.flush());
        if(mode!=="blocked")await load();
        await album();
        assert.equal(await read("seen"),"31");await fits();await close();
      }
      assert.deepEqual(errors,[]);
      console.log(mode,"green",w,h,"five centres, input, print and return checks as applicable");
    }catch(e){
      await shot("failure");
      console.log("failure",mode,JSON.stringify(errors),await page.evaluate(()=>document.querySelector("dialog[open]")?.className));
      throw e;
    }finally{await page.close()}
  }
}finally{await browser.close()}
