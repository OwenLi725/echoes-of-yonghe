// Play the previous build and its successor on a single browser origin.
// No modification of storage, clock or world state outside normal gameplay.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync,readFileSync} from "node:fs";
import {createHash} from "node:crypto";

const base=new URL(process.argv[2]||"http://127.0.0.1:5190/");
assert(base.hostname==="127.0.0.1"||base.protocol==="file:");
base.search="?e2e=1";
const folder=process.argv[3]||".work/atelier/press";
const scenarios=(process.argv[4]||"play,rotate,night,keys,blocked").split(",");
const previous=process.argv[5]&&new URL(process.argv[5]);
mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,args:process.platform==="darwin"?
  ["--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[];
const sizes=[[1280,790],[391,844],[844,391],[320,568],[568,320],[768,1024],[1024,768],[667,375],[375,667],[874,485]];
const plants=["orchid","bamboo","mum","plum"];
try{
  for(const scene of scenarios){
    const small=scene==="blocked"||scene==="night",old=scene.startsWith("legacy");
    const page=await browser.newPage({viewport:{width:small?391:1320,height:small?844:814},
      locale:"zh-CN",hasTouch:true,acceptDownloads:true,reducedMotion:scene==="keys"?"reduce":"no-preference"});
    if(scene==="blocked")await page.addInitScript(()=>Object.defineProperty(window,"indexedDB",{value:undefined}));
    const q=s=>page.locator(s);
    const event=async(key,n=1)=>{for(let i=0;i<n;i++)await page.keyboard.press(key)};
    const dial=kind=>q('[data-press="'+kind+'"]');
    const plant=k=>q('[data-plant="'+k+'"]');
    const pen=page.getByTestId("stele-dab-btn");
    const snap=()=>page.evaluate(()=>window.__yongheSanctuary.snapshot());
    const shot=async(name,t=202)=>{
      await page.waitForTimeout(t);
      await page.screenshot({path:folder+"/"+scene+"-"+name+".jpg",quality:93});
    };
    const canvas=q("#ys-stele-canvas");
    const digest=()=>canvas.evaluate(el=>{
      const a=el.getContext("2d").getImageData(0,0,el.width,el.height).data;
      let h=19;for(const x of a)h=Math.imul(h,31)+x|0;return h;
    });
    page.on("pageerror",e=>errors.push(e.name));
    async function arrive(url=base.href){
      await page.goto(url);
      await page.waitForFunction(()=>window.__yongheSanctuary);
      await q("#arrival").waitFor({state:"detached"});
      await page.evaluate(night=>{
        const g=window.__yongheSanctuary;
        if(night)g.setAtmosphere("night","snow");
        g.teleportTo(-34.5,-34.5);
        g.setOrbit(.213,.19,6.8);
      },scene==="night");
      await q("#ys-station-cta").waitFor({state:"visible"});
    }
    async function open(){
      await q("#ys-station-cta").click();
      await pen.waitFor({timeout:3400});
      await page.waitForTimeout(372);
    }
    async function finish(){
      await pen.focus();
      let n=0;
      while(await pen.textContent()!=="保存拓片"&&n++<35)await event("Enter");
      assert(n<=35);
      return n;
    }
    async function close(){
      await event("Escape");await q('dialog[data-mode="stele"]').waitFor({state:"hidden"});
      await page.waitForTimeout(430);
    }
    async function middle(){
      const box=await canvas.boundingBox();
      const session=await page.context().newCDPSession(page);
      const touch=(type,x=0,y=0)=>session.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchCancel"?[]:
        [{x:box.x+box.width*x,y:box.y+box.height*y}]});
      await touch("touchStart",.39,.24);
      for(let i=1;i<=16;i++)await touch("touchMove",.39+.19*(i/16),.24+i*.027);
      await touch("touchCancel");await session.detach();
    }
    async function download(loc,name,repeat=false){
      const [item]=await Promise.all([page.waitForEvent("download",{timeout:4600}),loc.click()]);
      assert.equal(item.suggestedFilename(),"雍和拾音·"+name+".png");
      const dest=folder+"/"+scene+"-"+name+(repeat?"-again":"")+".png";
      await item.saveAs(dest);
      const bytes=readFileSync(dest);
      assert(bytes.length>121000);
      if(name==="四时拓屏")assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[3480,1440]);
      return createHash("sha256").update(bytes).digest("hex");
    }
    if(old){
      assert(previous&&previous.hostname==="127.0.0.1"&&base.hostname==="127.0.0.1");
      const root=base.origin+"/earlier-edition/";
      await page.route(root+"**",async route=>{
        const relative=route.request().url().slice(root.length);
        const url=new URL(relative,previous);
        assert.equal(url.origin,previous.origin);
        const response=await route.fetch({url:url.href,maxRetries:2});
        await route.fulfill({response});
      });
      await arrive(root+"?e2e=1");await open();
      await middle();
      if(scene==="legacyDone")await finish();
      await shot("earlier");
      const reference=await digest(),s=await snap();
      assert(s.steleRubProgress>0&&s.steleRubProgress<=1);
      assert.equal(s.steleRubProgress===1,scene==="legacyDone");
      await close();
      await arrive();await open();
      assert.equal((await snap()).steleRubProgress,s.steleRubProgress);
      assert.equal(await plant("bamboo").getAttribute("aria-pressed"),"true");
      await q(".ink-original").click();
      await shot("restored");
      assert.equal(await digest(),reference,"pixel-exact legacy sheet");
      await finish();
      await shot("signed");
      console.log(scene,s.steleRubProgress.toFixed(5),reference,"identical");
      await close();await page.close();
      continue;
    }
    await arrive();await open();
    const before=await snap();
    await shot("first");
    async function checkLayout(){
      await page.waitForTimeout(166);
      const misaligned=await page.evaluate(()=>{
        const result=[];
        const root=document.querySelector('dialog[data-mode="stele"]');
        for(const el of root.querySelectorAll('button, h1, h2, p, .ink-field, #ys-stele-canvas')){
          const {width,height,left,right,top,bottom,x,y}=el.getBoundingClientRect();
          if(width<1||height<1)continue;
          const under=document.elementFromPoint(x+width*.5,y+height*.5);
          const blocked=el.matches("button,canvas")&&!el.contains(under);
          if(left<-.6||right>innerWidth+.6||top<-.6||bottom>innerHeight+.6||blocked||
              el.matches("button")&&(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)){
            result.push([el.innerText?.trim().slice(0,20)||el.id||el.className,blocked,x,y,width,height]);
          }
        }
        return result;
      });
      assert.deepEqual(misaligned,[]);
    }
    if(scene==="rotate"){
      const partial=await digest();
      await middle();
      const paused=await digest();assert.notEqual(paused,partial);
      for(const mode of ["desk","stone","mount"]){
        await dial(mode).click();
        for(const [width,height] of sizes){
          await page.setViewportSize({width,height});
          await shot(mode+"-"+width+"x"+height,323);await checkLayout();
          if(mode==="desk")assert.equal(await digest(),paused);
        }
        console.log("rotations",mode,sizes.length);
      }
    }else if(scene==="keys"||scene==="night"){
      await dial("stone").click();
      for(let i=0;i<4;i++){
        const k=plants[(1+i)%4];
        await shot(k,892);
        await checkLayout();
        assert.equal(await plant(k).getAttribute("aria-pressed"),"true");
        await event("ArrowRight");
      }
      await event("=");await event("ArrowRight",3);await event("ArrowLeft",2);
      await shot("around",1006);
      await event("0");
      const r=await q(".ink-orbit").boundingBox();
      await page.mouse.move(r.x+r.width*.53,r.y+r.height*.43);
      await page.mouse.down();
      await page.mouse.move(r.x+r.width*.17,r.y+r.height*.58,{steps:19});
      await page.mouse.up();await page.mouse.wheel(0,-133);
      await shot("near",679);
      await dial("mount").click();await shot("mount",519);
      assert.equal(await q(".ink-file").isVisible(),false);
      await q(".ink-return").click();await finish();
      await shot("completed");
    }else{
      await middle();
      const part=await digest(),p=(await snap()).steleRubProgress;
      assert(p>0&&p<1);
      await plant("plum").click();
      await middle();
      assert.equal((await snap()).steleRubProgress,p);
      await q("[data-dye=pine]").click();
      await q("[data-cut=leaf]").click();
      const plum=await digest();
      assert.notEqual(part,plum);
      await close();
      if(scene!=="blocked")await arrive();
      await open();
      assert.equal(plum,await digest());
      for(const [i,k] of plants.entries()){
        await plant(k).click();
        if(i===1)assert.equal(part,await digest());
        if(i===3)assert.equal(plum,await digest());
        const dye=["indigo","soot","ochre","pine"][i],stamp=["round","square","square","leaf"][i];
        await q("[data-dye="+dye+"]").click();
        await q("[data-cut="+stamp+"]").click();
        await finish();await checkLayout();
        const metrics=await snap();
        assert.equal(metrics.discoveries.includes("stele_rubbing"),true);
        assert.equal(metrics.discoveries.includes("garden_blocks"),i===3);
        await shot(k);await dial("mount").click();await shot(k+"-hung");
        assert.equal(await q(".ink-file").isVisible(),i===3);
        await dial("desk").click();
      }
      const remaining=(await snap()).merit,entry=await digest();
      await q(".ink-again").click();
      await pen.click();await pen.click();
      await q("[data-dye=ochre]").click();await q("[data-cut=round]").click();
      await plant("bamboo").click();await plant("plum").click();
      assert.equal(entry,await digest());
      await q(".ink-again").click();await finish();
      assert.equal(entry,await digest());
      assert.equal((await snap()).merit,remaining);
      await dial("mount").click();await checkLayout();
      const complete=await download(q(".ink-file"),"四时拓屏");
      await shot("whole",1790);
      await close();
      if(scene!=="blocked")await arrive();
      await open();
      assert.equal(entry,await digest());
      await dial("mount").click();
      assert.equal(complete,await download(q(".ink-file"),"四时拓屏",true));
      if(scene==="blocked"){
        await q(".ink-quiet").filter({hasText:/^$/}).waitFor({state:"attached",timeout:4100});
        assert.equal(complete,await download(q(".ink-file"),"四时拓屏",true));
      }
      await dial("stone").click();
      for(const k of plants){
        await plant(k).click();await shot("face-"+k,886);await checkLayout();
      }
      await dial("desk").click();
      await checkLayout();
      console.log(scene,remaining-before.merit,"merit change, stable export",complete.slice(0,15));
    }
    await close();await page.close();
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
