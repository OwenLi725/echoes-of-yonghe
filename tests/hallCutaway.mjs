// Walk through the front door and back. A closed hall must be solid,
// the cutaway should open without a new shader link, and an immediate
// change of direction must work before the fade is finished.
import assert from "node:assert/strict";
import {visit} from "./compiledCourt.mjs";
import {join} from "node:path";
import {writeFileSync} from "node:fs";

await visit("doors","1260,391",async({p,width,dir})=>{
 const result=await p.evaluate(()=>{
   const g=window.__yongheSanctuary,s=g.stage,r=s.renderer;
   const facade=s.arch.mainHallExteriorGroup,materials=s.arch.mainHallExteriorMats;
   const gl=r.getContext(),link=gl.linkProgram;
   const capture={},links=[],values=[];
   let frames=0,bad=0,hidden=0,opaque=0,middle=0;
   g.teleportTo(0,-23.9);g.setOrbit(0,.177,7.57);
   const still=()=>{
     for(let i=0;i<64;i++)s.tick(.032);
   };
   still();
   const step=(key,label)=>{
     s.keys.clear();if(key)s.keys.add(key);
     s.tick(.032);
     const v=s.mainHallRoofOpacity;
     const open=v<=.015,solid=v>=.99999;
     if(open)hidden++;
     else if(solid)opaque++;
     else middle++;
     if(facade.visible===open||materials.some(m=>m.transparent===solid||
       m.depthWrite!==(v>.55)||m.opacity!==(solid?1:v)))bad++;
     const shoot=name=>{
       if(capture[name])return;
       capture[name]=r.domElement.toDataURL("image/jpeg",.94);
     };
     if(label){
       if(open)shoot("inside");
       else if(solid&&label==="in")shoot("outside");
       else if(v>.4&&v<.6)shoot(label);
       else if(solid&&label==="out"&&hidden>0)shoot("back");
     }
     frames++;return v;
   };
   gl.linkProgram=function(...args){
     links.push([frames,s.playerZ]);return link.apply(this,args);
   };
   try{
     for(const quiet of [false,true]){
       s.reduceMotion=quiet;
       const through=label=>{
         const inward=label==="in";
         let v=s.mainHallRoofOpacity;
         for(let j=0;j<175;j++){
           const stop=inward?s.playerZ< -30:s.playerZ> -24.4;
           const prev=v;
           v=step(stop?"":inward?"w":"s",quiet?"":label);
           const delta=v-prev;
           if(!quiet&&Math.abs(delta)>.189)bad++;
           // At a reversal the character is still inside the hall for
           // a few steps. Test the actual threshold, not the held key.
           const goal=s.playerZ<=-26.8?0:1;
           if(Math.abs(delta-(goal-prev)*(quiet?1:1-Math.exp(-6.5*.032)))>1e-8)bad++;
           if(stop&&(inward?v<.001:v>=.99999))break;
         }
         return [s.playerZ,v];
       };
       const a=through("in"),b=through("out");
       values.push({quiet,a,b});
     }
     s.reduceMotion=false;
     for(let i=0;i<95&&s.mainHallRoofOpacity>.6;i++)step("w");
     const turn=s.mainHallRoofOpacity;
     for(let i=0;i<100&&s.mainHallRoofOpacity<.99999;i++)step("s");
     return {frames,bad,hidden,opaque,middle,values,turn,end:s.mainHallRoofOpacity,links,capture,error:gl.getError()};
   }finally{s.keys.clear();gl.linkProgram=link}
 });
 const {capture,...report}=result;
 for(const [name,url] of Object.entries(capture)){
   writeFileSync(join(dir,width+"-"+name+".jpg"),Buffer.from(url.split(",")[1],"base64"));
 }
 console.log(width,JSON.stringify(report));
 assert.equal(result.error,0);
 assert.equal(result.bad,0);
 assert(result.opaque>20&&result.middle>30&&result.hidden>10);
 assert(result.values.every(({a,b})=>a[0]< -30&&a[1]<.001&&b[0]> -24.4&&b[1]>=.99999));
 assert(result.turn>.26&&result.turn<.61&&result.end>=.99999);
 assert.deepEqual(Object.keys(capture).sort(),["back","in","inside","out","outside"]);
 assert.deepEqual(result.links,[]);
});
