// Observe the first turn of the head and the actual skinned cat, then
// use the name and canvas the player can touch. Keep the viewport, view
// distance, greeting and all animation clocks at their normal values.
import {visit} from "./compiledCourt.mjs";
import {writeFileSync} from "node:fs";
import {join} from "node:path";
import assert from "node:assert/strict";

await visit("welcome","391,1260,320,568",async({p,width,touch,dir,shot,wait})=>{
 await p.evaluate(()=>{
   const s=window.__yongheSanctuary.stage,q=s.cats[0],player=s.playerRig;
   const frames=[];
   function measure(mesh,stride){
     const n=mesh.geometry.attributes.position.count,v=s.camera.position.clone(),box=[1,1,0,0];
     for(let i=0;i<n;i+=stride){
       mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld).project(s.camera);
       const x=.5+.5*v.x,y=.5-.5*v.y;
       box[0]=Math.min(box[0],x);box[2]=Math.max(box[2],x);
       box[1]=Math.min(box[1],y);box[3]=Math.max(box[3],y);
     }
     return box;
   }
   let last=-1,from=s.elapsed;
   window.catFrames=frames;
   requestAnimationFrame(function tick(){
     if(s.elapsed<from+5.51)requestAnimationFrame(tick);
     if(last+.049>s.elapsed)return;
     last=s.elapsed;
     const a=measure(q.rig.body,1),b=measure(player.body,23);
     const controls=[...document.querySelectorAll('#echo-open,#echo-pond,.ys-joystick,.ys-dock,.ys-photo,.ys-hall')]
       .map(e=>e.getBoundingClientRect()).filter(r=>r.width>0);
     const overlap=controls.some(c=>a[0]*innerWidth<c.right+3&&a[2]*innerWidth>c.left-3&&
       a[1]*innerHeight<c.bottom+3&&a[3]*innerHeight>c.top-3);
     const sees=s.attention.following===q;
     const human=sees?s.attention.softBlink:0,answer=sees?q.rig.answer:0;
     const eyelid=q.rig.body.skeleton.bones[13].scale.y;
     frames.push({overlap,t:s.elapsed,x:q.x,z:q.z,cat:a,player:b,shown:!q.tagEl.hidden,
       clear:s.navGrid.isWalkable(q.x,q.z),w:innerWidth,h:innerHeight,human,answer,eyelid});
   });
 });
 await wait(61);await shot("first");
 await wait(1295);await shot("second");
 await wait(1887);await shot("come");
 await wait(1334);await shot("near");
 await p.waitForFunction(()=>window.catFrames.at(-1)?.t>5.47,null,{timeout:8600});
 const frames=await p.evaluate(()=>window.catFrames);
 writeFileSync(join(dir,width+".json"),JSON.stringify(frames));
 const min=f=>Math.min(...frames.map(f)),max=f=>Math.max(...frames.map(f));
 const near=min(f=>f.cat[0]-f.player[2]),edge=1-max(f=>f.cat[2]);
 const human=frames.find(f=>f.human>.676),answer=frames.find(f=>f.answer>.65&&f.eyelid<.44);
 console.log(width,frames.length,"right",edge,"near",near,"off",frames.filter(q=>q.overlap||!q.clear).length,
    "look",human?.t,"answer",answer?.t,"tag",frames.filter(q=>q.shown).length);
 assert(frames.length>45&&edge>.018&&near>0);
 assert(frames.every(q=>q.clear&&!q.overlap));
 assert(frames.filter(q=>q.shown).length>=frames.length*.86,"missing name on arrival");
 assert(human&&answer&&answer.t-human.t>.28&&answer.t-human.t<.911);
 if(process.argv.includes("entry"))return;
 await p.evaluate(()=>{window.__yongheSanctuary.setCoPresenceMode("solo")});
 const front=p.locator("dialog.ys-dialog[open]"),canvas=front.locator(".yc-figure canvas");
 for(const id of ["suyou","yinxing","xuanmo"]){
   await p.evaluate(id=>window.__yongheSanctuary.stage.findResident(id,false),id);
   await wait(637);
   const v=await p.evaluate(id=>window.__yongheSanctuary.residentFrames().find(v=>v.id===id).head,id);
   const tap=async(x,y)=>{if(touch)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y)};
   await tap(v.x,v.y);await front.waitFor({timeout:3800});await wait(819);
   await shot(id+"-first");
   const rect=await canvas.boundingBox();
   assert(rect?.width);
   const read=async n=>{
     const state=await p.evaluate(()=>{
       const s=window.__yongheSanctuary.stage,pr=s.previewRenderer,q=pr.visitor,b=q.body.skeleton.bones;
       return {id:s.talkingTo,press:q.stroke,lean:q.cheek,ratio:b[13].scale.y,ear:[b[15].rotation.z,b[16].rotation.z],x:b[1].position.x};
     });
     const buf=await canvas.evaluate(c=>c.toDataURL("image/png").split(",")[1]);
     writeFileSync(join(dir,width+"-"+id+"-"+n+".png"),Buffer.from(buf,"base64"));
     console.log(id,width,n,Object.values(state).flat().map(x=>typeof x=="number"?x.toFixed(3):x).join(" "));
     return state;
   };
   await read("look");
   for(const [side,u]of [[-1,.413],[1,.748]]){
     await tap(rect.x+rect.width*u,rect.y+rect.height*.276);
     await wait(377);const q=await read(side===1?"r":"l");
     assert(q.id===id&&q.x*side>.017&&q.ratio<.182&&q.ear[side>0?1:0]*-side>.173);
     await wait(271);
   }
   await wait(1247);
   const last=await read("end");
   assert(Math.abs(last.x)<.0017);
   await p.keyboard.press("Escape");await front.waitFor({state:"hidden"});await wait(427);
 }
});
