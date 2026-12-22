// The same exposure should look alike on fast and slow displays. Check
// the driven neck as well as the world direction after shoulder turns.
import {visit} from "./compiledCourt.mjs";
import assert from "node:assert/strict";
await visit("facePace","391",async({p,width})=>{
 const cases=await p.evaluate(()=>{
   const s=window.__yongheSanctuary.stage;
   const canvas=document.createElement("canvas");
   const self=s.companionsForPhoto({talkedNpcs:[],pettedCats:[]})[0];
   const people=Array.from({length:8},(_,i)=>({...self,kind:i?"sim":"self",
     look:{...self.look,body:["petite","tall","slim","balanced"][i%4]}}));
   const out=[];
   for(const pose of [0,2]){
     for(const rate of [15,24,30,60,90,120,144]){
       s.groupPhoto({canvas,people,poses:people.map(()=>pose),season:1});
       const room=s.party;
       for(let i=0;i<rate*4;i++){
         room.time=(i+1)/rate;room.contact.count=0;
         for(const member of room.models)room.pose(member,1/rate,false);
       }
       const eyes=room.models.map(({rig,mark})=>{
         const head=rig.body.skeleton.bones[3];
         rig.group.updateMatrixWorld(true);
         const d=head.getWorldDirection(s.camera.position.clone());
         return {neck:head.rotation.y,face:Math.atan2(d.x,d.z),h:Math.asin(d.y),
           aim:Math.sign(room.models[mark.companion].mark.x-mark.x)};
       });
       out.push({pose,rate,eyes});
       s.groupPhoto(null);
     }
   }
   return out;
 });
 for(const pose of [0,2]){
   const rows=cases.filter(r=>r.pose===pose),ref=rows.find(r=>r.rate===30);
   const max=f=>Math.max(...rows.flatMap(r=>r.eyes.map((e,i)=>f(e,ref.eyes[i]))));
   const neck=max(a=>Math.abs(a.neck)),drift=max((a,b)=>Math.abs(a.neck-b.neck));
   const world=max((a,b)=>Math.abs(a.face-b.face));
   const low=-max(a=>-a.face*a.aim),high=max(a=>a.face*a.aim);
   console.log(width,pose,{neck,drift,world,low,high});
   assert(neck<.88&&drift<.035&&world<.042);
   if(pose===2)assert(low>.8&&high<1.53);
   else assert(max(a=>Math.abs(a.face))<.42);
 }
 const cues=await p.evaluate(()=>{
   const s=window.__yongheSanctuary.stage;
   const roster=s.companionsForPhoto({talkedNpcs:s.npcs.map(n=>n.def.id),pettedCats:[]});
   const names=["novice_yuan","lin_uncle","abbot_huiming","falun_keeper","wanfu_carpenter","pilgrim_su_willow","bridge_painter"];
   const people=[roster[0],...names.map(id=>roster.find(a=>a.subject?.id===id))];
   const canvas=document.createElement("canvas"),out=[];
   const set=poses=>s.groupPhoto({people,canvas,poses,season:0});
   for(const rate of [15,24,30,60,90,120,144]){
     set(people.map(()=>0));
     const g=s.party,all=g.models,dt=1/rate;
     const frame=(quiet=false)=>{
       g.time+=dt;g.contact.count=0;
       for(const actor of all)g.pose(actor,dt,quiet);
     };
     frame(true);
     const phase=(pose,side)=>{
       const times=people.map(()=>0);
       set(people.map(()=>pose));
       for(let f=1;f<=Math.ceil(1.13*rate);f++){
         frame();
         for(const [i,m] of all.entries()){
           if(!times[i]&&side*(m.motion.wave-.462)>0)times[i]=f/rate;
         }
       }
       if(!all.every(m=>m.motion.ready(pose)))throw Error("Group did not settle");
       return times;
     };
     const rise=phase(1,1),returning=phase(0,-1);
     set(people.map((_,i)=>+(i===5)));
     for(let f=0;f<.184*rate;f++)frame();
     const solo=all[5].motion.wave;
     set(people.map(()=>1));
     frame();
     set(people.map(()=>3));
     for(let f=0;f<1.53*rate;f++)frame();
     const canceled=all.every(m=>m.motion.ready(3));
     set(people.map(()=>1));frame(true);
     const still=all.every(m=>m.motion.ready(1));
     out.push({rate,rise,returning,solo,canceled,still});
     s.groupPhoto(null);
   }
   return out;
 });
 for(const {rate,rise,returning,solo,canceled,still} of cues){
   const lag=t=>Math.max(...t)-t[0];
   assert(rise.every(Boolean)&&returning.every(Boolean));
   assert(lag(rise)>.31&&lag(rise)<.481&&lag(returning)>.142&&lag(returning)<.303);
   assert(new Set(rise).size>=6&&solo>.181&&canceled&&still);
   console.log(width,rate,"rise",lag(rise),"return",lag(returning),"solo",solo);
 }
});
