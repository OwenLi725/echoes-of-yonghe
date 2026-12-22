// Exercise both lenses through real input. A walk can cross the pond,
// a modal and the map without losing its direction or zoom preference.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync,writeFileSync} from "node:fs";
const target=new URL(process.argv[2]??"http://127.0.0.1:5190/");
assert(target.hostname==="127.0.0.1"||target.protocol==="file:");
target.search="?e2e=1";
const out=process.argv[3]??".work/atelier/eyeWalk";
const widths=(process.argv[4]||"1280,391,844").split(",").map(Number);
const mode=process.argv[5]??"all";
const browser=await chromium.launch({channel:"chrome",args:process.platform==="darwin"?
  ["--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"]:[]});
mkdirSync(out,{recursive:true});
const errors=[];
try{
 for(const w of widths){
  const touch=w<950,h=w<600?844:touch?390:Math.round(w*.621);
  const p=await browser.newPage({viewport:{width:w,height:h},isMobile:touch,hasTouch:touch,
    offline:target.protocol==="file:",locale:"zh-CN"});
  const pause=ms=>p.waitForTimeout(ms),key=k=>p.keyboard.press(k);
  const snap=name=>p.screenshot({path:out+"/"+w+"-"+name+".jpg",quality:95});
  const view=()=>p.evaluate(()=>window.__yongheSanctuary.cameraFrame());
  const press=async name=>touch?p.getByTestId(name).tap():p.getByTestId(name).click();
  const active=async first=>{
    await p.waitForFunction(first=>{
      const e=window.__yongheSanctuary.cameraFrame();
      return e.viewWeight===Number(first)&&e.firstPerson===first&&e.present!==first&&
        (first||e.opacity>=.999)&&document.querySelector("#ys-view").getAttribute("aria-pressed")===String(first);
    },first,{timeout:2700});
    const v=await view();
    if(first){
      assert(Math.hypot(v.x-v.px,v.z-v.pz)<.012,w+" eye strays from position");
      assert(Math.abs((v.y-v.py)-1.583)<.05,w+" eye strays from paving");
    }
  };
  const place=async(x,z,yaw=0)=>{
    await p.evaluate(([x,z,yaw])=>{
      const g=window.__yongheSanctuary;
      g.teleportTo(x,z);g.setOrbit(yaw,.155,9.4);
    },[x,z,yaw]);await pause(430);
  };
  p.on("pageerror",e=>errors.push([w,e.name]));
  p.on("crash",()=>errors.push([w,"crash"]));
  p.on("console",msg=>{if(msg.type()==="error"&&msg.text().includes("THREE"))errors.push([w,"shader"])});
  await p.goto(target.href);
  await p.waitForFunction(()=>window.__yongheSanctuary);
  await p.locator("#arrival").waitFor({state:"detached",timeout:28000});
  await pause(265);
  await active(false);
  const toggle=async()=>touch?press("dock-view-btn"):key("f");
  await toggle();await active(true);await snap("entry");
  const original=await view();
  assert(original.fov>61&&original.fov<81);
  const io=await p.context().newCDPSession(p);
  if(touch){
    const ctl=(type,spread=0)=>io.send("Input.dispatchTouchEvent",{type,
      touchPoints:type==="touchEnd"||type==="touchCancel"?[]:[-1,1].map((s,i)=>({id:i+1,x:w*.5+s*spread,y:h*.45}))});
    await ctl("touchStart",49);await ctl("touchMove",91);await ctl("touchEnd");
  }else{
    await p.mouse.move(w/2,h*.52);await p.mouse.wheel(0,-294);
  }
  await pause(498);
  assert((await view()).fov<original.fov-8,w+" zoom");
  await snap("zoom");
  await key("Home");await pause(437);
  assert(Math.abs((await view()).fov-original.fov)<.31,w+" zoom reset");
  await p.mouse.move(w/2,h*.56);await p.mouse.down();
  await p.mouse.move(w*.58,h*.31,{steps:7});await p.mouse.up();await pause(271);
  assert((await view()).aimY>original.aimY+.218,w+" drag");
  await p.keyboard.down("PageDown");await pause(428);await p.keyboard.up("PageDown");
  await pause(196);
  assert((await view()).aimY<original.aimY+.7,w+" keyboard tilt");
  await key("Home");await pause(516);
  await place(0,46.5);
  const x0=(await view()).x;
  await p.keyboard.down("ArrowRight");await pause(268);await p.keyboard.up("ArrowRight");
  await p.keyboard.down("w");await pause(524);await p.keyboard.up("w");await pause(335);
  assert((await view()).x>x0+.25,w+" walk after turn");
  await place(0,-36);
  await press("dock-greet-btn");await pause(623);
  assert((await view()).palms,"missing greeting");
  await snap("palms");await pause(1150);
  assert(!(await view()).palms,"greeting did not end");
  const high=await view();
  await press("dock-bow-btn");await pause(719);
  const bow=await view();
  assert(bow.palms&&bow.aimY<high.aimY-.095&&bow.y<high.y-.065,w+" bow");
  await snap("bow");
  await pause(966);await active(true);
  await press("hud-map-btn");
  await p.locator("dialog[open]").first().waitFor({timeout:3100});
  await key("f");assert((await view()).firstPerson,"stole input from map");
  await key("Escape");await pause(342);await active(true);
  await p.evaluate(()=>window.__yongheSanctuary.openPond());
  await p.getByTestId("pond-back-btn").waitFor();await pause(185);
  await key("f");assert((await view()).firstPerson,"lost lens in pond");
  await press("pond-back-btn");await pause(589);await active(true);
  await snap("bank");
  await place(0,-152.79);
  assert((await view()).aimY>.569,w+" missed standing image");
  await snap("tower");
  await key("Escape");await active(false);
  await snap("third");
  await place(0,47.5);
  await p.mouse.move(w*.47,h*.49);await p.mouse.down({button:"right"});
  await p.mouse.move(w*.57,h*.51,{steps:5});await p.mouse.up({button:"right"});
  await pause(227);
  assert(await p.getByTestId("recenter-btn").isVisible(),w+" detached");
  await toggle();await active(true);
  assert(await p.getByTestId("recenter-btn").isHidden(),w+" detached after switch");
  await toggle();await active(false);
  const previous=await view();
  await key("f");await pause(89);await key("f");await active(false);
  assert(Math.abs(previous.fov-(await view()).fov)<.19,w+" return");
  if(mode==="all"){
    await press("hud-settings-btn");
    const less=p.locator("#ys-set-reduce-motion");
    await less.check();await pause(185);
    await key("Escape");await pause(244);
    assert(await p.evaluate(()=>document.documentElement.dataset.reduceMotion==="true"),"preference");
    await toggle();await active(true);
    await place(0,-36);
    const before=await view();
    await press("dock-bow-btn");await pause(737);
    const held=await view();
    assert(held.palms&&Math.abs(held.y-before.y)<.013&&Math.abs(held.aimY-before.aimY)<.013,"moved in reduced motion");
    await snap("quiet");await pause(890);
    await toggle();await active(false);
  }
  await io.detach();
  console.log(w,"view, zoom, gestures, walking, modal, pond and return passed",mode);
  await p.close();
 }
 writeFileSync(out+"/results.json",JSON.stringify({mode,widths,errors},null,2));
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
