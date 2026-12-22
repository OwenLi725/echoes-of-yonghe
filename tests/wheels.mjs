 // Touch, arpeggio, direct hits, interruption, photographs and the same seven notes on foot.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
const base=new URL(process.argv[2]||"http://127.0.0.1:5190/");
assert(base.hostname==="127.0.0.1"||base.protocol==="file:");
base.search="?e2e=1";
const out=process.argv[3]||".work/atelier/wheel-review";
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
  const dialog=page.locator("dialog.wheel-room[open]");
  const tap=touch?"tap":"click";
  const coords=async(x,y)=>touch?page.touchscreen.tap(x,y):page.mouse.click(x,y);
  const seen=async()=>page.evaluate(()=>{
    const a=window.__yongheSanctuary.snapshot();
    return [a.sevenWheelsCount,a.discoveries.includes("seven_wheels")];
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
  const safe=async()=>{
    const bad=await dialog.evaluate(node=>[...node.querySelectorAll("button,.nv-head,.nv-nav,.nv-dock,.wr-line,p")]
      .filter(el=>{
        const r=el.getBoundingClientRect();
        return r.x<-.1||r.right>innerWidth+.1||r.top<0||r.bottom>innerHeight+.1||
          el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1;
      }).map(el=>el.textContent));
    assert.deepEqual(bad,[],width+" overflow");
  };
  const go=async(x=11.2,z=-18.943,angle=0)=>{
    await page.evaluate(([x,z,a])=>{const g=window.__yongheSanctuary;g.teleportTo(x,z);g.setOrbit(a,.155,8.223)},[x,z,angle]);
    await wait(726);
  };
  const frames=()=>page.evaluate(()=>window.__yongheSanctuary.wheelFrames());
  const press=key=>dialog.locator("[data-"+key+"]")[tap]();
  const end=async()=>{
    await press("exit");
    await page.locator(".wheel-room").waitFor({state:"detached"});
    await wait(253);
  };
  const ready=()=>page.waitForFunction(()=>window.__yongheSanctuary.wheelFrames().every(w=>w.speed<1.11),null,{timeout:12000});
  const count=async()=>+(await dialog.getAttribute("data-count"));
  const greeting=async blessed=>{
    await go(3.118,-17.8);
    const {head,seen}=await page.evaluate(()=>window.__yongheSanctuary.residentFrames().find(f=>f.id==="monk_qingfeng_court"));
    assert(seen&&head.x<width&&head.y<height);
    await coords(head.x,head.y);
    const talk=page.locator('dialog[data-mode="npc"][open]');
    await talk.waitFor({timeout:3600});
    assert.equal(await talk.locator("h1").innerText(),"清风法师");
    await page.waitForFunction(()=>{
      const c=document.querySelector("dialog[open] .yc-figure canvas");
      if(!c)return false;
        const g=c.getContext("2d");
        return g.getImageData(c.width/2,c.height*.414,1,1).data[3]===255&&g.getImageData(3,3,1,1).data[3]===0;
    });
    assert.equal((await talk.innerText()).includes("归来时有人留灯"),blessed);
    await snap(blessed?"blessing":"keeper",491);
    if(blessed)await talk.locator(".yc-responses .ys-btn-primary")[tap]();
    else await page.keyboard.press("Escape");
    await talk.waitFor({state:"hidden",timeout:2000});
    await wait(461);
  };
  if(width===391||!touch)await greeting(false);
  await go();await snap("courtyard");
  assert.match(await open.innerText(),/转经廊/);
  assert.deepEqual(await seen(),[0,false]);
  await open[tap]();await snap("room",463);await safe();
  const drums=await frames();
  assert(drums.every(d=>d.visible));
  const at=i=>coords(drums[i].x,drums[i].y);
  // Read the response from the very same input event, including when
  // the GPU is still busy with the preceding paint.
  await dialog.evaluate(box=>{
    box.addEventListener("pointerdown",()=>{
      box.dataset.initialCount=box.dataset.count;
    },{once:true});
  });
  await at(5);await wait(130);
  assert.equal(await dialog.getAttribute("data-initial-count"),"1",width+" first touch");
  assert.equal(await count(),1,width+" sixth wheel");
  assert((await frames())[5].speed>5.8);
  await snap("sixth");
  await press("study");
  await snap("inlay",686);await safe();
  assert.equal(await dialog.getAttribute("data-visit"),"5");
  await press('metal="6"');
  await snap("lotus",666);
  await coords(width*.5,height*.48);await wait(111);
  assert((await frames())[6].speed>5);
  await press("photo");await page.locator(".ys-postcard").waitFor();
  await snap("card",433);
  await page.locator(".ys-postcard button")[tap]();
  await press("long");await wait(943);
  await press("passage");await wait(213);
  await end();await wait(1021);
  assert.deepEqual(await seen(),[0,false]);
  await open[tap]();await wait(416);
  if(touch){
    const conf=await page.context().newCDPSession(page);
    const move=(type,p)=>conf.send("Input.dispatchTouchEvent",{type,
      touchPoints:p?[{x:Math.round(p.x),y:Math.round(p.y)}]:[]});
    await move("touchStart",drums[6]);
    await move("touchMove",drums[3]);
    await move("touchMove",drums[0]);
    await move("touchEnd");
    await conf.detach();
  }else{
    await page.mouse.move(drums[0].x,drums[0].y);await page.mouse.down();
    await page.mouse.move(drums[6].x,drums[6].y,{steps:1});await page.mouse.up();
  }
  await snap("turn",145);
  assert.equal(await count(),7,width+" missing wheels");
  assert.deepEqual(await seen(),[1,true]);
  await at(1);await page.keyboard.press("3");await at(2);await wait(88);
  assert.deepEqual(await seen(),[1,true]);
  await safe();
  await press("keeper");
  await page.locator(".wheel-room").waitFor({state:"detached"});
  await snap("guide",568);
  const visit=page.locator('dialog[data-mode="npc"][open]');
  await visit.waitFor({timeout:5704});
  assert.equal(await visit.locator("h1").innerText(),"清风法师");
  assert.match(await visit.locator(".yc-aside").innerText(),/归来时有人留灯/);
  await snap("blessing",462);
  await page.keyboard.press("Escape");await wait(520);
  if(width===391||!touch){
    await page.reload();await page.waitForFunction(()=>window.__yongheSanctuary);
    await page.locator("#arrival").waitFor({state:"detached"});
    await greeting(true);
    await go();
    assert.deepEqual(await seen(),[1,true]);
    if(!touch){
      const metal=(await frames())[1];
      await coords(metal.x,metal.y);await wait(271);
      const speeds=(await frames()).map(w=>w.speed>0);
      assert.deepEqual(speeds,[false,true,false,false,false,false,false]);
    }
    await open[tap]();await wait(457);
    assert(await dialog.locator("[data-keeper]").isVisible());
    await press("passage");
    await snap("assist",631);
    await wait(1122);
    assert.deepEqual(await seen(),[2,true]);
    await end();
    if(!touch){
      await go(3.946,-19.347,0);
      await ready();
      await page.keyboard.down("d");
      await page.waitForFunction(()=>window.__yongheSanctuary.snapshot().playerWorldPos.x>16.531,null,{timeout:6300});
      await page.keyboard.up("d");
      await snap("pass");
      assert.deepEqual(await seen(),[3,true]);
    }
  }
  console.log(width,"PASS",await seen());
  await page.close();assert.deepEqual(errors,[]);
 }
}finally{await browser.close()}
