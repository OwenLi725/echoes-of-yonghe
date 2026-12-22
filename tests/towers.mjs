// Visit each live instrument using the same threshold, drag, key and
// touchscreen available to a player. Check the drum's projected hit area.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
const base=new URL(process.argv[2]||"http://127.0.0.1:5190/");
assert(base.hostname==="127.0.0.1"||base.protocol==="file:");
base.search="?e2e=1";
const out=process.argv[3]||".work/atelier/tower-review";
const widths=(process.argv[4]||"1260,391,844,320").split(",").map(Number);
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,args:process.platform==="darwin"?[
  "--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[];
try{
 for(const width of widths){
  const height=width===844?390:width===320?660:width===391?844:795;
  const touch=width<980;
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:width===391?2:1,
    isMobile:touch,hasTouch:touch,locale:"zh-CN",offline:base.protocol==="file:"});
  page.on("pageerror",e=>errors.push(e.name));
  page.on("crash",()=>errors.push("crash"));
  await page.goto(base.href);
  await page.waitForFunction(()=>window.__yongheSanctuary);
  await page.locator("#arrival").waitFor({state:"detached"});
  const dialog=page.locator("dialog.paired-tower[open]");
  const say=dialog.getByRole("status");
  const tap=touch?"tap":"click";
  const coords=async(x,y)=>touch?page.touchscreen.tap(x,y):page.mouse.click(x,y);
  const seen=async()=>page.evaluate(()=>{
    const a=window.__yongheSanctuary.snapshot();
    return [a.bellRings,a.drumBeats,a.playerWorldPos.x,a.playerWorldPos.z];
  });
  const wait=ms=>page.waitForTimeout(ms);
  const snap=async(name,ms=0)=>{
    if(ms)await wait(ms);
    const screen=await page.screenshot({path:out+"/"+width+"-"+name+".jpg",quality:91});
    const dev=await page.evaluate(async b64=>{
      const img=await createImageBitmap(new Blob([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],{type:"image/jpeg"}));
      const c=new OffscreenCanvas(30,20).getContext("2d",{willReadFrequently:true});
      c.drawImage(img,0,0,30,20);img.close();
      const data=c.getImageData(4,5,22,8).data;
      let first=0,second=0,n=0;
      for(let i=0;i<data.length;i+=4){
        const value=(data[i]+data[i+1]*2+data[i+2])*.25;
        first+=value;second+=value*value;n++;
      }
      return Math.sqrt(second/n-(first/n)**2);
    },screen.toString("base64"));
    assert(dev>3,width+" uniform frame "+name);
  };
  async function enter(name,sign){
    await page.evaluate(side=>{
      const g=window.__yongheSanctuary;
      g.teleportTo(11.82*side,1.2);g.setOrbit(-Math.PI/2*side,.072,10.44);
    },sign);
    await snap(name+"-door",653);
    const station=page.locator("#ys-station-cta");
    assert.match(await station.textContent(),sign>0?/钟楼/:/鼓楼/);
    await station[tap]();
    await dialog.waitFor();
    if(width===1260)for(let i=0;i<6;i++)await snap(name+"-rise-"+i,18);
    await snap(name,715);
    return await dialog.evaluate(d=>{
      const h=d.querySelector(".nv-head").getBoundingClientRect();
      const bar=d.querySelector(".nv-dock").getBoundingClientRect();
      for(const el of d.querySelectorAll("button, input")){
        const r=el.getBoundingClientRect();
        if(r.left<0||r.right>innerWidth+.5||r.top<0||r.bottom>innerHeight+.5)throw Error("controls outside: "+el.textContent);
      }
      return (h.bottom+bar.top)/2;
    });
  }
  const close=async()=>{
    await dialog.locator("[data-exit]")[tap]();
    await dialog.waitFor({state:"detached"});
    await wait(528);
    assert.equal(await page.locator("dialog[open]").count(),0);
  };
  const middle=await enter("bell",1);
  const [b0,d0,x,z]=await seen();
  const range=dialog.locator("#ys-bell-slider");
  await range.focus();await page.keyboard.press("End");await snap("pull",302);
  assert.equal(await range.inputValue(),"100");
  await dialog.locator("#ys-bell-strike-btn")[tap]();
  await snap("strike",132);await snap("wings",551);
  assert.equal((await seen())[0],b0+1);
  if(touch)await coords(width*.57,middle);
  else {
    await page.mouse.move(width*.56,middle);await page.mouse.down();
    await page.mouse.move(width*.77,middle,{steps:7});
    assert(Number(await range.inputValue())>67);
    await page.mouse.up();
  }
  await wait(538);
  await range.focus();
  await page.keyboard.down("Space");await wait(356);await page.keyboard.up("Space");
  await snap("bronze",543);
  assert.equal((await seen())[0],b0+3);
  await close();
  assert.deepEqual((await seen()).slice(2),[x,z]);
  const cy=await enter("drum",-1);
  await coords(17,cy);
  assert.equal((await seen())[1],d0);
  await coords(width/2,cy);
  assert.match(await say.innerText(),/鼓心 ·/);
  await snap("beat",43);
  await wait(365);
  const size=await dialog.evaluate(d=>{
    const y=d.querySelector(".nv-dock").getBoundingClientRect().top-d.querySelector(".nv-head").getBoundingClientRect().bottom-7;
    return Math.min(innerWidth,y*2.332/2.346);
  });
  await coords(width/2+size*.331,cy);
  assert.match(await say.innerText(),/鼓边 ·/);
  assert.equal((await seen())[1],d0+2);
  await dialog.locator("[data-follow]")[tap]();
  const beat=key=>dialog.locator(key==="2"?"#ys-drum-rim-btn":"#ys-drum-center-btn")[tap]();
  await beat("2");
  assert.match(await say.innerText(),/亮起/);
  for(const phrase of ["1221","21211","1121221"]){
    for(const k of phrase){
      if(touch)await beat(k);else await page.keyboard.press(k);
      await wait(112);
    }
    assert.match(await say.innerText(),/敲对|敲完/);
    await snap("phrase-"+phrase,90);
    await wait(1031);
  }
  assert.equal((await seen())[1],d0+19);
  await page.keyboard.press("Escape");await wait(617);
  assert.equal(await page.locator("dialog[open]").count(),0);
  await snap("return");
  await page.close();
  console.log(width,"three releases, nineteen hits, one miss, recovery, three phrases, return");
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
