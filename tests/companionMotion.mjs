import {visit} from "./compiledCourt.mjs";
import {writeFileSync} from "node:fs";
import {join} from "node:path";
import assert from "node:assert/strict";
// Test the complete control cycle. In particular, a held run command
// must be able to leave the cat behind, stop and wait for the same cat.
await visit("turns","391",async({p,width,dir})=>{
 const full=process.argv.includes("full");
 await p.evaluate(()=>{
   const g=window.__yongheSanctuary,s=g.stage;
   g.setCoPresenceMode("solo");
   g.setAtmosphere("noon","sunny");s.tick=()=>{};
 });
 const runs=[];
 for(const hz of full?[15,24,30,60,90,120,144]:[30])for(const quiet of [false,true]){
 const data=await p.evaluate(({hz,quiet})=>{
   const g=window.__yongheSanctuary,s=g.stage;
   const dt=1/hz;
   s.stopCatWalk();
   s.reduceMotion=quiet;
   s.clearInput();
   const c=s.cats[0],who=c.def;
   s.settleCat(c);c.x=who.x;c.z=who.z;
   s.playerYaw=Math.PI;g.setOrbit(0,.224,6.642);
   g.teleportTo(who.x+.534,who.z+1.153);
   s.walkBeside(who);
   g.teleportTo(.21,46.6);
   let frames=0,bad=0,peak=0,delay=0,near=99,npc=99,friend=99,far=0,kept=0;
   let detail=[],high=0,spin=0,still=0,missing=0;
   const press=(keys,duration,fast=false,target=c)=>{
     s.keys.clear();for(const k of keys)s.keys.add(k);
     if(fast)s.keys.add("shift");
     const n=Math.max(Math.round(hz*duration),1);
     let dist=0;
     for(let i=0;i<n;i++){
       s.elapsed+=dt;
       const parts=Math.ceil(dt/.034),step=dt/parts;
       const old=target.yaw;
       for(let j=0;j<parts;j++){
         s.updatePlayer(step,j===parts-1?dt:0);
         s.updateCamera(step,j===parts-1);
       }
       s.updateNpcsAndCats(dt);frames++;
       spin=Math.max(spin,Math.abs(Math.atan2(Math.sin(old-target.yaw),Math.cos(old-target.yaw)))*hz);
       if(!target.walk?.grid.isWalkable(target.x,target.z))bad++;
       dist=Math.hypot(s.playerX-target.x,s.playerZ-target.z);
       near=Math.min(near,dist);
       for(const q of s.cats)if(q!==target)friend=Math.min(friend,Math.hypot(target.x-q.x,target.z-q.z));
       for(const q of s.npcs)npc=Math.min(npc,Math.hypot(target.x-q.x,target.z-q.z));
       high=Math.max(high,s.playerSpeed);
       peak=Math.max(peak,target.speed);far=Math.max(far,dist);
       if(!keys.length&&target.speed<.085&&s.playerSpeed<.082)still++;else still=0;
       if(fast&&s.playerSpeed>5.83)kept++;
       const x=target.x,y=target.rig.group.position.y,z=target.z;
       let outside=false;
       if(dist<2&&s.playerSpeed>1&&s.effectiveCamDist>5.01&&target.rig.group.visible){
         for(const level of [.09,.57]){
           const a=s.camera.position.clone().set(x,y+level,z).project(s.camera);
           if(Math.abs(a.x)>.92||Math.abs(a.y)>.94)outside=true;
         }
       }
       if(outside)missing++;
       if(dist<.91||!target.walk?.grid.isWalkable(x,z)||outside||target.speed>2.823){
         if(detail.length<52)detail.push([frames,keys,+fast,s.playerX,s.playerZ,s.playerYaw,s.playerSpeed,target.x,target.z,target.yaw,target.speed,dist,+outside].map(a=>typeof a==="number"?Math.round(a*1000)/1000:a));
       }
     }
     return dist;
   };
   press("",2.36);
   press("w",3.9,true);
   const away=far,start=frames;
   while(delay<15){const d=press("",.1);delay=(frames-start)*dt;if(still>hz*.4&&d<1.88)break}
   const returned=Math.hypot(c.x-s.playerX,c.z-s.playerZ);

   for(const [keys,duration,run] of [["d",1.77],["a",.8,true],["a",1.2],["w",1.3],["d",.6,true],["s",1.5],["sa",.88],["wd",1.3],["",1.4],["a",.5],["d",1.47,true],["a",1.34,true],["s",1.62],["w",2.5,true],["",5.2]]){
     press(keys,duration,run);
   }
   const end=Math.hypot(c.x-s.playerX,c.z-s.playerZ);
   const foot=s.gardenSheet;
   const note={hz,quiet,frames,near,npc,friend,high,peak,far,kept,bad,returned,delay,missing,spin,away,end,steps:foot.steps,metres:foot.metres};
   s.stopCatWalk();
   const field=()=>Math.hypot(c.x-who.x,c.z-who.z);
   let journey=0,stuckAt;
   while(c.walk&&journey<60){
     s.elapsed+=dt;
     s.updateNpcsAndCats(dt);journey+=dt;
     if(journey>=31&&c.walk)stuckAt=[c.x,c.z,c.speed,c.lane.shifted,c.route.length,c.planned.x,c.planned.z,c.yaw];
   }
   return {note:{...note,journey,back:field(),forgotten:!s.gardenSheet&&!s.companion},detail,stuckAt};
 },{hz,quiet});
 runs.push(data);
 writeFileSync(join(dir,width+"-turns.json"),JSON.stringify(runs));
 console.log(hz,quiet,Object.entries(data.note).slice(3).map(([k,a])=>k+"="+(typeof a==="number"?Math.round(a*1000)/1000:a)).join(" "));
 }

 const issues=runs.map(d=>d.note).filter(r=>r.near<.89||r.npc<.83||r.friend<.75||r.high<6.26||r.peak>2.823||
   r.away<11||r.kept<r.hz*5||r.bad||r.returned>1.91||r.delay>10||r.missing||r.spin>6.36||
   r.end>2.77||r.steps<25||r.metres<58||r.journey>30||r.back>.32||!r.forgotten);
 assert.deepEqual(issues,[]);
});

