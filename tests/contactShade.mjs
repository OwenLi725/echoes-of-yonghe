// Repaint a single, frozen instant through the public compositor. Compare
// with and without contact shadows. No permanent test hook on the stage.
import {chromium} from "playwright";
import {strict as assert} from "node:assert";
import {writeFileSync,mkdirSync} from "node:fs";
const url=new URL(process.argv[2]??"http://127.0.0.1:5240/");
assert.equal(url.hostname,"127.0.0.1");
url.search="?e2e=1";
const folder=process.argv[3]||".work/atelier/shade";
mkdirSync(folder,{recursive:true});
const seasons=(process.argv[4]||"autumn,winter").split(",");
const record=[];
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[];
try{
  const p=await browser.newPage({viewport:{width:1280,height:784},deviceScaleFactor:1,locale:"zh-CN"});
  p.on("pageerror",e=>errors.push(e.name));
  p.on("console",m=>{if(m.type()==="error"&&m.text().includes("THREE"))errors.push("shader")});
  await p.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch(),source=await response.text();
    const text=source.replace(/window\.__yongheSanctuary=\{residentFrames:\(\)=>(\w+)\.residentFrames\(/,
      "window.__yongheSanctuary={stage:$1,residentFrames:()=>$1.residentFrames(");
    assert.notEqual(text,source);
    await route.fulfill({response,body:text});
  });
  await p.goto(url.href);
  await p.waitForFunction(()=>window.__yongheSanctuary?.stage);
  await p.locator("#arrival").waitFor({state:"detached"});
  for(const season of seasons){
    await p.getByTestId("hud-settings-btn").click();
    await p.locator('[data-season="'+season+'"]').click();
    await p.keyboard.press("Escape");
    await p.evaluate(()=>window.__yongheSanctuary.setAtmosphere('noon','sunny'));
    for(const [name,x,z,az] of [["path",0,46,-.06],["slope",-27.9,24.8,.391],
      ["steps",2.13,-25.73,1.36],["gate",0,5.291,2.4],["north",0,-145.15,-1.266],["landing",-33,-47.77,1.132]]){
      await p.evaluate(v=>window.__yongheSanctuary.teleportTo(...v),[x,z]);
      await p.waitForTimeout(340);
      const q=await p.evaluate(({az})=>{
        const s=window.__yongheSanctuary.stage,r=s.renderer,c=s.camera,gl=r.getContext();
        const old=c.clone(),actor=s.playerRig,o=actor.group.position,post=s.postProcessing;
        const actors=s.npcs.map(({rig})=>[rig,rig.group.visible,rig.body.material.opacity]);
        const surface=document.createElement("canvas"),ctx=surface.getContext("2d",{willReadFrequently:true});
        const w=surface.width=960,h=surface.height=588;
        const snap=show=>{
          post.follow(show?actor:undefined);
          post.render(0,0,0);
          ctx.drawImage(r.domElement,0,0,w,h);
          return ctx.getImageData(0,0,w,h).data;
        };
        try{
          c.position.set(o.x+Math.sin(az)*3.681,o.y+1.062,o.z+Math.cos(az)*3.681);
          c.fov=27;c.lookAt(o.x,o.y+.438,o.z);
          c.updateProjectionMatrix();c.updateMatrixWorld(true);
          // The probe just moved the camera. Re-evaluate the ordinary
          // occlusion rule from that lens before either exposure.
          for(const npc of s.npcs){
            const rig=npc.rig,g=rig.group;
            if(g.visible)g.visible=s.frameVisitor(rig,npc.x,npc.z,0,g.position.y,true,npc);
          }
          const f=o.clone().project(c);
          const fx=(f.x+1)*w/2,fy=(1-f.y)*h/2;
          const before=snap(false),after=snap(true),photo=surface.toDataURL("image/jpeg",.92),repeat=snap(false);
          let changed=0,above=0,flash=0,unstable=0,away=0,total=0,darkest=0;
          for(let k=0;k<before.length;k+=4){
            const prior=before[k]+before[k+1]+before[k+2];
            const diff=prior-(after[k]+after[k+1]+after[k+2]);
            const noise=prior-(repeat[k]+repeat[k+1]+repeat[k+2]);
            if(Math.abs(noise)>8)unstable++;
            if(diff< -8)flash++;
            if(diff<8)continue;
            const y=Math.floor(k/4/w),x=k/4%w;
            if(y<fy-.27*h)above++;
            if(Math.abs(x-fx)>.334*w)away++;
            changed++;total+=diff;darkest=Math.max(darkest,diff);
          }
          return {changed,total,darkest,above,away,flash,unstable,error:gl.getError(),photo};
        }finally{
          post.follow(actor);c.copy(old);
          for(const [rig,visible,opacity] of actors){
            rig.group.visible=visible;rig.body.material.opacity=opacity;
          }
        }
      },{az});
      writeFileSync(folder+"/"+season+"-"+name+".jpg",Buffer.from(q.photo.split(",")[1],"base64"));delete q.photo;
      console.log(season,name,...Object.values(q));
      record.push({season,name,...q});
    }
  }
  writeFileSync(folder+"/grade.json",JSON.stringify(record,null,2));
  assert.deepEqual(errors,[]);
  for(const q of record){
    const tag=q.season+" "+q.name;
    assert.equal(q.error,0,tag);
    assert(q.changed>400&&q.darkest>30,tag);
    assert(q.above===0&&q.away===0&&q.flash===0&&q.unstable===0,tag);
  }
}finally{await browser.close()}
