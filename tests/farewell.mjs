// In the compiled court, start a conversation while looking the other way.
// The portrait sits over the live world. Follow both bodies during the
// handoff and count the time for which *both* are returning the bow.
import {visit} from "./compiledCourt.mjs";
import assert from "node:assert/strict";
import {writeFileSync} from "node:fs";
import {join} from "node:path";

await visit("farewell","1260,391",async({p,width,touch,wait,shot,dir})=>{
  await p.evaluate(()=>{
    const g=window.__yongheSanctuary,s=g.stage;
    g.setCoPresenceMode("solo");
    g.setAtmosphere("noon","sunny");
    const a=window.trace={frames:[],id:"",last:0};
    const yaw=x=>Math.abs(Math.atan2(Math.sin(x),Math.cos(x)));
    const step=s.updatePlayer.bind(s);
    s.updatePlayer=(dt,t)=>{
      step(dt,t);
      if(!a.id||dt<=0)return;
      const n=s.npcs.find(n=>n.def.id===a.id);
      const angle=Math.atan2(n.x-s.playerX,n.z-s.playerZ);
      a.frames.push({rad:yaw(a.last-s.playerYaw)/dt,turn:yaw(s.playerYaw-angle),dt,look:yaw(n.yaw-angle-Math.PI),
        speaking:!!s.talkingTo,guest:s.playerAction,host:n.action});
      a.last=s.playerYaw;
    };
    a.speak=(id,reverse)=>{
      const n=s.npcs.find(n=>n.def.id===id);
      g.teleportTo(n.x+(id==="keeper_shen"?.048:1.04),n.z+2.56);
      g.setOrbit(0,.229,8.7);
      s.playerYaw=reverse?Math.atan2(s.playerX-n.x,s.playerZ-n.z):Math.PI;
      a.last=s.playerYaw;a.frames=[];a.id=id;
      s.callbacks.onNpcClick(n.def);
    };
  });
  const result=[];
  for(const [id,reverse] of [["monk_mingchen",true],["pilgrim_lin_tea",false],["florist_qiao",true],["keeper_shen",true]]){
    await p.evaluate(args=>window.trace.speak(...args),[id,reverse]);
    const farewell=p.getByText("合十辞别",{exact:true});
    await farewell.waitFor({timeout:5600});
    await wait(1140);
    if(touch)await farewell.tap();else await farewell.click();
    await wait(915);
    await shot(id);
    const gap=await p.evaluate(id=>{
      const s=window.__yongheSanctuary.stage;
      const a=s.headroom.bounds(s.playerRig.body);
      const b=s.headroom.bounds(s.npcs.find(n=>n.def.id===id).rig.body);
      if(!a||!b)return null;
      return {margin:Math.max(b.x0-a.x1,a.x0-b.x1),left:Math.min(a.x0,b.x0),right:s.viewW-Math.max(a.x1,b.x1),
        arc:s.greeting.orbit};
    },id);
    await wait(1030);
    const frames=await p.evaluate(()=>{window.trace.id="";return window.trace.frames});
    const talk=frames.filter(f=>f.speaking);
    const overlap=frames.filter(f=>f.guest==="bowing"&&f.host==="bowing");
    const summary={id,gap,n:frames.length,speed:Math.max(...frames.map(f=>f.rad)),
      first:talk[0]?.turn??-1,closing:talk.at(-1)?.turn??10,
      deviation:Math.max(0,...overlap.map(f=>f.turn)),returned:overlap.reduce((a,f)=>a+f.dt,0)};
    result.push(summary);console.log(width,JSON.stringify(summary));
  }
  writeFileSync(join(dir,width+".json"),JSON.stringify(result));
  for(const r of result){
    assert.ok(r.gap&&r.gap.left>6&&r.gap.right>6&&r.gap.margin>-.029*([844,568].includes(width)?390:844),
      r.id+" too much silhouette overlap");
    assert.ok(r.n>32&&r.returned>1.003,r.id+" shared farewell too short");
    assert.ok(r.speed<=10.432,r.id+" turned in one frame");
    assert.ok(r.closing<.028&&r.deviation<.025,r.id+" faced away during the bow");
  }
});
