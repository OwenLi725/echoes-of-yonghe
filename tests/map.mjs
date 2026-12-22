// Exercise the illustrated map from the player entry. No development bridge.
import { strict as assert } from "node:assert";
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const root = new URL(process.argv[2] || "http://127.0.0.1:8820/");
assert.ok(root.protocol === "file:" || root.hostname === "127.0.0.1");
root.search = "";
const save = process.argv.includes("--photos");
const touch = process.argv.includes("--touch");
if (save) mkdirSync("screenshots", { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true,
  args: process.platform === "darwin" ? ["--use-angle=metal", "--ignore-gpu-blocklist"] : [] });
const faults = [];
try {
  const page = await browser.newPage({ locale: "zh-CN", isMobile:touch, hasTouch:touch, deviceScaleFactor:touch?2:1, offline: root.protocol === "file:", viewport: {width:1440,height:900} });
  page.setDefaultTimeout(15000);
  page.on("pageerror", e => faults.push(e.message.slice(0,100)));
  page.on("console", m => { if (m.type() === "error") faults.push(m.text().slice(0,100)); });
  await page.goto(root.href);
  await page.locator("#arrival").waitFor({ state: "detached" });
  const dialog = page.locator("dialog.ys-map-dialog[open]");
  const chart = page.getByTestId("scroll-map");
  async function open() {
    await page.getByTestId("hud-map-btn")[touch?"tap":"click"]();
    await chart.waitFor();
    await chart.locator("img").evaluate(img => img.decode());
    assert.equal(await chart.locator("img").evaluate(img => img.naturalWidth),1448);
  }
  await open();
  const sites = await chart.locator(".ya-node:not([data-light])").evaluateAll(nodes => nodes.map(el => ({
    id: el.dataset.zone, name: el.textContent.trim()
  })));
  assert.equal(sites.length, 11);
  assert.equal(new Set(sites.map(s => s.id)).size, 11);
  const show=async(north)=>{
    const tab=page.getByTestId(north?"map-north":"map-south");
    if(await tab.getAttribute("aria-pressed")!=="true")await tab[touch?"tap":"click"]();
    await chart.locator("img").evaluate(img=>img.decode());
    assert.equal(await chart.locator(".ya-node:visible").count(),north?4:8);
  };
  for(const [width,height] of [[1440,900],[1280,720],[1024,768],[768,1024],[844,390],[667,375],[568,320],[390,844],[320,568]]) {
    await page.setViewportSize({width,height});
    await page.waitForTimeout(330);
    for(const north of [false,true]){
    await show(north);
    if (save) await page.screenshot({path:"screenshots/garden-"+(north?"north-":"")+width+".jpg",quality:92});
    const stats = await dialog.evaluate(el => {
      const content = el.querySelector(".ys-dialog-body");
      const image = el.querySelector(".ya-picture").getBoundingClientRect();
      const intersects=(a,b)=> a.left+1<b.right && a.right>b.left+1 && a.top+1<b.bottom && a.bottom>b.top+1;
      const rects = [...el.querySelectorAll(".ya-node:not([hidden])")].map(b => b.getBoundingClientRect());
      const labels = [...el.querySelectorAll(".ya-node:not([hidden]) span")].map(b => b.getBoundingClientRect());
      return {
        overflow:content.scrollWidth-content.clientWidth,
        belowFold: Math.round(el.querySelector(".ya-go").getBoundingClientRect().bottom-content.getBoundingClientRect().bottom),
        labelsOutside:labels.filter(r=>r.left<image.left||r.right>image.right||r.top<image.top||r.bottom>image.bottom).length,
        overlapping:rects.filter((r,i)=>rects.some((other,j)=>i<j&&intersects(r,other))).length,
        minTap:Math.floor(Math.min(...rects.map(b=>b.height))),
        aspect:image.width/image.height,
      };
    });
    console.log("Map",width,stats.overflow,stats.belowFold,stats.labelsOutside,stats.overlapping,stats.minTap);
    assert.equal(stats.overflow,0);
    assert.equal(stats.labelsOutside,0);
    assert.equal(stats.overlapping,0);
    assert(Math.abs(stats.aspect-4/3)<.005);
    assert(stats.minTap>=26);
    assert(stats.belowFold<=1, "The action buttons should fit beside or below the image");
    if(north){
      await page.getByTestId("map-node-light")[touch?"tap":"click"]();
      assert.equal(await dialog.locator(".ya-main h2").innerText(),"照佛楼");
      assert.equal(await chart.locator('[aria-pressed="true"]').count(),1);
      assert(await page.getByTestId("map-walk-light").isEnabled());
      assert(await page.getByTestId("map-go-light").isEnabled());
      const path=await dialog.locator(".ya-route path").first().getAttribute("d");
      assert(path.startsWith("M")&&!/Infinity|undefined|NaN/.test(path));
    }
    for (const {id, name} of north?sites.slice(8):sites.slice(0,8)) {
      await page.getByTestId("map-node-"+id)[touch?"tap":"click"]();
      assert.equal(await dialog.locator(".ya-main h2").innerText(),name);
      assert.equal(await chart.locator('[aria-pressed="true"]').count(),1);
      const path=await dialog.locator(".ya-route path").first().getAttribute("d");
      assert(path.startsWith("M")&&!/Infinity|undefined|NaN/.test(path));
      assert.equal(await page.getByTestId("map-walk-"+id).isEnabled(),id!=="south_ginkgo_avenue");
    }
    }
    await show(false);
    await page.getByTestId("map-node-main_hall_sutra").click();
  }
  console.log("PASS  Eleven zones and the side hall at nine widths, painted extent, action buttons, route and hit areas");
  await page.setViewportSize(touch?{width:390,height:844}:{width:1440,height:900});
  const zone=page.locator("#ys-zone-name");
  for(const {id,name} of [...sites.slice(1),sites[0]]) {
    await show(sites.slice(8).some(s=>s.id===id));
    await page.getByTestId("map-node-"+id).focus();
    await page.keyboard.press("Enter");
    await page.getByTestId("map-go-"+id)[touch?"tap":"click"]();
    await dialog.waitFor({state:"hidden"});
    await page.waitForFunction(name=>document.querySelector("#ys-zone-name")?.textContent===name,name);
    await open();
    assert.equal(await chart.locator('[aria-current="location"]').innerText(),name);
    assert.equal(await page.getByTestId("map-player-pin").getAttribute("aria-label"),"你在"+name);
  }
  console.log("PASS  Keyboard selection and direct travel to all eleven sites");
  await page.getByTestId("map-walk-main_hall_sutra")[touch?"tap":"click"]();
  for (const name of ["金水桥","钟鼓广庭","雍和正殿"]) {
    await page.waitForFunction(v=>document.querySelector("#ys-zone-name")?.textContent===v,name);
    console.log("Reached", await zone.innerText());
  }
  await page.waitForTimeout(1550);
  await page.keyboard.press("v");
  await page.locator("#bronze-view[open]").waitFor();
  await page.keyboard.press("Escape");
  await page.getByTestId("hud-journal-btn").click();
  await page.locator("dialog[open]:not(.ys-map-dialog)").waitFor();
  assert.deepEqual(faults,[]);
  console.log("PASS  Continuous walk from the avenue across the bridge to the altar, then inspect and reopen journal");
} finally {
  await browser.close();
}
