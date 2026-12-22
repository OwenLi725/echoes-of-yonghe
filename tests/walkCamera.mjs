// Run against a compiled, loopback-only release. The walkers, paving,
// articulated feet, guidance and optics all use the same fixed clock.
// These are simulated time steps. Browser throughput is measured separately.
import assert from "node:assert/strict";
import {visit} from "./compiledCourt.mjs";

await visit("street","1260,391",async({p,width})=>{
  const rate=Number(process.argv[5]||30);
  assert(rate>=15&&rate<=144);
  const a=await p.evaluate(hz=>{
    const game=window.__yongheSanctuary,s=game.stage,sim=game.sim,dt=1/hz;
    game.setAtmosphere("noon","sunny");
    game.setCoPresenceMode("festive");
    const start=Date.now(),lens=s.camera,player=s.playerRig;
    const mark=player.group.position.clone(),heel=mark.clone(),toe=heel.clone(),edge=toe.clone();
    const seen=new Set();
    const out={frames:0,met:0,visible:0,partial:0,near:0,feet:1,crown:-1,tilt:0,aperture:0,covered:0,large:0};
    const stops=[
      [0,47.5,0,.155,9.4,[[0,38.1],[0,26.5],[0,16.9],[0,6.6],[0,1.3],[0,-17.4],[0,-26.91],
        [0,-36.8],[0,-57.7],[0,-69.15],[0,-88.2],[0,-103.7],[0,-133.75],[0,-150]]],
      [0,5.1,Math.PI,.158,8.21,[[0,13.43],[0,17.245],[0,27.18],[-13.53,26],[-18.64,6],[-26.36,-11],[0,-22.3]]],
      [0,46,-.178,.15,6.223,[[0,38.22],[0,17.88],[0,7.36],[0,-3.22],[0,-16.3],[0,-31.44]]]
    ];
    let frames=0,overlap=0;
    const guest=(id,r)=>{
      if(!r.group.visible)return false;
      const p=r.group.position;
      mark.copy(p);mark.y+=1.447*r.robeHeight;
      const d=-mark.applyMatrix4(lens.matrixWorldInverse).z;
      const q=mark.applyMatrix4(lens.projectionMatrix);
      if(d<.1||Math.abs(q.x)>1.03||Math.abs(q.y)>1.04)return false;
      seen.add(id);out.visible++;
      if(Math.hypot(p.x-s.playerX,p.z-s.playerZ)<2.5)out.near++;
      if(r.body.material.opacity<.999)out.partial++;
      const size=lens.projectionMatrix.elements[5]/d;
      if(d<depth&&size*r.robeHeight*.368>.64)out.large++;
      return d<depth-.04&&Math.hypot((q.x-x0)*lens.aspect,q.y-y0)<.23*size;
    };
    let x0=0,y0=0,depth=0;
    for(const [x,z,angle,pitch,distance,path] of stops){
      game.teleportTo(x,z);s.initialView(angle,pitch,distance);
      let previous=null,field=0;
      for(const [u,v] of path){
        if(!s.walkPathTo(u,v))throw Error("No path to "+[u,v]);
        let done=0;
        for(let i=0;i<68*hz;i++){
          sim.step(dt,start+frames*dt*1000,s.playerX,s.playerZ);
          s.syncCoPresence(sim.getTravelers());
          s.elapsed+=dt;s.walkFrame(dt,dt);
          frames++;
          if(!s.pathQueue.length)done+=dt;
          if(done>2.391)break;
          const tilt=Math.asin(lens.matrixWorld.elements[9])*180/Math.PI;
          if(previous!==null){
            out.tilt=Math.max(out.tilt,Math.abs(tilt-previous)*hz);
            out.aperture=Math.max(out.aperture,Math.abs(lens.fov-field)*hz);
          }
          previous=tilt;field=lens.fov;
          mark.copy(player.group.position);mark.y+=2.05*player.robeHeight;
          out.crown=Math.max(out.crown,mark.project(lens).y);
          for(const side of [-1,1]){
            player.soleContact(side,heel,toe);
            const rear=edge.copy(toe).sub(heel).multiplyScalar(-1.248).add(heel).project(lens).y;
            const front=edge.copy(toe).sub(heel).multiplyScalar(.20).add(toe).project(lens).y;
            out.feet=Math.min(out.feet,rear,front);
          }
          mark.copy(player.group.position);mark.y+=1.451*player.robeHeight;
          depth=-mark.applyMatrix4(lens.matrixWorldInverse).z;
          mark.applyMatrix4(lens.projectionMatrix);x0=mark.x;y0=mark.y;
          let blocked=false;
          for(const n of s.npcs)if(guest(n.def.id,n.rig))blocked=true;
          for(const v of s.peerSlots)if(v.inUse&&guest(v.peerId,v.rig))blocked=true;
          overlap=blocked?overlap+1:0;
          out.covered=Math.max(out.covered,overlap/hz);
          out.frames++;
        }
        if(done<=2.39)throw Error("Did not arrive at "+[u,v]);
      }
    }
    out.met=seen.size;
    return out;
  },rate);
  console.log(width,rate,"Hz",JSON.stringify(a,(_,v)=>typeof v==="number"?+v.toFixed(4):v));
  assert(a.frames>145*rate&&a.met>=18&&a.visible>95*rate&&a.near>2*rate);
  assert.equal(a.partial,0,"partial person in the picture");
  assert.equal(a.large,0,"face filling the lens");
  assert(a.covered<.72,"player hidden in a crowd");
  assert(a.feet>-.97&&a.crown<.92,"camera cut a shoe or crown");
  assert(a.tilt<95&&a.aperture<98,"abrupt change of pitch or field of view");
},true);
