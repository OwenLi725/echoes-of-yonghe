// Drive the walking and camera controllers over the same turns at fixed frame rates.
import assert from "node:assert/strict";
import {writeFileSync} from "node:fs";
import {join} from "node:path";
import {visit} from "./compiledCourt.mjs";

await visit("trace","391,320,1260,844",async({p,width,dir,wait,shot})=>{
  await p.evaluate(()=>{
    const g=window.__yongheSanctuary,s=g.stage;
    g.setCoPresenceMode("solo");g.setAtmosphere("noon","rain");g.teleportTo(.21,46.6);
    g.setOrbit(-2.797,.168,4.84);
  });
  await p.waitForFunction(()=>window.__yongheSanctuary.stage.paperOverhead>.91);
  await wait(591);
  await shot("street");

  const info=await p.evaluate(count=>{
    const s=window.__yongheSanctuary.stage,hero=s.playerRig,lens=s.camera;
    const item=s.arch.shelter.rolls.get(hero).item;
    const {position:p,surface}=item.mesh.geometry.attributes;
    const q=lens.matrixWorld.clone(),point=lens.position.clone(),root=point.clone(),look={...hero.getLook()};
    const whole=new Float32Array(p.count*3);let cursor=0;
    for(let i=0;i<p.count;i++){
      if(surface.getZ(i)===4)continue;
      point.fromBufferAttribute(p,i).toArray(whole,cursor);cursor+=3;
    }
    const records={};
    const sample=(dt,keys,quick)=>{
      s.keys.clear();if(quick)s.keys.add('shift');for(const b of keys)s.keys.add(b);
      s.elapsed+=dt;
      const n=Math.ceil(dt/.034),step=dt/n;
      for(let i=0;i<n;i++){
        s.updatePlayer(step,i===n-1?dt:0);
        s.updateCamera(step,i===n-1);
      }
      hero.carry(item,true,dt,false);
      s.paperLens.advance(true,dt,false);
      hero.group.updateMatrixWorld(true);
      q.multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse).multiply(item.mesh.matrixWorld);
      const m=q.elements;
      let edge=1,top=1;
      for(let i=0;i<cursor;i+=3){
        const x=whole[i],y=whole[i+1],z=whole[i+2];
        const w=1/(x*m[3]+y*m[7]+z*m[11]+m[15]);
        const u=(x*m[0]+y*m[4]+z*m[8]+m[12])*w;
        const v=(x*m[1]+y*m[5]+z*m[9]+m[13])*w;
        edge=Math.min(edge,1-Math.abs(u));top=Math.min(top,1-Math.abs(v));
      }
      const e=lens.projectionMatrix.elements;
      root.copy(hero.group.position);root.y+=hero.standingEyes;root.project(lens);
      return [e[8],e[0],root.x,root.y,s.playerYaw,s.playerSpeed,edge,top,s.effectiveCamDist,s.paperLens.motion,s.playerX,s.playerZ,s.turn.lead];
    };
    for(const body of ["slim","petite","balanced","tall"]){
      hero.applyLook({...look,body});
      const cameras=[
        [24,.168,4.8,true],[30,.52,4.8,true],[60,.168,4.8,false],[24,.168,6.12,true],
        [60,.168,10.6,true],[30,.07,4.8,true],[30,.765,4.8,true]
      ];
      for(const [hz,tilt,d,fast] of cameras){
        const key=[body,hz,tilt,d,+fast].join("/");
        const rec=records[key]={n:0,crop:0,clip:0,paths:0,paper:0,pan:0,zoom:0,x:0,y:0,turn:0,edge:1,top:1,v:0,at:{}};
        const dt=1/hz;
        const see=(kind,value,cell,less=false)=>{
          if(less?rec[kind]<=value:rec[kind]>=value)return;
          rec[kind]=value;rec.at[kind]=cell;
        };
        for(let angle=0;angle<count;angle++){
          const a=angle*2*Math.PI/count;
          const dirs=["w","s","a","d"];
          for(const first of dirs){
            s.teleportTo(.21,46.6);s.playerYaw=Math.PI;s.playerWalkPhase=a;
            s.paperLens.motion=0;s.paperLens.settle=0;s.paperLens.lift=1;s.paperLens.facing=false;
            s.setOrbit(a,tilt,d);
            if(s.effectiveCamDist<d-.166)continue;
            let prev=sample(dt,"",false);
            rec.paths++;let time=0;
            const opposite={a:"d",d:"a",s:"w",w:"s"}[first];
            for(const [dir,sec] of [[first,.41],[opposite,.47],["aw",.32],["sd",.398],["",1.24]]){
              for(let i=0;i<Math.round(sec*hz);i++){
                const row=sample(dt,dir,fast);
                // A shortened boom at a roof or wall is a different shot.
                if(row[8]<d-.19){rec.clip++;prev=row;continue}
                const delta=j=>Math.abs(row[j]-prev[j])*hz;
                const cell={angle,first,dir,t:time+dt*i,prev,row};
                rec.n++;rec.paper+=cursor/3;if(row[6]<0||row[7]<0)rec.crop++;
                see("pan",delta(0),cell);see("zoom",delta(1)/prev[1],cell);
                see("x",delta(2),cell);see("y",delta(3),cell);
                see("v",row[5],cell);
                see("turn",delta(4),cell);see("edge",row[6],cell,true);see("top",row[7],cell,true);
                prev=row;
              }
              time+=sec;
            }
          }
        }
      }
    }
    return records;
  },+process.argv[5]||24);
  writeFileSync(join(dir,width+".json"),JSON.stringify(info));
  for(const [key,r] of Object.entries(info))console.log(width,key,Object.entries(r).filter(([a])=>a!=="at").map(([a,b])=>a+"="+Number(b.toFixed(3))).join(" "));
  for(const [key,r] of Object.entries(info)){
    const why=k=>key+" "+k+" "+JSON.stringify(r.at[k]);
    assert(r.n>840&&r.v>3&&r.paths>=12,key+" insufficient motion");
    assert.equal(r.crop,0,why("edge"));
    assert(r.edge>.012&&r.top>.015,why("edge"));
    assert(r.turn<10.47,why("turn"));
    assert(r.x<3.41,why("x"));
    assert(r.pan<4.3,why("pan"));
  }
});
