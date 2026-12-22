// Run before a long walking suite. Check the unmodified public entry
// and the actual pixels in the main canvas. Do not enable test access,
// re-link shaders, read their source or block waiting on the driver.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const url = new URL(process.argv[2] || "http://127.0.0.1:8820/");
assert.ok(url.protocol === "file:" || url.hostname === "127.0.0.1");
assert.equal(url.search, "");
const mode=process.argv[4]??"normal";
assert.ok(["normal","delayed","serial"].includes(mode));
const out = process.argv[3] || ".work/atelier/opening";
mkdirSync(out, {recursive:true});
const browser = await chromium.launch({channel:"chrome", headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
try {
  const errors = [];
  const p = await browser.newPage({viewport:{width:1280,height:800},
    locale:"zh-CN", offline:url.protocol==="file:"});
  p.on("pageerror", e=>errors.push(e.name+" "+e.message.slice(0,125)));
  p.on("console", m=>{if(m.type()==="error") errors.push(m.text().slice(0,162))});
  await p.addInitScript(mode=>{
    const stats = window.launchShaders = {checked:0, hints:0, unavailable:0, errors:[]};
    const visited = new WeakSet();
    const api = WebGL2RenderingContext.prototype;
    const check = api.getProgramParameter;
    // Preserve the driver's real linker, link results and shader programs.
    // In the delayed case only the advisory "ready" bit stays false.
    if(mode==="serial"){
      const query=api.getExtension;
      api.getExtension=function(key){
        if(key==="KHR_parallel_shader_compile"){stats.unavailable++;return null}
        return query.call(this,key);
      };
    }
    api.getProgramParameter = function(program, query) {
      const value = check.call(this,program,query);
      if(query===0x91b1){
        stats.hints++;
        if(mode==="delayed")return false;
      }
      if (query===this.LINK_STATUS && !visited.has(program)) {
        visited.add(program);
        stats.checked++;
        if (!value) {
          const log = this.getProgramInfoLog(program);
          const stages = (this.getAttachedShaders(program) || []).map(s=>
            this.getShaderInfoLog(s)?.slice(0,310)).filter(Boolean);
          stats.errors.push({link:log?.slice(0,210),stages});
        }
      }
      return value;
    };
  },mode);
  await p.goto(url.href);
  await p.waitForFunction(()=>!document.querySelector("#arrival") || document.querySelector(".ys-fallback"));
  const status = await p.evaluate(()=>({...window.launchShaders,
    retry:!!document.querySelector(".ys-fallback"), testMode:!!window.__yongheSanctuary}));
  if(mode==="delayed")assert(status.hints>0,"This qualification needs a driver with parallel linking");
  if(mode==="serial"){assert(status.unavailable>0);assert.equal(status.hints,0)}
  assert.deepEqual(status.errors,[],"The public entrance must link the whole scene");
  assert.ok(status.checked>0,"No scene program was checked");
  assert.ok(!status.retry && !status.testMode, JSON.stringify({status,errors}));
  const canvas = p.locator("#ys-canvas");
  await canvas.waitFor({state:"visible"});
  const frames = await canvas.evaluate(async c=>{
    // Sample actual completed pictures, not the page beneath a clear canvas.
    const stream = c.captureStream();
    const track = stream.getVideoTracks()[0];
    const reader = new MediaStreamTrackProcessor({track}).readable.getReader();
    const ctx = new OffscreenCanvas(48,32).getContext("2d",{willReadFrequently:true});
    const sample=[];
    let timeout;
    try {
      const miss = new Promise((_,reject)=>{
        timeout=setTimeout(()=>reject(new Error("No live courtyard frames")),5200);
      });
      for(let i=0;i<4;i++) {
        const {value} = await Promise.race([reader.read(),miss]);
        try{
          ctx.drawImage(value,0,0,48,32);
          const pixels=ctx.getImageData(0,0,48,32).data;
          let dark=0,lit=0;
          const colors=new Set();
          for(let j=0;j<pixels.length;j+=4) {
            const r=pixels[j],g=pixels[j+1],b=pixels[j+2];
            colors.add((r>>4)*256+(g>>4)*16+(b>>4));
            if(r+g+b<188)dark++;
            if(r+g+b>312)lit++;
          }
          sample.push({dark,lit,colors:colors.size,time:value.timestamp});
        } finally {value.close()}
      }
    } finally {
      clearTimeout(timeout);
      track.stop();
      await reader.cancel();
    }
    return sample;
  });
  await canvas.screenshot({path:out+"/entrance.jpg",type:"jpeg",quality:93});
  assert.ok(frames.every(f=>f.dark>12 && f.lit>10 && f.colors>78),JSON.stringify(frames));
  assert.ok(frames.at(-1).time>frames[0].time);
  await p.keyboard.press("f");
  await p.locator('#ys-view[aria-pressed="true"]').waitFor({timeout:4500});
  await p.keyboard.press("Escape");
  await p.locator('#ys-view[aria-pressed="false"]').waitFor({timeout:4500});
  assert.deepEqual(errors,[]);
  console.log("PASS public entrance",mode,"hints",status.hints,"programs",status.checked,"live colors",frames.map(f=>f.colors),"camera and return");
} finally {await browser.close()}
