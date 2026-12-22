// Sample the presented canvas in the unmodified ordinary entrance.
// A live study shares this WebGL context with a full-size still courtyard.
import {chromium} from "playwright";
import assert from "node:assert/strict";
const url=new URL(process.argv[2]||"http://127.0.0.1:8820/");
assert(url.protocol==="file:"||url.hostname==="127.0.0.1");
assert.equal(url.search,"");
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
try{
  const errors=[];
  const p=await browser.newPage({viewport:{width:1220,height:740},locale:"zh-CN",offline:url.protocol==="file:"});
  p.on("pageerror",e=>errors.push(e.name));
  p.on("console",m=>{if(m.type()==="error")errors.push("Console error")});
  await p.goto(url.href);
  await p.locator("#arrival").waitFor({state:"detached"});
  const view=async(paper=false)=>{
    const samples=await p.locator("#ys-canvas").evaluate(async (canvas,book)=>{
      const track=canvas.captureStream().getVideoTracks()[0];
      const reader=new MediaStreamTrackProcessor({track}).readable.getReader();
      const ctx=new OffscreenCanvas(144,96).getContext("2d",{willReadFrequently:true});
      const sample=frame=>{
        ctx.drawImage(frame,0,0,144,96);
        const values=ctx.getImageData(0,0,144,96).data;
        let hash=0;
        const colors=new Set();
        for(let i=0;i<values.length;i+=4){
          const r=values[i],g=values[i+1],b=values[i+2];
          colors.add((r>>4)*256+(g>>4)*16+(b>>4));
          hash=(Math.imul(hash,31)+r+(g<<8)+(b<<16))|0;
        }
        return {hash,count:colors.size};
      };
      let timeout;
      const list=[];
      try{
        const fail=new Promise((_,reject)=>timeout=setTimeout(()=>reject(new Error("No pictures")),9900));
        for(let i=0;i<10;i++){
          const {value}=await Promise.race([reader.read(),fail]);
          try{
            const fish=document.querySelector("dialog[open] .wl-water canvas[data-lit]");
            list.push({scene:sample(value),study:book&&fish?sample(fish):null});
          }finally{value.close()}
        }
      }finally{clearTimeout(timeout);track.stop();await reader.cancel()}
      return list;
    },paper);
    const still=new Set(samples.map(f=>f.scene.hash));
    const moving=new Set(samples.map(f=>f.study?.hash));
    assert(samples.every(f=>f.scene.count>130));
    if(paper){
      assert.equal(still.size,1,"Preview leaked into the courtyard");
      assert(samples.every(f=>f.study?.count>25));
      assert(moving.size>=2,"The koi should continue swimming");
    }else assert(still.size>=2,"Walking view did not resume");
    console.log(paper?"reading":"walking",p.viewportSize(),samples.length,"frames",still.size,"views",paper?moving.size:0,"fish poses");
    return samples[0].scene.hash;
  };
  await view();
  await p.getByTestId("hud-journal-btn").click();
  await p.locator('[data-foil="wishes"]').click();
  await p.locator("dialog[open] .wl-water canvas[data-lit]").waitFor();
  await p.waitForTimeout(514);
  const first=await view(true);
  await p.setViewportSize({width:1138,height:824});
  await p.waitForTimeout(462);
  assert.notEqual(await view(true),first);
  await p.keyboard.press("Escape");
  await p.locator("dialog[open]").waitFor({state:"hidden"});
  await view();
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
