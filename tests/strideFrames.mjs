// Snapshot both the stream of finished frames and the time at which Chrome
// delivered each one. Keep the stream running through real camera turns,
// opening and leaving the live portrait and walking with a temple cat.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync,writeFileSync} from "node:fs";
const base=new URL(process.argv[2]||"http://127.0.0.1:5191/");
assert(base.hostname==="127.0.0.1"||base.protocol==="file:");
base.search="?e2e=1";
const out=process.argv[3]||".work/atelier/step-frames";
const width=+(process.argv[4]||391);
const mode=process.argv[5]||"trail";
const touch=width<780,height=touch?844:Math.round(width*.625);
const browser=await chromium.launch({channel:"chrome",headless:true,args:process.platform==="darwin"?[
  "--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[];
mkdirSync(out,{recursive:true});
try{
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:2,isMobile:touch,hasTouch:touch,locale:"zh-CN",offline:base.protocol==="file:"});
  page.on("pageerror",e=>errors.push(e.name));
  page.on("crash",()=>errors.push("crash"));
  await page.goto(base.href);
  await page.waitForFunction(()=>window.__yongheSanctuary);
  await page.locator("#arrival").waitFor({state:"detached"});
  const wait=ms=>page.waitForTimeout(ms);
  const walk=async (x,z,deadline=35000)=>{
    const ok=await page.evaluate(([x,z])=>window.__yongheSanctuary.walkPathTo(x,z),[x,z]);
    assert(ok,"walkable");
    await page.waitForFunction(([x,z])=>{
      const p=window.__yongheSanctuary.snapshot().playerWorldPos;
      return Math.hypot(p.x-x,p.z-z)<.24;
    },[x,z],{timeout:deadline})
  };
  if(mode==="trail"){
    await page.evaluate(()=>{
      const g=window.__yongheSanctuary;
      // Stand beside the cat at its current tree. The old fixed stone
      // on the far side of the avenue puts its ears outside a phone.
      const cat=g.residentFrames().find(v=>v.id==="suyou");
      g.teleportTo(cat.x-1.42,cat.z+2.14);g.setOrbit(0,.31,8.7);
    });
  }
  if(mode.includes("eye")){
    await page.keyboard.press("f");
    await page.waitForFunction(()=>window.__yongheSanctuary.cameraFrame().viewWeight===1);
  }
  await wait(465);
  await page.evaluate(async ({inspect,video})=>{
    const c=document.querySelector("#ys-canvas");
    const v=video?c.captureStream().getVideoTracks()[0]:null;
    const reader=v?new MediaStreamTrackProcessor({track:v,maxBufferSize:6}).readable.getReader():null;
    const t0=performance.now(),f=[],resizes=[],events=[],pauses=[],refresh=[];
    // Stream timestamps, arrival on the main thread and the browser's
    // animation clock can move independently. Measure all three.
    let id=requestAnimationFrame(function paint(stamp){
      refresh.push({t:stamp-t0,a:performance.now()-t0});
      id=requestAnimationFrame(paint);
    });
    const buffer=new OffscreenCanvas(36,24);
    const ctx=buffer.getContext("2d",{willReadFrequently:true});
    const seen=new MutationObserver(a=>resizes.push([performance.now()-t0,c.width,c.height,a.length]));
    seen.observe(c,{attributes:true,attributeFilter:["width","height"]});
    c.addEventListener("webglcontextlost",()=>events.push(["context",performance.now()-t0]));
    let last=0,prior=null,low=0,high=0,distinct=0;
    function collect(frame){
      const now=performance.now();
      const data={t:frame.timestamp/1000,a:now-t0};
      if(last&&now-last>74)pauses.push([now-t0,now-last]);
      last=now;
      if(inspect){
        ctx.drawImage(frame,0,0,36,24);
        const pixels=ctx.getImageData(0,0,36,24).data;
        let sum=0,sq=0,delta=0,n=0;
        for(let i=0;i<pixels.length;i+=4){
          const l=(pixels[i]+pixels[i+1]*2+pixels[i+2])/4;
          sum+=l;sq+=l*l;n++;
          if(prior)delta+=Math.abs(pixels[i+1]-prior[i+1]);
        }
        const dev=Math.sqrt(Math.max(0,sq/n-(sum/n)**2));
        if(dev<2.25){
          events.push(["uniform",data.a,dev,sum/n,c.width,c.height]);
          if(sum/n<8)low++;else high++;
        }
        if(delta/n>.19)distinct++;
        prior=pixels;
        data.d=dev;data.l=sum/n;data.diff=delta/n;
      }
      f.push(data);
      frame.close();
    }
    const stream=(async()=>{if(!reader)return;for(;;){const {done,value}=await reader.read();if(done)return;collect(value)}})();
    window.doneReading=async()=>{
      seen.disconnect();
      cancelAnimationFrame(id);
      await reader?.cancel();v?.stop();await stream;
      return {f:reader?f:refresh,refresh,events,resizes,pauses,low,high,distinct,width:c.width,height:c.height,seconds:(performance.now()-t0)/1000}
    };
  },{inspect:!mode.includes("pace"),video:!mode.endsWith("live")});
  if(mode==="trail"){
    const pos=await page.evaluate(()=>window.__yongheSanctuary.residentFrames().find(p=>p.id==="suyou").head);
    assert(pos.visible&&pos.x>0&&pos.x<width&&pos.y>0&&pos.y<height,"cat in the frame");
    if(touch)await page.touchscreen.tap(pos.x,pos.y);else await page.mouse.click(pos.x,pos.y);
    const pet=page.getByText("再摸摸",{exact:true});
    await pet.waitFor({timeout:3800});
    await pet.click();await wait(339);
    await page.getByText("跟它走",{exact:true}).click();
    await wait(7625);
  }else if(mode.startsWith("north")){
    for(const [x,z] of [[0,-36],[0,-58.82],[0,-71.84],[0,-94.68],[0,-107.779],[0,-135.24],[0,-152.79]]){
      await walk(x,z,42700);
      await wait(400);
    }
  }else{
    await page.keyboard.down("w");
    const start=Date.now();
    for(let i=0;i<4;i++){
      await wait(3901);
      await page.mouse.move(width*.51,height*.61);
      await page.mouse.down();await page.mouse.move(width*.45,height*.66,{steps:7});
      await page.mouse.move(width*.51,height*.61,{steps:7});await page.mouse.up();
    }
    await wait(Math.max(0,20725-(Date.now()-start)));
    await page.keyboard.up("w");
  }
  await wait(257);
  const {f,refresh,events,resizes,pauses,...result}=await page.evaluate(()=>window.doneReading());
  writeFileSync(out+"/"+width+"-"+mode+".json",JSON.stringify({f,refresh,events,resizes,pauses,result}));
  const final=await page.evaluate(()=>window.__yongheSanctuary.snapshot().playerWorldPos);
  const gaps=f.slice(1).map((d,i)=>d.t-f[i].t).sort((a,b)=>a-b);
  const clean=n=>Math.round(n*10)/10;
  const frames=f.length;
  const cadence=refresh.slice(1).map((d,i)=>d.t-refresh[i].t).sort((a,b)=>a-b);
  const render={frames:refresh.length,rate:clean(refresh.length/result.seconds),
    p95:clean(cadence[Math.floor(.95*cadence.length)]),max:clean(cadence.at(-1)),
    over50:cadence.filter(v=>v>50).length};
  console.log("Animation clock",JSON.stringify(render));
  console.log(width,mode,JSON.stringify({...result,frames,rate:clean(frames/result.seconds),
    p95:clean(gaps[Math.floor(.95*gaps.length)]),max:clean(gaps.at(-1)),
    stalls:pauses.length,events:events.length,resizes:resizes.length,final:final.z,errors}));
  if(events.length)console.log(events.slice(0,8));
  if(resizes.length)console.log(resizes.slice(0,8));
  await page.screenshot({path:out+"/"+width+"-"+mode+".jpg",quality:93});
  assert(frames>37&&render.frames>37);
  assert(render.max<250,"check for pauses in the browser animation loop");
  assert.deepEqual(errors,[]);
  assert.deepEqual(events,[]);
  assert.deepEqual(resizes,[],"adaptive quality must keep the presented canvas alive");
  if(mode.includes("eye")){
    const hand=await page.evaluate(()=>window.__yongheSanctuary.cameraFrame());
    assert(hand.firstPerson&&!hand.present,"keep the selected view while walking");
    if(!mode.startsWith("north")){
      // A closed gesture must return to the original tracking mode,
      // even when only its first and final pixels are in the dead zone.
      assert(hand.aimY>.11,"round trip left a permanent downward tilt");
      await page.keyboard.press("Home");
      await wait(524);
      await page.screenshot({path:out+"/"+width+"-"+mode+"-home.jpg",quality:93});
    }
    const angle=await page.evaluate(()=>window.__yongheSanctuary.cameraFrame());
    console.log("vertical aim",hand.aimY,angle.aimY,angle.px,angle.pz);
    assert(angle.aimY>(mode.startsWith("north")?.52:.11),"look up at the main image");
    assert(Math.abs(hand.aimY-angle.aimY)<.03,"view drift after four return gestures");
  }
  if(mode==="trail")assert(Math.abs(final.z-34.41)<.32);
  else if(mode.startsWith("north"))assert(Math.abs(final.z+152.79)<.32,"reach pavilion");
  else assert(final.z< -28,"reach main hall");
  assert(gaps.at(-1)<250,"check for long pauses during movement or dynamic quality changes");
}finally{await browser.close()}
