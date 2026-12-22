// Sample the pixels Chrome presented while a live portrait is active.
// The landscape can refresh less frequently. It must never include a face
// from the other canvas, freeze indefinitely or survive a change of size.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
const url=new URL(process.argv[2]||"http://127.0.0.1:8820/");
assert(url.protocol==="file:"||url.hostname==="127.0.0.1");
url.search="?e2e=1";
const folder=process.argv[3]||".work/atelier/conversation";
mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
try{
  for(const w of (process.argv[4]||"1280,391").split(",").map(Number)){
    const touch=w<600;
    const errors=[];
    const p=await browser.newPage({viewport:{width:w,height:touch?844:800},locale:"zh-CN",
      hasTouch:touch,isMobile:touch,offline:url.protocol==="file:"});
    p.on("pageerror",e=>errors.push(e.name));
    p.on("console",m=>{if(m.type()==="error")errors.push("Console error")});
    await p.goto(url.href);
    await p.waitForFunction(()=>window.__yongheSanctuary);
    await p.locator("#arrival").waitFor({state:"detached"});
    const view=async (key,talking)=>{
      const sample=await p.locator("#ys-canvas").evaluate(async (canvas,talking)=>{
        const track=canvas.captureStream().getVideoTracks()[0];
        const reader=new MediaStreamTrackProcessor({track}).readable.getReader();
        const ctx=new OffscreenCanvas(152,102).getContext("2d",{willReadFrequently:true});
        const frames=new Set(),poses=new Set();
        let timeout,pictures=0;
        const image=source=>{
          ctx.clearRect(0,0,152,102);
          ctx.drawImage(source,0,0,152,102);
          const data=ctx.getImageData(0,0,152,102).data;
          const tones=new Set();
          let hash=17;
          for(let i=0;i<data.length;i+=4){
            const a=data[i],b=data[i+1],c=data[i+2];
            tones.add((a>>4)*256+(b>>4)*16+(c>>4));
            hash=(Math.imul(hash,31)+a+(b<<8)+(c<<16))|0;
          }
          if(tones.size<60)throw Error("Empty frame");
          return hash;
        };
        try{
          const stop=new Promise((_,reject)=>timeout=setTimeout(()=>reject(Error("No pictures")),17800));
          while(pictures<20){
            const {value}=await Promise.race([reader.read(),stop]);
            try{
              frames.add(image(value));
              if(talking)poses.add(image(document.querySelector("dialog[open] .yc-figure canvas")));
              pictures++;
            }finally{value.close()}
          }
          return {pictures,frames:frames.size,poses:poses.size,first:[...frames][0]};
        }finally{clearTimeout(timeout);track.stop();await reader.cancel()}
      },talking);
      console.log(w,key,sample.pictures,"frames",sample.frames,"courtyard views",sample.poses,"portrait poses");
      assert(sample.frames>=2,"Stalled landscape");
      if(talking)assert(sample.poses>=3,"Stalled facial animation");
      await p.screenshot({path:folder+"/"+w+"-"+key+".jpg",quality:93});
      return sample.first;
    };
    const target="monk_mingchen";
    await p.evaluate(id=>{
      const g=window.__yongheSanctuary,person=g.residentFrames().find(r=>r.id===id);
      g.teleportTo(person.x+1.35,person.z+2.46);
      g.setOrbit(0,.195,7.5);
    },target);
    const tag=p.locator('[data-resident="'+target+'"]');
    await tag.waitFor();
    await tag.focus();await p.keyboard.press("Enter");
    const dialog=p.locator("dialog[open] .yc-figure canvas");
    await dialog.waitFor();
    await p.waitForTimeout(689);
    const before=await view("meeting",true);
    await p.setViewportSize(touch?{width:844,height:391}:{width:1030,height:671});
    await p.waitForTimeout(792);
    assert.notEqual(await view("resized",true),before);
    await p.keyboard.press("Escape");
    await dialog.waitFor({state:"hidden"});
    await p.waitForTimeout(362);
    await view("returned",false);
    await p.close();
    assert.deepEqual(errors,[]);
  }
}finally{await browser.close()}
