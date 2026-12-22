// Reconstruct each old instanced row from the actual light meshes,
// then compare both directions on consecutive, identical exposures.
import assert from "node:assert/strict";
import {visit}from "./compiledCourt.mjs";

await visit("clay","1260,391,568",async({p,width})=>{
 const result=await p.evaluate(()=>{
   const game=window.__yongheSanctuary,s=game.stage,sim=game.sim,r=s.renderer;
   game.setCoPresenceMode("solo");
   const tick=s.tick.bind(s);s.tick=sim.step=()=>{};
   const pp=s.postProcessing,finish=pp.render.bind(pp);pp.render=()=>{};
   const groups=[];
   s.arch.root.traverse(o=>{if(o.userData.courses?.sections)groups.push(o)});
   const canvas=document.createElement("canvas");
   const ctx=canvas.getContext("2d",{willReadFrequently:true});
   const pairs=[];
   let samples=0,pixel=0,large=0,changes=0,worst=0,frames=0;
   const models=[];
   for(const g of groups){
     const root=g.parent;
     const base=root.children.find(x=>x.isInstancedMesh&&x.name.startsWith("Ridge /")),cast=base.constructor;
     const {sections,active}=g.userData.courses,names=new Set(sections.map(c=>c.mark.piece));
     for(const kind of names){
       const entry=sections.find(x=>x.mark.piece===kind);
       const sub=new cast(entry.source,base.material,sections.filter(x=>x.mark.piece===kind).length);
       sub.name="Reference / "+kind;
       sub.count=0;sub.receiveShadow=true;
       sub.intersectsFrustum=f=>{
         g.intersectsFrustum(f);
         sub.count=0;
         for(const id of active){
            const item=sections[id];
            if(item.mark.piece===kind)sub.setMatrixAt(sub.count++,item.mark.frame);
         }
         if(!sub.count)return false;
         sub.computeBoundingSphere();sub.instanceMatrix.needsUpdate=true;
         return true;
       };
       root.add(sub);models.push(sub);
     }
   }
   const show=packed=>{
     for(const g of groups)g.visible=packed;
     for(const m of models)m.visible=!packed;
     finish(0,1-s.mainHallRoofOpacity,0);
     canvas.width=r.domElement.width;canvas.height=r.domElement.height;
     ctx.drawImage(r.domElement,0,0);
     return ctx.getImageData(0,0,canvas.width,canvas.height).data;
   };
   try{
    for(const [x,z,yaw] of [[0,47,0],[0,38,-.315],[0,28,.148],[0,14,0],[0,8.5,0],[0,0,0],[0,-19.8,-1.23],[0,-22.3,.067],[3,-31,0],[0,-52,0],[0,-80,-.5],[-5,-100,.4],[0,-120,.31],[0,-130,.14],[0,-153,0]]){
       game.teleportTo(x,z);game.setOrbit(yaw,.151,8.22);
       for(let i=0;i<32;i++)tick(1/40);
       const a=show(false),b=show(true),e=show(true),d=show(false);
       frames++;
       let peak=0,n=0;
       for(let j=0;j<a.length;j+=4){
         if(a[j]!==d[j]||a[j+1]!==d[j+1]||a[j+2]!==d[j+2]||
           b[j]!==e[j]||b[j+1]!==e[j+1]||b[j+2]!==e[j+2])continue;
         samples++;
         const diff=Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]));
         if(diff>0)changes++;
         if(diff>3){large++;n++}
         peak=Math.max(peak,diff);
         pixel+=diff;worst=Math.max(worst,diff);
       }
       pairs.push([z,peak,n]);
    }
   }finally{
     for(const g of groups)g.visible=true;
     for(const m of models){m.parent.remove(m);m.dispose()}
   }
   const size=groups.reduce((n,g)=>n+[g.geometry.index,...Object.values(g.geometry.attributes)]
      .reduce((a,b)=>a+b.array.byteLength,0),0);
   return {size,frames,changes,large,worst,pixel,samples,pairs,error:r.getContext().getError()};
 });
 console.log("Clay",width,JSON.stringify(result));
 assert.equal(result.error,0);
 assert.equal(result.frames,15);
 assert(result.samples>1e6&&result.changes/result.samples<.00005);
 assert(result.worst<=1,"a distant tile must retain its highlights");
},true);
