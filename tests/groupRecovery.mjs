// The visitors, seating, gesture and chosen local view survive a graphics
// reset. The result must still download, close and release its resources.
import {visit} from "./compiledCourt.mjs";
import {join} from "node:path";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
await visit("photographRestore","391,1260",async({p,width,wait,shot,dir})=>{
 const errors=[];
 p.on("console",m=>{if(/WebGL.*(?:INVALID|error|out of memory)|GL_INVALID/i.test(m.text()))errors.push(m.type())});
 const d=p.locator(".gp-photo[open]");
 const ready=()=>d.locator("canvas[data-ready]").waitFor({timeout:15809});
 const turn=()=>p.keyboard.press("g");
 const done=async()=>{
   await d.locator(".gp-close").click();
   await d.waitFor({state:"detached"});
   await wait(212);
 };
 const view=()=>p.evaluate(()=>{
   const {stage:s}=window.__yongheSanctuary,room=s.party;
   const c=room.view.canvas;
   const pixels=c.getContext("2d").getImageData(0,0,c.width,c.height).data;
   let lit=0,covered=0;const palette=new Set();
   for(let i=0;i<pixels.length;i+=16){
     if(pixels[i]>80)lit++;if(pixels[i+3]===255)covered++;
     palette.add(pixels[i]*65536+pixels[i+1]*256+pixels[i+2]);
   }
   const v=room.view;
   return {total:pixels.length/16,lit,covered,palette:palette.size,
     seating:[v.season,v.poses,v.assignment,v.people.map(m=>m.label)],age:room.time};
 });
 await turn();await ready();
 for(let i=0;i<2;i++)await d.locator("[data-seat][aria-pressed=false]").first().click();
 await d.locator('[data-place="4"]').click();
 await d.locator('[data-pose="1"]').click();await ready();
 await d.locator("canvas").focus();
 for(const key of ["ArrowRight","Space","ArrowRight","Space","Enter"])await p.keyboard.press(key);
 await ready();await shot("before");
 const before=await view();
 assert.equal(before.seating[2].length,8);
 assert.deepEqual(before.seating[2].slice(0,2),[1,0]);
 const repeat=process.argv.includes("repeat")?3:1;
 let after=before;
 for(let step=0;step<repeat;step++){
    const cycle=await p.locator("#ys-canvas").evaluate(c=>new Promise((resolve,reject)=>{
       const gl=c.getContext("webgl2"),ext=gl.getExtension("WEBGL_lose_context");
       const stop=setTimeout(()=>reject(Error("Graphics did not return")),12000);
       let lost=false;
       c.addEventListener("webglcontextlost",()=>{
          lost=gl.isContextLost();
          setTimeout(()=>ext.restoreContext(),531);
       },{once:true});
       c.addEventListener("webglcontextrestored",()=>{
          clearTimeout(stop);resolve(lost&&!gl.isContextLost());
       },{once:true});
       ext.loseContext();
    }));
    assert.equal(cycle,true);
    await p.waitForFunction(t=>window.__yongheSanctuary.stage.party.time>t+.45,after.age);
    after=await view();
    await shot("after"+step);
    assert.deepEqual(after.seating,before.seating);
    assert.equal(after.covered,before.total);
    assert(after.lit>=before.lit*.9&&after.palette>before.palette*.79&&after.palette>2000);
 }
 const [file]=await Promise.all([p.waitForEvent("download"),d.locator(".gp-save").click()]);
 const name=join(dir,width+"-restored.png");
 await file.saveAs(name);
 const bytes=readFileSync(name);
 assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[2648,2060]);
 assert(bytes.length>200000);
 await done();
 const memory=()=>p.evaluate(()=>{
    const s=window.__yongheSanctuary.stage,r=s.renderer;
    return {active:s.takingGroup,gl:r.getContext().getError(),...r.info.memory,programs:r.info.programs.length};
 });
 const held=[await memory()];
 for(let i=0;i<6;i++){
    await turn();await ready();
    await p.keyboard.press("5");await ready();
    await done();
    held.push(await memory());
 }
 assert.deepEqual(errors,[]);
 assert(held.every(m=>!m.active&&!m.gl));
 console.log(width,"covered",after.covered,"palette",after.palette,"resources",JSON.stringify(held));
 for(const k of ["geometries","textures","programs"]){
    assert(held.at(-1)[k]<=Math.max(held[1][k],held[2][k])+2,k+" retained after repeated visits");
 }
});
