// Measure the text DOM against skinned head vertices of the compiled game.
// Test arrivals use the same path as an incoming visitor. No personal data.
import {visit} from "./compiledCourt.mjs";
import assert from "node:assert/strict";
import {writeFileSync} from "node:fs";
import {join} from "node:path";

await visit("clearNames","1260,391,320,844",async({p,width,wait,shot,dir})=>{
  await p.evaluate(()=>{
    const g=window.__yongheSanctuary,s=g.stage;
    g.setCoPresenceMode("solo");
    g.setAtmosphere("noon","sunny");
    g.teleportTo(.21,48.76);g.setOrbit(0,.154,9.4);
    const sync=s.syncCoPresence.bind(s);
    const hair=["bun","ponytail","longFlow","twinBuns","shortModern","zenCrown","braids","wave","lowCoil","workScarf","bob","halfKnot"];
    const form=["balanced","petite","tall","slim"];
    const who=["河畔","朔月","梧桐","星河","林深","听雨","云来","一枝海棠","晴","檐下栖迟","绣","相逢"];
    const places=[[-2.56,.52],[1.84,.408],[-1.39,-1.69],[2.67,-1.83],[-.328,-3.28],[.578,-1.376],[-2.938,-2.62]];
    const local=window.marks={events:[],samples:0,people:[]};
    local.seat=(group=0)=>{
      local.people=places.map(([x,z],i)=>{
        const id=(group*3+i)%hair.length;
        return {id:"visitor"+i,source:i%2?"broadcast":"sim",label:who[id],statusTag:"",x:x+.21,z:48.76+z,
          yaw:-.721*x,action:i===2?"greeting":group===1&&i===1?"bowing":"still",
          look:{...s.playerRig.getLook(),hairStyle:hair[id],body:form[(id+group)%form.length],
            hairColor:["ink","silver","auburn","chestnut"][id%4],outfit:i%2?"newChinese":"trenchCoat"},
          lastBlessingAtMs:0};
      });
    };
    local.seat();
    s.syncCoPresence=()=>sync(local.people);
    const masks=new WeakMap();
    local.capture=(key,frame)=>{
      const w=s.viewW,h=s.viewH;
      const tags=[...document.querySelectorAll(".ys-world-label,.ys-peer-tag,.ys-spark-float")].filter(
        e=>!e.hidden&&e.getBoundingClientRect().width>0).map(e=>{
          const {x,y,right,bottom}=e.getBoundingClientRect();
          const rect=e.style;
          const cx=(x+right)/2+(parseFloat(rect.getPropertyValue("--owner-x"))||0);
          const cy=bottom+(parseFloat(rect.getPropertyValue("--owner-gap"))||0);
          return {e,name:e.textContent,x0:x,y0:y,x1:right,y1:bottom,cx,cy,peer:e.classList.contains("ys-peer-tag")};
        });
      const clip=s.camera.projectionMatrix.clone().multiply(s.camera.matrixWorldInverse),screen=s.camera.position.clone();
      const poses=[{rig:s.playerRig,id:"self"},...s.cats.map(n=>({...n,id:n.def.id,cat:true})),
        ...s.npcs.map(n=>({...n,id:n.def.id})),...s.peerSlots.filter(n=>n.inUse).map(n=>({...n,id:n.peerId}))];
      const result={key,frame,n:tags.length,guests:tags.filter(t=>t.peer).length,labels:tags.map(x=>x.name),
        overlap:[],occupied:[],links:[],hud:[],visits:0,samples:0};
      for(const e of document.querySelectorAll("[data-hud-item]")){
        const b=e.getBoundingClientRect();
        if(e.hidden||b.width===0||b.height===0)continue;
        for(const a of tags)if(a.x0<b.right&&a.y0<b.bottom&&a.x1>b.x&&a.y1>b.y)result.hud.push([a.name,e.id||e.className]);
      }
      for(let i=0;i<tags.length;i++)for(let j=i+1;j<tags.length;j++){
        const a=tags[i],b=tags[j];
        if(a.x0<b.x1+1&&a.y0<b.y1+1&&a.x1+1>b.x0&&a.y1+1>b.y0)result.overlap.push([a.name,b.name]);
      }
      if(tags.length)for(const {rig,id,tagEl,cat} of poses){
        if(!rig.group.visible||rig.body.material.opacity<.085||!rig.body.visible)continue;
        const pos=rig.group.position,range=pos.distanceTo(s.camera.position);
        if(range>36)continue;
        screen.copy(pos);screen.y+=cat?.456:1.55;screen.applyMatrix4(clip);
        if((Math.abs(screen.x)>1+12/range||Math.abs(screen.y)>1+7/range||screen.z>1)&&range>2.54)continue;
        const g=rig.body.geometry,b=rig.body.skeleton;
        const joints=cat?[1,13,14,15,16]:[3,4,18,21,22,37,38,39,40];
        let samples=masks.get(g);
        if(!samples){
          samples=[];
          const attr=g.attributes,index=attr.skinIndex,weight=attr.skinWeight,raw=attr.position;
          for(let i=0;i<index.count;i++){
            const l=index.getX(i),r=index.getY(i),f=weight.getX(i),t=weight.getY(i);
            if((f>.01&&joints.includes(l))||(t>.01&&joints.includes(r)))samples.push(
              [raw.getX(i),raw.getY(i),raw.getZ(i),l,r,f,t]);
          }
          masks.set(g,samples);
        }
        const bones=b.bones.map((bone,i)=>{
          bone.updateWorldMatrix(true,false);
          return clip.clone().multiply(bone.matrixWorld).multiply(b.boneInverses[i]).multiply(rig.body.bindMatrix).elements;
        });
        let y0=Infinity,x0=Infinity,x1=-Infinity;
        const hits=tags.map(()=>0);
        result.visits++;
        for(const [x,y,z,l,r,f,t] of samples){
          const a=bones[l],d=bones[r];
          const cw=f*(x*a[3]+y*a[7]+z*a[11]+a[15])+t*(x*d[3]+y*d[7]+z*d[11]+d[15]);
          if(cw<.249)continue;
          const sx=w*.5*(1+(f*(x*a[0]+y*a[4]+z*a[8]+a[12])+t*(x*d[0]+y*d[4]+z*d[8]+d[12]))/cw);
          const sy=h*.5*(1-(f*(x*a[1]+y*a[5]+z*a[9]+a[13])+t*(x*d[1]+y*d[5]+z*d[9]+d[13]))/cw);
          result.samples++;
          y0=Math.min(y0,sy);x0=Math.min(x0,sx);x1=Math.max(x1,sx);
          for(let i=0;i<tags.length;i++){
            const a=tags[i];
            if(sy>a.y0-2&&(sx>a.x0-2&&sx<a.x1+2&&sy<a.y1+2||Math.abs(sx-a.cx)<3&&sy<a.cy+3))hits[i]++;
          }
        }
        for(const [i,t] of tags.entries()){
          if(hits[i])result.occupied.push([t.name,id,hits[i]]);
          if(t.e===tagEl)result.links.push([id,t.name,Math.floor(y0-t.y1),Math.floor(.5*(x0+x1-t.x0-t.x1)),!!rig.sheltering,Math.floor(y0-t.cy)]);
        }
      }
      local.events.push(result);
    };
  });
  const scene=async(key,group,sky,dist,pitch,yaw)=>{
    await p.evaluate(([group,sky,d,h,a])=>{
      const g=window.__yongheSanctuary;
      window.marks.seat(group);
      g.setAtmosphere("noon",sky);
      g.setOrbit(a,h,d);
    },[group,sky,dist,pitch,yaw]);
    await wait(762);
    await shot(key);
    await p.evaluate(async key=>{
      for(let i=0;i<5;i++){
        await new Promise(requestAnimationFrame);
        window.marks.capture(key,i);
      }
    },key);
  };
  await scene("front",0,"sunny",9.4,.155,0);
  await scene("high",1,"sunny",8.6,.544,.57);
  await scene("close",2,"sunny",4.84,.128,-.583);
  await scene("paper",3,"rain",10.9,.215,0);
  await scene("turn",0,"rain",8.2,.37,1.437);
  await scene("snow",2,"snow",7.7,.275,.26);
  const rows=await p.evaluate(()=>window.marks.events);
  writeFileSync(join(dir,width+".json"),JSON.stringify(rows));
  const names=new Set(rows.flatMap(r=>r.links.map(v=>v[0])));
  const samples=rows.reduce((s,r)=>s+r.samples,0),tags=rows.reduce((s,r)=>s+r.n,0);
  const visible=rows.filter(r=>r.guests>0).length;
  const hit=rows.flatMap(r=>r.occupied),clash=rows.flatMap(r=>r.overlap);
  const high=rows.flatMap(r=>r.links.filter(v=>v[2]<3));
  console.log(width,"tags",tags,"seen",names.size,"peers",visible,"contact",hit.length,"overlap",clash.length,
    "hud",rows.flatMap(r=>r.hud).length,"close",high.length,"samples",samples);
  assert.ok(tags>24&&names.size>=3&&visible>16&&samples>2000000,"The rehearsal must actually show the visitors and labels");
  assert.deepEqual(hit.slice(0,4),[],"A name or pointer touches hair, skin or ears");
  assert.deepEqual(clash.slice(0,4),[],"Two labels compete for one position");
  assert.deepEqual(high.slice(0,4),[],"A label is too low above its owner");
  assert.deepEqual(rows.flatMap(r=>r.hud).slice(0,4),[],"Name lost under the main controls");
});
