import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync,readFileSync} from "node:fs";
const base=new URL(process.argv[2]||"http://127.0.0.1:5190/");
assert(base.hostname==="127.0.0.1"||base.protocol==="file:");
base.search="?e2e=1";
const out=process.argv[3]||".work/atelier/sound-review";
const widths=(process.argv[4]||"1260,391,844,320,568").split(",").map(Number);
const spots=[[0,40],[0,17],[11.82,1.2],[0,-31.6]];
const headings=["wind","water","bell","wood"];
const mode=process.argv[5]||"full";
const season=process.argv[6]||"";
const glass=season==="winter";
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
  page.on("pageerror",e=>{errors.push(e.name);console.log("page",e.name,e.message.split("?")[0].slice(0,129))});
  page.on("console",m=>{if(m.type()==="error"&&!/ws:|Vite|WebSocket|token/i.test(m.text()))errors.push("console")});
  page.on("crash",()=>errors.push("crash"));
  if(mode==="quiet")await page.emulateMedia({reducedMotion:"reduce"});
  const ready=async()=>{
    await page.goto(base.href);
    await page.waitForFunction(()=>window.__yongheSanctuary);
    await page.locator("#arrival").waitFor({state:"detached",timeout:23500});
    page.setDefaultTimeout(5600);
  };
  await ready();
  if(season){
    await page.getByTestId("hud-settings-btn").click();
    await page.locator('[data-season="'+season+'"]').click();
    await page.keyboard.press("Escape");
    assert.equal(await page.evaluate(()=>window.__yongheSanctuary.snapshot().season),season);
  }
  if(mode==="quiet")await page.locator("#ys-top-mute-btn").evaluate(b=>b.click());
  const wait=ms=>page.waitForTimeout(ms);
  const loc=css=>page.locator(css);
  const tap=async css=>touch?loc(css).tap():loc(css).click();
  const check=async(at,ms=288)=>{
    await wait(ms);
    const faults=await page.evaluate(()=>{
      const rect=e=>e.getBoundingClientRect();
      const dlg=document.querySelector(".ej-dialog");
      const issues=[];
      const live=dlg.classList.contains("ej-live");
      if(!dlg.open)issues.push("closed");
      if(dlg.scrollWidth>dlg.clientWidth+2){
        const f=Array.from(dlg.querySelectorAll("*")).find(e=>rect(e).x>=innerWidth-.2);
        issues.push("overflow-x "+dlg.scrollWidth+" "+(f?.className??""));
      }
      const msg=dlg.querySelector(".ej-notice");
      if(live&&msg?.textContent&&(rect(msg).x<0||rect(msg).right>innerWidth))issues.push("message");
      if(live&&dlg.scrollHeight>dlg.clientHeight+1)issues.push("overflow-y");
      for(const e of dlg.querySelectorAll(".ej-actions button,.ej-pads span,.ej-solo span,.ej-close,.ej-scene,.ej-remix")){
        const r=rect(e);
        if(!r.width)continue;
        const x=r.x+r.width/2,y=r.y+r.height/2;
        if(x<0||x>innerWidth||y<0||y>innerHeight){
          if(live||dlg.scrollHeight===dlg.clientHeight)issues.push("outside "+e.className);
          continue;
        }
        if(e.closest("button")&&!e.closest("button").contains(document.elementFromPoint(x,y)))
          issues.push("overlap "+(e.className||e.textContent));
      }
      return issues;
    });
    await page.screenshot({path:out+"/"+width+"-"+at+".jpg",quality:92});
    if(faults.length){console.log(at,faults);errors.push({width,at,faults})}
  };
  const jump=async i=>{
    await page.evaluate(({pair,dark})=>{
      const g=window.__yongheSanctuary;
      g.teleportTo(...pair);
      if(dark)g.setAtmosphere("night","sunny");
    },{pair:spots[i],dark:mode==="night"});
    await wait(93);
  };
  const walking=mode==="walk";
  if(!walking)await jump(0);
  await tap("#echo-open");
  await check("route");
  await tap('[data-do="travel"]');
  for(let i=0;i<4;i++){
    await loc(".ej-play-"+i).waitFor({timeout:30000});
    if(i===1){
      if(season){
        assert.equal(await loc("#ej-title").textContent(),glass?"琉璃听雪":"莲池听雨");
        assert.match(await loc(".ej-dock p").textContent(),glass?/三盏莲灯/:/三朵莲花/);
        assert.deepEqual((await loc(".ej-pads .ej-pad").allTextContents()).map(s=>s.trim()),
          (glass?["左灯","中灯","右灯"]:["左莲","中莲","右莲"]).map((label,i)=>(i+1)+label));
      }
      await check("drop",443);
      await page.waitForFunction(()=>document.querySelector(".ej-tip").textContent.includes("轮到你了"));
    }
    await check(headings[i],180);
    if(mode==="quiet"){
      assert.match(await loc(".ej-notice").textContent(),/静音/);
      if(touch){
        await page.setViewportSize({width:height,height:width});
        await check(headings[i]+"-turned",374);
        await page.setViewportSize({width,height});await wait(324);
      }
    }
    if(i===0){
      const line=await loc(".ej-pads .ej-pad").evaluateAll(a=>a.map(b=>{
        const r=b.getBoundingClientRect();return [r.x+r.width*.5,r.y+r.height*.47];
      }));
      if(touch){
        await tap('[data-note="0"]');await tap('[data-note="0"]');
        assert.match(await loc(".ej-tip").textContent(),/已经/);
        await tap('[data-note="1"]');await tap('[data-note="2"]');
      }else{
        await page.mouse.move(...line[0]);await page.mouse.down();
        await page.mouse.move(...line[2],{steps:mode==="quiet"?1:12});await page.mouse.up();
      }
    }
    if(i===1){
      await tap('[data-note="0"]');
      assert.match(await loc(".ej-tip").textContent(),glass?/再听.*下一盏/:/再听/);
      for(const n of [2,0,1]){await tap('[data-note="'+n+'"]');await wait(83)}
    }
    if(i===2){
      const b=await loc(".ej-solo").boundingBox();
      await page.mouse.move(b.x+b.width*.5,b.y+b.height*.48);
      if(mode==="quiet"){
        await page.mouse.down();
        await wait(199);
        await loc(".ej-solo").dispatchEvent("pointercancel");
        await page.mouse.up();
        assert.equal(await loc(".ej-lit").count(),0);
      }
      await page.mouse.down();await wait(659);await check("pull",93);
      await page.mouse.up();
      await tap('[data-note="0"]');
      await loc(".ej-solo").click({delay:434});
    }
    if(i===3){
      await tap(".ej-solo");await wait(175);await tap(".ej-solo");
      await wait(911);await tap(".ej-solo");
    }
    await loc('[data-do="next"]').waitFor();
    await check(headings[i]+"-seal",165);
    if(!walking&&i<3)await jump(i+1);
    await tap('[data-do="next"]');
  }
  await check("music",672);
  const title=await loc("#ej-title").textContent();
  const download=async(key,ext)=>{
    const dest=out+"/"+width+"-"+key+"."+ext;
    const event=page.waitForEvent("download",{timeout:18000});
    await tap('[data-do="'+key+'"]');
    const dl=await event;
    assert(dl.suggestedFilename().includes(title));
    await dl.saveAs(dest);return readFileSync(dest);
  };
  if(mode!=="light"&&mode!=="night"){
    const wav=await download("wave","wav");
    assert.equal(wav.toString("ascii",0,4),"RIFF");
    assert.equal(wav.readUInt16LE(22),2);
    assert.equal(wav.readUInt32LE(24),44100);
    assert.equal(wav.readUInt32LE(40),wav.length-44);
    let left=0,right=0,lr=0,peak=0,dc=0,tail=0;
    for(let i=44;i<wav.length;i+=4){
      const l=wav.readInt16LE(i),r=wav.readInt16LE(i+2);
      left+=l*l;right+=r*r;lr+=l*r;dc+=l+r;
      peak=Math.max(peak,Math.abs(l),Math.abs(r));
      if(i>wav.length-100)tail=Math.max(tail,Math.abs(l),Math.abs(r));
    }
    const n=(wav.length-44)/4;
    const rho=lr/Math.sqrt(left*right);
    const rms=Math.sqrt((left+right)/(2*n));
    console.log(width,"seconds",(n/44100).toFixed(3),"correlation",rho.toFixed(4),"rms",Math.round(rms),"peak",peak);
    assert(rho<.998&&rho>0&&Math.abs(dc/n)<10&&peak<=28400&&tail<=9&&rms>1000);
    const leaf=await download("leaf","png");
    assert.equal(leaf.readUInt32BE(16),1800);assert.equal(leaf.readUInt32BE(20),2250);
    assert(leaf.length>500000);
    await check("printed");
  }
  await tap('[data-do="listen"]');
  assert.match(await loc('[data-do="listen"]').textContent(),/再听/);
  await tap('[data-do="listen"]');await wait(421);
  await page.keyboard.press("Escape");
  await page.reload();
  await loc("#arrival").waitFor({state:"detached",timeout:23800});
  if(season)assert.equal(await page.evaluate(()=>window.__yongheSanctuary.snapshot().season),season);
  await tap("#echo-open");
  assert.equal(await loc("#ej-title").textContent(),title);
  await tap('[data-do="route"]');await check("again");
  await tap('[data-do="close"]');
  console.log(width,title,errors.length,"faults");
  await page.close();
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
