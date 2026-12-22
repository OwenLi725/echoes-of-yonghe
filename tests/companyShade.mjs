// At one frozen instant isolate the part of the final light that comes
// from a single visitor's two shoes. Check for overdraw beyond their
// support on the paving, the kerb, the river and a stone stair.
import {visit} from "./compiledCourt.mjs";
import {writeFileSync} from "node:fs";
import {join} from "node:path";
import assert from "node:assert/strict";
await visit("guests","1280,391,568",async({p,width,dir})=>{
  const reports=await p.evaluate(()=>{
    const game=window.__yongheSanctuary,s=game.stage;
    game.setCoPresenceMode("solo");
    game.setAtmosphere("noon","sunny");
    const c=s.camera,post=s.postProcessing,r=s.renderer,gl=r.getContext();
    const tick=s.tick.bind(s);
    s.tick=()=>{};
    const finish=post.render.bind(post);
    post.render=()=>{};
    const canvas=document.createElement("canvas");
    const w=canvas.width=868,h=canvas.height=624;
    const ctx=canvas.getContext("2d",{willReadFrequently:true});
    const results=[];
    const actor=s.peerSlots[0].rig;
    for(const [name,x,z,az] of [
      ["kerb",-3.5,46.5,1.93],["paving",-2.926,46.5,1.93],["bridge",.27,15,-.326],
      ["slope",-27.9,24.8,.391],["steps",2.13,-25.73,1.36],["gate",0,5.291,2.4],
      ["north",0,-145.15,-1.266],["landing",-33,-47.77,1.132],
    ]){
      game.teleportTo(x,z);
      for(let f=0;f<21;f++)tick(1/40);
      s.playerRig.group.visible=false;
      for(const person of [...s.npcs,...s.peerSlots])person.rig.group.visible=false;
      const o=actor.group.position.copy(s.playerRig.group.position);
      actor.group.visible=true;
      actor.body.material.opacity=1;
      actor.group.rotation.y=az+.511;
      actor.onPaving(s.arch.studio.treads);
      for(let t=0;t<45;t++)actor.animate("still",0,t/60,false,1/60);
      c.position.set(o.x+Math.sin(az)*3.66,o.y+1.191,o.z+Math.cos(az)*3.66);
      c.fov=27;c.lookAt(o.x,o.y+.438,o.z);
      c.updateProjectionMatrix();c.updateMatrixWorld(true);
      const f=o.clone().project(c);
      const fx=(f.x+1)*w/2,fy=(1-f.y)*h/2;
      const snap=show=>{
        post.company(show?[actor]:[]);
        finish(0,0,0);
        ctx.drawImage(r.domElement,0,0,w,h);
        return ctx.getImageData(0,0,w,h).data;
      };
      const before=snap(false),after=snap(true),photo=canvas.toDataURL("image/jpeg",.946),repeat=snap(false);
      let changed=0,above=0,flash=0,unstable=0,total=0,darkest=0;
      for(let k=0;k<before.length;k+=4){
        const prior=before[k]+before[k+1]+before[k+2];
        const diff=prior-(after[k]+after[k+1]+after[k+2]);
        const noise=prior-(repeat[k]+repeat[k+1]+repeat[k+2]);
        if(Math.abs(noise)>8)unstable++;
        if(diff< -8)flash++;
        if(diff<8)continue;
        if(Math.floor(k/4/w)<fy-.31*h)above++;
        changed++;total+=diff;darkest=Math.max(darkest,diff);
      }
      results.push({name,changed,total,darkest,above,flash,unstable,error:gl.getError(),photo});
    }
    return results;
  });
  for(const entry of reports){
    const {name,photo,...r}=entry;
    writeFileSync(join(dir,width+"-"+name+".jpg"),Buffer.from(photo.split(",")[1],"base64"));
    console.log(width,name,...Object.values(r));
    assert(r.changed>288&&r.darkest>23&&r.total>7724,JSON.stringify(r));
    assert.equal(r.above+r.flash+r.unstable+r.error,0,name);
  }
  console.log("PASS",width,"Eight pairs with and without the visitor's shadow");
});
