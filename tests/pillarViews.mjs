// Compare the instances selected for the lens with a reference render of
// the whole colonnade, before and after each camera reversal.
import assert from "node:assert/strict";
import {visit} from "./compiledCourt.mjs";

await visit("pillars","1380,391,568",async({p,width})=>{
 const result=await p.evaluate(()=>{
   const game=window.__yongheSanctuary,s=game.stage,sim=game.sim;
   game.setCoPresenceMode("solo");
   const tick=s.tick.bind(s),pp=s.postProcessing,finish=pp.render.bind(pp);
   s.tick=sim.step=pp.render=()=>{};
   const x=6.178,z=-34.076;
   game.setAtmosphere("noon","sunny");
   game.teleportTo(x,z);game.setOrbit(.04,.16,5.1);
   for(let i=0;i<32;i++)tick(1/40);
   const house=s.arch.mainHallInteriorGroup,st=s.arch.studio;
   const classes=["Lotus drums","Cinnabar posts","Gilded queti"].map(n=>house.getObjectByName(n));
   const native=classes.map(mesh=>mesh.intersectsFrustum);
   const whole={intersectsBox:()=>true};
   const gl=s.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
   const images=Array.from({length:4},()=>new Uint8Array(w*h*4));
   let changed=0,frames=0,total=0,max=0,ignored=0,rejected=0,submitted=0;
   for(const radius of [6.68,8.21,6.56,2,14.4,.849,1.97,4.91])for(const angle of [.7,1.44,.32]){
     pp.render=(...args)=>{
       const c=s.camera;
       c.near=.023;c.fov=radius===6.56?24:44;
       const d=radius/Math.min(1,Math.tan(c.fov*Math.PI/360)/(c.zoom*Math.tan(22*Math.PI/180)));
       c.position.set(9.8-d*Math.sin(angle),2.66,-38.2+d*Math.cos(angle));
       c.lookAt(9.8,1.30,-38.2);
       if(radius===.849||radius===1.97||radius===4.91){
         c.position.y=radius===.849?6.06:5.49;
         c.lookAt(9.434,6.466,-38.2);
       }
       c.updateProjectionMatrix();c.updateMatrixWorld(true);
       s.playerRig.group.visible=false;
       st.update(x,z,s.elapsed,1,c);
       for(let j=0;j<4;j++){
         const reference=j===1||j===2;
         try{
           if(reference)classes.forEach((m,i)=>m.intersectsFrustum=()=>native[i](whole));
           finish(...args);
           for(const m of classes){
             const full=m.instanceMatrix.count;
             if(reference&&m.count!==full)throw Error("Reference view lost a casting");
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
   const floor=house.children.find(m=>m.material?.uniforms?.oil)?.material.uniforms;
   const testLights=(lamp,dusk)=>{
     const lit=Array.from({length:7},(_,i)=>i===lamp);
     s.arch.setLitLamps(lit,s.elapsed,dusk,true,0);
     if(floor.dim.value!==Number(dusk)||floor.lamps.value!==Number(lamp>=0)/7)throw Error("Light field");
     if(lit.some((v,i)=>floor.oil.value[i]!==Number(v)))throw Error("Wrong flame");
   };
   for(const dusk of [true,false])for(let i=6;i>=-1;i--)testLights(i,dusk);
   return {frames,total,ignored,changed,max,rejected,submitted,error:gl.getError()};
 });
 console.log("Bays",width,result);
 assert.equal(result.error,0);assert.equal(result.frames,24);
 assert.ok(result.submitted>0&&result.rejected>0);
 assert.ok(result.total>3e6&&result.ignored<result.total*.002);
 assert.ok(result.max<=2);
},true);
