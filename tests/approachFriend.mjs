import {visit} from "./compiledCourt.mjs";
import {writeFileSync} from "node:fs";
import {join} from "node:path";
import {strict as assert} from "node:assert";
await visit("approach","1260",async({p,width,wait,dir})=>{
  await p.evaluate(()=>{
    const g=window.__yongheSanctuary,s=g.stage;
    g.setCoPresenceMode("solo");g.setAtmosphere("noon","sunny");
    g.teleportTo(0,47.5);
    s.tick=()=>{};
  });
  // Use both ordinary frames and the 80 ms animation cap of a busy tab.
  // Choose the map action before, during and after the last visible step.
  const result=[];
  for(const hz of [60,24,15,10,7,5,4])for(const direction of [1,-1]){
   const rows=await p.evaluate(([hz,dir])=>{
    const g=window.__yongheSanctuary,s=g.stage,dt=1/hz;
    const guests=Array.from({length:7},(_,i)=>({id:"guest"+i,source:"broadcast",label:"同游",statusTag:"",x:0,z:47.5,yaw:dir*Math.PI/2,action:"still",look:s.playerRig.getLook(),lastBlessingAtMs:0}));
    const step=()=>{
      s.elapsed+=dt;
      s.pedestrians.begin(s.playerX,s.playerZ,Math.min(.08,dt));
      s.updateCoPresenceSlots(Math.min(.08,dt),Math.min(.236,dt));
    };
    const seen=peer=>s.peerSlots.find(q=>q.inUse&&q.peerId===peer.id).rig.group.position;
    const log=[];
    for(const guest of guests)for(const rest of [0,.74,1.4,2.1,3.8]) {
      s.teleportTo(0,47.5);s.syncCoPresence([]);step();
      for(const row of guests){row.x=0;row.action="still"}
      s.syncCoPresence(guests);
      for(let i=0;i<Math.ceil(.168*hz);i++)step();
      const to=dir*5.6;
      for(let i=1;i<=Math.ceil(hz*1.382);i++){
        guest.action="walking";guest.x=to*Math.min(1,(i-.387*(i%3))/(hz*1.382));
        step();
      }
      guest.x=to;guest.action="still";
      s.playerX=-dir*4.1;s.playerZ=47.5;
      for(let i=0;i<Math.round(rest*hz)+1;i++)step();
      const lag=Math.hypot(seen(guest).x-to,seen(guest).z-47.5);
      const status=s.meetVisitor(guest);
      const last=s.pathQueue.at(-1);
      const dist=last?Math.hypot(last.x-guest.x,last.z-guest.z):99;
      let moves=0;
      while(s.pathQueue.length&&moves++<hz*9){
        const frame=Math.min(.236,dt),n=Math.ceil(frame/.034);
        for(let i=1;i<=n;i++)s.updatePlayer(frame/n,0);
        step();
      }
      for(let i=0;i<hz*.19;i++)step();
      const end=Math.hypot(s.playerX-guest.x,s.playerZ-guest.z);
      const visible=Math.hypot(s.playerX-seen(guest).x,s.playerZ-seen(guest).z);
      log.push({hz,dir,place:guest.id,rest,lag,status,dist,end,visible,moves});
    }
    s.syncCoPresence([]);step();
    return log;
   },[hz,direction]);
   const bad=rows.filter(r=>r.status!=="walking"||r.end<=1.15||r.end>=2.25),far=rows.filter(r=>r.visible>=2.25||r.visible<=1.15);
   console.log("App",width,hz,direction,rows.length,"missed",bad.length,far.length,"lag",Math.max(...rows.map(r=>r.lag)).toFixed(2));
   result.push(...rows);
   writeFileSync(join(dir,width+"-radius.json"),JSON.stringify(result));
  }
  assert.equal(result.length,490);
  assert.equal(result.filter(r=>r.visible<=1.15||r.visible>=2.25).length,0);
  assert.equal(result.filter(r=>r.status!=="walking"||r.end<=1.15||r.end>=2.25).length,0);
});
