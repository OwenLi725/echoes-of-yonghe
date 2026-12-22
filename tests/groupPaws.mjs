// Check the complete lift and landing, including intermediate phases.
// Every frame needs three stable feet and no visible pad under the silk.
import {visit} from "./compiledCourt.mjs";
import assert from "node:assert/strict";
await visit("seat","391",async({p,width})=>{
 const results=await p.evaluate(()=>{
   const s=window.__yongheSanctuary.stage;
   const roster=s.companionsForPhoto({talkedNpcs:[],pettedCats:s.cats.map(o=>o.def.id)});
   const guests=roster.filter(o=>o.kind==="resident");
   if(guests.length!==3)throw Error("Expected three different cats");
   const canvas=document.createElement("canvas");
   const people=[roster[0],...guests];
   const p=s.camera.position.clone(),rows=[];
   for(const rate of [15,30,60,120]){
     for(const side of [0,1]){
       const poses=[0,0,0,0];
       s.groupPhoto({people,canvas,poses,season:3,assignment:side?[3,2,1,0]:[0,1,2,3]});
       const room=s.party;
       const data={side,rate,count:0,low:1,high:0,tip:0,lift:0,missed:0,slip:0};
       for(const member of room.models.slice(1)){
         const {rig,mark,stool}=member,skin=rig.body;
         const joints=skin.geometry.getAttribute("skinIndex");
         const ids=[];
         for(let j=0;j<joints.count;j++){
           const bone=joints.getX(j);
           if(bone>=6&&bone<=12&&bone%2===0)ids.push([j,bone/2-3]);
         }
         for(let f=0;f<=3*rate;f++){
           room.time=f/rate;room.contact.count=0;
           room.view.poses[mark.place]=room.time<.27||room.time>1.91?0:1;
           room.pose(member,1/rate,false);
           rig.group.updateMatrixWorld(true);
           const floor=rig.group.position.y;
           const low=[1,1,1,1];
           for(const [j,k] of ids){
             skin.getVertexPosition(j,p).applyMatrix4(skin.matrixWorld);
             const h=p.y-floor;
             low[k]=Math.min(low[k],h);
             if(h<.027)data.tip=Math.max(data.tip,Math.hypot(p.x-stool.position.x,p.z-stool.position.z));
           }
           data.count++;
           data.low=Math.min(data.low,...low);
           const raised=mark.wave>0?1:0;
           data.high=Math.max(data.high,low[raised]);
           data.slip=Math.max(data.slip,...low.filter((_,i)=>i!==raised).map(Math.abs));
           if(room.time>1&&room.time<1.85&&low[raised]>.12)data.lift++;
           if(f===rate*3&&Math.abs(low[raised])>.0003)data.missed++;
         }
       }
       rows.push(data);s.groupPhoto(null);
     }
   }
   return rows;
 });
 console.log(width,JSON.stringify(results));
 assert(results.every(d=>d.low>-.0002&&d.slip<.0002&&d.tip<.356&&d.lift>d.rate*2&&d.missed===0));
});
