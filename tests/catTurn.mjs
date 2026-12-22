// Walk a measured arc at 1.82 m. A small step should turn the head,
// a wider arc should lift the haunches before a paw leaves the stone.
import assert from "node:assert/strict";
import {visit} from "./compiledCourt.mjs";
await visit("catTurn","1276",async({p,width})=>{
 await p.evaluate(()=>{
   const g=window.__yongheSanctuary,s=g.stage,q=g.sim;
   g.setCoPresenceMode("solo");
   g.setAtmosphere("noon","sunny");
   s.tick=q.step=s.postProcessing.render=()=>{};
   const traffic=s.pedestrians;
   const delta=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
   window.orbit=([id,amplitude,hz])=>{
     const cat=s.cats.find(v=>v.def.id===id);
     if(!s.findCat(id,false))throw Error("find");
     const dt=1/hz;
     cat.nextMove=s.elapsed+371;cat.leading=false;
     const pivot=Math.atan2(s.playerX-cat.x,s.playerZ-cat.z);
     const turn=a=>{
       s.elapsed+=dt;
       s.playerX=cat.x+1.822*Math.sin(pivot+a);s.playerZ=cat.z+1.822*Math.cos(pivot+a);
       traffic.begin(s.playerX,s.playerZ,dt,[]);
       s.advanceCat(cat,traffic,dt);
       cat.rig.group.updateMatrixWorld(true);
     };
     for(let i=0;i<5*hz;i++)turn(0);
     const group=cat.rig.group,mesh=cat.rig.body;
     const b=mesh.skeleton.bones;
     const initial=cat.rig.seat.amount;
     let peak=0,turnOnFloor=0,speed=0,lag=0,lean=0,step=0,feet=0,eyeAt=.0,moment=0;
     const pt=()=>b[4].localToWorld(s.camera.position.clone().set(.155,.005,.048));
     const init=cat.yaw,head=b[1].rotation.y;
     let tip=pt(),last=cat.yaw,low=initial;
     for(let i=1;i<=1.87*hz;i++){
       const t=i/hz;
       const a=Math.sign(amplitude)*Math.min(t*1.49,Math.abs(amplitude));
       turn(a);
       const curr=pt(),seat=cat.rig.seat.amount;
       const v=tip.distanceTo(curr)*hz;
       peak=Math.max(peak,v);
       if(t>.35&&t<.42)eyeAt=b[1].rotation.y;
       if(seat>.618){
         turnOnFloor=Math.max(turnOnFloor,delta(cat.yaw,init));
         speed=Math.max(speed,v);
         feet=Math.max(feet,cat.rig.feet.effort);
       }
       if(!moment&&delta(cat.yaw,init)>.0005)moment=t;
       step=Math.max(step,delta(cat.yaw,last)*hz);
       lean=Math.max(lean,Math.abs(b[1].rotation.y));
       if(t>1.41)lag=Math.max(lag,delta(cat.yaw,pivot+a));
       low=Math.min(low,seat);tip=curr;last=cat.yaw;
     }
     return {amplitude,hz,initial,low,turnOnFloor,speed,feet,step,peak,moment,head,eyeAt,lean,lag};
   };
 });
 let turns=0,tail=0,max=0;
 for(const id of ["suyou","yinxing","xuanmo"])for(const hz of [15,60,144])for(const a of [-1.752,-.463,.312,1.874]){
  const m=await p.evaluate(row=>window.orbit(row),[id,a,hz]);
  const note=id+" "+JSON.stringify(m);
  assert.equal(m.initial,1,note);
  assert(m.feet<Number.EPSILON,note);
  assert(m.turnOnFloor<.0001,note);
  assert(m.eyeAt*Math.sign(a)>.14&&m.lean<.75,note);
  if(Math.abs(a)<.7){
    assert.equal(m.low,1,note);
    assert(m.peak<.052&&m.step<.0001,note);
    tail=Math.max(tail,m.peak);
  }else{
    assert.equal(m.low,0,note);
    assert(m.moment>.72&&m.moment<.977&&m.lag<.13,note);
    assert(m.step<4.52&&m.peak<3.96,note);
    max=Math.max(max,m.peak);
  }
  turns++;
 }
 console.log(width,"PASS",turns,"arcs. Tail peak",tail.toFixed(3),"m/s sitting,",max.toFixed(3),"m/s rising");
},true);