// Exchange companions twice, cross the gate and wait at two northern
// entrances with the third cat. Have the first cat lead the return walk.
await visit("changers","391",async({p,width,dir})=>{
 const full=process.argv.includes("full");
 await p.evaluate(()=>{
   const g=window.__yongheSanctuary,s=g.stage;
   g.setCoPresenceMode("solo");
   g.setAtmosphere("noon","sunny");s.tick=()=>{};
 });
 const runs=[];
 for(const hz of full?[15,30,60,144]:[30])for(const quiet of [false,true]){
 const data=await p.evaluate(({hz,quiet})=>{
   const g=window.__yongheSanctuary,s=g.stage;
   const dt=1/hz;
   s.stopCatWalk();s.reduceMotion=quiet;
   s.clearInput();
   for(const c of s.cats){
     const who=c.def;
     s.settleCat(c);c.x=who.x;c.z=who.z;c.yaw=.331;c.speed=0;c.lane.place(c.x,c.z);
     c.planned={x:c.x,z:c.z};c.turn.clear();c.nextMove=s.elapsed+550;
   }
   let total=0,bad=0,stuck=0,obstacle=0,steps=0,far=0,peak=0,mismatch=0;
   let near=99,npc=99,friend=99,lead=0,history=[];
   const frame=()=>{
     total++;
     s.elapsed+=dt;
     const n=Math.ceil(dt/.034),step=dt/n;
     for(let q=0;q<n;q++)s.updatePlayer(step,q===n-1?dt:0);
     s.camTargetX=s.playerX;s.camTargetZ=s.playerZ;
     s.updateNpcsAndCats(dt);
     const cat=s.beside;
     if(!cat)return;
     const dist=Math.hypot(s.playerX-cat.x,s.playerZ-cat.z);
     if(!cat.walk?.grid.isWalkable(cat.x,cat.z))bad++;
     near=Math.min(near,dist);peak=Math.max(peak,cat.speed);
     for(const q of s.cats)if(q!==cat)friend=Math.min(friend,Math.hypot(q.x-cat.x,q.z-cat.z));
     for(const q of s.npcs)npc=Math.min(npc,Math.hypot(q.x-cat.x,q.z-cat.z));
     if(!s.waitingOutside)far=Math.max(far,dist);
   };
   const wait=t=>{for(let i=0;i<Math.ceil(t*hz);i++)frame()};
   const go=(x,z)=>{
     if(!s.walkPathTo(x,z))obstacle++;
     let i=0;
     for(;i<hz*126&&s.pathQueue.length;i++)frame();
     if(s.pathQueue.length)stuck++;
     wait(3.21);
   };
   const take=c=>{
     if(s.gardenSheet)steps+=s.gardenSheet.steps;
     s.walkBeside(c.def);
     if(s.companion.id!==c.def.id||s.gardenSheet.person.length!==1||s.gardenSheet.steps)mismatch++;
     wait(3.3);
   };
   const note=label=>{

     history.push([label,total,s.playerX,s.playerZ,s.companion?.id||"",s.waitingOutside,...s.cats.map(c=>[c.x,c.z,!!c.walk,c.guided,c.speed,c.route.length])]);
   };
   s.playerYaw=Math.PI;g.setOrbit(0,.224,6.642);
   const [tabby,ginger,black]=s.cats;
   s.findCat(tabby.def.id,false);take(tabby);note("invite");
   go(-12.31,9.566);note("bridge");take(ginger);note("swap");
   go(-34,-30);note("bamboo");take(black);note("switch");
   go(-16.75,-58.56);go(0,-71.38);
   if(!s.waitingOutside)mismatch++;
   note("north");go(0,-64);
   if(s.waitingOutside)mismatch++;
   note("reunited");
   g.teleportTo(.81,-108);wait(2.4);note("inside");
   g.teleportTo(0,-135.45);wait(2.7);note("loft");
   go(24.717,-136.823);note("dragon");go(16,-136.8);note("outside");
   if(s.waitingOutside)mismatch++;
   steps+=s.gardenSheet.steps;
   s.stopCatWalk();
   wait(115);note("away");
   let home=0;for(const c of s.cats){
     if(c.walk?.goingHome)home++;
     if(s.companion||s.gardenSheet)mismatch++;
   }
   s.findCat(tabby.def.id,false);take(tabby);
   s.followCat(tabby.def);
   if(s.companion||s.gardenSheet||!tabby.guided||tabby.walk)mismatch++;
   wait(12.2);note("guide");
   lead=Math.hypot(tabby.x-tabby.def.guideX,tabby.z-tabby.def.guideZ);
   return {note:{hz,quiet,total,near,npc,friend,peak,bad,far,stuck,obstacle,home,steps,mismatch,lead},history};
 },{hz,quiet});
 runs.push(data);
 writeFileSync(join(dir,width+"-switch.json"),JSON.stringify(runs));
 console.log(hz,quiet,Object.entries(data.note).slice(2).map(([k,a])=>k+"="+(typeof a==="number"?Math.round(a*1000)/1000:a)).join(" "));
 }

 const issues=runs.map(d=>d.note).filter(r=>r.near<.89||r.npc<.84||r.friend<.78||r.peak>2.823||
   r.bad||r.far>3.74||r.stuck||r.obstacle||r.home||r.steps<135||r.mismatch||r.lead>.35);
 assert.deepEqual(issues,[]);
});
