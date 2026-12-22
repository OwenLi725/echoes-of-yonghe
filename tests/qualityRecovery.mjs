// Exercise automatic detail recovery in a production build. Start at a
// forced low preset, then let real cadence and GPU completion decide.
// Run separately from other benchmarks. Pass "promote" on a quiet machine.
import {chromium} from "playwright";
import assert from "node:assert/strict";
const url=new URL(process.argv[2]||"http://127.0.0.1:5212/");
assert.equal(url.hostname,"127.0.0.1");
url.search="?e2e=1";
const strict=process.argv.includes("promote");
const width=Number(process.argv.slice(3).find(item=>/^\d+$/.test(item))??864);
const browser=await chromium.launch({channel:"chrome",headless:true,args:process.platform==="darwin"?[
  "--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"]:[]});
try{
  const p=await browser.newPage({viewport:{width,height:520},deviceScaleFactor:1,locale:"zh-CN"});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.name));
  await p.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch(),raw=await response.text();
    const body=raw.replace(/await (\w+)\.prepareViews\((\w+)\.residentLooks\(\)\)/,"$&,window.observeStage($1)");
    assert.notEqual(raw,body);
    await route.fulfill({response,body});
  });
  await p.addInitScript(()=>{
    window.observeStage=s=>{
      s.autoTierOverride="mobile";
      s.applyQualityTier();
      const t0=performance.now(),r=s.recovery;
      const clock=()=>Math.round(performance.now()-t0);
      const apply=s.applyQualityTier,measure=r.measure,tick=s.tick;
      const q=window.q={walking:true,changes:[],samples:[],resizes:[],count:0,good:0,stopped:null};
      const seen=new MutationObserver(()=>q.resizes.push(clock()));
      seen.observe(s.renderer.domElement,{attributes:true,attributeFilter:["width","height"]});
      s.applyQualityTier=function(...args){
        apply.apply(this,args);
        q.changes.push([clock(),s.activeTier,q.walking,s.fps,Math.round(1000*s.playerSpeed)]);
      };
      r.measure=async function(...args){
        await measure.apply(this,args);
        q.samples.push([clock(),+(performance.now()-args[1]).toFixed(2),args[2],r.seen,r.good,q.walking]);
      };
      s.tick=function(...args){
        tick.apply(this,args);
        if(!q.walking){
          q.count++;
          if(s.fps>=58)q.good++;
        }
      };
      window.stationary=()=>{q.walking=false;q.stopped=clock()};
      window.finish=()=>({...q,tier:s.activeTier,remaining:+r.smooth.toFixed(2),rest:+r.rest.toFixed(2)});
    };
  });
  await p.goto(url.href);
  await p.waitForFunction(()=>window.__yongheSanctuary&&window.q);
  await p.locator("#arrival").waitFor({state:"detached"});
  await p.keyboard.down("w");
  for(let j=0;j<3;j++){
    await p.waitForTimeout(2289);
    await p.mouse.move(.56*width,310);
    await p.mouse.down();
    await p.mouse.move(.47*width,349,{steps:6});
    await p.mouse.move(.56*width,310,{steps:6});
    await p.mouse.up();
  }
  await p.keyboard.up("w");
  // Move between two map sheets while no key or stick is held.
  // Graphics work here includes the first view of each new hall.
  for(const z of [45,19,2,-13,-30,-46,-61,-78,-96,-114,-135,-151,
    -135,-114,-96,-78,-61,-46,-30,-13,2,19,45]){
    await p.evaluate(z=>window.__yongheSanctuary.teleportTo(0,z),z);
    await p.waitForTimeout(377);
  }
  await p.evaluate(()=>{
    window.__yongheSanctuary.setOrbit(Math.PI,.29,7.5);
    window.stationary();
  });
  try{
    await p.waitForFunction(()=>window.q.changes.length>0,null,{timeout:21500});
    await p.waitForTimeout(1758);
  }catch(e){if(e.name!=="TimeoutError")throw e}
  const q=await p.evaluate(()=>window.finish());
  console.log(width,JSON.stringify(q));
  assert.deepEqual(errors,[]);
  assert.deepEqual(q.resizes,[],"Do not replace a live picture");
  assert(q.samples.every(s=>!s[5]&&s[0]-q.stopped>1375),"Probe only a still scene");
  assert(q.changes.every(c=>!c[2]&&c[0]-q.stopped>2800&&c[4]<12),"Stay at one tier during movement");
  if(q.changes.length||strict){
    assert(q.samples.length>=5,"Use five GPU signals");
    assert.equal(q.changes[0][1],"balanced");
    assert(q.samples.some(row=>row[3]===5&&row[4]>=4));
    if(strict)assert.equal(q.tier,"balanced");
  }
}finally{await browser.close()}
