// Local synthetic profiles only. Check both sources of food against the
// live shoal, then reopen the journal using the regular HUD and saved data.
import {chromium} from "playwright";
import {mkdirSync} from "node:fs";
import {join} from "node:path";
import assert from "node:assert/strict";
const base=new URL(process.argv[2]||"http://127.0.0.1:5190/");
assert(["localhost","127.0.0.1"].includes(base.hostname)||base.protocol==="file:");
base.searchParams.set("e2e","1");
const folder=process.argv[3]||".work/atelier/carp";
const cases=(process.argv[4]||"grow,phone,full,blocked,keys").split(",");
mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,args:["--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"]});
const errors=[];
try{
 for(const mode of cases){
  const mobile=mode==="phone"||mode==="blocked",blocked=mode==="blocked",full=mode==="full"||mode==="keys";
  const start=blocked?[320,568]:mobile?[391,844]:mode==="keys"?[1024,724]:[1250,790];
  const p=await browser.newPage({viewport:{width:start[0],height:start[1]},hasTouch:mobile,isMobile:mobile,locale:"zh-CN"});
  const loc=s=>p.locator(s),act=mobile?"tap":"click",go=s=>loc(s)[act]();
  const delay=n=>p.waitForTimeout(n),key=k=>p.keyboard.press(k);
  const snap=async(label,n=194)=>{
    await delay(n);await p.screenshot({path:join(folder,mode+"-"+label+".jpg"),quality:93});
  };
  p.setDefaultTimeout(9000);
  p.on("pageerror",e=>errors.push(e.name));
  p.on("console",m=>{if(m.type()==="error"&&/shader/i.test(m.text()))errors.push("shader error")});
  if(blocked)await p.addInitScript(()=>Object.defineProperty(window,"indexedDB",{value:undefined}));
  else await p.addInitScript(full=>{
    if(sessionStorage.getItem("planted"))return;
    sessionStorage.setItem("planted","yes");
    const now=Date.now();
    const put=(name,store,value)=>{
      const op=indexedDB.open(name,1);
      op.onupgradeneeded=()=>op.result.createObjectStore(store);
      op.onsuccess=()=>{
        const db=op.result,tx=db.transaction(store,"readwrite"),data=tx.objectStore(store);
        if(store==="worldState")data.put("fish-study","active-owner");
        data.put(value,"owner:fish-study");tx.oncomplete=()=>db.close();
      };
    };
    put("YongheEchoWorld","worldState",{merit:full?249:17,discoveries:{realm_archway:now,pond_visit:now}});
    const examples=Array.from({length:5},(_,i)=>({
      id:"sample"+i,text:i===0?"愿荷叶上有一滴水。":i===1?"晚晴":"半亩方塘一鉴开，天光云影共徘徊。".repeat(4),
      createdAtMs:now-5*86400000-i*630000,style:["jade","pink","gold","ivory"][i%4],
      expiresAtMs:now-2*86400000,fulfilledAtMs:i===1?now-264000:undefined,
      fulfilledNote:i===1?"五月里听到了蝉声。":"",ascendedAtMs:i===2?now-43000:undefined
    }));
    put("YongheEchoWishBook","privateWishes",examples);
  },full);
  const ready=async()=>{
    await p.waitForFunction(()=>window.__yongheSanctuary);
    await loc("#arrival").waitFor({state:"detached",timeout:24000});
  };
  const shoal=()=>p.evaluate(()=>window.__yongheSanctuary.shoalFrames());
  const state=()=>p.evaluate(()=>window.__yongheSanctuary.snapshot());
  const open=async()=>{
    await go('[data-testid="hud-journal-btn"]');
    await go('[data-foil="wishes"]');
    await loc(".wl").waitFor();
  };
  const choose=async side=>{
    if(await loc(".wl-jump").isVisible())await go('[data-side-tab="'+side+'"]');
    if(side==="pond")await loc("canvas[data-lit]").waitFor();
  };
  const fits=async small=>{
    const bad=await loc(".wl").evaluate(book=>[...book.querySelectorAll(".wl-pond,.wl-letter,.wl [type=button],.wl-name,.wl-id,.wl-entry,blockquote")]
      .filter(el=>el.clientWidth>0&&el.scrollWidth>el.clientWidth+2).map(el=>el.className||el.tagName));
    assert.deepEqual(bad,[]);
    if(!small)return;
    const b=await loc("#ys-j-feed-koi").boundingBox(),r=await loc(".wl-pond").boundingBox();
    assert(b.y+b.height<=r.y+r.height+1,JSON.stringify([b,r]));
  };
  const rename=async value=>{
    await go("[data-edit]");
    const field=loc("#wl-caption");
    await field.fill(value);
    if(mode==="keys")await key("Enter");else await go("[data-keep]");
    await loc(".wl-species").waitFor();
    assert.equal(await loc(".wl-species h3").textContent(),value);
  };
  const stamp=()=>loc(".wl canvas").evaluate(el=>{
    const g=el.getContext("2d"),bytes=g.getImageData(180,120,360,240).data;
    let h=0,bright=0,teal=0;
    for(let i=0;i<bytes.length;i+=12){
      if(bytes[i+3]===255&&bytes[i]>128)bright++;
      if(bytes[i]<bytes[i+1]&&bytes[i+1]>46)teal++;
      h=(h*31+bytes[i]+bytes[i+2])|0;
    }
    return {h,bright,teal};
  });
  await p.goto(base.href);await ready();await open();await snap("initial",509);
  if(!blocked){
    const entries=loc(".wl-entry");
    assert.equal(await entries.count(),5);
    assert.match(await entries.first().innerText(),/已收进愿簿/);
    const input=loc('.wl-find input');
    await input.fill("蝉声");
    assert.equal(await loc(".wl-entry:visible").count(),1);
    await go("[data-shut]");
    assert(!(await loc("body").textContent()).includes("蝉声"));
    assert.equal(await entries.count(),0);
    await go("[data-shut]");
    assert.equal(await loc(".wl-entry:visible").count(),5);
    await loc("[data-write]").first()[act]();
    await loc(".wl-edit textarea").fill("试写");
    await key("Escape");
    await loc(".wl-edit").waitFor({state:"detached"});
    assert(await loc(".wl").isVisible());
  }else assert.match(await loc(".wl-private").innerText(),/只在本页/);
  await choose("pond");await snap("pool",405);await fits(true);
  const startShoal=await shoal();
  assert.equal(startShoal.length,full?9:3);
  const poses=new Set();
  for(let i=0;i<startShoal.length;i++){
    if(i){
      if(mode==="keys")await key("ArrowRight");
      else await go('[data-fish="'+i+'"]');
    }
    if(!i&&mode==="keys")await loc('[data-fish="0"]').focus();
    await delay(447);
    assert.equal(await loc('[data-fish][aria-pressed="true"]').getAttribute("data-fish"),String(i));
    const {h,bright,teal}=await stamp();assert(bright>450&&teal>4400,i+" empty pane "+[bright,teal]);poses.add(h);
    if(full)await snap("visitor"+i,0);
  }
  assert.equal(poses.size,startShoal.length);
  await go(".wl-water");await snap("ripples",374);
  await go('[data-fish="0"]');
  await rename("墨色与晴光");
  await go("[data-edit]");await loc("#wl-caption").fill("不保存");await key("Escape");
  assert.equal(await loc(".wl-species h3").textContent(),"墨色与晴光");
  await go("#ys-j-feed-koi");
  await snap("meal",445);
  const after=await shoal();
  assert.equal(after.length,full?9:blocked?3:4);
  const check=(a,b)=>{
    assert.equal(b.meals,a.meals+1);
    assert.equal(b.size,Math.round((a.size+.015)*1000)/1000);
    assert(b.scale>a.scale);
  };
  startShoal.forEach((k,i)=>check(k,after[i]));
  if(after.length>startShoal.length)assert.equal(after.at(-1).meals,0);
  assert.equal(await loc("[data-fish]").count(),after.length);
  await loc("#ys-j-feed-koi:enabled").waitFor();
  if(blocked)assert.match(await loc(".wl-tail span").textContent(),/只留在本页/);
  if(mode==="full"||mode==="phone"){
    for(const [width,height] of [[320,568],[568,320],[844,390],[391,844],[1366,768],[768,1024]]){
      await p.setViewportSize({width,height});await delay(194);
      await choose("pond");await snap(width,352);await fits(true);
    }
  }
  await go("[data-pond]");await delay(643);
  assert.equal((await state()).inPondMode,true);
  assert(!(await loc("body").textContent()).includes("愿荷叶上有一滴水"));
  assert(!(await loc("body").textContent()).includes("墨色与晴光"));
  await go('[data-testid="pond-feed-btn"]');
  const live=await shoal();
  after.forEach((k,i)=>check(k,live[i]));
  await snap("shared",763);
  await go('[data-testid="pond-back-btn"]');await delay(432);
  await p.reload();await ready();await open();await choose("pond");await delay(418);
  const last=await shoal();
  if(blocked)assert.deepEqual(last,startShoal);else assert.deepEqual(last,live);
  assert.equal(await loc(".wl-species h3").textContent(),blocked?"朱砂":"墨色与晴光");
  await snap("restored");
  await go('[data-foil="discoveries"]');await loc(".yx").waitFor();
  assert.equal(await loc(".wl").count(),0);
  await key("Escape");
  await p.close();
  console.log(mode,"PASS",startShoal.length,"to",live.length,"fish, feeding at both entries");
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
