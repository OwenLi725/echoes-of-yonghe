// Continuous multi-zone run with real browser frame timing and DOM and JS heap snapshots.
// Fast transitions exercise allocations and shader changes more often than ordinary walks.
import {chromium} from "playwright";
import assert from "node:assert/strict";

const seconds = Number(process.argv[2] || 900);
const port=Number(process.argv[3] || 8820);
assert.ok(Number.isInteger(port)&&port>0&&port<=65535);
const scenes = ["south_ginkgo_avenue","southeast_pine_tea","southwest_willow_lotus","jade_river_bridge",
  "courtyard_cloister","east_tianji_garden","main_hall_sutra","northwest_stele_bamboo"];
const browser = await chromium.launch({channel:"chrome",headless:true,
  args:["--enable-precise-memory-info",...process.platform === "darwin" ? ["--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"] : []]});
const errors = [];
try {
  const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2,locale:"zh-CN"});
  page.on("pageerror", e=>errors.push(e.message.slice(0,150)));
  page.on("console",m=>{if(m.type()==="error")errors.push(m.text().slice(0,100))});
  page.on("crash",()=>errors.push("renderer crash"));
  await page.goto("http://127.0.0.1:"+port+"/?e2e=1");
  await page.waitForFunction(()=>window.__yongheSanctuary?.snapshot().entered);
  await page.keyboard.press("Control");
  await page.waitForTimeout(1000);
  console.log("start",new Date().toISOString(),seconds);
  await page.evaluate(()=>{
    let last=0, samples=[], losses=0, start=0;
    const canvas=document.querySelector("#ys-canvas");
    canvas.addEventListener("webglcontextlost",()=>losses++);
    const step=t=>{
      if(last) samples.push(t-last);
      else start=t;
      last=t;
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    const f=n=>Math.round(n*10)/10;
    window.sample=()=>{
      const sorted=samples.splice(0).sort((a,b)=>a-b);
      return {s:f((last-start)/1000),n:sorted.length,fps:f(1000*sorted.length/sorted.reduce((a,b)=>a+b,0)),
        p95:f(sorted[Math.floor(sorted.length*.95)]),max:f(sorted.at(-1)),over50:sorted.filter(v=>v>50).length,
        heapMB:f(performance.memory.usedJSHeapSize/1048576),dom:document.getElementsByTagName("*").length,
        width:canvas.width,losses};
    };
  });
  const start=Date.now(),records=[];
  let i=0,nextMinute=60;
  while(Date.now()-start < seconds*1000){
    const key=i%2?"a":"w";
    await page.evaluate(({i,zone})=>{
      const game=window.__yongheSanctuary;
      if(i%8===4) game.closePond();
      game.setCoPresenceMode(i%16<8?"sparse":"festive");
      game.teleportZone(zone);
      game.setOrbit(.22*Math.sin(i),.19,9.4);
      game.setAtmosphere(["noon","dusk","dawn","night"][Math.floor(i/2)%4],["sunny","breeze","mist","rain","snow"][i%5]);
      if(i%8===3){game.openPond();game.feedPondKoi();game.throwPondCoin()}
    },{i,zone:scenes[i%8]});
    await page.keyboard.down(key);
    await page.waitForTimeout(930);
    await page.keyboard.up(key);
    if(i%8!==3){
      await page.mouse.move(690,380);
      await page.mouse.down();
      await page.mouse.move(740+(i%5)*14,407,{steps:9});
      await page.mouse.up();
    }
    i++;
    await page.waitForTimeout(Math.min(3430,Math.max(0,seconds*1000-(Date.now()-start))));
    const time=(Date.now()-start)/1000;
    if(time>=nextMinute || time>=seconds){
      const r=await page.evaluate(()=>window.sample());
      console.log(JSON.stringify({...r,stops:i,errors:errors.length}));
      records.push(r);
      nextMinute+=60;
    }
  }
  const total=records.reduce((n,v)=>n+v.n,0);
  const last=records.at(-1);
  console.log("TOTAL",JSON.stringify({frames:total,fps:Math.round(total/last.s*10)/10,over50:records.reduce((n,v)=>n+v.over50,0),
    worst:Math.max(...records.map(v=>v.max)),maxP95:Math.max(...records.map(v=>v.p95)),errors:errors.slice(0,5)}));
  assert.equal(errors.length,0);
  assert.equal(last.losses,0);
  assert.ok(total/last.s>50 && records.every(v=>v.p95<34));
}finally{await browser.close()}
