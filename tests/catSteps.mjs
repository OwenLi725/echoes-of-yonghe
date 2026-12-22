import {visit} from "./compiledCourt.mjs";
import {writeFileSync} from "node:fs";
import {join} from "node:path";
import assert from "node:assert/strict";

// Sample the four rendered soles, never a single minimum across the
// whole animal. Run with "roam" to dash across the unwarned cat, then
// turn back and start walking while it is offering a greeting.
// "stroll" uses the public navigation and real guest traffic through
// eleven districts. "ledges" crosses individual treads in both directions.
await visit("pads","1260",async({p,width,dir})=>{
 const full=process.argv.includes("full");
 const mode=["roam","stroll","ledges"].find(id=>process.argv.includes(id))??"guide";
 const routes=[
  [[0,47.5],[0,37.5],[0,17],[0,3.416],[2.5,-31.4],[0,-36],[1.35,-18],[16,-19.35],[32,-13],[28.73,21],[31,41],[4,47.5]],
  [[-12.31,8.802],[-20.5,9.4],[-34,-31],[-17,-28],[0,-15.2],[0,-34],[0,-20],[0,-56.5],[.94,-71],[0,-62],[8,-58]],
  [[-35,-30],[0,-58.82],[0,-72],[0,-94.68],[0,-108],[0,-135.24],[24.717,-136.823],[0,-135.24],[0,-154],[0,-135.24]]
 ];
 const edges=[
  ["Gate border",3.86,.8,1,1.62,1.175],
  ["Avenue",-3.667,40.5,-1,1.64,1.175],
  ["North stair",1.3,-146.13482,0,1.602,1.175],
  ["Lower bank",-23.6,8.314,0,1.671,1.175],
  ["Marble top",1.3,-26.093,0,1.571,1.175],
  ["End of bridge",1.6,24.2,0,1.755,2.38],
  ["Upper doors",1.18,-102.026,0,1.699,1.175],
  ["Tea steps",31.5,39.329,0,1.442,1.175],
  ["Paving",-4.027,-60,1,1.573,2.48],
 ];
 const runs=mode==="ledges"?edges:routes;
 const rates=mode==="ledges"?[15,30,60,144]:mode==="stroll"?[15,24,60,120,144,90,30]:[15,20,24,30,45,60,90,120,144];
 await p.evaluate(mode=>{
  const g=window.__yongheSanctuary;
  g.setCoPresenceMode("solo");
  if(mode==="stroll"||mode==="ledges"){g.setAtmosphere("noon","sunny");g.stage.tick=()=>{}}
 },mode);
 const all=[];
 for(const [index,goals] of runs.entries())for(const hz of full?rates:mode==="stroll"||mode==="ledges"?[30]:[15,60,120]){
 const r=await p.evaluate(({index,hz,goals,mode,full,detail})=>{
  const roam=mode==="roam",ledges=mode==="ledges",stroll=mode==="stroll";
  const g=window.__yongheSanctuary,s=g.stage;
  const cat=s.cats[ledges?0:index],who=cat.def,dt=1/hz;
  if(stroll){s.stopCatWalk();s.settleCat(cat)}
  g.teleportTo(who.x+.534,who.z+1.153);
  cat.planned={x:who.x,z:who.z};cat.x=who.x;cat.z=who.z;cat.yaw=.372;
  cat.turn.clear();cat.lane.place(cat.x,cat.z);cat.route=[];cat.guided=false;
  cat.purrTimer=cat.guideUntil=cat.speed=0;cat.nextMove=s.elapsed+48;
  cat.rig.group.position.set(who.x,0,who.z);cat.rig.group.rotation.y=cat.yaw;
  cat.rig.onPaving(s.arch.studio.treads);cat.rig.animate(s.elapsed,0,false,dt,true);
  if(stroll)s.walkBeside(who);
  const tracks=s.arch.tracks,{foot:centres,heading}=tracks.ink.geometry.attributes;
  tracks.frame(s.elapsed,"sunny",false);
  let impressions=0,unmatched=0;
  const body=cat.rig.body,joints=body.geometry.getAttribute("skinIndex"),verts=body.geometry.getAttribute("position");
  const legs=[],soles=[[],[],[],[]],b=body.skeleton.bones,point=s.camera.position.clone(),mark=point.clone(),model=point.clone();
  for(let i=0;i<joints.count;i++){
   if(joints.getX(i)>=5&&joints.getX(i)<13&&joints.getX(i)%2)legs.push(i);
   const j=joints.getY(i)||joints.getX(i);if(j<6||j>12||j%2)continue;
   if(verts.getY(i)<.107)soles[j/2-3].push(point.fromBufferAttribute(verts,i).applyMatrix4(body.skeleton.boneInverses[j]).clone());
  }
  const last=[0,1,2,3].map(()=>new Map()),c=s.arch.studio.treads;
  const base=c.strips.find(i=>!i.drive);
  const at=(x,z)=>(c.at(x,z)??base).height(x,z);
  let shin=1,heel=0,buried=0,shinAt=0,min=1,height=0,allUp=0,oneDown=0,sinks=0,total=0,maxSlip=0,steady=0,acute=0,skid=0,support=0,flight=0;
  let maxSpeed=0,maxClimb=0,maxHop=0,maxReach=0,minSpan=1,minLateral=1;
  let compressed=99,through=0,stretched=0,compressAt=0,finished=0;
  let personal=99,neighbour=99,threshold=99,latMiss=0,frontMiss=0;
  let speedAt=0,reachAt=0,climbAt=0,lowAt=0,stepAt=0,slipAt=0,maxStep=0;
  const gaze=cat.rig.group,trace=[],touches=new Set();
  let exposure=0,barrier=0,stops=0,delay=0,stuck=0;
  const inspect=frame=>{
   gaze.updateMatrixWorld(true);
   personal=Math.min(personal,Math.hypot(s.playerX-cat.x,s.playerZ-cat.z));
   for(const n of s.npcs)neighbour=Math.min(neighbour,Math.hypot(n.x-cat.x,n.z-cat.z));
   if(stroll){
     if(!cat.walk.grid.isWalkable(cat.x,cat.z))barrier++;
     if(!cat.walk.waiting)exposure=Math.max(exposure,Math.hypot(s.playerX-cat.x,s.playerZ-cat.z));
   }
   const v=detail?[frame,+cat.x.toFixed(5),+cat.z.toFixed(5),+cat.yaw.toFixed(5),+cat.speed.toFixed(4),+gaze.position.y.toFixed(5),+(cat.rig.feet?.phase||0).toFixed(4)]:null;
   for(const i of legs){
     body.getVertexPosition(i,point).applyMatrix4(body.matrixWorld);
     const y=point.y-at(point.x,point.z);
     heel++;
     if(y<shin){shin=y;shinAt=frame}
     if(y<-.0002)buried++;
   }
   const angle=cat.yaw,cs=Math.cos(angle),sn=Math.sin(angle);
   let count=0,ground=0;
   if(cat.speed>maxSpeed){maxSpeed=cat.speed;speedAt=frame}
   const foot=[];
   for(let k=0;k<4;k++){
    const bone=b[k*2+6];let d=99;
    for(const i of soles[k]){
      point.copy(i).applyMatrix4(bone.matrixWorld);
      const gap=point.y-at(point.x,point.z);
      if(gap<d)d=gap;
    }
    const contact=d<.003;
    const fx=(k%2?1:-1)*.098,fz=k<2?.177:-.133;
    mark.set(fx,k<2?.0012:.003,fz).applyMatrix4(body.skeleton.boneInverses[6+2*k]).applyMatrix4(bone.matrixWorld);
    const before=last[k].get("p");
    model.copy(bone.parent.position);
    bone.parent.parent.localToWorld(model);
    if(compressed>model.y-mark.y){compressed=model.y-mark.y;compressAt=frame}
    if(model.y<mark.y+.061)through++;
    if(model.distanceTo(mark)>.372)stretched++;
    const a=mark.x-cat.x,bz=mark.z-cat.z,u=a*cs-bz*sn,w=a*sn+bz*cs;
    foot.push({u,w,y:mark.y,x:mark.x,z:mark.z,contact});
    const stretch=Math.hypot(u-fx,w-fz);
    if(stretch>maxReach){maxReach=stretch;reachAt=frame}
    const slip=before?Math.hypot(mark.x-before.x,mark.z-before.z):0;
    if(slip>maxStep){maxStep=slip;stepAt=frame}
    if(before){
      const climb=Math.abs(mark.y-before.y);if(climb*hz>maxClimb){maxClimb=climb*hz;climbAt=frame}
      maxHop=Math.max(maxHop,climb);
    }
    if(contact&&last[k].get("held")){
     steady++;if(slip>.005)skid++;if(slip>maxSlip){maxSlip=slip;slipAt=frame}if(slip>.015)acute++;
    }
    if(contact&&!last[k].get("held"))touches.add(k);
    last[k].set("held",contact);last[k].set("p",mark.clone());
    if(d<min){min=d;lowAt=frame}
    height=Math.max(height,d);if(d<-.0002)sinks++;if(contact)count++;
    if(Math.abs(d)<.003)ground++;
    v?.push([u,w,mark.y,d,slip].map(x=>+x.toFixed(5)));
   }
   for(let i=0;i<2;i++){
    const a=foot[i],h=foot[i+2];
    minSpan=Math.min(minSpan,a.w-h.w);
    minLateral=Math.min(minLateral,foot[2*i+1].u-foot[2*i].u);
    if(foot[2*i+1].u-foot[2*i].u<.1)latMiss++;
    if(a.w-h.w<.138)frontMiss++;
   }
   for(let k=0;k<4;k++)for(let l=k+1;l<4;l++){
     const m=foot[k],n=foot[l];
     threshold=Math.min(threshold,Math.hypot((n.u-m.u)/.12,(n.w-m.w)/.162,(n.y-m.y)/.09));
   }
   // Ignore other cats and cloth shoes. A fresh snow print on this
   // path must match one of the four physical pads, on its landing.
   for(let i=0;i<tracks.ink.geometry.instanceCount;i++){
     if(Math.abs(centres.getW(i)-s.elapsed)>.00025||Math.abs(heading.getZ(i))!==2)continue;
     const x=centres.getX(i),z=centres.getZ(i);
     if(Math.hypot(x-cat.x,z-cat.z)>1)continue;
     // Cats pass each other on the bamboo walk. Check the actual owner
     // of a print before comparing it to this cat's planted feet.
     const other=s.cats.some(q=>q!==cat&&q.rig.group.visible&&q.rig.feet?.pads.some(pad=>
       pad.press>.98&&Math.hypot(pad.x-x,pad.z-z)<.00025));
     if(other)continue;
     impressions++;
     if(!foot.some(f=>f.contact&&Math.hypot(f.x-x,f.z-z)<.00025))unmatched++;
   }
   if(!count)allUp++;if(ground<2)oneDown++;total++;
   if(v)trace.push(v);
   if(cat.speed>.053){support+=ground;flight++}
  };
  if(ledges){
   let frame=0;
   const [,ax,az,side,length,speed]=goals;
   const cuts=full?11:7;
   for(let i=0;i<cuts*2;i++){
     const theta=(side*Math.PI*.5+(i%cuts-(cuts-1)*.5)*2.277/(cuts-1))+(i>=cuts?Math.PI:0);
     const t=Math.ceil(length/speed*hz);
     for(let j=0;j<=t;j++){
       const path=(j/t-.5)*length;
       cat.x=ax+path*Math.sin(theta);cat.z=az+path*Math.cos(theta);
       cat.yaw=theta;cat.speed=speed;
       cat.rig.group.position.set(cat.x,base.height(cat.x,cat.z),cat.z);cat.rig.group.rotation.y=cat.yaw;
       cat.rig.onPaving(c);
       s.elapsed+=dt;
       cat.rig.animate(s.elapsed,0,true,dt,j===0);
       if(!j)last.forEach(v=>v.clear());
       inspect(frame++);
     }
   }
  }else if(stroll){
   let frame=0;
   for(let i=0;i<goals.length;i++){
     const [x,z]=goals[i];
     if(!s.walkPathTo(x,z))throw Error("No path to "+x+", "+z);
     let stopped=0,stationary=0;
     for(let j=0;j<hz*134;j++){
      s.elapsed+=dt;
      tracks.frame(s.elapsed,"snow",false);
      const n=Math.ceil(dt/.034),step=dt/n;
      for(let q=0;q<n;q++)s.updatePlayer(step,q===n-1?dt:0);
      s.camTargetX=s.playerX;s.camTargetZ=s.playerZ;
      s.updateNpcsAndCats(dt);
      if(!s.pathQueue.length)stopped+=dt;
      if(!s.pathQueue.length&&cat.speed<.044)stationary+=dt;else stationary=0;
      inspect(frame++);
      if(stopped>1.61&&stationary>.58)break;
      if(stopped>12)break;
     }
     if(s.pathQueue.length||stationary<=.58)stuck++;
     stops++;delay=Math.max(delay,stopped);
   }
   s.stopCatWalk();
  }else{
   for(let frame=0;frame<(roam?13:14.9)*hz;frame++){
    s.elapsed+=dt;
    tracks.frame(s.elapsed,"snow",false);
    if(roam){
     const horizontal=who.id==="yinxing";
     const first=horizontal?2.44:2.978;
     const t=frame/hz;let dist=-first;
     if(t>2&&t<=3.5)dist=Math.min(first,-first+(t-2)*6.32);
     else if(t>3.5&&t<=6.5)dist=Math.max(-first,first-(t-3.5)*3.5);
     else if(t>6.5&&t<9)dist=-first;
     else if(t>=9)dist=Math.min(first,-first+(t-9)*2);
     s.playerX=who.x+(horizontal?dist:0);s.playerZ=who.z+(horizontal?-.29:dist);
     s.camTargetX=s.playerX;s.camTargetZ=s.playerZ;
     if(frame===Math.floor(6.7*hz))cat.nextMove=s.elapsed;
    }else{
     if(frame===Math.ceil(.4*hz))s.followCat(who);
     const n=Math.ceil(dt/.034),step=dt/n;
     for(let i=0;i<n;i++){
       s.updatePlayer(step,i===n-1?dt:0);
       s.updateCamera(step,i===n-1);
     }
    }
    s.updateNpcsAndCats(dt);
    inspect(frame);
    if(!roam&&frame>1.3*hz&&!s.trail&&!cat.route.length&&cat.speed<.023&&Math.hypot(cat.x-who.guideX,cat.z-who.guideZ)<.32){
     if(!finished)finished=frame;
     if(frame-finished>.851*hz)break;
    }else finished=0;
   }
  }
  tracks.frame(s.elapsed,"snow",true);
  if(tracks.ink.visible||tracks.ink.geometry.instanceCount)throw Error("Stale ink");
  const f=n=>Math.round(n*1e5)/1e5;
  return {trace,exposure:f(exposure),delay:f(delay),stops,stuck,barrier,tag:ledges?goals[0].replaceAll(" ",""):who.id,impressions,unmatched,hz,total,shin:f(shin),heel,buried,shinAt,finish:f(finished/hz),compressed:f(compressed),compressAt,through,stretched,personal:f(personal),neighbour:f(neighbour),apart:f(threshold),latMiss,frontMiss,min:f(min),lowAt,height:f(height),allUp,oneDown,sinks,steady,skid,acute,maxSlip:f(maxSlip),slipAt,planted:f(support/flight),
   reach:f(maxReach),reachAt,maxStep:f(maxStep),stepAt,maxSpeed:f(maxSpeed),speedAt,climb:f(maxClimb),climbAt,maxHop:f(maxHop),span:f(minSpan),wide:f(minLateral),paws:touches.size,
   goal:mode!=="guide"?0:f(Math.hypot(cat.x-who.guideX,cat.z-who.guideZ))};
 },{index,hz,goals,mode,full,detail:process.argv.includes("trace")});
 const {trace,...rec}=r;all.push(rec);
 if(process.argv.includes("trace"))writeFileSync(join(dir,r.tag+hz+".json"),JSON.stringify(trace));
 console.log(rec.tag,hz,rec.total,"poses",rec.impressions,"prints",rec.maxSlip,"max planted displacement");
 }
 writeFileSync(join(dir,width+"-"+mode+".json"),JSON.stringify(all));
 const issues=all.filter(r=>r.sinks||r.buried||r.oneDown||r.skid||r.through||r.stretched||
   r.latMiss||r.frontMiss||r.apart<1||r.paws!==4||r.goal>.32||r.unmatched||(mode!=="ledges"&&r.personal<.87)||
   (mode==="guide"&&!r.finish)||r.maxSpeed>(mode==="guide"||mode==="ledges"?2.481:2.823)||r.heel<1200*r.total||
   (mode==="stroll"&&(r.stuck||r.exposure>3.7||r.stops<10||r.delay>8||r.barrier||r.neighbour<.81))||
   (r.tag==="suyou"&&r.impressions<10));
 assert.deepEqual(issues,[]);
});
