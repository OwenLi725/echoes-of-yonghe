import {visit}from "./compiledCourt.mjs";
import {join}from"node:path";import assert from"node:assert/strict";
await visit("duetPrint","1392,391,568,320",async({p,width,touch,dir,shot,wait})=>{
 await p.keyboard.press("q");
 const dialog=p.locator(".yw-willow[open]"),post=p.locator(".ys-postcard[open]");
 await dialog.waitFor();
 await p.evaluate(()=>{
   const s=window.s=window.__yongheSanctuary.stage,v=window.v=s.cinema.visit;
   const still=s.drawStill.bind(s);
   window.captures=[];
   s.drawStill=()=>{
     captures.push([v.blend,v.index,v.lift,v.pitch,v.composed,v.studying,s.camera.projectionMatrix.elements[9]]);
     return still();
   };
 });
 await wait(258);
 const snap=async(name)=>{
   await p.keyboard.press("p");await post.waitFor({timeout:4300});await wait(137);await shot(name);
   await post.locator('input').uncheck();
   const ready=p.waitForEvent("download");
   await post.locator("a").click({timeout:2300});
   await(await ready).saveAs(join(dir,width+"-"+name+".png"));
   await p.keyboard.press("Escape");await wait(283);
 };
 await p.keyboard.press("z");await wait(130);await snap("silk");
 await p.keyboard.press("z");await wait(286);await snap("piper");
 await dialog.locator("[data-qin=sky]").click();
 await dialog.locator("[data-qin=play]").click();await wait(3394);
 await snap("blow");
 await p.keyboard.press("Escape");
 await wait(358);await shot("restored");
 const data=await p.evaluate(()=>captures);
 console.log(width,JSON.stringify(data));
 assert.equal(data.length,3);assert(data.every(a=>a[4]));assert.equal(data[0][0],1);assert.equal(data[1][0],0);
 assert.equal(data[2][2],1);assert.equal(data[2][1],1);
},true);
