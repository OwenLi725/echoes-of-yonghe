// Exercise a lift interrupted by a turn. In the first pass the real
// eaves close the canopy. Subsequent passes replay short closures at
// each change of direction, checking the moving paper and every rib.
import assert from "node:assert/strict";
import {writeFileSync} from "node:fs";
import {join} from "node:path";
import {visit} from "./compiledCourt.mjs";

await visit("reopen","391,320,1260,844,360",async({p,width,dir,wait,shot})=>{
  await p.evaluate(()=>{
    const g=window.__yongheSanctuary,s=g.stage;
    g.setCoPresenceMode("solo");g.setAtmosphere("noon","rain");g.teleportTo(.21,46.6);
    g.setOrbit(-2.797,.168,4.84);
  });
  await p.waitForFunction(()=>window.__yongheSanctuary.stage.paperOverhead>.91);
  await wait(591);
  await shot("street");

  const info=await p.evaluate(full=>{
    const s=window.__yongheSanctuary.stage,hero=s.playerRig,lens=s.camera;
    const item=s.arch.shelter.rolls.get(hero).item;
    const {position:p,surface}=item.mesh.geometry.attributes;
    const q=lens.matrixWorld.clone(),point=lens.position.clone(),root=point.clone(),look={...hero.getLook()};
    const axis=new Float32Array(p.count*5);let last=0;
    for(let i=0;i<p.count;i++){
      const kind=surface.getZ(i);
      if(kind===4)continue;
      point.fromBufferAttribute(p,i);
      const r=Math.hypot(point.x,point.z);
      axis[last++]=point.x;axis[last++]=point.y;axis[last++]=point.z;
      axis[last++]=kind;axis[last++]=r;
    }
    const records={};
    const track=(dt,keys,quick,mode)=>{
      s.keys.clear();if(quick)s.keys.add("shift");for(const b of keys)s.keys.add(b);
      s.elapsed+=dt;
      const n=Math.ceil(dt/.034),step=dt/n;
      for(let i=0;i<n;i++){
        s.updatePlayer(step,i===n-1?dt:0);
        s.updateCamera(step,i===n-1);
      }
      if(mode<0)s.arch.shelter.frame(true,false,dt,hero,s.playerSpeed>.15?"walking":s.playerAction,s.npcs,false);
      else hero.carry(item,mode>0,dt,false);
      s.paperLens.advance(hero.sheltering,dt,false);
      hero.group.updateMatrixWorld(true);
      q.multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse).multiply(item.mesh.matrixWorld);
      const m=q.elements,e=lens.projectionMatrix.elements;
      let edge=1,top=1,xMin=1,xMax=-1;
      const roll=1-item.spread;
      for(let i=0;i<last&&item.mesh.visible;i+=5){
        let x=axis[i],y=axis[i+1],z=axis[i+2];
        const kind=axis[i+3];
        if(kind>.5&&kind<4.5&&roll>0){
          const r=axis[i+4],h=1.954-y;
          if(kind>2.5&&kind<3.5&&r<.128)y-=.561*roll;
          else{
            const reach=Math.hypot(r,h);
            const angle=roll*1.497+(1-roll)*Math.atan2(h,Math.max(.00001,r));
            const f=reach*Math.cos(angle)/Math.max(.00001,r);
            x*=f;z*=f;y=1.954-reach*Math.sin(angle);
          }
        }
        const w=1/(x*m[3]+y*m[7]+z*m[11]+m[15]);
        const u=(x*m[0]+y*m[4]+z*m[8]+m[12])*w;
        const v=(x*m[1]+y*m[5]+z*m[9]+m[13])*w;
        edge=Math.min(edge,1-Math.abs(u));top=Math.min(top,1-Math.abs(v));
        xMin=Math.min(xMin,u);xMax=Math.max(xMax,u);
      }
      root.copy(hero.group.position);root.y+=hero.standingEyes;root.project(lens);
      return [e[8],e[0],root.x,root.y,s.playerYaw,s.playerSpeed,edge,top,s.effectiveCamDist,s.paperLens.motion,s.playerX,s.playerZ,s.turn.lead,item.display,item.wrist,item.spread,xMin,xMax,s.paperLens.lift];
    };
    const shots=[[-.813,5.63],[.559,4.8],[-1.331,4.8],[.16,4.8],[1.37,5.96],[2.12,6.12],[-.65,7.1],[.02,9.362]];
    const events=[-1,7,5,2,3,4,1,6,0];
    const presses=[["w",493],["s",472],["w",431],["d",434],["a",716],["dw",561],["sa",636],["d",315],["",1218]];
    for(const body of ["balanced","slim","petite","tall"]){
      hero.applyLook({...look,body});
      for(const hz of full?[15,24,30,60,90,120,144]:[24,60]){
        const rec=records[body+"-"+hz]={n:0,crop:0,clip:0,partial:0,fully:0,pan:0,zoom:0,x:0,edge:1,top:1,open:1,wall:1,at:{}};
        const dt=1/hz;
        const see=(kind,value,cell,less=false)=>{
          if(less?rec[kind]<=value:rec[kind]>=value)return;
          rec[kind]=value;rec.at[kind]=cell;
        };
        for(const [a,d] of full?shots:shots.slice(0,6)){
          for(const start of full?events:[-1,7,5,1]){
            s.teleportTo(.21,46.6);s.playerYaw=Math.PI;s.playerWalkPhase=a;
            s.paperLens.motion=0;s.paperLens.settle=0;s.paperLens.lift=1;s.paperLens.facing=false;
            s.setOrbit(a,.168,d);
            if(s.effectiveCamDist<d-.166)continue;
            hero.carry(item,true,dt,true);
            let prev=track(dt,"",false,1),t=0;
            const waitFor=start<0?0:presses.slice(0,start).reduce((a,b)=>a+b[1],0)*.001;
            for(const [dir,sec] of presses){
              for(let i=0;i<Math.ceil(sec*hz/1000);i++){
                const row=track(dt,dir,true,start<0?-1:+(t<waitFor-.162||t>waitFor+.267));
                t+=dt;
                const delta=j=>Math.abs(row[j]-prev[j])*hz;
                const cell={a,d,start,dir,t,prev,row};
                if(row[8]<d-.19){rec.clip++;see("wall",row[6],cell,true)}
                rec.n++;if(row[6]<0||row[7]<0)rec.crop++;
                if(row[15]>.999){
                  rec.fully++;see("open",row[6],cell,true)
                }else if(row[15]>.001)rec.partial++;
                see("pan",delta(0),cell);see("zoom",delta(1)/prev[1],cell);
                see("x",delta(2),cell);see("edge",row[6],cell,true);see("top",row[7],cell,true);
                prev=row;
              }
            }
          }
        }
      }
    }
    return records;
  },process.argv.includes("full"));
  writeFileSync(join(dir,width+".json"),JSON.stringify(info));
  for(const [key,r] of Object.entries(info)){
    const why=k=>key+" "+k+" "+JSON.stringify(r.at[k]);
    console.log(width,key,Object.entries(r).filter(([a])=>a!=="at").map(([a,b])=>a+"="+Number(b.toFixed(3))).join(" "));
    assert(r.n>1700&&r.fully>1300&&r.partial>40,key+" incomplete stroke");
    assert.equal(r.crop,0,why("edge"));
    assert(r.edge>.012,why("edge"));
    assert(r.top>.012,why("top"));
    assert(r.pan<4.3,why("pan"));
    assert(r.zoom<2.1,why("zoom"));
  }
});
