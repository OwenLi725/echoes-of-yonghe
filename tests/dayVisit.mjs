// Two native channel endpoints listen to the same public walk. The
// test observes the existing stage without replacing its camera or clock.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
import {join} from "node:path";
const target=new URL(process.argv[2]||"http://127.0.0.1:5286/");
assert.equal(target.hostname,"127.0.0.1");
target.search="?e2e=1";
const dir=process.argv[3]||".work/atelier/day";
const sizes=(process.argv[4]||"1230,391,568,320").split(",").map(Number);
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[];
try{
 for(const width of sizes){
  const pages=process.argv[5]==="pages";
  const touch=width<900;
  const height=width===320?568:width===568?320:width===844?390:touch?844:734;
  const p=await browser.newPage({viewport:{width,height},reducedMotion:pages?"reduce":"no-preference",deviceScaleFactor:1,hasTouch:touch,isMobile:touch,locale:"zh-CN"});
  p.on("pageerror",e=>errors.push(e.name));
  p.on("console",m=>{if(m.type()==="error"&&/GL|THREE|shader/i.test(m.text()))errors.push(m.text().split("?")[0].slice(0,262))});
  await p.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch(),source=await response.text();
    const text=source.replace(/window\.__yongheSanctuary=\{residentFrames:\(\)=>(\w+)\.residentFrames\(/,
      "window.__yongheSanctuary={stage:$1,residentFrames:()=>$1.residentFrames(");
    const probe=text.replace(/guidedVisit\(\w+\)\{/,"$&window.__sound=this;");
    assert(text!==source&&text!==probe,"stage and sound bridges");
    await route.fulfill({response,body:probe});
  });
  const shot=async name=>p.screenshot({path:join(dir,width+"-"+name+".jpg"),quality:95});
  const wait=ms=>p.waitForTimeout(ms);
  await p.addInitScript(()=>{
    window.witness=[];
    const Native=window.BroadcastChannel;
    window.BroadcastChannel=class extends Native{
      constructor(name){
        super(name);
        if(!name.startsWith("yonghe.sanctuary.pose.v1:"))return;
        const listen=new Native(name);
        listen.onmessage=({data})=>{
          if(data.type==="pose"&&document.querySelector(".dy-lens[open]"))
            window.witness.push([data.x,data.z,data.action]);
        };
      }
    };
  });
  await p.goto(target.href);
  await p.waitForFunction(()=>window.__yongheSanctuary?.stage);
  await p.locator("#arrival").waitFor({state:"detached"});

  const act=touch?"tap":"click";
  const lens=p.locator("dialog.dy-lens[open]");
  const press=async which=>lens.locator("[data-"+which+"]")[act]({timeout:3200});
  const photo=p.locator("dialog.ys-postcard[open]");
  const state=()=>p.evaluate(()=>{
    const s=window.__yongheSanctuary.stage,v=s.cinema?.visit;
    return {...s.publicPose(),zone:s.currentZone,weather:s.weather,sky:s.timeOfDay,
      route:s.pathQueue.length,eye:s.viewpoint.active,
      camera:[s.camYaw,s.camPitch,s.camDist],pond:s.pondActive,
      ...(v&&{id:v.id,elapsed:v.elapsed,quiet:v.quiet,pages:v.reduced,done:v.done,
               take:v.cut,landing:v.chapter.landing,next:v.chapter.zone})};
  });
  const byMap=async()=>{
    await p.getByTestId("hud-map-btn")[act]();
    await p.getByTestId("map-day")[act]({timeout:5700});
    await lens.waitFor({timeout:4000});
  };
  const getPicture=async()=>{
    await press("photo");await photo.waitFor({timeout:4100});
    const paused=await state();assert(paused.quiet);
    await wait(367);assert.equal((await state()).elapsed,paused.elapsed);
    await photo.locator("button")[act]();
    await photo.waitFor({state:"detached"});
    await wait(121);
  };
  const clearLayout=async()=>{
    const problems=await lens.evaluate(d=>{
      const bad=[];
      const buttons=[...d.querySelectorAll("button:not([hidden]),input")];
      for(const el of [...buttons,...d.querySelectorAll(".dy-index,nav,p,.dy-bar")]){
        const r=el.getBoundingClientRect();
        const name=el.getAttribute("aria-label")||el.className||el.textContent;
        if(r.left<-.1||r.top<-.1||r.right>innerWidth+.1||r.bottom>innerHeight+.1||
           el.scrollWidth>el.clientWidth+1)bad.push(name+" overflow");
        if(!buttons.includes(el))continue;
        if(r.height<44||r.width<44)bad.push(name+" small "+[r.width,r.height,getComputedStyle(el).transform]);
        if(!el.disabled&&!el.contains(document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2)))
          bad.push(name+" covered");
      }
      const [title,nav,caption]=[".dy-index","nav","p"].map(q=>d.querySelector(q).getBoundingClientRect());
      if(title.right>nav.left||title.bottom>=caption.top)bad.push("overlap");
      return bad;
    });
    assert.deepEqual(problems,[],String(width)+JSON.stringify(problems));
  };
  const settle=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  await wait(733);
  const original=await state();
  await byMap();
  assert.equal((await state()).pages,pages);
  if(!pages)await press("play");
  const ready=await state();
  assert.equal(ready.id,"gate");assert(ready.quiet);
  await wait(360);
  assert.deepEqual(await state(),ready);
  await clearLayout();
  await press("next");await press("next");
  await p.keyboard.press("ArrowLeft");
  assert.equal((await state()).id,"sweep");
  await press("prev");assert.equal((await state()).id,"gate");
  await press("next");await getPicture();assert((await state()).quiet);
  const seen=[];
  while(true){
    const st=await state();seen.push(st.id);
    await settle();await clearLayout();
    if(st.id==="rain"||st.id==="scent"||st.id==="sky")await shot(st.id);
    if(st.id==="sky")break;
    if(pages)await press("play");else await press("next");
    assert(seen.length<18);
  }
  assert.equal(seen.length,17);
  if(pages)await press("play");
  else{
    await lens.locator("input").press("End");
    await wait(138);
  }
  assert((await state()).done);
  await clearLayout();
  await press("play");await wait(301);
  assert.equal((await state()).id,"gate");
  if(!pages){
    await p.keyboard.press("Space");
    const quiet=await state();assert(quiet.quiet);
    await p.keyboard.press("Space");await wait(288);
    assert((await state()).elapsed>quiet.elapsed);
    await getPicture();assert(!(await state()).quiet);
  }
  if(!pages){
    await p.evaluate(()=>{
      const s=window.__yongheSanctuary.stage;
      s.cinema.visit.goto(0);
    });
    // Measure a sustained note, not an unused volume setting after the
    // 338 ms brush sample has already exhausted its buffer.
    const listen=async channel=>{
      await p.waitForFunction(key=>!!window.__sound?.phrase?.[key],channel,{timeout:5700});
      const mic=await p.evaluateHandle(key=>{
        const bus=window.__sound.phrase[key],ctx=bus.context;
        const meter=ctx.createAnalyser();
        meter.fftSize=512;
        const data=new Float32Array(meter.fftSize);
        bus.connect(meter);
        const peak=()=>{
          meter.getFloatTimeDomainData(data);
          let limit=0;
          for(const value of data)limit=Math.max(limit,Math.abs(value));
          return limit;
        };
        return {bus,peak};
      },channel);
      await p.waitForFunction(m=>m.peak()>.002,mic,{timeout:4000});
      return mic;
    };
    const silence=async (meter,key,hold=false)=>{
      await p.waitForFunction(([m,key,hold])=>m.bus!==window.__sound.phrase?.[key]&&
        (!hold||!window.__sound.phrase)&&m.peak()<.00002&&m.bus.gain.value<.01,
        [meter,key,hold],{timeout:2100});
      const signal=await meter.evaluate(m=>[m.peak(),m.bus.gain.value]);
      console.log(width,key,"retired peak, gain",signal);
      await meter.dispose();
    };
    const bell=await listen("effects");
    await press("next");
    await silence(bell,"effects");
    const drone=await listen("music");
    await press("play");
    await silence(drone,"music",true);
  }
  await p.keyboard.press("Escape");await lens.waitFor({state:"detached"});
  assert.equal(await p.evaluate(()=>window.__sound.touring),false);
  await wait(202);
  assert.deepEqual(await state(),original);
  const witnessed=await p.evaluate(()=>window.witness);
  assert(witnessed.length>=2);
  for(const pose of witnessed)assert.deepEqual(pose,[original.x,original.z,"still"]);
  console.log(width,pages?"pages":"play",seen.length+1,"takes",witnessed.length,"peer poses, no drift",original.zone);
  for(const index of [0,2,4,6,8,10,12,14,15,17]){
    if(touch)await byMap();
    else{
      await p.keyboard.press("y");
      await lens.waitFor({timeout:2800});
    }
    await p.evaluate(i=>{
      const v=window.__yongheSanctuary.stage.cinema.visit;
      v.goto(i);
      const dial=document.querySelector(".dy-lens input");
      dial.value=String(v.elapsed);
      dial.dispatchEvent(new Event("input",{bubbles:true}));
    },index);
    await settle();
    const at=await state();assert.equal(at.take,index);
    await press("stay");await lens.waitFor({state:"detached"});
    await wait(402);
    const here=await state();
    assert.deepEqual([here.x,here.z,here.zone,here.pond],
      [at.landing[0],at.landing[1],at.next,false]);
    assert(Math.abs(here.face-Math.PI-at.landing[2])<.001);
    assert.equal(here.sky,original.sky);assert.equal(here.weather,original.weather);
    await shot("stay-"+at.id);
  }
  console.log(width,"10 stays and return to walking");
  if(!pages&&!touch){
    const tour=async cut=>{
      await p.keyboard.press("y");
      await lens.waitFor({timeout:3800});
      await p.evaluate(n=>{
        const v=window.__yongheSanctuary.stage.cinema.visit;
        v.pause(true);v.goto(n);
      },cut);
      await p.waitForFunction(()=>{const s=window.__yongheSanctuary.stage,c=s.cinema;
        return c?.revision===c?.visit.revision&&s.timeOfDay===c.visit.chapter.light&&s.weather===c.visit.chapter.sky});
    };
    const exit=async here=>{
      if(here)await press("stay");else await p.keyboard.press("Escape");
      await lens.waitFor({state:"detached"});await wait(224);
      return state();
    };
    await wait(617);
    await p.keyboard.press("f");
    await wait(735);
    const eye=await state();assert(eye.eye);
    await tour(15);
    await p.setViewportSize({width:391,height:844});
    await p.waitForFunction(()=>Math.abs(window.__yongheSanctuary.stage.camera.aspect-391/844)<.001);
    await shot("portrait");
    await p.setViewportSize({width,height});
    await wait(349);
    const back=await exit(false);assert.deepEqual(back,eye);
    await tour(14);
    const dragon=await state();
    const under=await exit(true);
    assert(under.eye);
    assert.deepEqual([under.x,under.z],dragon.landing.slice(0,2));
    assert(Math.abs(under.face-Math.PI-dragon.landing[2])<.004);
    await shot("column");
    await p.keyboard.press("f");
    await wait(761);
    assert(!(await state()).eye);
    await p.evaluate(()=>window.__yongheSanctuary.openPond());
    await wait(623);
    const pond=await state();assert(pond.pond);
    await tour(9);
    const plinth=await state();assert.equal(plinth.weather,"rain");
    await shot("from-pond");
    assert.deepEqual(await exit(false),pond);
    await shot("back-at-pond");
    await tour(8);
    const hall=await state();
    const land=await exit(true);
    assert.equal(land.zone,hall.next);
    assert(!land.pond);
    await shot("hall");
    console.log(width,"eye, resize, pond return, hall stay");
    const route=await p.evaluate(()=>{
      const s=window.__yongheSanctuary.stage;
      s.teleportTo(0,47,true);
      return s.walkPathTo(0,15);
    });
    assert.equal(route,true);
    await p.waitForFunction(()=>window.__yongheSanctuary.stage.playerZ<45.98);
    await tour(10);
    const stopped=await state();
    assert(stopped.route>0);
    assert.equal(stopped.action,"still");
    await wait(616);
    const later=await state();
    assert.deepEqual(stopped,later);
    await exit(false);
    await p.waitForFunction(z=>window.__yongheSanctuary.stage.playerZ<z-.5,stopped.z,{timeout:5500});
    const moved=await state();assert(moved.z<stopped.z-.4);
    console.log(width,"route paused at",stopped.z,"resumed to",moved.z);
  }
  await p.close();
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
