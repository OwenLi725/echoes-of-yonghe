// Ask the real scene for projected positions, then use only its public controls.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
const base=new URL(process.argv[2]||"http://127.0.0.1:5190/");
assert(base.hostname==="127.0.0.1"||base.protocol==="file:");
base.search="?e2e=1";
const out=process.argv[3]||".work/atelier/instrument-review";
const widths=(process.argv[4]||"1260,391,844,320,568").split(",").map(Number);
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,args:process.platform==="darwin"?[
  "--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[];
try{
 for(const width of widths){
  const height=width===568?320:width===844?390:width===320?568:width===391?844:795;
  const touch=width<980;
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:width===391?2:1,
    isMobile:touch,hasTouch:touch,locale:"zh-CN",offline:base.protocol==="file:"});
  page.on("pageerror",e=>errors.push(e.name));
  page.on("crash",()=>errors.push("crash"));
  await page.goto(base.href);
  await page.waitForFunction(()=>window.__yongheSanctuary);
  await page.locator("#arrival").waitFor({state:"detached"});
  const dialog=page.locator("dialog.chanting[open]");
  const tap=touch?"tap":"click";
  const coords=async(x,y)=>touch?page.touchscreen.tap(x,y):page.mouse.click(x,y);
  const seen=async()=>page.evaluate(()=>{
    const a=window.__yongheSanctuary.snapshot();
    return [a.chant.totalBeatsTapped,a.bowlHits,a.playerWorldPos.x,a.playerWorldPos.z,a.chantOnBeatTotal];
  });
  const wait=ms=>page.waitForTimeout(ms);
  const snap=async(name,ms=0)=>{
    if(ms)await wait(ms);
    const screen=await page.screenshot({path:out+"/"+width+"-"+name+".jpg",quality:91});
    const dev=await page.evaluate(async b64=>{
      const img=await createImageBitmap(new Blob([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],{type:"image/jpeg"}));
      const c=new OffscreenCanvas(30,20).getContext("2d",{willReadFrequently:true});
      c.drawImage(img,0,0,30,20);img.close();
      const data=c.getImageData(4,5,22,8).data;
      let first=0,second=0,n=0;
      for(let i=0;i<data.length;i+=4){
        const value=(data[i]+data[i+1]*2+data[i+2])*.25;
        first+=value;second+=value*value;n++;
      }
      return Math.sqrt(second/n-(first/n)**2);
    },screen.toString("base64"));
    assert(dev>3,width+" uniform frame "+name);
  };
  const open=page.locator("[data-testid=dock-woodfish-btn]");
  const again=page.locator("#ys-wf-auto-btn");
  const at=async(k)=>{
    const pt=await page.evaluate(i=>window.__yongheSanctuary.instrumentFrames()[i],k);
    assert(pt.visible,"outside "+JSON.stringify(pt));
    const a=await seen();
    await coords(pt.x,pt.y);
    await page.waitForFunction(n=>window.__yongheSanctuary.snapshot().chant.totalBeatsTapped>n,a[0],{timeout:1211}).catch(()=>{});
    const b=await seen();
    assert.equal(b[0],a[0]+1,k+" missed "+width+" "+JSON.stringify(pt));
    assert.equal(b[1],a[1]+Number(k==="bowl"),k+" crossed");
    assert.deepEqual(b.slice(2,4),a.slice(2,4));
  };
  const safe=async()=>{
    const bad=await dialog.evaluate(node=>[...node.querySelectorAll("button,.nv-head,.nv-dock,.sutra,.chant-cue")]
      .filter(el=>{
        const r=el.getBoundingClientRect();
        return r.x<-.1||r.right>innerWidth+.1||r.top<0||r.bottom>innerHeight+.1||el.scrollWidth>el.clientWidth+1;
      }).map(el=>el.id||el.className));
    assert.deepEqual(bad,[],width+" overflow");
  };
  const start=await seen();
  await open[tap]();
  await snap("traveller",652);await safe();
  await at("woodfish");await at("bowl");
  const counts=await seen();
  assert.equal(counts[4],0);
  await page.mouse.move(width*.426,height*.47);await page.mouse.down();
  await page.mouse.move(width*.739,height*.598,{steps:8});await page.mouse.up();
  await snap("side",383);
  assert.deepEqual(await seen(),counts);
  await at("woodfish");await at("bowl");
  await page.mouse.wheel(0,-234);await wait(261);
  await at("woodfish");await at("bowl");
  await dialog.locator("[data-photo]")[tap]();
  await page.locator("dialog.ys-postcard").waitFor();
  await snap("photo",202);
  const held=await seen();
  await page.keyboard.press("j");
  assert.deepEqual(await seen(),held);
  await page.getByRole("button",{name:"返回",exact:true})[tap]();
  await dialog.locator("[data-exit]")[tap]();
  await wait(527);
  assert.deepEqual((await seen()).slice(2,4),start.slice(2,4));
  await page.evaluate(()=>{
    const g=window.__yongheSanctuary;
    g.teleportTo(2.5,-31.4);g.setOrbit(0,.122,8.11);
  });
  await snap("altar",882);
  if(width===1260) {
    await at("bowl");await at("woodfish");
  }
  await open[tap]();
  await snap("recite",832);await safe();
  assert.equal(await dialog.locator("h2").innerText(),"正殿课诵");
  await at("woodfish");await at("bowl");
  await dialog.locator("#ys-wf-fish-btn").focus();
  const before=await seen();
  await page.keyboard.down(" ");await page.keyboard.down(" ");await page.keyboard.up(" ");
  await page.keyboard.press("j");
  assert.deepEqual((await seen()).slice(0,2),[before[0]+2,before[1]+1]);
  await again[tap]();
  assert.equal(await again.getAttribute("aria-pressed"),"true");
  if(width===1260){
    const c=await seen();
    await page.locator("dialog.chanting [data-photo]").click();
    await wait(1510);
    assert.equal((await seen())[0],c[0],"auto should pause for another dialogue");
    await page.keyboard.press("Escape");
    // Simulate a tab stalled across multiple beats. No catch-up burst.
    const heard=await page.evaluate(()=>{
      const b=window.__yongheSanctuary;
      const t=performance.now(),prior=b.snapshot().chant.totalBeatsTapped;
      while(performance.now()-t<2680){}
      return prior;
    });
    await wait(211);
    assert((await seen())[0]-heard<=1);
    await page.waitForFunction(()=>window.__yongheSanctuary.snapshot().discoveries.includes("sutra_harmony"),null,{timeout:11000});
  }else{
    const c=await seen();
    await page.waitForFunction(n=>window.__yongheSanctuary.snapshot().chantOnBeatTotal>n,c[4],{timeout:3600});
  }
  await snap("same-beat",70);await safe();
  assert.match(await again.evaluate(el=>getComputedStyle(el).color),/255, 24[46],/,"bright letters on active control");
  await at("bowl");
  assert.equal(await again.getAttribute("aria-pressed"),"false");
  if(!await dialog.locator("[data-nimbus]").isVisible()){
    await again[tap]();
    await dialog.locator("[data-nimbus]").waitFor({state:"visible",timeout:12482});
    await again[tap]();
  }
  const end=await seen();
  const nimbus=dialog.locator("[data-nimbus]");
  await nimbus[tap]();await snap("lifting",465);
  await snap("nimbus",979);await safe();
  assert.equal(await nimbus.getAttribute("aria-pressed"),"true");
  await page.keyboard.press("ArrowLeft");await page.keyboard.press("ArrowUp");
  await snap("halo",522);
  await nimbus[tap]();
  await snap("come-back",896);await safe();
  assert.deepEqual(await seen(),end,"looking at the three castings must not play an extra beat");
  await again[tap]();
  await page.keyboard.press("Escape");
  await dialog.waitFor({state:"detached"});
  const exit=await seen();
  await snap("reopen",1096);
  assert.deepEqual(await seen(),exit);
  assert(end[4]>0);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(width,"total, bowl, x, z, credited beats",exit.join(","));
 }
}finally{await browser.close()}
