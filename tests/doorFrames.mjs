// Compare the actual skinned meshes against the very same pose and framing
// with an ordinary near plane. Keep this readback out of the game.
import {visit}from "./compiledCourt.mjs";
import {writeFileSync} from "node:fs";
import{join} from"node:path";
import assert from "node:assert/strict";
await visit("outline","1260,844,568",async({p,width,touch,dir,shot,wait})=>{
 if(width===1260)await p.setViewportSize({width,height:795});
 await p.evaluate(()=>{const g=window.__yongheSanctuary,s=g.stage;
  g.teleportTo(1.64,-9.83);g.setOrbit(.312,.172,8.11);
  const r=s.renderer,c=s.camera;
  const tick=s.tick;
  s.tick=function(...args){
    if(window.still)return;
    return tick.apply(this,args);
  }
  window.inspect=()=>{
    window.still=true;
    const visitor=s.peerSlots.find(v=>v.inUse&&v.peerId==="sim-pilgrim-8");
    const people=[s.playerRig,visitor.rig];
    const gl=r.getContext();
    const arr=[];
    const dark=s.scene.background,layer=c.layers.mask,rt=r.getRenderTarget();
    const original=c.projectionMatrix.clone();
    const base=original.clone();
    base.elements[6]=0;
    base.elements[10]=-(c.far+.04)/(c.far-.04);
    base.elements[14]=-2*.04*c.far/(c.far-.04);
    const clear=r.getClearAlpha(),fog=r.shadowMap.autoUpdate,sun=r.shadowMap.needsUpdate;
    const apply=m=>{c.projectionMatrix.copy(m);c.projectionMatrixInverse.copy(m).invert()};
    r.shadowMap.autoUpdate=r.shadowMap.needsUpdate=false;
    const read=()=>{
      r.clear();r.render(s.scene,c);
      const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,data=new Uint8Array(w*h*4);
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data);return data
    };
    try{
       // Isolate each layer, without replacing the shader, morph, skin
       // weights or original winding. Freeze only for the paired capture.
       r.setRenderTarget(null);r.setClearAlpha(0);c.layers.set(28);s.scene.background=null;
       for(const rig of people){
         const visible=rig.group.visible,b=rig.body;
         const mask=b.layers.mask,alpha=b.material.opacity;
         try{
            b.layers.set(28);
            apply(base);const ideal=read();
            apply(original);const actual=read();
            let expected=0,painted=0,lost=0,more=0,different=0;
            for(let i=3;i<ideal.length;i+=4){
              const a=ideal[i]>110,d=actual[i]>110;
              if(a)expected++;if(d)painted++;
              if(a&&!d)lost++;
              if(d&&!a)more++;
              if(d&&a&&Math.abs(ideal[i-1]-actual[i-1])+Math.abs(ideal[i-2]-actual[i-2])+Math.abs(ideal[i-3]-actual[i-3])>38)different++;
            }
            arr.push({expected,painted,lost,more,different,visible,alpha,pos:rig.group.position.toArray()});
         }finally{b.layers.mask=mask;b.material.opacity=alpha;rig.group.visible=visible;}
       }
    }finally{
      r.setRenderTarget(rt);r.setClearAlpha(clear);apply(original);s.scene.background=dark;c.layers.mask=layer;
      r.shadowMap.autoUpdate=fog;r.shadowMap.needsUpdate=sun;
      s.postProcessing.render(0);
    }
    return {weight:original.elements[6],arr};
  }
 });
 await wait(645);
 // Hold the traveller's path while the observer tries the other bearings.
 await p.evaluate(()=>{const s=window.__yongheSanctuary.stage;s.syncCoPresence=()=>{}});
 const cases=[];
 for(const [id,yaw,pitch,d]of [["bell",.312,.172,8.11],["around",.19,.137,8.11],["close",.293,.07,5.67],["edge",.348,.203,7.53],["north",0,.172,8.11]]){
   if(id!=="bell"){
     await p.evaluate(v=>{window.still=false;window.__yongheSanctuary.setOrbit(...v)},[yaw,pitch,d]);
     await wait(315);
   }
   await p.evaluate(()=>window.still=true);await shot(id);
   const item=await p.evaluate(()=>window.inspect());cases.push({id,...item});
   for(const [which,record]of item.arr.entries()){
     const pose=width+" "+id+" "+(which?"visitor":"player");
     assert(record.visible&&record.alpha===1,pose+" disappeared");
     assert(record.expected>9200,pose+" was not in the frame");
     assert.equal(record.lost+record.more,0,pose+" cut by the door");
     assert(record.different<record.expected*.01,pose+" changed surface order");
   }
 }
 assert(cases.filter(v=>Math.abs(v.weight)>.27).length>=4,"Test never crossed the gate");
 writeFileSync(join(dir,width+"-frame.json"),JSON.stringify(cases));
 // Fix a resident and a cat in measured positions where part of the gate
 // stands between the lens and player. Keep real canvas event dispatch.
 for(const cat of width===1260?[false,true]:[false]){
   const q=await p.evaluate(({cat,width})=>{
     const s=window.__yongheSanctuary.stage,c=s.camera;
     window.still=true;window.announced="";
     s.callbacks.onNpcClick=s.callbacks.onCatPet=v=>window.announced=v.id;
     const person=cat?s.cats.find(v=>v.def.id==="suyou"):s.npcs.find(v=>v.def.id==="pilgrim_zhou_court");
     const {rig}=person;
     const [x,z,a,X,Z,h]=cat?[2.125,11.6,5,1.2,13.20215,1.156217]:
       width===844?[1.64,-9.83,2,3.26276,-9.39518,.055]:[1.64,-9.83,1,2.76583,-9.18,.124536];
     s.teleportTo(x,z);s.setOrbit(a*Math.PI/26,.172,8.11);
     for(const actor of [...s.npcs,...s.peerSlots,...s.cats])actor.rig.group.visible=false;
     rig.group.position.set(X,h,Z);
     person.x=X;person.z=Z;
     const yaw=person.yaw=rig.group.rotation.y=Math.atan2(c.position.x-X,c.position.z-Z);
     rig.onPaving(s.arch.studio.treads);
     rig.group.visible=cat||s.frameVisitor(rig,X,Z,.032,h,true,person);
     if(cat)rig.animate(2,0,false,.016,true,0,0,0);
     else rig.animate("still",0,2,true,.016,0);
     s.postProcessing.render(.0167);
     const Y=h+(cat?.444:1.55),l=cat?.285:0;
     const at=c.position.clone().set(X+l*Math.sin(yaw),Y,Z+l*Math.cos(yaw)).project(c);
     return {id:person.def.id,seen:rig.group.visible&&s.inSight(person),
       depth:at.z,x:innerWidth*(1+at.x)/2,y:innerHeight*(1-at.y)/2};
   },{cat,width});
   assert(q.depth< -1.02&&q.seen,q.id+" should be in front of the removed masonry");
   await shot(cat?"cat":"guest");
   if(touch)await p.touchscreen.tap(q.x,q.y);else await p.mouse.click(q.x,q.y);
   await p.waitForFunction(id=>window.announced===id,q.id,{timeout:1450});
 }
 console.log(width,cases.length,"turns, no lost silhouette pixels, matched actual picks");
});
