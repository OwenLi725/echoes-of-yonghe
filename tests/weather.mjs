// Inspect the art on screen and the active weather pass, including weather
// transitions, shelter, the visitor's real shoe contacts, and reduced motion.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
import {join} from "node:path";
const target=new URL(process.argv[2]||"http://127.0.0.1:5244/");
assert.equal(target.hostname,"127.0.0.1");
target.search="?e2e=1";
const dir=process.argv[3]||".work/atelier/openSky";
const sizes=(process.argv[4]||"1230,391").split(",").map(Number);
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[];
try{
 for(const width of sizes){
  const touch=width<900;
  const height=touch?844:734;
  const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:touch,isMobile:touch,locale:"zh-CN"});
  p.on("pageerror",e=>errors.push(e.name));
  p.on("console",m=>{if(m.type()==="error"&&/GL|THREE|shader/i.test(m.text()))errors.push(m.text().split("?")[0].slice(0,262))});
  await p.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch(),source=await response.text();
    const text=source.replace(/window\.__yongheSanctuary=\{residentFrames:\(\)=>(\w+)\.residentFrames\(/,
      "window.__yongheSanctuary={stage:$1,residentFrames:()=>$1.residentFrames(");
    assert.notEqual(text,source);
    await route.fulfill({response,body:text});
  });
  const shot=async name=>p.screenshot({path:join(dir,width+"-"+name+".jpg"),quality:95});
  const wait=ms=>p.waitForTimeout(ms);
  await p.goto(target.href);
  await p.waitForFunction(()=>window.__yongheSanctuary?.stage);
  await p.locator("#arrival").waitFor({state:"detached"});
  const measure=()=>p.evaluate(()=>{
    const s=window.__yongheSanctuary.stage;
    const air=s.arch.root.children.find(m=>m.name.startsWith("Rain and snow"));
    const field=s.foliage.root.children.find(m=>m.name.startsWith("Fireflies at"));
    const ink=s.arch.tracks.ink;
    const gl=s.renderer,camera=s.camera;
    const pass=(mesh)=>{
      if(!mesh.visible)return [0,0];
      const width=Math.round(576*innerWidth/innerHeight),height=576;
      const before=gl.getRenderTarget();
      const surface=new s.sunLight.shadow.map.constructor(width,height);
      const colour=gl.getClearColor(s.sunLight.color.clone());
      const alpha=gl.getClearAlpha();
      const bytes=new Uint8Array(width*height*4);
      let count=0,energy=0;
      try{
        gl.setRenderTarget(surface);
        gl.setClearColor(0,0);gl.clear();
        gl.render(mesh,camera);
        gl.readRenderTargetPixels(surface,0,0,width,height,bytes);
        for(let i=0;i<bytes.length;i+=4){
          const light=bytes[i+1];
          if(light>=4)count++;
          energy+=light;
        }
      }finally{
        gl.setRenderTarget(before);
        gl.setClearColor(colour,alpha);surface.dispose();
      }
      return [count,energy];
    };
    return {drops:pass(air),lamps:pass(field),steps:pass(ink),rain:s.rainCover,
      count:ink.geometry.instanceCount,active:ink.visible,weather:air.visible,time:s.elapsed};
  });
  const position=async(time,weather,x,z,angle,pitch=.203,distance=7.23)=>{
    await p.evaluate(([time,weather,x,z,a,b,d])=>{
      const g=window.__yongheSanctuary;
      g.setAtmosphere(time,weather);g.teleportTo(x,z);g.setOrbit(a,b,d);
    },[time,weather,x,z,angle,pitch,distance]);
    await wait(1017);
  };
  const state=()=>p.evaluate(()=>{
    const s=window.__yongheSanctuary.stage;
    const q=s.arch.tracks.ink.geometry;
    const foot=q.attributes.foot.array,toe=q.attributes.heading.array,printed=[];
    for(let i=0;i<q.instanceCount;i++){
      const k=4*i;
      printed.push([foot[k],foot[k+1],foot[k+2],foot[k+3],toe[k+2],toe[k+1]]);
    }
    return {z:s.playerZ,printed,elapsed:s.elapsed,contacts:window.contacts};
  });
  try{
    const covers=await p.evaluate(()=>{
      const s=window.__yongheSanctuary.stage,f=s.arch.studio.floor;
      return [[0,-36],[0,-74.5],[0,-112],[0,-158],[25.4,-136.823],[0,47.5],[0,-94.7],[0,-135],[9,17]]
        .map(([x,z])=>f.shelter(x,z));
    });
    console.log(width,"cover",covers.map(x=>Math.round(x*100)).join("/"));
    assert(covers.slice(0,5).every(x=>x>.9));
    assert(covers.slice(5).every(x=>x<.12));
    for(const [label,weather,x,z,yaw,pitch] of [
      ["gate","rain",0,47.5,0],["river","rain",-21,10.19,Math.PI,.299],
      ["tower","snow",0,-130.1,0],["monastery","rain",0,-94.7,0],
      ["pavilion","snow",19.18,-136.823,-Math.PI/2]
    ]){
      await position("noon",weather,x,z,yaw,pitch);
      await shot(label);
      const meter=await measure();
      console.log(width,label,meter.drops.join("/"));
      assert.deepEqual(errors,[]);
      assert(meter.weather);
      assert(meter.drops[0]>56&&meter.drops[1]>614);
      assert.equal(meter.lamps[0],0);
    }
    for(const [label,x,z] of [["sanctuary",0,-36],["altar",24.717,-136.823]]){
      await position("noon","rain",x,z,x?-Math.PI/2:0);
      await shot(label);
      const {rain}=await measure();
      assert(rain>.77);
    }
    for(const [label,x,z] of [["bank",-19.34,10.01],["grove",16.47,-136.42]]){
      await position("night","sunny",x,z,Math.PI);
      await shot(label);
      const m=await measure();
      console.log(width,label,m.lamps.join("/"));
      assert(!m.weather);assert(m.lamps[0]>3);
    }
    // A companion or another pilgrim can cross the same strip of snow.
    // Identify each print from the actual heel contact, then verify the
    // separate GPU buffer without counting a paw in place of a shoe.
    await p.evaluate(()=>{
      const s=window.__yongheSanctuary.stage,tracks=s.arch.tracks;
      const strike=tracks.strike;
      tracks.strike=function(...args){
        const hit=strike.apply(this,args);
        if(hit)window.contacts.push({...hit,time:s.elapsed});
        return hit;
      };
      window.contacts=[];
    });
    for(const weather of ["snow","rain"]){
      await position("noon",weather,.381,48.75,0,.641,6.12);
      await p.evaluate(()=>{window.contacts=[]});
      await p.keyboard.down("w");
      try{
        await p.waitForFunction(()=>window.__yongheSanctuary.cameraFrame().pz<41.72);
        await shot("walking-"+weather);
      }finally{await p.keyboard.up("w")}
      const sample=await state();
      const trail=sample.contacts.map(hit=>{
        const found=sample.printed.filter(([x,,z,t,side])=>side===hit.side&&Math.abs(t-hit.time)<.00025&&
          Math.hypot(x-hit.x,z-hit.z)<.00007);
        assert.equal(found.length,1,"exactly one print per player footfall");
        return found[0];
      });
      console.log(width,weather,"z",sample.z.toFixed(2),"walking",trail.length,"of",sample.printed.length);
      assert(trail.length>=6);
      for(const [i,t] of trail.entries()){
        assert(Math.abs(t[1]-.061)<.003);
        assert(Math.abs(t[0]-.381)<.313&&t[5]<-.51&&t[2]<49&&t[2]>39.52);
        if(i){
          assert(t[2]<trail[i-1][2]);assert.notEqual(trail[i-1][4],t[4]);
          assert(t[3]>trail[i-1][3]);
        }
      }
      await wait(518);await shot("rest-"+weather);
      if(weather==="snow"){
        const m=await measure();
        console.log(width,"tracks",m.steps.join("/"));
        assert(m.active&&m.steps[0]>17);
      }
    }
    await position("dawn","sunny",0,47.5,0);
    const dry=await measure();assert.equal(dry.count,0);assert(!dry.active);
    await p.getByTestId("hud-settings-btn").click();
    await p.locator("#ys-set-reduce-motion").check();
    await wait(242);await p.keyboard.press("Escape");await wait(345);
    assert(await p.evaluate(()=>document.documentElement.dataset.reduceMotion==="true"));
    await position("noon","snow",0,47.5,0);
    const quiet=await measure();assert(!quiet.weather);assert.equal(quiet.count,0);
    await shot("quiet");assert.deepEqual(errors,[]);
    console.log(width,"PASS weather and footfall");
  }catch(e){
    await shot("failure");
    console.log("FAIL",errors);
    throw e;
  }finally{await p.close()}
 }
}finally{await browser.close()}
