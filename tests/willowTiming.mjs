// Sample the rendered actor at the audio device's clock. The observer
// reads each live oscillator start without altering the audio graph.
import {visit}from "./compiledCourt.mjs";
import {writeFileSync}from"node:fs";
import assert from"node:assert/strict";
await visit("duetSync","1392,391,568",async({p,width,dir,shot,wait})=>{
 await p.keyboard.press("q");
 const dialog=p.locator(".yw-willow[open]");await dialog.waitFor();
 await wait(605);
 const k=await p.evaluate(()=>{
   const s=window.__yongheSanctuary.stage,v=s.cinema.visit;
   const rig=s.npcs.find(n=>n.def.id==="falun_musician").rig;
   const body=rig.body,{bones:b,boneInverses:base}=body.skeleton;
   const {position,surface,skinIndex,skinWeight}=body.geometry.attributes;
   const p=body.position.clone(),lip=p.clone(),matrix=body.matrixWorld.clone(),edge=[],rim=[];
   // Pick the actual contact vertex of each of the six pads in its
   // closed pose. Follow it through the complete skinned animation.
   const pads=[31,32,33,26,27,28].map((joint,k)=>({
     joint,vertex:-1,near:1,hole:p.clone().set([-.04,.001,.042][k%3]-(k<3?.332:0),.0305,.009)
   }));
   for(let i=0;i<position.count;i++){
     if(surface.getZ(i)===4&&skinWeight.getY(i)>.992){
       const pad=pads.find(f=>f.joint===skinIndex.getY(i));
       if(pad){
         p.fromBufferAttribute(position,i).applyMatrix4(base[pad.joint>30?24:23]);
         if(pad.joint>30)p.x-=.332;
         const d=p.distanceTo(pad.hole);
         if(d<pad.near){pad.vertex=i;pad.near=d}
       }
     }
     if(skinIndex.getX(i)===23&&surface.getZ(i)===0){
       p.fromBufferAttribute(position,i).applyMatrix4(base[23]);
       if(p.x>.102&&p.x<.18&&p.y>.023)rim.push(p.x);
     }
     if(skinIndex.getX(i)===3&&surface.getZ(i)>=10&&Math.abs(surface.getX(i))<.0001&&position.getZ(i)>.3)
       edge.push({i,v:surface.getY(i)});
   }
   if(pads.some(f=>f.vertex<0||f.near>.006))throw Error("Missing fingertip");
   edge.sort((a,b)=>a.v-b.v);
   const k=edge.findIndex(a=>a.v>=.177),a=edge[k-1],c=edge[k];
   const offset=.5*(Math.min(...rim)+Math.max(...rim));
   let voice;
   const oscs=[],frames=[];
   const play=OscillatorNode.prototype.start;
   OscillatorNode.prototype.start=function(...args){
     if(this.type==="custom"&&this.context instanceof AudioContext){
       voice=this.context;
       oscs.push([args[0],this.frequency.value]);
     }
     return play.apply(this,args);
   };
   const pitch=[65.406391,73.416192,87.307058,97.998859,110,130.812783,146.832384];
   const check=()=>{
     if(!document.querySelector(".yw-willow[open]"))return;
     if(voice){
       const m=voice.currentTime;
       matrix.copy(b[23].matrixWorld).invert().multiply(body.matrixWorld);
       body.getVertexPosition(a.i,lip).lerp(body.getVertexPosition(c.i,p),(.177-a.v)/(c.v-a.v)).applyMatrix4(matrix);
       const center=Math.abs(lip.x-offset),gap=Math.abs(Math.hypot(lip.y,lip.z)-.028);
       b[23].worldToLocal(b[24].localToWorld(p.set(0,0,0)));
       const span=Math.hypot(p.x+.332,p.y,p.z);
       const padsAt=pads.map(f=>body.getVertexPosition(f.vertex,p).applyMatrix4(matrix).distanceTo(f.hole));
       frames.push([m,v.lift,v.pitch,center,gap,span,s.renderer.info.render.calls,padsAt]);
     }
     requestAnimationFrame(check);
   };
   requestAnimationFrame(check);
   window.stopListening=()=>{
     OscillatorNode.prototype.start=play;
     const heard=oscs.filter(([t,f],i)=>i+1<oscs.length&&t===oscs[i+1][0]&&f===oscs[i+1][1]);
     // C5 and D5 can use the top holes of the lower register as well
     // as the bottom holes of the upper one. Check both note and fingering.
     const call=[2,3,5,4],sequence=[...call,...call,5,6,5,3,4,3,2];
     const matched=heard.map(([t,hz],ordinal)=>{
       const key=sequence[ordinal];
       const correct=Math.abs(pitch[key]*(ordinal<4?4:8)-hz)<.1;
       const span=frames.filter(([m])=>m>=t&&m<t+.181);
       const matching=span.find(([m,lift,p,,,,,holes])=>lift===1&&m>=t+.045&&p===key&&
         holes.every((d,i)=>i<key?d>.032:d<.006));
       return {time:t,key,ok:correct&&!!matching,delay:matching?matching[0]-t:null,holes:matching?.[7],hz};
     });
     const lips=frames.filter(x=>x[1]===1);
     return {matched,raw:oscs.length,frames:frames.length,lips:lips.length,
       center:Math.max(...lips.map(x=>x[3])),gap:Math.max(...lips.map(x=>x[4])),
       span:Math.max(...frames.map(x=>x[5])),calls:Math.max(...frames.map(x=>x[6]))};
   };
   return [offset,edge.length,rim.length];
 });
 assert(Math.abs(k[0]-.137)<.003&&k[1]>2);
 await dialog.locator('[data-qin="play"]').click();
 await p.locator('.yw-willow[data-phase="answer"]').waitFor();await wait(415);await shot("reply");
 await p.locator('.yw-willow[data-phase="join"]').waitFor();await wait(472);await shot("joined");
 await p.locator('.yw-willow[data-phase="finish"]').waitFor({timeout:22500});
 const report=await p.evaluate(()=>stopListening());
 const {matched,...stats}=report;
 writeFileSync(dir+"/"+width+".json",JSON.stringify(report));
 console.log(width,JSON.stringify(stats),matched.length,matched.filter(n=>!n.ok).length);
 assert.equal(matched.length,15);
 assert(matched.every(n=>n.ok));
 assert(stats.lips>36&&stats.center<.001&&stats.gap<.001&&stats.span<.001);
 await p.keyboard.press("Escape");
},true);
