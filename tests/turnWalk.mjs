// Reverse direction with real keys through the clear and rainy courts.
import assert from "node:assert/strict";
import {writeFileSync} from "node:fs";
import {join} from "node:path";
import {visit} from "./compiledCourt.mjs";

await visit("steer","391,320,1260,844",async({p,width,dir,wait,shot})=>{
  for(const [sky,angle,distance]of [["rain",0,4.8],["rain",-2.797,4.8],["rain",0,10.6],["rain",.559,4.8],["rain",-.813,5.63],["sunny",0,4.8]]){
    const tag=sky+"-"+angle+"-"+distance;
    await p.evaluate(([sky,a,d])=>{
      const g=window.__yongheSanctuary,s=g.stage;
      g.setCoPresenceMode("solo");g.setAtmosphere("noon",sky);g.teleportTo(.21,46.6);
      g.setOrbit(a,.168,d);
    },[sky,angle,distance]);
    if(sky==="rain")await p.waitForFunction(()=>window.__yongheSanctuary.stage.paperOverhead>.91);
    await wait(sky==="rain"?1162:3792);if(angle===.559||angle===-.813)await p.keyboard.down("Shift");
    await p.evaluate(()=>{
      const s=window.__yongheSanctuary.stage,c=s.camera,rig=s.playerRig;
      const item=s.arch.shelter.rolls.get(rig)?.item,v=c.position.clone(),q=c.matrixWorld.clone();
      const p=item?.mesh.geometry.attributes.position,f=item?.mesh.geometry.attributes.surface;
      const sample=now=>{
        if(!window.tracking)return;
        const el=c.projectionMatrix.elements,x=rig.group.position.x,z=rig.group.position.z;
        const y=rig.group.position.y;
        v.set(x,y+rig.standingEyes,z).project(c);
        const hx=(1+v.x)*innerWidth/2,hy=(1-v.y)*innerHeight/2;
        let edge=1,min=0,max=0;
        if(s.paperOverhead>.996&&item?.spread>.999){
          q.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse).multiply(item.mesh.matrixWorld);
          for(let i=0;i<p.count;i++){
            if(f.getZ(i)===4)continue;
            v.fromBufferAttribute(p,i).applyMatrix4(q);
            edge=Math.min(edge,1-Math.max(Math.abs(v.x),Math.abs(v.y)));
            min=Math.min(min,v.x);max=Math.max(max,v.x);
          }
        }
        window.tracking.push([now,el[8],el[0],x,z,hx,hy,s.playerYaw,s.playerSpeed,edge,min,max,s.paperOverhead,s.effectiveCamDist]);
        requestAnimationFrame(sample);
      };
      window.tracking=[];requestAnimationFrame(sample);
    });
    let pressed=[];
    for(const [buttons,ms] of [["w",493],["s",472],["w",431],["d",434],["a",716],["dw",561],["sa",636],["d",315],["",1218]]){
      for(const b of pressed)if(!buttons.includes(b))await p.keyboard.up(b);
      for(const b of buttons)if(!pressed.includes(b))await p.keyboard.down(b);
      pressed=[...buttons];await wait(ms);
    }
    await p.keyboard.up("Shift");const rows=await p.evaluate(()=>{const data=window.tracking;window.tracking=null;return data});
    writeFileSync(join(dir,width+"-"+tag+".json"),JSON.stringify(rows));
    const max=(i,delta=v=>v)=>Math.max(...rows.slice(1).map((r,j)=>Math.abs(delta(r[i]-rows[j][i]))*1000/(r[0]-rows[j][0])));
    console.log("Turn",width,tag,"frames",rows.length,"hz",Math.round((rows.length-1)*1000/(rows.at(-1)[0]-rows[0][0])),
      "pan",max(1).toFixed(3),"zoom",max(2).toFixed(3),"head",max(5).toFixed(1),max(6).toFixed(1),"turn",max(7,v=>Math.atan2(Math.sin(v),Math.cos(v))*180/Math.PI).toFixed(1),
      "margin",Math.min(...rows.map(r=>r[9])).toFixed(3),"speed",Math.max(...rows.map(r=>r[8])).toFixed(2));
    assert(rows.length>70,tag+" missing frames");
    assert(Math.max(...rows.map(r=>r[8]))>4,tag+" did not walk");
    assert(Math.min(...rows.map(r=>r[9]))>.01,tag+" cut the paper");
    if(sky==="rain")assert(rows.filter(r=>r[9]<1).length>rows.length*.79,tag+" no visible canopy");
    await shot(tag);
  }
});
