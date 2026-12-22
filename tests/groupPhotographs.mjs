// Verify actions on actual projected heads and real button geometry.
// Keep the private scene and the ongoing walk independent of the sitting.
import {visit} from "./compiledCourt.mjs";
import {join} from "node:path";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";

await visit("photographs","1260,391,320,568,844",async({p,width,touch,dir,wait,shot})=>{
 const tap=touch?"tap":"click",ui=p.locator(".gp-photo[open]");
 const paper=ui.locator("canvas"),key=k=>p.keyboard.press(k);
 const act=sel=>ui.locator(sel)[tap]();
 const live=()=>p.evaluate(()=>{
   const s=window.__yongheSanctuary.stage;
   return [s.playerX,s.playerZ,s.desiredYaw,s.desiredPitch,s.targetCamDist,
     s.renderer.domElement.width,s.renderer.domElement.height,localStorage.length,sessionStorage.length,
     s.playerRig.getLook()];
 });
 const external=[];
 p.on("request",r=>{if(!["127.0.0.1",""].includes(new URL(r.url()).hostname))external.push(r.resourceType())});
 const start=await live();
 const ready=async()=>{
   await ui.locator("canvas[data-ready]").waitFor({timeout:13521});
   await ui.locator(".gp-save:enabled").waitFor({timeout:13521});
 };
 const screen=async(label)=>{
   await ready();await wait(137);
   const v=await ui.evaluate(el=>{
     const list=el.querySelector(".gp-company"),win=el.querySelector("canvas");
     const outside=[],small=[],clipped=[];
     for(const e of el.querySelectorAll("button,header,h1,h2,.gp-mat,.gp-frame,canvas,figure,#gp-help,.gp-spread,aside,nav,footer,.gp-company,small")){
       const r=e.getBoundingClientRect();
       if(!r.width||!r.height)continue;
       const name=e.className||e.textContent.slice(0,7);
       if(e!==list&&e.scrollWidth>e.clientWidth+1)clipped.push([name,e.scrollWidth,e.clientWidth]);
       if(e.tagName==="BUTTON"&&(r.width<39.91||r.height<39.91))small.push([name,r.width,r.height]);
       if(!list.contains(e)&&(r.x<0||r.right>innerWidth+1||r.top<0||r.bottom>innerHeight+1))outside.push([name,r.x,r.y,r.right,r.bottom]);
     }
     return {size:[win.clientWidth,win.clientHeight,list.clientHeight,list.scrollHeight],selected:Array.from(list.querySelectorAll('[aria-pressed=true]'),e=>e.innerText),clipped:clipped.slice(0,4),small:small.slice(0,4),outside:outside.slice(0,4)};
   });
   await shot(label);

   for(const issue of [v.small,v.clipped,v.outside])assert.deepEqual(issue,[],width+" "+label+" "+JSON.stringify(issue));
   assert(v.size[0]>201&&v.size[1]>119&&v.size[2]>=40,"room for the print and at least one choice");
 };
 const state=()=>p.evaluate(()=>{
   const s=window.__yongheSanctuary.stage,v=s.party.view;
   const box=v.canvas.getBoundingClientRect();
   const actors=v.people.map(({kind},i)=>{
     const {x,y}=s.groupPoint(i);
     return {kind,x:box.x+x*box.width,y:box.y+y*box.height,id:s.pickCompanion(x,y)};
   });
   return {actors,poses:v.poses,order:v.assignment,season:v.season};
 });
 const tapHead=async index=>{
   const {actors}=await state();
   const {x,y,id}=actors[index];assert.equal(id,index);
   if(touch)await p.touchscreen.tap(x,y);
   else await p.mouse.click(x,y);
 };
 const download=async(label,keyboard=false)=>{
   const [file]=await Promise.all([p.waitForEvent("download",{timeout:12850}),keyboard?key("p"):act(".gp-save")]);
   assert.equal(await file.failure(),null);
   assert.match(file.suggestedFilename(),/^雍和拾音·庭前(合影|留影)·.+\.png$/);
   const name=join(dir,width+"-"+label+".png");
   await file.saveAs(name);
   const data=readFileSync(name);
   assert.equal(data.subarray(1,4).toString(),"PNG");
   assert.deepEqual([data.readUInt32BE(16),data.readUInt32BE(20)],[2648,2060]);
   assert(data.length>200000);
   await ready();
 };
 const close=async()=>{
   await ui.waitFor({state:"detached"});
   await p.waitForFunction(()=>!window.__yongheSanctuary.stage.takingGroup);
   assert.equal(await p.locator("dialog[open]").count(),0);
   assert.deepEqual(await live(),start);
 };
 await key("g");await screen("first");
 let v=await state();
 assert.equal(v.actors.length,6);
 assert.equal(v.actors[0].kind,"self");
 assert(v.actors.slice(1).every(a=>a.kind==="sim"));
 const unselected=ui.locator("[data-seat][aria-pressed=false]");
 for(let i=0;i<2;i++)await unselected.first()[tap]();
 await ready();
 await unselected.first()[tap]();
 assert.match(await ui.locator("#gp-help").innerText(),/都满了/);
 assert.equal((await state()).actors.length,8);
 await key("5");await screen("court");
 assert.equal((await state()).season,4);
 if(width===1260||width===391)await download("court",!touch);
 await act("[data-pose='1']");await ready();
 for(let i=0;i<8;i++){
   await tapHead(i);await ready();
   assert.deepEqual((await state()).poses,Array.from({length:8},(_,j)=>j<=i?2:1));
 }
 await screen("neighbours");
 await act(".gp-shift");await tapHead(3);await key("Escape");
 assert.equal(await ui.locator(".gp-shift").getAttribute("aria-pressed"),"false");
 await act(".gp-shift");await tapHead(4);await tapHead(0);await ready();
 assert.deepEqual((await state()).order,[4,1,2,3,0,5,6,7]);
 const {actors}=await state();
 const a=actors[1],b=actors[6];
 await p.mouse.move(a.x,a.y);await p.mouse.down();
 await p.mouse.move(b.x,b.y,{steps:7});await p.mouse.up();await ready();
 assert.deepEqual((await state()).order,[4,6,2,3,0,5,1,7]);
 await paper.focus();
 await key("ArrowRight");await key("Enter");await ready();
 assert.equal((await state()).poses[0],3);
 await key("Space");await key("ArrowRight");await key("Space");await ready();
 assert.deepEqual((await state()).order,[6,4,2,3,0,5,1,7]);
 await act(".gp-self");await ready();
 assert.equal((await state()).actors.length,1);
 assert.equal(await ui.locator(".gp-shift").isDisabled(),true);
 for(let i=1;i<=4;i++){
   if(touch)await act("[data-place='"+(i-1)+"']");
   else await key(String(i));
   await ready();assert.equal((await state()).season,i-1);
 }
 await screen("winter");await act(".gp-invite");await ready();
 assert.equal((await state()).actors.length,6);
 await key("Escape");await close();

 // A failed exposure should keep the sitting, then retry with a new plate.
 await key("p");
 const card=p.locator(".ys-postcard[open]");
 await card.getByRole("button",{name:"合影",exact:true})[tap]();await ready();
 assert.equal((await state()).season,4);
 await p.evaluate(()=>{
   const s=window.__yongheSanctuary.stage;
   const original=s.takeGroup;
   s.takeGroup=()=>{s.takeGroup=original;throw Error("simulated lost exposure")};
 });
 await act(".gp-save");await ui.locator(".gp-retry").waitFor();
 await act(".gp-retry");await ready();
 assert.equal(await paper.evaluate(c=>c===document.activeElement),true);
 await key("1");await ready();assert.equal((await state()).season,0);
 if(width===1260||width===391)await download("retry",touch);
 await act(".gp-close");await close();
 assert.deepEqual(external,[]);
 console.log("PASS",width,"eight individual actions, pin, drag, keyboard, 5 backdrops, solo, capacity, retry, state");
});
