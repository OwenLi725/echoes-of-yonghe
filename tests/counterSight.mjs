// Cast through both pupils to the real, wind-driven lantern meshes as
// the keeper looks up, receives a guest and inclines his head.
import {visit} from "./compiledCourt.mjs";
import assert from "node:assert/strict";
await visit("clearCounter","1260",async({p,width,wait,shot})=>{
  await p.evaluate(()=>{
    const g=window.__yongheSanctuary,s=g.stage;
    g.setCoPresenceMode("solo");
    g.setAtmosphere("dusk","sunny");
    const shen=s.npcs.find(n=>n.def.id==="keeper_shen");
    g.teleportTo(shen.x+.048,shen.z+2.56);
    g.setOrbit(-.51,.229,8.7);
  });
  await wait(762);
  await p.evaluate(()=>{
    const s=window.__yongheSanctuary.stage,parts=[];
    const shen=s.npcs.find(n=>n.def.id==="keeper_shen");
    const eyes=shen.rig.body.skeleton.bones[3];
    const m=s.camera.matrixWorld.clone(),v=s.camera.position.clone(),t=v.clone(),lens=v.clone();
    const ray=new s.raycaster.constructor();
    s.scene.traverse(n=>{
      if(!n.visible||!n.isMesh)return;
      if(n.name==="Palace red"&&n.isInstancedMesh){
        for(let i=0;i<n.count;i++){
          n.getMatrixAt(i,m);v.setFromMatrixPosition(m).applyMatrix4(n.matrixWorld);
          if(Math.hypot(v.x-shen.x,v.z-shen.z)<2.57){parts.push(n);break}
        }
      }
    });
    const data=window.checkEyes={count:0,rays:0,walkBy:0,live:0,take:[],parts:parts.length};
    data.begin=()=>s.callbacks.onNpcClick(shen.def);
    data.scan=()=>{
      data.count++;
      const angles=[.07,.229,.371,.48],samples=[];
      for(let i=-21;i<=21;i++)for(const p of angles)for(const d of [4.8,8.7,12.5]){
        const a=i/32,f=Math.cos(p)*d;
        samples.push([s.playerX+f*Math.sin(a),s.playerY+1.52+d*Math.sin(p),s.playerZ+f*Math.cos(a),a,p,d]);
      }
      eyes.updateWorldMatrix(true,false);
      for(const x of [-.209,-.16,-.111,.111,.16,.209]){
        t.set(x,.318,.351-.834*x*x).applyMatrix4(eyes.matrixWorld);
        const fire=(point)=>{
          v.copy(t).sub(point);
          ray.far=v.length();ray.set(point,v.normalize());
          data.rays++;
          return ray.intersectObjects(parts,false).length>0;
        };
        if(fire(s.camera.position))data.live++;
        for(const [u,y,w,a,p,d]of samples)if(fire(lens.set(u,y,w))){
          if(data.take.length<5)data.take.push([data.count,x,a,p,d]);
          data.walkBy++;
        }
      }
      return data.live;
    };
  });
  for(const [name,yaw,tilt] of [["left",-.51,.229],["front",0,.125],["east",.534,.356]]){
    await p.evaluate(([a,p])=>window.__yongheSanctuary.setOrbit(a,p,8.7),[yaw,tilt]);
    await wait(361);
    await shot(name);
    await p.evaluate(()=>window.checkEyes.scan());
  }
  await p.evaluate(()=>{
    window.__yongheSanctuary.setOrbit(0,.229,8.7);
    window.checkEyes.begin();
  });
  const button=p.getByText("合十辞别",{exact:true});
  await button.waitFor();await wait(911);await button.click();
  await wait(861);await shot("parting");
  await p.evaluate(()=>window.checkEyes.scan());
  const info=await p.evaluate(()=>JSON.parse(JSON.stringify(window.checkEyes)));
  console.log("Counter",width,JSON.stringify(info));
  assert.ok(info.parts>0&&info.count===4&&info.rays>12000);
  assert.equal(info.live,0,"The pendant occludes an eye in the normal view");
  assert.equal(info.walkBy,0,"A moving tassel crosses the eye-line on approach");
});
