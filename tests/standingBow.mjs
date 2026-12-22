// Exercise the real dock, the travel clock and the finished skeletal pose.
// The test tab accelerates time between exposures. Its journal is isolated.
import {visit} from "./compiledCourt.mjs";
import {join} from "node:path";
import {writeFileSync} from "node:fs";
import assert from "node:assert/strict";

await visit("standingBow","1260,391,568",async({p,width,touch,dir,wait})=>{
  const button=p.getByTestId("dock-bow-btn");
  const merit=()=>p.evaluate(()=>window.__yongheSanctuary.snapshot().merit);
  await p.evaluate(()=>{
    const g=window.__yongheSanctuary,s=g.stage;
    g.setCoPresenceMode("solo");
    g.setAtmosphere("noon","sunny");
    g.teleportTo(-2.862,-154.918);
    g.setOrbit(-.21,.194,7.23);
    s.playerYaw=0;
  });
  const first=await merit();
  const press=()=>touch?button.tap():button.click();
  await press();
  await wait(221);
  assert.equal(await button.getAttribute("aria-busy"),"true");
  await press();
  assert.equal(await merit(),first,"No reward on touch alone");
  await p.waitForFunction(()=>window.__yongheSanctuary.stage.playerRig.bowedWithBothHands,null,{timeout:4900});
  assert.equal(await merit(),first+1,"One joined bow");
  const face=await p.evaluate(()=>{
    const s=window.__yongheSanctuary.stage;
    const goal=Math.atan2(-s.playerX,-161.661-s.playerZ);
    return Math.cos(s.playerYaw-goal);
  });
  assert(face>.999,"Wrong direction on west mat");
  const result=await p.evaluate(()=>{
    const g=window.__yongheSanctuary,s=g.stage,r=s.playerRig;
    const tick=s.tick.bind(s);
    s.tick=()=>{};
    s.postProcessing.render=()=>{};
    const mark=()=>g.snapshot().merit;
    const press=()=>document.querySelector('[data-testid="dock-bow-btn"]').click();
    const records=[];
    const sites=[
      ["welcome",.24,.718,0,-4.65],["censer",0,-9,0,-12.6],["water",-20.263,9.239,-20.5,15.8],
      ...[6.4,8,9.6,11.2,12.8,14.4,16].map(u=>["wheels",u-.217,-19.531,u,-21.2]),
      ...[-1,0,1].flatMap(d=>[
        ["ages",d*3.39,-36,d*3.55,-43.68],
        ["yongyou_hall",d*3.33,-72.558,d*3.363,d?-77.287:-77.456],
        ["falun_hall",d*2.86,-109.741,0,-115.283],
        ["wanfu_pavilion",d*2.86,-154.918,0,-161.661],
      ])
    ];
    const trial=([id,x,z,tx,tz],mode,hz,start)=>{
      s.keys.clear();s.joystickVec={x:0,z:0};
      g.teleportTo(x,z);
      s.playerYaw=start;
      s.lastBowAtMs=-10000;
      s.reduceMotion=mode==="quiet";
      g.setAtmosphere("noon",mode==="rain"?"rain":"sunny");
      for(let f=0;f<61;f++)tick(1/40);
      const px=s.playerX,pz=s.playerZ;
      const before=mark();
      const paperOpen=r.sheltering;
      const bearing=tx===undefined?s.playerYaw:Math.atan2(tx-px,tz-pz);
      if(mode==="held")s.keys.add("w");
      press();
      let joined=0,late=false,angle=0,place="",lift=0,sweep=0,moved=0,armed=false,early=false,high=0;
      const heel=r.group.position.clone(),toe=heel.clone();
      for(let i=0;i<Math.ceil(4.62*hz);i++){
        const t=i/hz;
        const old=s.playerYaw;
        if(mode==="repeated"&&t<1.6&&i%4===0)press();
        if(mode==="break"&&t>.532)s.keys.add("d");
        if(mode==="relocate"&&i===Math.floor(.45*hz))g.teleportTo(.21,46.6);
        if(mode==="modal"&&i===Math.floor(.44*hz)){
          const dialog=document.createElement("dialog");
          document.body.append(dialog);dialog.showModal();tick(1/hz);dialog.close();dialog.remove();
        }
        tick(1/hz);
        const turn=Math.abs(Math.atan2(Math.sin(s.playerYaw-old),Math.cos(s.playerYaw-old)));
        sweep=Math.max(sweep,turn*hz);
        moved=Math.max(moved,Math.hypot(s.playerX-px,s.playerZ-pz));
        if(s.bow?.aligning&&s.playerAction==="bowing")early=true;
        if(s.playerAction==="bowing"&&!armed){
          armed=true;
          angle=Math.acos(Math.min(1,Math.cos(s.playerYaw-bearing)));
          place=s.bow?.place?.group??"free";
        }
        if(s.playerAction==="bowing"&&r.bowedWithBothHands)high++;
        if(s.playerAction==="bowing"&&i%2===0)for(const side of [-1,1]){
          r.soleContact(side,heel,toe);
          lift=Math.max(lift,Math.min(heel.y,toe.y)-s.playerY);
        }
        if(mark()!==before&&!joined){
          joined=t+1/hz;
          if(!r.bowedWithBothHands)late=true;
        }
      }
      records.push({id,mode,hz,joined,late,place,angle,received:mark()-before,
        paperOpen,lift,sweep,high,moved,early,free:!s.bow&&!document.querySelector('[data-testid="dock-bow-btn"][aria-busy=true]'),rest:s.playerAction==="still"});
    };
    for(const [i,site]of sites.entries())
      trial(site,i%4===0?"repeated":"regular",[60,30,24,7][i%4],i%3===0?0:i%3===1?-.561:1.877);
    trial(["free",0,35],"rain",30,Math.PI);
    trial(["free",-2.175,-18.485],"rain",15,0);
    for(const mode of ["quiet","held","break","relocate","modal"])trial(sites[10],mode,30,0);
    return records;
  });
  writeFileSync(join(dir,width+"-bows.json"),JSON.stringify(result,null,2));
  for(const a of result){
    const tag=JSON.stringify(a);
    assert(a.rest&&a.free,tag);
    const interrupted=["held","break","relocate","modal"].includes(a.mode);
    assert.equal(a.received,interrupted?0:1,tag);
    if(interrupted){
      if(a.mode==="break")assert(a.moved>1,tag);
      continue;
    }
    assert.equal(a.place,a.id,tag);
    assert(!a.late&&!a.early&&a.high>0&&a.angle<.002&&a.moved<.01&&a.lift<=.022,tag);
    if(a.mode!=="quiet")assert(a.sweep<3.56,tag);
    if(a.mode==="rain")assert(a.paperOpen&&a.joined>.86,tag);
  }
  console.log("PASS",width,"one real bow and",result.length,"scripted turns, interruptions and rain");
});
