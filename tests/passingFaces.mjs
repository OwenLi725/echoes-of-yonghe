// Sample the rendered actor slots after the game has placed the feet.
// The two roles face opposite ways along the same lane. Both eyes must
// turn towards the gap and lead the head before returning to the path.
import {strict as assert} from "node:assert";
import {visit} from "./compiledCourt.mjs";

await visit("passing","1264,391",async({p,width})=>{
  const results=await p.evaluate(()=>{
    const game=window.__yongheSanctuary,stage=game.stage,sim=game.sim;
    game.setCoPresenceMode("festive");
    const cast=sim.getTravelers().map(t=>({...t}));
    game.setCoPresenceMode("solo");
    const advance=stage.tick.bind(stage);
    stage.tick=sim.step=()=>{};
    // Keep real pose, route, visibility and camera decisions. Present
    // individual frames separately for image checks on both viewports.
    const film=stage.postProcessing,draw=film.render.bind(film);
    film.render=()=>{};
    const place=(index,x,z,yaw,remote=false)=>({...cast[index],x,z,yaw,
      id:"passing-"+index,action:"walking",source:remote?"broadcast":"sim"});
    const report=[];
    for(const mode of ["visitor","pair","remote","quiet","parallel"]){
      const pair=mode==="pair";
      stage.syncCoPresence([]);
      game.teleportTo(pair?2:0,pair?40.6:36.1);
      game.setOrbit(.04,.176,6.12);
      stage.playerYaw=Math.PI;
      stage.reduceMotion=mode==="quiet";
      for(let i=0;i<36;i++)advance(1/60);
      stage.passingLooks.clear();
      const group=pair?[place(1,.71,37.6,Math.PI),place(0,-.71,31.3,0)]:
        [place(1,.978,30.54,mode==="parallel"?Math.PI:0,mode==="remote")];
      let seen=0,start=-1,stop=0,reply=-1,turned=-1,began=-1,blink=0,warm=0;
      let gaze=0,nod=0,host=0,guest=0,visible=0,last=0;
      for(let i=0;i<211;i++){
        const t=i/60;
        if(pair){
          group[0].z=37.6-1.6*t;
          group[1].z=31.3+1.23*t;
        }else group[0].z=mode==="parallel"?34.7-1.784*t:30.54+1.784*t;
        stage.syncCoPresence(group);
        advance(1/60);
        if(i===110)draw(1/60,1-stage.mainHallRoofOpacity,0);
        const slots=stage.peerSlots.filter(s=>s.inUse);
        const face=stage.passingLooks.player;
        const looking=slots.filter(s=>s.passer.engaged);
        if(looking.length||face.engaged){
          if(start===-1)start=i;
          stop=i;seen++;
          const n=looking.length+Number(face.engaged);
          if(n!==2)throw Error("Unpaired glance");
          if(looking.every(s=>s.rig.group.visible))visible++;
        }
        if(mode==="visitor"){
          const v=slots[0],pass=v.passer;
          if(began<0&&pass.eyes<-.08)began=i;
          if(turned<0&&pass.yaw<-.033)turned=i;
          if(reply<0&&face.eyes<-.08)reply=i;
          if(face.engaged){
            gaze=Math.min(gaze,Math.max(v.rig.expression.value.y,stage.playerRig.expression.value.y));
            host=Math.min(host,stage.playerRig.body.skeleton.bones[3].rotation.y);
            guest=Math.min(guest,v.rig.body.skeleton.bones[3].rotation.y);
            blink=Math.max(blink,face.softBlink);
            nod=Math.max(nod,face.pitch);warm=Math.max(warm,face.warmth);
          }
          last=Math.abs(pass.eyes)+Math.abs(face.eyes)+Math.abs(pass.pitch)+Math.abs(face.yaw);
        }
      }
      report.push({mode,seen,start,stop,visible,began,turned,reply,gaze,host,guest,nod,warm,blink,last});
    }
    return report;
  });
  const [host,pair,...silent]=results;
  assert(host.seen>30&&host.seen<99&&host.stop<181);
  assert(host.visible===host.seen&&pair.visible===pair.seen);
  assert(host.began>=0&&host.turned>host.began&&host.reply-host.began>=5&&host.reply-host.began<12);
  assert(host.gaze<-.21&&host.host<-.15&&host.guest<-.15);
  assert(host.nod>.024&&host.warm>.361&&host.blink===0&&host.last===0);
  assert(pair.seen>22&&pair.seen<94);
  for(const sample of silent)assert.equal(sample.seen,0,sample.mode);
  console.log(width,"paired frames",host.seen,pair.seen,"reply ms",Math.round((host.reply-host.began)*1000/60),
    "head turns",host.host.toFixed(3),host.guest.toFixed(3),"silent",silent.map(m=>m.mode).join("/"));
},true);
