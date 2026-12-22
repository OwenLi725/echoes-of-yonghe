// Exercise the same continuous A* walks used by the map, with no teleports
// between stops. Use a disposable browser and an isolated development origin.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const base=new URL(process.argv[2]||"http://127.0.0.1:8820/");
assert.equal(base.hostname,"127.0.0.1");
base.search="?hall=walk&e2e=1";
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message.slice(0,160)));
  await page.goto(base.href);
  await page.waitForFunction(()=>window.__yongheSanctuary?.snapshot().entered);
  for(const [x,z,action] of [[-10.4,-32.8,"fortune"],[-8,-41.5],[8,-41.5],[3.4,-38.55,"lamp"],[0,-36]]){
    assert(await page.evaluate(([x,z])=>window.__yongheSanctuary.walkPathTo(x,z),[x,z]));
    await page.waitForFunction(([x,z])=>{
      const p=window.__yongheSanctuary.snapshot().playerWorldPos;
      return Math.hypot(x-p.x,z-p.z)<.28;
    },[x,z],{timeout:9600}).catch(async error=>{
      console.error("Goal",x,z,"stopped at",await page.evaluate(()=>window.__yongheSanctuary.snapshot().playerWorldPos));
      throw error;
    });
    console.log("Reached",x,z);
    if(action==="fortune"){
      await page.keyboard.press("e");
      const dialog=page.locator("dialog[open]");
      await dialog.waitFor();
      assert.match(await dialog.innerText(),/签/);
      await page.keyboard.press("Escape");
      await dialog.waitFor({state:"hidden"});
    }
    if(action==="lamp"){
      const count=()=>page.evaluate(()=>window.__yongheSanctuary.snapshot().litLampsCount);
      const previous=await count();
      await page.keyboard.press("e");
      assert.equal(await count(),previous+1);
    }
  }
  await page.keyboard.press("v");
  await page.locator(".bv-zoom").click();
  const before=await page.evaluate(()=>window.__yongheSanctuary.snapshot().playerWorldPos);
  await page.keyboard.down("w");
  await page.waitForTimeout(900);
  await page.keyboard.up("w");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(680);
  assert.deepEqual(await page.evaluate(()=>window.__yongheSanctuary.snapshot().playerWorldPos),before);
  assert.deepEqual(errors,[]);
  console.log("PASS  Continuous walks and E actions in both aisles, no displacement during inspection");
}finally{await browser.close();}
