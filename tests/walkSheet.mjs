import {visit} from "./compiledCourt.mjs";
import {readFileSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import assert from "node:assert/strict";
await visit("diary","1260,391,320,568",async({p,width,touch,dir,wait,shot})=>{
 const press=touch?"tap":"click",cat=process.argv[5]||"suyou";
 const spots=[[0,37.416],[28,36],[29.5,26],[29.5,7.011],[33.5,-14.5],[11.68,-17.5],
  [0,-15.73],[0,17],[-2,27],[-25.74,28.5],[-3.4,28],[0,24],[0,6.18],[-18,4.28],
  [-31,-17.2],[-34,-31],[-21.45,-28],[0,-19.35],[.52,-34.17],[0,-20.47],
  [-17,-26],[-17,-54],[0,-57.81],[0,-70.21],[0,-61.56],
  [0,-96],[0,-109],[0,-135.45],[0,-154]];
 const result=await p.evaluate(({cat,spots})=>{
   const g=window.__yongheSanctuary,s=g.stage;
   g.setCoPresenceMode("solo");
   const q=s.cats.find(v=>v.def.id===cat),who=q.def;
   g.teleportTo(who.x+.534,who.z+1.153);
   s.walkBeside(who);
   let count=0;
   const visit=[];
   const dt=1/30;
   for(const [x,z]of spots){
     if(!s.walkPathTo(x,z))throw Error("path "+x+","+z);
     let quiet=0;
     for(let frame=0;frame<5000;frame++){
       s.elapsed+=dt;s.updatePlayer(dt,dt);
       s.camTargetX=s.playerX;s.camTargetZ=s.playerZ;
       s.updateNpcsAndCats(dt);count++;
       if(!s.pathQueue.length)quiet+=dt;
       if(quiet>1.8)break;
     }
     if(s.pathQueue.length)throw Error("did not arrive");
     visit.push([s.playerX,s.playerZ,s.waitingOutside]);
   }
   const a=s.gardenSheet;
   return {count,visit,places:a.places,marks:[a.person.length,a.cat.length],steps:a.steps,metres:a.metres,waits:a.waits};
 },{cat,spots});
 console.log(width,cat,result.count,result.marks,result.places.length,result.steps,result.metres,result.waits);
 writeFileSync(join(dir,width+"-path.json"),JSON.stringify(result));
 assert.equal(result.places.length,11);
 assert.deepEqual(result.visit.map(v=>v[2]).filter(Boolean),[true,true,true,true]);
 assert.equal(result.waits,4);
 assert(result.steps>500&&result.metres>580&&result.marks.every(n=>n>1500));
 await wait(716);
 const badge=p.locator('[data-testid="cat-book"]');
 const d=p.locator(".pw-book[open]");
 await badge[press]();
 const ready=async()=>{
  await p.waitForFunction(()=>document.querySelector(".pw-book [data-save]")?.disabled===false,null,{timeout:13000});
  await wait(393);
 };
 await ready();
 const info=await d.evaluate(e=>[e.scrollHeight-e.clientHeight,e.scrollWidth-e.clientWidth,
    e.querySelector(".pw-words h2").textContent]);
 assert.deepEqual(info,[0,0,"银杏御道 · 万福阁"]);
 assert.equal(await d.locator('.pw-leaves [aria-pressed=true]').textContent(),"北院");
 await shot("north");
 assert.equal(await d.locator(".pw-leaves button").count(),2);
 await d.locator(".pw-leaves button").first()[press]();
 await d.locator(".pw-frame")[press]();
 await ready();
 assert.equal(await d.locator('.pw-leaves [aria-pressed=true]').textContent(),"前院");
 await shot("front");
 await d.locator(".pw-frame")[press]();
 await ready();await wait(987);
 await shot("pet");
 const download=p.waitForEvent("download",{timeout:12500});
 await d.locator("[data-save]")[press]();
 const file=await download;
 const image=join(dir,width+"-both.png");
 await file.saveAs(image);
 assert.equal(file.suggestedFilename(),"雍和拾音 · 与酥油同行.png");
 // Check the downloaded print, not the dialog. A garden without a
 // discovery id used to leave a hole in the lower half of the mount.
 const check=await p.evaluate(async b64=>{
  const file=new Blob([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],{type:"image/png"});
  const b=await createImageBitmap(file),w=b.width,h=b.height;
  const g=new OffscreenCanvas(w,h).getContext("2d");
  g.drawImage(b,0,0);b.close();
  const region=(x,y,w,h)=>{
    const {data}=g.getImageData(x,y,w,h);
    let dark=0,light=0,ink=0,red=0,transparent=0;
    for(let i=0;i<data.length;i+=4){
      const r=data[i],green=data[i+1],blue=data[i+2];
      if(r+green+blue<220)dark++;
      if(r+green+blue>568)light++;
      if(Math.abs(r-22)+Math.abs(green-76)+Math.abs(blue-68)<9)ink++;
      if(r>118&&r>green*1.9&&r>blue*2.03&&green<98)red++;
      if(data[i+3]!==255)transparent++;
    }
    return {dark,light,red,ink,transparent};
  };
  const seals=[];
  for(let i=0;i<11;i++){
    const x=i===10?1966:i%2?2127:1805,y=990+(Math.floor(i/2)+.5)*1426/6;
    seals.push(region(x-72,y-72,144,144).red);
  }
  return {w,h,seals,photo:region(1618,252,720,600),maps:[252,1394].map(y=>region(180,y,1370,1086))};
 },readFileSync(image).toString("base64"));
 console.log(width,"seals",check.seals.join("/"),"ink",check.maps.map(m=>m.ink));
 assert.equal(check.w,2460);
 assert.equal(check.h,2710);
 assert(check.seals.every(n=>n>1400),"Missing seal "+JSON.stringify(check.seals));
 assert(check.maps.every(v=>v.ink>3400&&v.red>4280&&!v.transparent),"Missing track "+JSON.stringify(check.maps));
 assert(check.photo.dark>15000&&check.photo.light>2500&&!check.photo.transparent,"Portrait "+JSON.stringify(check.photo));
 await d.locator("[data-home]")[press]();
 await wait(810);
 assert(await p.evaluate(()=>{const s=window.__yongheSanctuary.stage;return !s.companion&&!s.gardenSheet}));
 await shot("bye");
});
