// Bake the catalogue thumbnails directly from the interactive models.
// Run with the project's Vite development server running on 127.0.0.1.
import {chromium} from "playwright";
import {writeFileSync} from "node:fs";
import assert from "node:assert/strict";

const pageUrl=new URL("scripts/jewelSheet.html",process.argv[2]||"http://127.0.0.1:5190/");
assert(pageUrl.hostname==="127.0.0.1");
const browser=await chromium.launch({channel:"chrome",args:process.platform==="darwin"?["--use-angle=metal"]:[]});
try{
  const page=await browser.newPage();
  await page.goto(pageUrl.href);
  const data=await page.evaluate(()=>window.sheet);
  assert(data?.startsWith("data:image/webp;base64,")&&data.length>30000);
  const payload=Buffer.from(data.split(",")[1],"base64");
  writeFileSync("src/assets/palace/jewelStudy.webp",payload);
  console.log("30 cabinet views",payload.length);
}finally{await browser.close()}
