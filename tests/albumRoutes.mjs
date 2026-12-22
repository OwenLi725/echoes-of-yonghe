import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {rolldown} from 'rolldown';
const url=new URL(process.argv[2]||"http://127.0.0.1:5190/");
url.searchParams.set("e2e","1");
assert(["localhost","127.0.0.1"].includes(url.hostname)||url.protocol==="file:");
const dir=process.argv[3]||".work/atelier/routes";
const width=+(process.argv[4]||1260),height=width===391?844:width===844?390:width===320?568:width===568?320:762;
const task=process.argv[5]||"all";
const mode=process.argv[6]??"visit",walk=mode.includes("walk"),eye=mode.includes("eye");
mkdirSync(dir,{recursive:true});
const b=await rolldown({input:"./src/data/album.ts"});
const {output}=await b.generate({format:"esm"});await b.close();
const {journeys,sections}=await import("data:application/javascript;base64,"+Buffer.from(output[0].code).toString("base64"));
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-gl=angle','--use-angle=metal','--ignore-gpu-blocklist']});
const errors=[];
try{
 const p=await browser.newPage({viewport:{width,height},locale:"zh-CN",hasTouch:width<990});
 p.setDefaultTimeout(9000);
 p.on('pageerror',e=>errors.push(e.name+" "+e.message.slice(0,150)));
 const wait=ms=>p.waitForTimeout(ms),shot=k=>p.screenshot({path:join(dir,width+"-"+k+".jpg"),quality:93});
 const snapshot=()=>p.evaluate(()=>window.__yongheSanctuary.snapshot());
 const click=async sel=>{
   const node=p.locator(sel);
   await node.waitFor({state:"visible"});
   await node.scrollIntoViewIfNeeded();
   const r=await node.boundingBox();
   assert(r&&r.x>=-.1&&r.y>=-.1&&r.x+r.width<=width+.1&&r.y+r.height<=height+.1,sel+" "+JSON.stringify(r));
   if(width<990)await node.tap();else await node.click();
 };
 const close=async()=>{
   if((await snapshot()).inPondMode){
     await p.evaluate(()=>window.__yongheSanctuary.closePond());
   }
   for(let i=0;i<3&&await p.locator('dialog[open]').count();i++){
     await p.keyboard.press("Escape");await wait(219);
   }
   await p.locator('[data-testid=hud-journal-btn]').waitFor({state:"visible"});
 };
 const open=async(index,id)=>{
   await close();
   await click("[data-testid=hud-journal-btn]");
   await click('[data-scroll="'+index+'"]');
   await click('[data-seal="'+id+'"]');
   await wait(283);
 };
 await p.goto(url.href);
 await p.waitForFunction(()=>window.__yongheSanctuary);
 await p.locator("#arrival").waitFor({state:"detached",timeout:28000});
 if(eye){await click("#ys-view");await wait(611)}
 let n=0;
 for(const [index,chapter] of sections.entries()){
   for(const id of chapter.list){
     if(task!=="all"&&!task.split(",").includes(id))continue;
     const spot=journeys[id];
     if(walk){
       await p.evaluate(zone=>window.__yongheSanctuary.teleportZone(zone),spot.zone);
       await wait(714);
     }
     const prev=await snapshot();
     await open(index,id);
     assert.equal(await p.locator(".yx [data-seal]").count(),8);
     await click(walk?".yx [data-walk]":".yx [data-travel]");
     if(walk)await p.waitForFunction(spot=>{
       const g=window.__yongheSanctuary;
       const p=g.snapshot().playerWorldPos;
       const target=spot.cat?g.residentFrames().find(q=>q.id===spot.cat):spot;
       return Math.hypot(target.x-p.x,target.z-p.z)<(spot.cat?2.161:.21);
     },spot,{timeout:21000});
     await wait(1211);
     const next=await snapshot();
     const scene=await p.locator("dialog[open]").evaluateAll(list=>list.map(d=>d.dataset.mode||d.className));
     await shot(id);
     console.log(id,next.zone,scene.join(","),next.inPondMode?"water":"");
     assert.equal(next.litLampsCount,prev.litLampsCount);
     if(!spot.cat&&spot.open!=="weather"&&spot.open!=="echo"){
       assert.equal(next.zone,spot.zone);
       assert(Math.hypot(next.playerWorldPos.x-spot.x,next.playerWorldPos.z-spot.z)<.06);
     }
     if(!walk&&((spot.station&&id!=="seven_lamps")||spot.open)){
       assert(next.inPondMode||scene.length,id+" no visit");
     }
     if(spot.cat){
       const frames=await p.evaluate(()=>window.__yongheSanctuary.residentFrames());
       const f=frames.find(q=>q.id===spot.cat);
       assert(f?.seen,id+" absent");
       const dx=Math.abs(f.head.x-width/2);
       console.log("cat",id,Math.round(dx),Math.round(f.head.y));
       assert((eye||dx>height*.059)&&f.head.x>20&&f.head.x<width-20&&f.head.y<height*.819,id+" blocked");
       if(width<990)await p.touchscreen.tap(f.head.x,f.head.y);
       else await p.mouse.click(f.head.x,f.head.y);
       await p.locator('dialog[data-mode=cat][open]').waitFor();
       await wait(554);await shot(id+"-up");
     }
     await close();n++;
   }
 }
 assert.deepEqual(errors,[]);
 console.log("passed",n,"landmarks");
} finally {await browser.close()}
