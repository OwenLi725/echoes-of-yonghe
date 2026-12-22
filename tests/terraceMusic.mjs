import assert from "node:assert/strict";
import {visit}from "./compiledCourt.mjs";

await visit("sources","1331,391,568",async({p,width,touch,dir,shot,wait})=>{
 const sites=await p.evaluate(()=>{
   const g=window.__yongheSanctuary,s=g.stage;
   g.setCoPresenceMode("solo");
   g.setAtmosphere("dusk","rain");
   const list=[];
   const v=s.arch.studio.rainSites;
   for(let i=0;i<v.length;i+=4){
     const x=v[i],y=v[i+1],z=v[i+2];
     const choices=[];
     for(const a of [1.71,1.51,1.97,1.13,2.1,2.32,2.61])for(const dx of [0,.28,-.28,.6,-.6,.9,-.9,1.27,-1.27,1.68,-1.68]){
       if(Math.hypot(a,dx)<2.68&&s.navGrid.isWalkable(x+dx,z+a))choices.push([x+dx,z+a]);
     }
     list.push({i:i/4,x,y,z,stand:choices[0]});
   }
   return list;
 });
 assert.equal(sites.length,26);
 const check=[];
 // Move into first person so the visitor cannot stand between a
 // projected spout and a touch at that exact point on the stone.
 await p.keyboard.press("f");await wait(751);

 for(const spot of sites){
   if(!spot.stand){check.push([spot.i,"no place"]);continue}
   const [px,pz]=spot.stand;
   await p.evaluate(([x,z])=>{
     const g=window.__yongheSanctuary;
     g.teleportTo(x,z);g.setOrbit(0,.334,5.448);
     if(!g.stage.viewpoint.active)g.stage.changeView();
     const lens=g.stage.viewpoint;
     lens.reset();lens.look(-.387-lens.tilt);
   },spot.stand);
   await wait(311);
   const diag=await p.evaluate(o=>{
     const s=window.__yongheSanctuary.stage;
     const a=s.projectToScreen(o.x,o.y+.044,o.z);
     const label=document.getElementById("ys-station-cta");
     const hit=document.elementFromPoint(a.x,a.y);
     return {cta:!label.hidden&&label.innerText||null,px:s.playerX,pz:s.playerZ,
       x:Math.round(a.x),y:Math.round(a.y),canvas:hit===s.canvas,tag:hit?.tagName,visible:a.visible};
   },spot);
   const zone=spot.z> -40?"雍和正殿":spot.z> -85?"永佑殿":spot.z> -120?"法轮殿":"万福阁";

   if(!diag.cta?.includes("接雨成曲"))check.push([spot.i,diag.cta,diag.x,diag.y,diag.tag]);
   console.log("Site",width,spot.i,diag.cta,diag.px.toFixed(2),diag.pz.toFixed(2),diag.x,diag.y,diag.tag||"-");
   if(spot.i%4===0)await shot("door"+spot.i);
   if(spot.i%4===0){
     if(!diag.cta?.includes("接雨成曲"))continue;
     if([0,8,16,20].includes(spot.i)){
       if(!diag.visible||!diag.canvas){check.push([spot.i,"offscreen",diag.x,diag.y]);continue}
       if(touch)await p.touchscreen.tap(diag.x,diag.y);
       else await p.mouse.click(diag.x,diag.y);
     }else if(spot.i===4)await p.keyboard.press("e");
     else await p.locator("#ys-station-cta")[touch?"tap":"click"]();
     await wait(638);
     const msg=await p.locator("dialog.ou-window[open] small").allTextContents();
     if(!msg[0]?.includes(zone)){check.push([spot.i,"wrong air",msg]);await p.keyboard.press("Escape");continue}
     await shot("inside"+spot.i);
     await p.keyboard.press("Escape");await wait(289);
     const back=await p.evaluate(()=>{
       const s=window.__yongheSanctuary.stage;
       return [s.playerX,s.playerZ,s.weather,s.timeOfDay,s.arch.studio.rainBowl.w,s.rainStand.root.visible];
     });
     assert.deepEqual(back,[diag.px,diag.pz,"rain","dusk",-1,false]);
   }
 }
 // The planting by the stair stops a walker at the edge of the flowers.
 // The water is still within tapping distance. Turning away should also
 // dismiss the keyboard action without taking a step.
 const appear=async(yaw)=>{
   const place=await p.evaluate(yaw=>{
     const g=window.__yongheSanctuary,s=g.stage;
     g.teleportTo(-7.23,-24.12);
     g.setOrbit(yaw,.336,5.64);
     if(!s.viewpoint.active)s.changeView();
     s.viewpoint.relocate(s.playerX,s.playerY,s.playerZ,yaw);
     s.viewpoint.reset();s.viewpoint.look(-.341-s.viewpoint.tilt);
     return [s.playerX,s.playerZ];
   },yaw);
   await wait(619);
   const name=await p.locator("#ys-station-cta").innerText();
   console.log("Behind flowers",width,yaw,place,name);
   return name;
 };
 assert.doesNotMatch(await appear(Math.PI),/接雨成曲/);
 assert.match(await appear(0),/接雨成曲/);
 await shot("across-bed");
 if(touch)await p.locator("#ys-station-cta").tap();
 else await p.keyboard.press("e");
 const title=p.locator("dialog.ou-window[open] small");
 await title.waitFor({state:"visible"});
 assert.match(await title.innerText(),/雍和正殿/);
 await p.keyboard.press("Escape");await wait(392);
 assert.doesNotMatch(await appear(Math.PI),/接雨成曲/);
 console.log("Issues",width,JSON.stringify(check));
 assert.deepEqual(check,[]);
});
