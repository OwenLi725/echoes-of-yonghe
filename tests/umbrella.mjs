// Pick a paper in the real settings sheet. Observe the posed hand,
// eave shelter and footprint scene across turns, changes and reloads.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
import {join} from "node:path";
const target=new URL(process.argv[2]||"http://127.0.0.1:5244/");
assert.equal(target.hostname,"127.0.0.1");
target.search="?e2e=1";
const dir=process.argv[3]||".work/atelier/umbrella";
const sizes=(process.argv[4]||"1230,391").split(",").map(Number);
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[];
try{
 for(const width of sizes){
  const touch=width<900;
  const height=width===320?568:touch?844:734;
  const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:touch,isMobile:touch,locale:"zh-CN"});
  p.on("pageerror",e=>errors.push(e.name));
  p.on("console",m=>{if(m.type()==="error"&&/GL|THREE|shader/i.test(m.text()))errors.push(m.text().split("?")[0].slice(0,262))});
  await p.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch(),source=await response.text();
    const text=source.replace(/window\.__yongheSanctuary=\{residentFrames:\(\)=>(\w+)\.residentFrames\(/,
      "window.__yongheSanctuary={stage:$1,residentFrames:()=>$1.residentFrames(");
    assert.notEqual(text,source);
    await route.fulfill({response,body:text});
  });
  const shot=async name=>p.screenshot({path:join(dir,width+"-"+name+".jpg"),quality:95});
  const wait=ms=>p.waitForTimeout(ms);
  await p.goto(target.href);
  await p.waitForFunction(()=>window.__yongheSanctuary?.stage);
  await p.locator("#arrival").waitFor({state:"detached"});
  const press=locator=>touch?locator.tap():locator.click();
  const settings=()=>press(p.getByTestId("hud-settings-btn"));
  const close=async()=>{
    await p.keyboard.press("Escape");
    await p.locator("dialog[open]").waitFor({state:"hidden"});
  };
  const state=async (deployed,paper=null)=>p.waitForFunction(({deployed,paper})=>{
    const s=window.__yongheSanctuary.stage,rig=s.playerRig;
    const entry=s.arch.shelter.rolls.get(rig),item=entry.item;
    if(!entry||paper&&entry.ink!==paper)return false;
    const wet=rig.pattern.wet;
    if(!deployed)return !item?.mesh.visible&&!entry.roof.w&&rig.body.geometry===rig.pattern.shape;
    return item?.mesh.visible&&item.display>.999&&entry.roof.w>.9&&
      item.mesh.material.uniforms.plum.value===s.arch.shelter.stand.ink(entry.ink)&&
      rig.body.geometry===wet.near&&item.mesh.parent===rig.body.skeleton.bones[24];
  },{deployed,paper},{timeout:12000});
  const courtyard=async()=>{
    await p.evaluate(()=>{
      const g=window.__yongheSanctuary;
      g.teleportTo(0,47.49);g.setOrbit(2.479,.33,5.62);
    });
  };
  await courtyard();
  await state(false);
  await settings();
  await press(p.locator('[data-weather="rain"]'));
  const choices=p.locator("[data-paper]");
  assert.equal(await choices.count(),4);
  await shot("menu");
  for(const choice of ["vermilion","pine","none","honey"]){
    const button=p.locator('[data-paper="'+choice+'"]');
    const bounds=await button.boundingBox();
    assert(bounds&&bounds.x>0&&bounds.x+bounds.width<=width);
    await press(button);
    assert.equal(await button.getAttribute("aria-pressed"),"true");
    await close();
    await state(choice!=="none",choice==="none"?null:choice);
    await wait(312);
    await shot(choice);
    if(choice!=="honey")await settings();
  }
  console.log(width,"four real selections, pointer",touch?"touch":"mouse");
  await p.keyboard.press("u");await state(false);
  await p.keyboard.press("u");await state(true,"honey");
  await p.evaluate(()=>window.__yongheSanctuary.teleportTo(0,-36));
  await state(false);await shot("hall");
  await courtyard();await state(true,"honey");
  await p.keyboard.press("1");await state(false);
  await state(true,"honey");
  console.log(width,"key, hall, exit and bow");
  await p.reload();
  await p.waitForFunction(()=>window.__yongheSanctuary?.stage);
  await p.locator("#arrival").waitFor({state:"detached"});
  await courtyard();
  await state(true,"honey");
  await settings();
  assert.equal(await p.locator('[data-paper="honey"]').getAttribute("aria-pressed"),"true");
  await press(p.locator('[data-weather="sunny"]'));
  assert.equal(await choices.count(),0);
  await close();
  await state(false);
  await p.close();
  console.log(width,"reload and clearing weather");
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
