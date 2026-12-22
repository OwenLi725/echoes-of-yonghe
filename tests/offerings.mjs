// Check direct contact, a swipe, two independent camera studies, cancellation and persistence.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
const base=new URL(process.argv[2]||"http://127.0.0.1:5190/");
assert(base.hostname==="127.0.0.1"||base.protocol==="file:");
base.search="?e2e=1";
const out=process.argv[3]||".work/atelier/offering-review";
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
  const dialog=page.locator("dialog.offerings[open]");
  const tap=touch?"tap":"click";
  const coords=async(x,y)=>touch?page.touchscreen.tap(x,y):page.mouse.click(x,y);
  const seen=async()=>page.evaluate(()=>{
    const a=window.__yongheSanctuary.snapshot();
    return [a.incenseLitCount,a.incenseSmouldering,a.playerWorldPos.x,a.playerWorldPos.z,a.discoveries.includes("three_incense")];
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
  const open=page.locator("#ys-station-cta");
  const next=dialog.locator("[data-advance]");
  const lens=name=>dialog.locator("[data-view="+name+"]");
  const ready=()=>dialog.locator("[data-advance][aria-disabled=false]").waitFor({timeout:7620});
  const safe=async()=>{
    const bad=await dialog.evaluate(node=>[...node.querySelectorAll("button,.nv-head,.nv-nav,.nv-dock,.of-next,p")]
      .filter(el=>{
        const r=el.getBoundingClientRect();
        return r.x<-.1||r.right>innerWidth+.1||r.top<0||r.bottom>innerHeight+.1||
          el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1;
      }).map(el=>el.textContent));
    assert.deepEqual(bad,[],width+" overflow");
  };
  const go=async(x=1.64,z=-9.83,angle=.312)=>{
    await page.evaluate(([x,z,a])=>{const g=window.__yongheSanctuary;g.teleportTo(x,z);g.setOrbit(a,.172,8.11)},[x,z,angle]);
    await wait(641);
  };
  const waitClose=async()=>{
    await page.locator("dialog.offerings").waitFor({state:"detached"});
    await wait(232);
  };
  const tapMetal=async()=>{
    const p=await page.evaluate(()=>window.__yongheSanctuary.censerFrame());
    assert(p.visible,width+" censer outside frame");
    await coords(p.x,p.y);
    await dialog.waitFor({timeout:8702});
  };
  await go();
  await snap("courtyard");
  assert.match(await open.innerText(),/观铜鼎/);
  if(!touch){
    await tapMetal();
    await page.keyboard.press("Enter");await wait(118);
    await page.keyboard.press("Escape");await waitClose();
    assert.equal((await seen())[0],0);
    await go(-4.294,-7.706,-.631);
    await tapMetal();
    await dialog.locator("[data-exit]").click();
    await waitClose();
    assert(Math.hypot((await seen())[2],(await seen())[3]+10.4)<1.25);
    await go();
  }
  const start=await seen();
  await open[tap]();
  await snap("arrival",876);await safe();
  await page.getByTestId("incense-take-btn")[tap]();
  await coords(width*.55,height*.5);
  await ready();await snap("incense",153);
  assert.equal(await dialog.getAttribute("data-step"),"ignite","one gesture must never advance two steps");
  for(const name of ["ding","lions","turret"]){
    await lens(name)[tap]();
    await snap(name,968);await safe();
    if(!touch){
      await page.mouse.move(width*.226,height*.45);await page.mouse.down();
      await page.mouse.move(width*.897,height*.486,{steps:12});await page.mouse.up();
      await page.mouse.wheel(0,-168);
      await snap(name+"-back",382);
    }
  }
  await next[tap]();await wait(901);
  assert.equal(await dialog.getAttribute("data-step"),"ignite");
  await next[tap]();await ready();
  assert.equal(await dialog.getAttribute("data-step"),"wave");
  await snap("lamp");await safe();
  const conf=await page.context().newCDPSession(page);
  if(touch){
    const move=(type,f)=>conf.send("Input.dispatchTouchEvent",{type,
      touchPoints:f?[{x:Math.round(width*f),y:Math.round(height*.51)}]:[]});
    await move("touchStart",.351);
    for(let d=36;d<=76;d+=5)await move("touchMove",d*.01);
    await move("touchEnd",0);
  }else{
    await page.mouse.move(width*.351,height*.482);await page.mouse.down();
    await page.mouse.move(width*.691,height*.464,{steps:12});await page.mouse.up();
  }
  await conf.detach();await wait(159);await ready();
  assert.equal(await dialog.getAttribute("data-step"),"bow_plant");
  for(let i=1;i<=3;i++){
    assert.match(await next.innerText(),/第[一二三]拜/);
    await next[tap]();
    await snap("salute"+i,509);
    if(i===3){
      await dialog.locator("[data-photo]")[tap]();
      await page.locator(".ys-postcard").waitFor();
      await snap("memory",197);
      if(!touch)await wait(3190);
      assert.deepEqual(await seen(),start);
      await page.locator(".ys-postcard button")[tap]();
    }
    await ready();
    if(i<3)assert.deepEqual(await seen(),start);
  }
  await snap("complete",244);await safe();
  assert.equal(await dialog.getAttribute("data-step"),"complete");
  const end=await seen();
  assert.deepEqual(end,[1,true,start[2],start[3],true]);
  await next[tap]();await waitClose();
  await snap("exit",524);
  assert.deepEqual(await seen(),end);
  if(!touch){
    await page.reload();
    await page.waitForFunction(()=>window.__yongheSanctuary);
    await page.locator("#arrival").waitFor({state:"detached"});
    await go();await snap("persists");
    assert.deepEqual((await seen()).slice(0,2),[1,true]);
  }
  await page.close();
  assert.deepEqual(errors,[]);
  console.log(width,"PASS",end);
 }
}finally{await browser.close()}
