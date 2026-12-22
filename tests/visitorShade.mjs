// The same footprints must follow the people crossing the gate, including
// the closest and farthest visitors. Compare full matrices before pixels.
import assert from "node:assert/strict";
import {visit}from "./compiledCourt.mjs";

const rounds=process.env.YONGHE_STRESS==="extended"?9:1;
await visit("contacts","1260,391,568",async({p,width})=>{
 const result=await p.evaluate(repeats=>{
   const game=window.__yongheSanctuary,s=game.stage,sim=game.sim,r=s.renderer;
   game.setCoPresenceMode("festive");
   const friends=sim.getTravelers().map(t=>({...t}));
   const tick=s.tick.bind(s);s.tick=sim.step=()=>{};
   const pp=s.postProcessing,finish=pp.render.bind(pp);pp.render=()=>{};
   const batch=s.scene.getObjectByName("Contact under visitors");
   if(!batch)throw Error("No contact batch");
   const saved=r.renderBufferDirect;
   const canvas=document.createElement("canvas");
   const ctx=canvas.getContext("2d",{willReadFrequently:true});
   const q=s.camera.matrixWorld.clone(),pairs=[];
   let count=0,singles=[],total=0,samples=0,pixel=0,large=0,changes=0,worst=0,moved=0,frames=0;
   r.renderBufferDirect=function(camera,scene,geometry,mat,o){
     if(camera===s.camera&&mat===batch.material){
       if(o===batch)count++;
       else if(geometry===batch.geometry)singles.push(Array.from(Float32Array.from(o.matrixWorld.elements)));
     }
     return saved.apply(this,arguments);
   };
   const show=(mode,keep)=>{
     singles=[];count=0;
     batch.visible=mode;
     finish(0,1-s.mainHallRoofOpacity,0);
     if(!keep)return;
     canvas.width=r.domElement.width;canvas.height=r.domElement.height;
     ctx.drawImage(r.domElement,0,0);
     return ctx.getImageData(0,0,canvas.width,canvas.height).data;
   };
   try{
    // Repeat the same circuit at different points in the stride. A lost
    // depth test shows up only near a boot edge on a few distant stairs.
    for(let n=0;n<repeats;n++)for(const [x,z,yaw] of [[0,47,0],[0,38,-.315],[0,28,.148],[0,14,0],[0,8.5,0],[0,0,0],[0,-19.8,-1.23],[0,-22.3,.067],[3,-31,0],[0,-52,0],[0,-80,-.5],[-5,-100,.4],[0,-120,.31],[0,-130,.14],[0,-153,0]]){
       game.teleportTo(x,z);game.setOrbit(yaw,.244,7.62);
       const turn=friends.slice(0,8).map((f,i)=>({...f,x:x+(i%2?.9:-.9),z:z+4-i*1.6,yaw:i%2?Math.PI:0,
          id:"step-"+i,action:"walking",source:"sim"}));
       s.syncCoPresence(turn);
       for(let i=0;i<32;i++)tick(1/40);
       const a=show(false,true),original=singles;
       const b=show(true,true);
       if(singles.length||count!==Number(!!original.length)||batch.count!==original.length)
         throw Error("Visible feet changed "+[z,count,singles.length,batch.count,original.length].join("/"));
       const stamps=new Set(original.map(row=>row.join(",")));
       for(let j=0;j<batch.count;j++){
          batch.getMatrixAt(j,q);
          if(!stamps.has(q.elements.join(",")))moved++;
       }
       total+=batch.count;
       frames++;
       const c=show(true,true),d=show(false,true);
       for(let j=0;j<a.length;j+=4){
         if(a[j]!==d[j]||a[j+1]!==d[j+1]||a[j+2]!==d[j+2]||
           b[j]!==c[j]||b[j+1]!==c[j+1]||b[j+2]!==c[j+2])continue;
         samples++;
         const diff=Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]));
         if(diff>0)changes++;
         if(diff>3)large++;
         pixel+=diff;worst=Math.max(worst,diff);
       }
       pairs.push([z,batch.count]);
    }
   }finally{batch.visible=true;r.renderBufferDirect=saved}
   return {cast:friends.length,frames,total,moved,changes,large,worst,pixel,samples,pairs,error:r.getContext().getError()};
 },rounds);
 console.log("Feet",width,JSON.stringify(result));
 assert.equal(result.error,0);assert.equal(result.moved,0);
 assert(result.total>=36);
 assert.equal(result.frames,15*rounds);
 assert.equal(result.cast,24);
 assert(result.samples>1e6&&result.pixel/result.samples<.00015);
 assert.equal(result.large,0);
 assert(result.worst<=3);
},true);
