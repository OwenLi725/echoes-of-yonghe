// Production UI checks. Run with the local game server open, or supply a file URL.
// Optional dist directories for releases 1 and 2, in order. Write a real
// wish in each build. Keep all player state in disposable browser contexts.
import assert from "node:assert/strict";
import {chromium} from "playwright";
import {resolve,join} from "node:path";
import {createHash} from "node:crypto";

const root=new URL(process.argv[2]||"http://127.0.0.1:8820/");
const file=root.protocol==="file:";
assert(file||root.hostname==="127.0.0.1","Use a loopback copy or the offline HTML");
const chrome=await chromium.launch({headless:true,channel:"chrome",args:
  process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const faults=[];
const written="愿此行安好，来年再见那株银杏。";
const address=entry=>{const u=new URL(root);u.search=entry?"?hall="+entry:"";return u.href;};
async function prepare(width,height,mobile=false){
  const context=await chrome.newContext({viewport:{width,height},hasTouch:mobile,isMobile:mobile,
    locale:"zh-CN",deviceScaleFactor:mobile?2:1,reducedMotion:mobile?"reduce":"no-preference",
    offline:file,serviceWorkers:"block"});
  const page=await context.newPage();
  page.setDefaultTimeout(12500);
  page.on("pageerror",e=>faults.push(e.message.slice(0,180)));
  page.on("console",m=>{if(m.type()==="error")faults.push(m.text().slice(0,180));});
  page.on("request",req=>{
    const url=new URL(req.url());
    if(url.protocol.startsWith("http")&&(url.origin!==root.origin||req.method()!=="GET"||file))
      faults.push("Unexpected request "+url.protocol);
  });
  page.on("websocket",()=>faults.push("Unexpected socket"));
  return {context,page};
}
async function begin(page,view){
  await page.goto(address(view),{waitUntil:"domcontentloaded"});
  await page.locator("#arrival").waitFor({state:"detached"});
  assert.equal(await page.evaluate(()=>typeof window.__yongheSanctuary),"undefined","Player entry only");
  if(view&&view!=="walk")await page.locator("#bronze-view[open]").waitFor();
  else await page.getByTestId("hud-journal-btn").waitFor();
}
async function upgrade(page,previous,version){
  const route=root.origin+"/**";
  await page.route(route,async r=>{
    const u=new URL(r.request().url());
    const rel=u.pathname==="/"? "index.html" : u.pathname.slice(1);
    assert.match(rel,/^(index\.html|assets\/[A-Za-z0-9_.-]+|arrival\.jpg)$/);
    await r.fulfill({path:join(resolve(previous),rel)});
  });
  await begin(page);
  assert.equal(await page.locator("#bronze-view").count(),Number(version===2),"Wrong upgrade fixture");
  assert.equal(await page.locator("#ys-view").count(),0,"Expected a shipped build before first-person walking");
  await page.getByRole("button",{name:"去许愿池",exact:true}).click();
  await page.getByTestId("pond-wish-btn").click();
  const form=page.locator("dialog[open]");
  await form.getByRole("textbox",{name:/写下此刻心愿/}).fill(written);
  await form.getByRole("button",{name:"放灯",exact:true}).click();
  await page.getByText(/莲灯入水/).waitFor();
  if(version===2){
    await begin(page,"face");
    await page.locator(".bv-oil").click();
    await page.locator('.bo-ready [data-lamp="1"]').click();
    await page.locator('.bo-row[aria-busy="false"]').waitFor({state:"attached"});
    assert.equal(await count(page),3);
  }
  await page.unroute(route);
  await begin(page,"walk");
  await page.getByTestId("hud-journal-btn").click();
  await form.getByRole("button",{name:/心愿与锦鲤/}).click();
  await form.getByText(written,{exact:false}).first().waitFor();
  await page.keyboard.press("Escape");
  if(version===2){
    await begin(page,"face");
    await page.locator(".bv-oil").click();
    await page.locator(".bo-ready").waitFor({state:"attached"});
    assert.equal(await count(page),3);
    assert(await page.locator('[data-lamp="1"]').isDisabled());
  }
  console.log("PASS  Same-origin v"+version+" retained "+(version===2?"wish and lamps":"wish")+" in current player UI");
}
async function bounds(p,selector){
  const bad=await p.locator(selector).evaluateAll(nodes=>nodes.filter(n=>{
    const b=n.getBoundingClientRect();
    return b.width>0&&(b.left<-.5||b.right>innerWidth+.5||b.top<-.5||b.bottom>innerHeight+.5);
  }).map(n=>n.className+" "+n.innerText));
  assert.deepEqual(bad,[], "Off-screen control");
}
const active=async p=>Number(await p.locator('.bv-seat[aria-pressed="true"]').getAttribute("data-seat"));
const count=async p=>p.locator('.bo-light[aria-disabled="true"]').count();
const visible=async p=>p.locator("#bronze-view[open]").count();
const wait=async(p,ms=790)=>p.waitForTimeout(ms);
async function quiet(p,touch=false){
  const bar=p.getByRole("slider",{name:"静观进度"});
  const route=p.locator("#bronze-view");
  const caption=p.locator(".qv-caption");
  const toggle=p.locator(".qv-toggle");
  if(touch)await p.locator(".bv-tour").tap();
  else await p.keyboard.press("z");
  await bar.waitFor();
  if(touch)await toggle.tap();
  else await p.keyboard.press("Space");
  assert.equal(await toggle.getAttribute("aria-label"),"继续");
  await bounds(p,".qv-line button,.qv-line input,.bv-actions button");
  await bar.fill("9.2");
  await wait(p,260);
  assert.match(await caption.innerText(),/过去.*燃灯佛/);
  assert.equal(await bar.inputValue(),"9.2");
  await bar.fill("29.5");
  assert.match(await caption.innerText(),/现在.*释迦牟尼佛/);
  if(!touch){
    await wait(p);
    await p.keyboard.press("p");
    const card=p.locator(".ys-postcard[open]");
    await card.waitFor();
    assert.match(await card.locator("a").getAttribute("download"),/释迦牟尼佛/);
    await p.keyboard.press("Escape");
    await card.waitFor({state:"detached"});
    assert.equal(await bar.inputValue(),"29.5");
  }
  await bar.fill("39.5");
  assert.match(await caption.innerText(),/未来.*弥勒佛/);
  if(touch)await p.locator(".qv-end").tap();
  else{
    await p.keyboard.press("Escape");
    assert.equal(await visible(p),1);
    await p.keyboard.press("z");
    await bar.fill("47.5");
    await toggle.click();
    await bar.waitFor({state:"hidden",timeout:2500});
  }
  assert.equal(await route.getAttribute("data-tour"),"false");
  assert.equal(await visible(p),1);
  console.log("PASS  Quiet visit, "+(touch?"touch":"keyboard, postcard, replay and natural stop")+", three chapters, pause, seek and return");
}

async function noStorage(){
  const {context,page:p}=await prepare(1170,740);
  try{
    await context.addInitScript(()=>Object.defineProperty(window,"indexedDB",{value:undefined}));
    await begin(p);
    assert.equal(await p.locator(".ys-shell").getAttribute("data-hall"),"false");
    await p.locator("#inspect-bronzes").click();
    await p.locator("#bronze-view[open]").waitFor();
    assert.equal(await p.locator(".ys-shell").getAttribute("data-hall"),"true");
    await p.locator(".bv-oil").click();
    await p.locator(".bo-ready").waitFor({state:"attached"});
    await p.keyboard.press("ArrowRight");
    await p.keyboard.press("Space");
    assert.equal(await count(p),3);
    assert(await p.locator('[data-lamp="2"]').isDisabled(),"Space should activate the focused lamp");
    await p.locator(".bo-tray p").filter({hasText:"尚未保存"}).waitFor();
    await p.keyboard.press("Escape");
    await p.reload();
    await p.waitForSelector("#inspect-bronzes");
    await p.keyboard.press("v");
    await p.locator(".bv-oil").click();
    assert.equal(await count(p),2);
    console.log("PASS  No IndexedDB, unsaved status, keyboard-selected flame and refresh without false persistence");
  }finally{await context.close();}
}
async function desktop(){
  const {page:p,context}=await prepare(1440,900);
  try{
    await begin(p,"face");
    assert.equal(await active(p),2);
    const panel=p.locator("#bronze-view");
    assert.equal(await panel.getAttribute("data-zoomed"),"true");
    await bounds(p,"#bronze-view button");
    await quiet(p);
    const photos=new Set();
    for(const seat of [2,1,3]){
      await p.locator('[data-seat="'+seat+'"]').click();
      for(const part of [0,1,2]){
        await p.locator('[data-part="'+part+'"]').click();
        await wait(p,610);
        assert.equal(await active(p),seat);
        const clip={x:560,y:300,width:320,height:300};
        const frame=await p.screenshot({clip});
        assert(frame.length>14000,"No detailed scene");
        photos.add(createHash("sha256").update(frame).digest("hex"));
      }
    }
    assert.equal(photos.size,9);
    await p.keyboard.press("1");
    await p.mouse.move(720,434);
    await p.mouse.down();
    await p.mouse.move(1200,420,{steps:19});
    await p.mouse.up();
    await wait(p);
    await p.keyboard.press("p");
    const card=p.locator(".ys-postcard[open]");
    await card.waitFor();
    const link=card.locator("a");
    assert.match(await link.getAttribute("download"),/弥勒佛/);
    assert((await link.evaluate(a=>a.href.length))>65000);
    const save=p.waitForEvent("download");
    await link.click();
    const item=await save;
    assert.equal(await item.failure(),null);
    await p.keyboard.press("Escape");
    await card.waitFor({state:"detached"});
    assert.equal(await visible(p),1);
    await p.keyboard.press("v");
    assert.equal(await visible(p),0);
    await wait(p);
    await p.keyboard.press("v");
    assert.equal(await active(p),0);
    await wait(p);
    await p.mouse.click(721,334);
    assert.equal(await active(p),2);
    await p.keyboard.press("ArrowRight");
    assert.equal(await active(p),3);
    await p.keyboard.press("ArrowLeft");
    assert.equal(await active(p),2);
    await p.mouse.wheel(0,-450);
    await wait(p,135);
    assert.equal(await panel.getAttribute("data-zoomed"),"true");
    await p.keyboard.press("Escape");
    assert.equal(await visible(p),0);
    await wait(p);
    console.log("PASS  Nine close-up views, orbit, wheel, postcard download and keyboard return");
    await p.mouse.click(720,335);
    await panel.waitFor();
    assert.equal(await active(p),2,"Clicking the central bronze from the standing position");
    await p.locator(".bv-oil").click();
    await p.locator('.bo-ready [data-lamp="1"]').waitFor();
    await wait(p);
    assert.equal(await count(p),2);
    await p.locator('[data-lamp="1"]').click();
    assert.equal(await count(p),3);
    const spent=p.locator('[data-lamp="1"]');
    assert(await spent.isDisabled());
    const b=await spent.boundingBox();
    await p.mouse.click(b.x+b.width/2,b.y+b.height/2);
    assert.equal(await count(p),3,"Lighting twice must leave progress unchanged");
    await p.keyboard.press("3");
    assert.equal(await count(p),4);
    await p.keyboard.press("Escape");
    assert.equal(await visible(p),1);
    await p.keyboard.press("l");
    for(let i=5;i<=7;i++){
      await p.locator(".bo-next").click();
      assert.equal(await count(p),i);
    }
    assert(await p.locator(".bo-next").isHidden());
    await p.getByText(/七灯长明。/).waitFor();
    assert.equal(await p.locator(".bo-row").getAttribute("aria-busy"),"false");
    await p.reload();
    await p.locator(".bv-oil").click();
    assert.equal(await count(p),7);
    assert.match(await p.locator(".bo-tray p").innerText(),/七灯长明/);
    await p.locator(".bo-return").click();
    await p.locator(".bv-back").click();
    await p.locator("#inspect-bronzes").click();
    assert.equal(await visible(p),1);
    for(let i=0;i<8;i++){
      if(i===3||i===6){
        await p.keyboard.press("v");
        await p.keyboard.press("v");
      }
      await p.keyboard.press("l");
      assert.equal(await panel.getAttribute("data-offering"),"true");
      await p.keyboard.press("Escape");
      assert.equal(await panel.getAttribute("data-offering"),"false");
      assert.equal(await visible(p),1,"Escape should back out exactly one level, cycle "+i);
    }
    assert(!(await p.locator("body").innerText()).includes(written));
    console.log("PASS  Direct pick, individual lamps, duplicate input, 7/7 across reload and HUD reopen");
  }finally{await context.close();}
}
async function portrait(){
  const {page:p,context}=await prepare(390,844,true);
  try{
    await begin(p,"three");
    assert.equal(await p.locator("html").getAttribute("data-reduce-motion"),"true");
    assert.equal(await active(p),2);
    await quiet(p,true);
    await p.locator(".bv-zoom").tap();
    await p.locator('[data-part="1"]').tap();
    await p.locator('[data-seat="1"]').tap();
    await p.keyboard.press("ArrowLeft");
    assert.equal(await active(p),3);
    await p.locator(".bv-oil").tap();
    await p.locator('.bo-ready [data-lamp="1"]').waitFor();
    await p.locator('[data-lamp="1"]').tap();
    assert.equal(await count(p),3);
    await bounds(p,".bo-actions button,.bv-actions button");
    await p.locator(".bo-return").tap();
    const client=await context.newCDPSession(p);
    const pinch=(type,touches)=>client.send("Input.dispatchTouchEvent",{type,
      touchPoints:touches.map((x,i)=>({x,y:354,id:i+1}))});
    await pinch("touchStart",[49,341]);
    for(let i=1;i<9;i++)await pinch("touchMove",[49+i*15,341-i*15]);
    await pinch("touchEnd",[]);
    await wait(p,180);
    assert.equal(await p.locator("#bronze-view").getAttribute("data-zoomed"),"false","Pinch out of the face");
    for(const [width,height] of [[320,568],[375,667],[568,320],[844,390],[820,1180],[390,844]]){
      await p.setViewportSize({width,height});
      await wait(p,250);
      await bounds(p,"#bronze-view button");
      assert(await p.evaluate(()=>{
        const l=document.querySelector(".bv-heading").getBoundingClientRect();
        const r=document.querySelector(".bv-actions").getBoundingClientRect();
        return r.x-l.right>3;
      }),"Header must clear the camera controls at "+width+"x"+height);
      await p.locator(".bv-zoom").tap();
      await bounds(p,"#bronze-view button");
      await p.locator(".bv-zoom").tap();
    }
    await p.locator(".bv-back").tap();
    await p.locator("#inspect-bronzes").tap();
    await p.locator(".bv-oil").tap();
    await p.locator(".bo-next").tap();
    assert.equal(await count(p),4);
    await p.locator('.bo-row[aria-busy="false"]').waitFor({state:"attached"});
    await p.locator(".bv-back").tap();
    await p.reload();
    await p.locator(".bv-oil").tap();
    assert.equal(await count(p),4);
    console.log("PASS  Touch, pinch, reduced motion, portrait/landscape, separate player, four lamps restored");
  }finally{await context.close();}
}
try{
  if(!file)for(const [i,previous] of process.argv.slice(3).entries()){
    assert(i<2,"Specify the original two distribution folders in order");
    const {page,context}=await prepare(1440,900);
    try{await upgrade(page,previous,i+1)}finally{await context.close()}
  }
  await desktop();
  await portrait();
  await noStorage();
  assert.deepEqual(faults,[]);
  console.log("PASS  Zero script/console faults and zero uploads, external requests or sockets");
}finally{await chrome.close();}
