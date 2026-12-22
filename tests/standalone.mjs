import assert from "node:assert/strict";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const file=resolve(process.argv[2]??"standalone/雍和拾音.html");
const url=pathToFileURL(file).href;
const browser = await chromium.launch({channel:"chrome",headless:true});
try {
  const page=await browser.newPage({offline:true,viewport:{width:1024,height:700},locale:"zh-CN"});
  page.setDefaultTimeout(10000);
  const errors=[],unwanted=[];
  page.on("pageerror",e=>errors.push(e.message.slice(0,160)));
  page.on("console",m=>{if(m.type()==="error")errors.push(m.text().slice(0,160))});
  page.on("request",r=>{ if(r.url()!==url && !r.url().startsWith("data:") && !r.url().startsWith("blob:")) unwanted.push(r.url().slice(0,100)) });
  async function offlineIllustration(selector){
    const size=await page.locator(selector).first().evaluate(async el=>{
      const value=getComputedStyle(el).backgroundImage.match(/url\(\s*["']?(data:image\/webp;base64,[^"')]+)["']?\)/i);
      if(!value)return 0;
      const art=new Image();
      art.src=value[1];
      await art.decode();
      return Math.min(art.naturalWidth,art.naturalHeight);
    });
    assert(size>=512,"Missing embedded illustration: "+selector);
  }
  try {
    await page.goto(url);
    await page.locator("#arrival").waitFor({state:"detached"});
    await page.locator("#echo-open").click();
    await offlineIllustration(".ej-illustration i");
    await page.locator('[data-do="travel"]').click();
    await page.locator(".ej-play-0").waitFor();
    for (const n of "213") await page.keyboard.press(n);
    await page.locator('[data-do="next"]').waitFor();
    await page.reload();
    await page.locator("#arrival").waitFor({state:"detached"});
    await page.locator("#echo-open").click();
    await page.locator('[data-do="travel"]').click();
    await page.locator(".ej-play-1").waitFor();
    console.log("PASS  File mode, offline start, wind puzzle and resume at bridge");
    await page.keyboard.press("Escape");
    await page.getByRole("button",{name:"去许愿池"}).click();
    await page.getByTestId("pond-wish-btn").click();
    await offlineIllustration('dialog[open][data-mode="wish"]');
    await page.getByRole("textbox",{name:/写下此刻心愿/}).fill("新茶初熟");
    await page.locator("dialog[open]").getByRole("button",{name:"放灯",exact:true}).click();
    await page.locator("dialog[open]").waitFor({state:"hidden"});
    await page.reload();
    await page.getByTestId("hud-journal-btn").click();
    await page.getByRole("button",{name:/心愿与锦鲤/}).click();
    await page.locator("dialog[open]").getByText("新茶初熟",{exact:false}).first().waitFor();
    console.log("PASS  Wish saved in the same local Chrome profile");
  } finally {
    assert.deepEqual(errors,[]);
    assert.deepEqual(unwanted,[]);
  }
} finally {await browser.close()}
