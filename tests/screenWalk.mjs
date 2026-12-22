// Sample the composited browser surface, including the first frame after
// changing layers. A healthy captureStream alone cannot detect a missing
// WebGL layer when Chrome presents the page. No test bridge or teleports.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync,writeFileSync} from "node:fs";

const base=new URL(process.argv[2]??"http://127.0.0.1:8820/");
assert(base.hostname==="127.0.0.1"||base.protocol==="file:");
assert.equal(base.searchParams.has("e2e"),false);
const out=process.argv[3]||".work/atelier/screen-walk";
mkdirSync(out,{recursive:true});
const views=[
  [1260,786,1],[391,844,2],[844,390,2],[1440,900,2],[1366,768,1],
];
const wanted=(process.argv[4]||"1260,391").split(",").map(Number);
const repeats=Number(process.argv[5]||1);
assert(Number.isInteger(repeats)&&repeats>0);
assert(wanted.every(w=>views.some(v=>v[0]===w)));
const browser=await chromium.launch({
  channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"]:[],
});
const failures=[];
try{
  for(const [width,height,dpr] of views){
    if(!wanted.includes(width))continue;
    const touch=width<1000;
    const page=await browser.newPage({
      viewport:{width,height},deviceScaleFactor:dpr,hasTouch:touch,isMobile:touch,
      locale:"zh-CN",offline:base.protocol==="file:",
    });
    page.on("crash",()=>failures.push("crash"));
    page.on("pageerror",e=>failures.push(e.name));
    const tap=touch?"tap":"click",wait=ms=>page.waitForTimeout(ms);
    await page.goto(base.href);
    await page.locator("#arrival").waitFor({state:"detached",timeout:30000});
    assert.equal(await page.evaluate(()=>"__yongheSanctuary" in window),false);
    let n=0,min=Infinity;
    const check=async label=>{
      const bytes=await page.screenshot({type:"jpeg",quality:81,scale:"css"});
      const {contrast,sample}=await page.evaluate(async b=>{
        const jpg=new Blob([Uint8Array.from(atob(b),c=>c.charCodeAt(0))],{type:"image/jpeg"});
        const img=await createImageBitmap(jpg);
        const ctx=new OffscreenCanvas(60,40).getContext("2d");
        ctx.drawImage(img,0,0,60,40);
        img.close();
        // Do not include the HUD, toast or joystick in the sample.
        const {data}=ctx.getImageData(8,13,44,14);
        let sum=0,sq=0,count=0;
        const sample=[];
        for(let i=0;i<data.length;i+=4){
          const l=(data[i]+data[i+1]*2+data[i+2])/4;
          sum+=l;sq+=l*l;count++;sample.push(Math.round(l));
        }
        return {contrast:Math.sqrt(Math.max(0,sq/count-(sum/count)**2)),sample};
      },bytes.toString("base64"));
      min=Math.min(min,contrast);
      if(contrast<=4){
        const id=width+"-"+n+"-"+label;
        failures.push(id);
        writeFileSync(out+"/blank-"+id+".jpg",bytes);
      }else if(!n||n%47===0){
        writeFileSync(out+"/"+width+"-"+n+".jpg",bytes);
      }
      n++;
      return sample;
    };
    const change=(a,b)=>a.reduce((sum,l,i)=>sum+Math.abs(l-b[i]),0)/a.length;
    const travel=async (label,key)=>{
      await page.keyboard.down(key);
      await wait(1053);
      const first=await check(label);
      let diff=0;
      for(let j=1;j<25;j++)diff=Math.max(diff,change(first,await check(label)));
      await page.keyboard.up(key);
      if(diff<6)failures.push(width+"-"+label+" frozen");
    };
    for(let r=0;r<repeats;r++){
      await check("arrival");
      await travel("out","w");
      await page.getByTestId("hud-journal-btn")[tap]();
      const journal=page.locator("dialog.handbook[open]");
      await journal.locator("[data-foil=avatar]")[tap]();
      await journal.locator("#ys-avatar-preview-canvas").waitFor({state:"visible"});
      await wait(485);
      await journal.locator("[data-stance=walking]")[tap]();
      await wait(412);
      await check("mirror");
      await journal.locator(".ys-dialog-close")[tap]();
      await journal.waitFor({state:"hidden"});
      await wait(103);
      await check("close");
      await travel("back","s");
      await wait(426);
      await check("still");
    }
    const sampled=n;
    // Deliberately remove just the primary visual layer, leaving the
    // simulation running. The retained view should be recent, not merely
    // colourful, and it should have no hit target above the actual game.
    const scene=page.locator("#ys-canvas");
    const copy=page.locator(".ys-walk-surface");
    assert.equal(await copy.getAttribute("aria-hidden"),"true");
    assert.equal(await copy.evaluate(el=>getComputedStyle(el).pointerEvents),"none");
    assert.equal(await page.evaluate(()=>document.querySelector("canvas")?.id),"ys-canvas");
    const live=await check("live");
    await scene.evaluate(el=>{el.style.visibility="hidden"});
    const held=await check("held");
    await scene.evaluate(el=>{el.style.removeProperty("visibility")});
    const restored=await check("restored");
    const drift=Math.min(change(live,held),change(restored,held));
    if(drift>6)failures.push(width+" stale copy "+drift.toFixed(1));
    console.log(width+" x "+height,sampled+" composited frames","lowest contrast",min.toFixed(1),
      "forced handoff difference",drift.toFixed(1),"cumulative failures",failures.length);
    await page.close();
  }
}finally{await browser.close()}
assert.deepEqual(failures,[]);
