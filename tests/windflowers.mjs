// Sample the exact instance attributes Three sends to both meshes while
// walking the public courtyard. Read only the test bridge. No pose overrides.
import {visit} from "./compiledCourt.mjs";
import assert from "node:assert/strict";

await visit("windflowers","1260,391,320",async({p,width,wait,shot})=>{
  const start=await p.evaluate(()=>{
    const g=window.__yongheSanctuary,s=g.stage;
    g.setCoPresenceMode("solo");
    g.setAtmosphere("noon","sunny");
    g.teleportTo(4.33,52.26);g.setOrbit(0,.224,4.963);
    const m=s.foliage.root.getObjectByName("Wayside · windflowers");
    const far=s.foliage.root.getObjectByName(m.name+" · horizon");
    const map=m.material.uniforms.pressureField.value;
    const {data,width:w,height:h}=map.image;
    const point=new Map();
    const seen=new Set(),moved=new Set(),report=[];
    const loc=window.bed={point,seen,moved,report,data,foot:null,watch:false};
    function sample(){
      const x=s.playerX,z=s.playerZ;
      seen.clear();
      let active=0,local=0,peak=0,stale=0;
      for(const bed of [m,far]){
        const a=bed.instanceMatrix.array,uv=bed.instanceColor.array;
        for(let i=0;i<bed.count;i++){
          const id=Math.floor(w*uv[3*i])+w*Math.floor(h*uv[3*i+1]);
          const u=a[i*16+12],v=a[i*16+14],r=a[i*16+5];
          if(seen.has(id))stale++;
          seen.add(id);
          if(!point.has(id))point.set(id,[u,v,r]);
          else{
            const [px,pz,pr]=point.get(id);
            if(px!==u||pz!==v||pr!==r)stale++;
          }
          if(!loc.watch)continue;
          const d=Math.hypot(u-x,v-z);
          if(d>.59)continue;
          local++;
          const bend=Math.hypot(data[4*id]-128,data[4*id+1]-128);
          if(bend>3){
            peak=Math.max(peak,bend);
            active++;
            moved.add(id);
          }
        }
      }
      if(loc.watch)report.push({x,z,active,peak,local,stale,t:s.elapsed,n:m.count,far:far.count});
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
    return [w,h,m.geometry.index.count,far.geometry.index.count,m.material===far.material];
  });
  assert(start[0]===64&&start[1]>2&&start[2]>start[3]*3&&start[4]);
  await wait(578);await shot("beside");
  await p.evaluate(()=>{window.bed.watch=true});
  await p.keyboard.down("w");
  try{
    await p.waitForFunction(()=>window.__yongheSanctuary.cameraFrame().pz<48.83,null,{timeout:6500});
    await shot("through");
    await p.waitForFunction(()=>window.__yongheSanctuary.cameraFrame().pz<45.68,null,{timeout:6500});
  }finally{await p.keyboard.up("w")}
  const walk=await p.evaluate(()=>{
    const {report:r,moved,point}=window.bed;
    window.bed.watch=false;
    const n=r.length,sorted=r.map(f=>f.active).sort((a,b)=>a-b);
    const fps=(n-1)/(r.at(-1).t-r[0].t);
    return {n,moved:moved.size,seen:point.size,stale:r.reduce((s,f)=>s+f.stale,0),
      x:r.at(-1).x,z:r.at(-1).z,minimum:sorted[0],median:sorted[n>>1],
      strongest:Math.max(...r.map(f=>f.peak)),weak:r.filter(f=>f.local&&!f.active).length,
      local:r.filter(f=>f.local).length,rate:Math.round(fps)};
  });
  console.log(width,start,walk);
  assert(walk.stale===0&&walk.moved>25&&walk.n>30);
  assert(walk.strongest>=112&&walk.median>=2&&walk.local>walk.n*.86&&walk.weak<walk.n*.135);
  await wait(330);
  await shot("rest");
  await p.evaluate(()=>{
    const g=window.__yongheSanctuary,{moved,point,data}=window.bed;
    const {playerX:x,playerZ:z}=g.stage;
    const affected=[...moved].filter(id=>{
      const [u,v]=point.get(id);
      return Math.hypot(x-u,z-v)<.51&&Math.hypot(data[id*4]-128,data[id*4+1]-128)>33;
    });
    const trace=window.bed.trace=[];
    g.teleportTo(.176,z);
    function sample(){
      const field=affected.map(i=>[data[i*4]-128,data[i*4+1]-128]);
      trace.push(field);
      if(trace.length<160)requestAnimationFrame(sample);
    }
    sample();
  });
  await wait(1247);
  const release=await p.evaluate(()=>{
    const r=window.bed.trace,n=r[0].length;
    const detail=r.map(row=>Math.max(...row.map(([u,v])=>Math.hypot(u,v))));
    return [n,detail.length,detail[0],detail.slice(1,6),detail.at(-1)];
  });
  console.log(width,"let go",release);
  assert(release[0]>=2&&release[1]>13&&release[2]>33&&release[3].some(x=>x>8)&&release[4]<1.5);
  await p.evaluate(()=>window.__yongheSanctuary.teleportTo(4.33,45.46));await wait(473);
  await p.getByTestId("hud-settings-btn").click();
  await p.locator("#ys-set-reduce-motion").check();
  await wait(263);await p.keyboard.press("Escape");await wait(316);
  const rest=await p.evaluate(()=>{
    const {point,data}=window.bed;
    return [document.documentElement.dataset.reduceMotion,
      [...point.keys()].filter(i=>data[i*4]!==128||data[i*4+1]!==128).length];
  });
  await shot("quiet");
  assert.deepEqual(rest,["true",0]);
  console.log(width,"PASS windflowers");
});
