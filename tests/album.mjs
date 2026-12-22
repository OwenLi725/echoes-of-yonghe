// Opens synthetic saves in isolated pages. Cover old profiles, new profiles,
// disabled storage, page navigation, orientation changes and the exported foldout.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {rolldown} from 'rolldown';

const url=new URL(process.argv[2]||"http://127.0.0.1:5190/");
url.searchParams.set("e2e","1");
assert(["localhost","127.0.0.1"].includes(url.hostname)||url.protocol==="file:");
const dir=process.argv[3]||".work/atelier/album";
const cases=(process.argv[4]||"classic,blocked,full,new").split(",");
mkdirSync(dir,{recursive:true});
const b=await rolldown({input:"./src/data/album.ts"});
const {output}=await b.generate({format:"esm"});await b.close();
const {sections}=await import("data:application/javascript;base64,"+Buffer.from(output[0].code).toString("base64"));
const ids=sections.flatMap(s=>s.list);
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-gl=angle','--use-angle=metal','--ignore-gpu-blocklist']});
const errors=[];
try{
 for(const mode of cases){
  const mock=mode==="full"||mode==="classic",mobile=mode==="blocked"||mode==="new";
  const page=await browser.newPage({viewport:mobile?{width:391,height:844}:{width:1324,height:797},locale:"zh-CN",hasTouch:mobile});
  page.setDefaultTimeout(8602);
  const hit=mobile?"tap":"click";
  const shot=async(name,delay=226)=>{
    await page.waitForTimeout(delay);
    await page.screenshot({path:join(dir,mode+"-"+name+".jpg"),quality:94});
  };
  const loc=s=>page.locator(s);
  const run=async s=>loc(s)[hit]();
  const state=()=>page.evaluate(()=>window.__yongheSanctuary.snapshot());
  page.on("pageerror",e=>errors.push(e.name+" "+e.message.slice(0,92)));
  if(mock)await page.addInitScript(({ids,mode})=>{
    if(sessionStorage.getItem("fixture"))return;
    sessionStorage.setItem("fixture","set");
    const op=indexedDB.open("YongheEchoWorld",1);
    op.onupgradeneeded=()=>op.result.createObjectStore("worldState");
    op.onsuccess=()=>{
      const db=op.result,tx=db.transaction("worldState","readwrite");
      const w=tx.objectStore("worldState");
      w.put("exhibition","active-owner");
      const discoveries={};
      for(const [i,id] of ids.entries()){
        if(["strand","listening","three_teas"].includes(id))continue;
        if(mode==="full"||i%4===0)discoveries[id]=Date.now()-i*31105159;
      }
      if(mode==="classic"){
        discoveries.noSuchSeal=784;
        discoveries.seven_wheels=1e27;
      }
      const saved={merit:564,teaBrewCount:5,echoScore:[4,3,9,17],beadRounds:2,discoveries};
      if(mode==="full")saved.teaLeaves=[Date.now()-39905583,Date.now()-17173612,Date.now()];
      w.put(saved,"owner:exhibition");
      tx.oncomplete=()=>db.close();
    };
  },{ids,mode});
  if(mode==="blocked")await page.addInitScript(()=>Object.defineProperty(window,"indexedDB",{value:undefined}));
  const ready=async()=>{
    await page.waitForFunction(()=>window.__yongheSanctuary);
    await loc("#arrival").waitFor({state:"detached",timeout:23000});
    await run('[data-testid="hud-journal-btn"]');
    await loc(".yx").waitFor();
  };
  await page.goto(url.href);
  await ready();
  const before=await state();
  const count=before.discoveries.length;
  assert.equal(count===40,mode==="full");
  assert.equal(before.discoveries.includes("three_teas"),mode==="full");
  assert.equal(before.discoveries.includes("strand"),mock);
  assert.equal(before.discoveries.includes("listening"),mock);
  assert(!before.discoveries.includes("noSuchSeal"));
  if(mode==="classic")assert(!before.discoveries.includes("seven_wheels"));
  assert.equal(await loc(".yx-total span").innerText(),"收印 "+count+" / 40");
  await shot("initial",401);
  const press=k=>page.keyboard.press(k);
  const chapter=i=>run('[data-scroll="'+i+'"]');
  const artwork=async()=>{
    const report=await loc(".yx").evaluate(el=>{
      const pic=el.querySelector(".yx-image img");
      // The selected seal deliberately has a taller backing impression.
      // Check the ink and the label against the actual button instead.
      const fault=[...el.querySelectorAll("button,.yx-total,.yx-heading,.yx-story p,.yx-row,.yx-tabs")].filter(t=>{
        if(!t.offsetWidth)return false;
        if(t.hasAttribute("data-seal")){
          const r=t.getBoundingClientRect();
          return [...t.children].some(k=>{
            const c=k.getBoundingClientRect();
            return c.left<r.left-2||c.top<r.top-2||c.right>r.right+2||c.bottom>r.bottom+2;
          });
        }
        return t.scrollWidth>t.clientWidth+2||t.scrollHeight>t.clientHeight+2;
      }).map(t=>[t.className||t.textContent,t.scrollWidth-t.clientWidth,t.scrollHeight-t.clientHeight]);
      return {oversize:el.scrollWidth>el.clientWidth+2,bad:fault,pic:pic.complete&&pic.naturalWidth>500};
    });
    assert.deepEqual(report,{oversize:false,bad:[],pic:true},mode+" "+JSON.stringify(report));
  };
  await chapter(0);
  await loc('[data-scroll="0"]').focus();
  await press("ArrowLeft");
  assert.equal(await loc('[data-scroll="4"]').getAttribute("aria-pressed"),"true");
  await press("PageDown");
  assert.equal(await loc('[data-scroll="0"]').getAttribute("aria-pressed"),"true");
  await loc("[data-seal]").first().focus();await press("End");await press("ArrowUp");
  const current=()=>loc('[data-seal][aria-pressed="true"]').getAttribute("data-seal");
  assert.equal(await current(),sections[0].list[3]);
  await press("Home");await press("ArrowLeft");
  assert.equal(await current(),sections[0].list[7]);
  await run('[data-foil="wishes"]');await run('[data-foil="discoveries"]');
  assert.equal(await current(),sections[0].list[7]);
  await run(".yx [data-info]");await shot("stats");
  assert.equal(await loc(".yx-inside dd").nth(1).innerText(),count+" / 40 枚");
  await press("Escape");await loc(".yx-inside").waitFor({state:"detached"});
  assert(await loc(".yx").isVisible());
  let found=0;
  for(const [i,{list}] of sections.entries()){
    await chapter(i);
    const visible=await loc("[data-seal]").evaluateAll(nodes=>nodes.map(b=>b.dataset.seal));
    assert.deepEqual(visible,list);
    found+=await loc(".yx-seals button.earned").count();
    if(mode==="full"||mode==="new"){
      for(const id of list){
        await run('[data-seal="'+id+'"]');
        assert.equal(await current(),id);
        assert((await loc(".yx-story p").textContent()).length>3);
      }
    }
    await shot("page"+i,335);
    await artwork();
  }
  assert.equal(found,count);
  if(mode==="full"||mode==="blocked"){
    const event=page.waitForEvent("download");
    await run("[data-print]");
    const dl=await event;
    assert.equal(dl.suggestedFilename(),"雍和拾音·五卷印谱.png");
    const file=join(dir,mode+".png");await dl.saveAs(file);
    const bytes=readFileSync(file);
    assert.equal(bytes.readUInt32BE(16),4498);assert.equal(bytes.readUInt32BE(20),1944);
    assert(bytes.length>500000);
  }
  const sizes=mobile?["320x568","568x320","360x800","844x390","430x932","667x375","712x990"]:
      ["715x790","960x540","1366x768","1024x704","834x1194","1280x641","1650x910"];
  for(const [i,dim] of sizes.entries()){
    const [width,height]=dim.split("x").map(Number);
    await page.setViewportSize({width,height});await page.waitForTimeout(113);
    await chapter(i%5);await shot(dim,319);await artwork();
    await run("[data-seal]:last-child");
    const canVisit=await loc("[data-travel]").isVisible();
    assert(canVisit);
  }
  await press("Escape");
  await loc(".yx").waitFor({state:"hidden"});
  await page.waitForTimeout(384);
  assert.equal((await state()).merit,before.merit);
  await page.reload();await ready();
  assert.equal((await state()).discoveries.length,count);
  assert.equal((await state()).merit,before.merit);
  console.log(mode,"PASS",count,"seals and",sizes.length,"rotations");
  await page.close();
 }
 assert.deepEqual(errors,[]);
} finally {await browser.close()}
