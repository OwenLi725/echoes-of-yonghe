// A canvas tap that opens a dialog must NOT be replayed on the backdrop,
// or on a newly opened choice. Reading frames exposes the timing race
// associated with a busy first visit on a phone.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
const url=new URL(process.argv[2]||"http://127.0.0.1:5213/");
assert(url.hostname==="127.0.0.1"||url.protocol==="file:");
url.search="?e2e=1";
const folder=process.argv[3]||".work/atelier/first-touch";
mkdirSync(folder,{recursive:true});
const count=Number(process.argv[4]||12);
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
try{
  const errors=[];
  const p=await browser.newPage({viewport:{width:391,height:844},hasTouch:true,isMobile:true,
    deviceScaleFactor:2,locale:"zh-CN",offline:url.protocol==="file:"});
  const cdp=await p.context().newCDPSession(p);
  p.on("pageerror",e=>errors.push(e.name));
  await p.goto(url.href);
  await p.waitForFunction(()=>window.__yongheSanctuary);
  await p.locator("#arrival").waitFor({state:"detached"});
  await p.evaluate(()=>{
    const canvas=document.getElementById("ys-canvas");
    const track=canvas.captureStream().getVideoTracks()[0];
    const reader=new MediaStreamTrackProcessor({track,maxBufferSize:6}).readable.getReader();
    const ctx=new OffscreenCanvas(36,24).getContext("2d",{willReadFrequently:true});
    const collect=(async()=>{
      for(;;){
        const {value,done}=await reader.read();
        if(done)break;
        ctx.drawImage(value,0,0,36,24);
        ctx.getImageData(0,0,36,24);
        value.close();
      }
    })();
    window.finishReading=async()=>{await reader.cancel();track.stop();await collect};
    const stats=window.canvasGestures={ups:0,cancels:0,clicks:0};
    canvas.addEventListener("pointerup",()=>stats.ups++);
    document.addEventListener("cancel",()=>stats.cancels++,true);
    document.addEventListener("click",()=>stats.clicks++,true);
  });
  const dialog=p.locator("dialog.ys-dialog[open][data-mode=cat]");
  const failures=[];
  for(let i=0;i<count;i++){
    await p.evaluate(()=>{
      const g=window.__yongheSanctuary,c=g.residentFrames().find(t=>t.id==="suyou");
      g.teleportTo(c.x+1.35,c.z+2.46);
      g.setOrbit(0,.31,8.7);
      window.canvasGestures.clicks=0;
    });
    await p.waitForTimeout(i?210:465);
    const {x,y}=await p.evaluate(()=>{
      const pos=window.__yongheSanctuary.residentFrames().find(t=>t.id==="suyou").head;
      if(document.elementFromPoint(pos.x,pos.y)?.id!=="ys-canvas")throw Error("Target obscured");
      return pos;
    });
    const hold=[0,9,16,31,54,98,103,193,259,337][i%10];
    if(hold){
      await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y,radiusX:2.5,radiusY:2.5}]});
      await p.waitForTimeout(hold);
      await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    }else await p.touchscreen.tap(x,y);
    await p.waitForTimeout(439);
    const state=await p.evaluate(()=>window.canvasGestures);
    const pet=dialog.getByRole("button",{name:"再摸摸"});
    if(!await pet.isVisible()||state.clicks>0){
      failures.push({i,hold,state});
      if(failures.length===1)await p.screenshot({path:folder+"/miss.jpg",quality:95});
    }
    if(await pet.isVisible()){
      if(!i)await p.screenshot({path:folder+"/opened.jpg",quality:95});
      await pet.tap();
      assert(await dialog.isVisible(),"An intentional tap must still reach a button");
      if(i%2)await dialog.getByRole("button",{name:"关闭"}).tap();
      else await p.touchscreen.tap(19,139);
      await dialog.waitFor({state:"hidden",timeout:2200});
    }
    if(!((i+1)%4))console.log(i+1,"canvas releases, unintended clicks or dismissals",failures.length);
    await p.waitForTimeout(98);
  }
  const stats=await p.evaluate(async()=>{await window.finishReading();return window.canvasGestures});
  console.log(count,"presses",stats.ups,"ups",failures.length,"unwanted dismissals or extra clicks");
  assert.equal(stats.ups,count);
  assert.deepEqual(failures,[]);
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
