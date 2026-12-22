import {visit} from "./compiledCourt.mjs";
import assert from "node:assert/strict";

// Press the real movement key and examine every scheduled source alongside
// the stamp written by the same frame. The audio device remains muted in
// headless Chrome. No changes are made to the game's source or settings file.
await visit("places","1260,391",async({p,width,wait,shot})=>{
  await p.evaluate(()=>{
    const g=window.__yongheSanctuary,s=g.stage;
    g.setCoPresenceMode("solo");
    const result=window.heard={events:[],samples:0,when:[]};
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      const b=this.buffer;
      if(b?.sampleRate===24000&&b.numberOfChannels===1&&[6120,9528].includes(b.length)){
        result.samples++;
        if(b.length===6120)result.when.push({cue:args[0],now:this.context.currentTime});
      }
      return start.apply(this,args);
    };
    const effect=s.callbacks.onFootstep;
    s.callbacks.onFootstep=(inside,material,touch)=>{
      const before=result.samples;
      effect(inside,material,touch);
      const side=touch.side;
      const spot=s.camera.position.clone(),tip=spot.clone();
      s.playerRig.soleContact(side,spot,tip);
      const {geometry:a}=s.arch.tracks.ink;
      const {foot,heading}=a.attributes;
      let stamp=0;
      for(let i=0;i<a.instanceCount;i++)if(
        Math.abs(foot.getW(i)-s.elapsed)<.00025&&heading.getZ(i)===side&&
        Math.hypot(foot.getX(i)-spot.x,foot.getZ(i)-spot.z)<.00007)stamp++;
      result.events.push({inside,material,count:result.samples-before,side,stamp,pan:touch.pan,brush:touch.brush});
    };
  });
  const scene=async(name,x,z,sky,dist,expected,silent=false,quiet=false,angle=0)=>{
    await p.evaluate(([x,z,a,sky])=>{
      const g=window.__yongheSanctuary;
      g.setAtmosphere("noon",sky);
      g.teleportTo(x,z);g.setOrbit(a,.194,5.17);
      window.heard.events=[];
    },[x,z,angle,sky]);
    await wait(378);
    await p.keyboard.down("w");
    try{
      await p.waitForFunction(([x,z,goal])=>{
        const {playerX:u,playerZ:v}=window.__yongheSanctuary.stage;
        return Math.hypot(u-x,v-z)>goal;
      },[x,z,dist],{timeout:4600});
    }finally{await p.keyboard.up("w")}
    await wait(257);
    await shot(name);
    const rows=await p.evaluate(()=>window.heard.events);
    const bands=rows.map(v=>v.material);
    const stamps=rows.reduce((n,x)=>n+x.stamp,0);
    const sounds=rows.reduce((n,x)=>n+x.count,0);
    const wet=expected==="wet"||expected==="snow";
    console.log(width,name,rows.length,bands.join("/"),stamps,sounds,
      "min/max brush",Math.min(...rows.map(s=>s.brush)).toFixed(3),Math.max(...rows.map(s=>s.brush)).toFixed(3));
    assert(rows.length>=Math.max(1,Math.floor(dist*.678)));
    assert(rows.every((r,i)=>Math.abs(r.pan)<=.517&&(!i||r.side!==rows[i-1].side)));
    assert(bands.includes(expected));
    if(expected==="grass")assert(rows.filter(r=>r.brush>.26).length>=rows.length*.7);
    else assert(rows.every(r=>r.material===expected));
    if(!quiet&&wet)assert(rows.every(r=>r.stamp===1));
    else assert.equal(stamps,0);
    assert(rows.every(r=>r.count===(silent?0:r.brush>.044?2:1)));
    return rows;
  };
  await scene("marble",.2,51.58,"sunny",6.46,"stone");
  await scene("grass",4.33,52.26,"sunny",6.46,"grass");
  await scene("summer",.2,51.58,"rain",6.46,"wet");
  await scene("snow",.2,51.58,"snow",6.46,"snow");
  // About-face on a busy frame. The first draw includes both shoes.
  // Inspect the actual source start times, not an estimate from the rig.
  await p.evaluate(()=>{
    const g=window.__yongheSanctuary,s=g.stage;
    g.teleportTo(.381,48.75);g.setOrbit(0,.641,6.12);s.playerYaw=0;
  });
  await wait(472);
  const pivot=await p.evaluate(()=>{
    const s=window.__yongheSanctuary.stage,r=window.heard;
    r.events=[];r.when=[];
    s.keys.add("w");
    try{s.tick(.236)}finally{s.keys.clear()}
    return {hits:r.events,sound:r.when};
  });
  console.log(width,"pivot",JSON.stringify(pivot));
  assert.deepEqual(pivot.hits.map(v=>[v.side,v.stamp]),[[1,1],[-1,1]]);
  assert.equal(pivot.sound.length,2);
  assert(pivot.sound[1].cue-pivot.sound[0].cue>=.151);
  assert(pivot.sound.every(v=>v.cue-v.now<=.153));
  await scene("jetty",-30,25.106,"sunny",2.5,"wood");
  const indoor=await scene("interior",.31,-68.87,"rain",2.93,"wood");
  assert(indoor.every(r=>r.inside));
  await p.locator("#ys-top-mute-btn").evaluate(b=>b.click());
  await scene("silent",.2,51.58,"rain",4.7,"wet",true);
  await p.locator("#ys-top-mute-btn").evaluate(b=>b.click());
  await p.getByTestId("hud-settings-btn").click();
  await p.locator("#ys-set-reduce-motion").check();
  await wait(210);await p.keyboard.press("Escape");await wait(315);
  await scene("quiet",.2,51.58,"snow",4.7,"snow",false,true);
  console.log(width,"PASS contacts, rain, snow, foley and mute");
});
