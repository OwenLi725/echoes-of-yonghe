// Compare the near cones against a second render with all sockets enabled.
// Cover both sides of the crown, both ages, zoom and the edge of the frame.
import assert from "node:assert/strict";
import {visit}from "./compiledCourt.mjs";

await visit("needles","1380,391,568",async({p,width})=>{
 const result=await p.evaluate(()=>{
   const game=window.__yongheSanctuary,s=game.stage,sim=game.sim;
   game.setCoPresenceMode("solo");
   const tick=s.tick.bind(s),pp=s.postProcessing,finish=pp.render.bind(pp);
   s.tick=sim.step=pp.render=()=>{};
   game.setAtmosphere("noon","sunny");
   game.teleportTo(38,40);game.setOrbit(.04,.16,5.1);
   for(let i=0;i<32;i++)tick(1/40);
   const classes=["ripe","green"].map(n=>s.scene.getObjectByName("ancient_pine • "+n+" cones"));
   const native=classes.map(mesh=>mesh.intersectsFrustum);
   const whole={intersectsSphere:()=>true};
   const sites=classes.map(m=>{
     if(!m.intersectsFrustum(whole))throw Error("No cones");
     const mounts=m.material.uniforms.sockets.value;
     const order=m.instanceColor.array;
     const matrix=s.camera.matrix.clone(),pt=s.camera.position.clone(),all=[];
     for(let i=0;i<m.count;i++){
       m.getMatrixAt(i,matrix);
       matrix.multiply(mounts[order[3*i]]);
       all.push(pt.set(0,.54,0).applyMatrix4(matrix).clone());
     }
     return all;
   });
   const picked=sites.map(list=>list.filter(t=>Math.hypot(t.x-39.5,t.z-47.5)<5.2).sort((a,b)=>a.y-b.y)[0]);
   const gl=s.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
   const images=Array.from({length:4},()=>new Uint8Array(w*h*4));
   let changed=0,frames=0,total=0,max=0,ignored=0,rejected=0,submitted=0;
   let visible=0;
   for(const [kind,target]of picked.entries())for(const radius of [.822,3.8,5.1,8.44,11.94,15.1])for(const offset of [0,.996]){
     pp.render=(...args)=>{
       const c=s.camera;
       c.near=.023;c.fov=radius<1||radius>10?11.8:43;
       const angle=kind?.621:2.427;
       c.position.set(target.x-radius*Math.sin(angle),target.y-radius*.087,target.z+radius*Math.cos(angle));
       c.lookAt(target);c.updateProjectionMatrix();c.updateMatrixWorld(true);
       c.projectionMatrix.elements[8]+=offset;
       c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
       s.playerRig.group.visible=false;s.atmosphere.uWalker.value.w=0;
       for(let j=0;j<4;j++){
         const reference=j===1||j===2;
         try{
           if(reference)classes.forEach((m,i)=>m.intersectsFrustum=()=>native[i](whole));
           finish(...args);
           if(!reference&&classes[kind].count>0)visible++;
           for(const m of classes){
             const full=m.instanceMatrix.count;
             if(reference&&m.count!==full)throw Error("Reference view lost a cone");
             if(!reference){submitted+=m.count;rejected+=full-m.count}
           }
           gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,images[j]);
         }finally{classes.forEach((m,i)=>m.intersectsFrustum=native[i])}
       }
       const [a,b,c0,d0]=images;
       for(let i=0;i<a.length;i+=4){
         if(a[i]!==d0[i]||a[i+1]!==d0[i+1]||a[i+2]!==d0[i+2]||
           b[i]!==c0[i]||b[i+1]!==c0[i+1]||b[i+2]!==c0[i+2]){ignored++;continue}
         const delta=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));
         total++;if(delta)changed++;max=Math.max(max,delta);
       }
       frames++;
     };
     tick(0);pp.render=()=>{};
   }

   return {frames,total,ignored,changed,max,rejected,submitted,visible,error:gl.getError()};
 });
 console.log("Cones",width,result);
 assert.equal(result.error,0);assert.equal(result.frames,24);
 assert.ok(result.submitted>0&&result.rejected>0&&result.visible>24);
 assert.ok(result.total>3e6&&result.ignored<result.total*.002);
 assert.ok(result.max<=2);
},true);
