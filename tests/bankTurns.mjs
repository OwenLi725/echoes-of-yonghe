// Walk both banks under a normal camera with the full holiday cast. Time
// the production animation frames and measure the gap to visible walkers.
import assert from "node:assert/strict";
import {visit} from "./compiledCourt.mjs";

await visit("turns","1380,391,568",async({p,width,wait,shot})=>{
  await p.evaluate(()=>{
    const game=window.__yongheSanctuary,s=game.stage;
    game.setCoPresenceMode("festive");
    game.setAtmosphere("noon","sunny");
    const run=window.riverTest={frames:[],watch:false};
    const sample=t=>{
      if(run.watch){
        let distance=Infinity,people=0;
        const measure=({rig})=>{
          const obj=rig.group;
          if(!obj.visible)return;
          people++;
          distance=Math.min(distance,Math.hypot(s.playerX-obj.position.x,s.playerZ-obj.position.z));
        };
        for(const actor of s.npcs)measure(actor);
        for(const actor of s.peerSlots)if(actor.inUse)measure(actor);
        run.frames.push([t,s.playerX,s.playerZ,s.playerRig.group.position.y,distance,people]);
      }
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  const walks=[
    ["wheels",16,-19,17.76,-50,-1.23,.283,7.27],
    ["carp",-12.5,9.613,-29,9.613,1.492,.17,6.12],
    ["landing",-30,31.23,-30,22.58,.021,.19,5.818],
    ["banks",-30,22.58,-24.883,25.885,2.788,.285,5.546]
  ];
  for(const [name,x,z,endX,endZ,...orbit]of walks){
    await p.evaluate(([x,z,...orbit])=>{
      const g=window.__yongheSanctuary;
      g.teleportTo(x,z);g.setOrbit(...orbit);
    },[x,z,...orbit]);
    await wait(946);
    await p.keyboard.down("Shift");
    const ok=await p.evaluate(([x,z])=>{
      const t=window.riverTest;
      t.frames=[];t.watch=true;
      return window.__yongheSanctuary.stage.walkPathTo(x,z);
    },[endX,endZ]);
    assert.ok(ok,name);
    try{
      await p.waitForFunction(()=>window.__yongheSanctuary.stage.pathQueue.length===0,null,{timeout:23000});
    }finally{await p.keyboard.up("Shift")}
    const rows=await p.evaluate(()=>{
      const r=window.riverTest;r.watch=false;return r.frames;
    });
    const final=rows.at(-1),first=rows[0];
    const dt=rows.slice(1).map((b,i)=>b[0]-rows[i][0]).sort((a,b)=>a-b);
    const fps=1000*dt.length/(final[0]-first[0]);
    const gap=Math.min(...rows.map(r=>r[4])),cast=Math.max(...rows.map(r=>r[5]));
    const arrival=Math.hypot(final[1]-endX,final[2]-endZ);
    const displacement=Math.max(...rows.slice(1).map((b,i)=>Math.hypot(b[1]-rows[i][1],b[2]-rows[i][2])));
    const grade=Math.max(...rows.slice(1).map((b,i)=>Math.abs(b[3]-rows[i][3])));
    const stats={width,name,frames:rows.length,fps,p95:dt[Math.floor(.95*dt.length)],peak:dt.at(-1),
      cast,gap,arrival,displacement,grade};
    console.log("Walk",JSON.stringify(stats,(k,v)=>typeof v==="number"?Number(v.toFixed(5)):v));
    assert.ok(rows.length>8&&final[0]-first[0]>734);
    assert.ok(cast>1&&gap>.799,name+" gap "+gap);
    assert.ok(arrival<.011,name+" end "+arrival);
    assert.ok(grade<.229,name+" step "+grade);
    await wait(336);await shot(name);
  }
  console.log("PASS",width,"travelling through the turns and over both banks");
},true);
