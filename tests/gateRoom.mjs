// Gate controls, the mounted instrument, photography, response, cancellation and a return visit.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
const base=new URL(process.argv[2]||"http://127.0.0.1:5190/");
assert(base.hostname==="127.0.0.1"||base.protocol==="file:");
base.search="?e2e=1";
const out=process.argv[3]||".work/atelier/welcome-review";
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
  const dialog=page.locator("dialog.gate-room[open]");
  const tap=touch?"tap":"click";
  const coords=async(x,y)=>touch?page.touchscreen.tap(x,y):page.mouse.click(x,y);
  const seen=async()=>page.evaluate(()=>{
    const a=window.__yongheSanctuary.snapshot();
    return a.discoveries.includes("four_strings");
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
    const bad=await dialog.evaluate(node=>[...node.querySelectorAll("button,.nv-head,.nv-nav,.nv-dock,.gp-console,p")]
      .filter(el=>{
        const r=el.getBoundingClientRect();
        return r.x<-.1||r.right>innerWidth+.1||r.top<0||r.bottom>innerHeight+.1||
          el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1;
      }).map(el=>el.textContent));
    assert.deepEqual(bad,[],width+" overflow");
  };
  const go=async(x=0,z=2.61,angle=0)=>{
    await page.evaluate(([x,z,a])=>{const g=window.__yongheSanctuary;g.teleportTo(x,z);g.setOrbit(a,.155,8.223)},[x,z,angle]);
    await wait(726);
  };
  const frames=()=>page.evaluate(()=>window.__yongheSanctuary.wireFrames());
  const press=key=>dialog.locator("[data-"+key+"]:visible")[tap]();
  const end=async()=>{
    await press("exit");
    await page.locator(".gate-room").waitFor({state:"detached"});
    await wait(253);
  };
  const select=(name,snapName=name,ms=822)=>async()=>{
    await press(name);await snap(snapName,ms);await safe();
  };
  const study=id=>select("study="+id,id)();
  await go();await snap("walk");
  assert.match(await open.innerText(),/雍和门/u);
  assert.equal(await seen(),false);
  await open[tap]();await snap("smile",897);await safe();
  if(!touch){
    await study("robe");
    await page.mouse.move(641,397);await page.mouse.down();
    await page.mouse.move(346,426,{steps:9});await page.mouse.up();
    await snap("portrait",238);
  }
  await select("tab=eastKing","eastKing",249)();
  if(!touch||width===391){
    await study("southKing");await study("westKing");await study("northKing");
    await press("photo");await page.locator(".ys-postcard").waitFor();
    await snap("card",417);
    await page.locator(".ys-postcard button")[tap]();
  }
  await select("tab=strings","strings",611)();
  await study("pegs");await study("strings");
  const wire=await frames();
  assert.equal(wire.length,4);
  assert(wire.every(p=>p.visible&&p.x>=0&&p.x<width&&p.y>=0&&p.y<height));
  assert(wire[3].x-wire[0].x>16);
  await coords(wire[2].x,wire[2].y);
  await wait(77);
  assert.match(await dialog.locator("[role=status]").innerText(),/E\s/);
  await press("clear");
  if(touch) {
    const session=await page.context().newCDPSession(page);
    const touchMove=(type,w)=>session.send("Input.dispatchTouchEvent",{type,
      touchPoints:w?[{x:Math.round(w.x),y:Math.round(w.y)}]:[]});
    await touchMove("touchStart",wire[0]);
    await touchMove("touchMove",wire[1]);
    await touchMove("touchMove",wire[3]);
    await touchMove("touchEnd");
    await session.detach();
  }else{
    await page.mouse.move(wire[0].x-45,wire[0].y);await page.mouse.down();
    await page.mouse.move(wire[3].x+45,wire[3].y,{steps:2});await page.mouse.up();
  }
  await snap("swept",59);
  assert.match(await dialog.locator("[role=status]").innerText(),/下一弦 3/);
  await press("clear");
  await press("listen");await wait(632);
  if(!touch)await wait(3257);
  else await press("listen");
  assert.equal(await seen(),false);
  const melody=[1,2,3,4,3,2,3,1];
  for(const i of [2,...melody]){
    if(touch)await press("string='"+(i-1)+"'");
    else await page.keyboard.press(String(i));
    await wait(83);
  }
  assert.equal(await seen(),true);
  await snap("song",114);await safe();
  await press("repeat");
  await wait(203);
  assert.equal(await dialog.locator("[data-repeat]").innerText(),"停止");
  await end();await wait(260);
  await go(-4.43,-4.49,1.57);
  assert.match(await open.innerText(),/琵琶/u);
  await open[tap]();await snap("return",595);
  assert.equal(await dialog.getAttribute("data-subject"),"pegs");
  await end();
  if(!touch||width===391){
    await page.reload();
    await page.waitForFunction(()=>window.__yongheSanctuary);
    assert.equal(await seen(),true);
  }
  console.log(width,"PASS",wire.map(p=>Math.round(p.x)),await seen());
  await page.close();assert.deepEqual(errors,[]);
 }
}finally{await browser.close()}
