// Compare the posed mesh against a full depth pass at walkable points.
// node tests/portraitDepth.mjs <loopback> <output> 848 545 8 wet
// Use "dry" for sun, or append "scatter" for off-axis positions.
import {portraitSites} from "./portraitSites.mjs";
import {chromium} from "playwright";
import {strict as assert} from "node:assert";
import {writeFileSync,mkdirSync} from "node:fs";
const url=new URL(process.argv[2]??"http://127.0.0.1:5240/");
assert.equal(url.hostname,"127.0.0.1");
url.search="?e2e=1";
const folder=process.argv[3]||".work/atelier/portraitDepth";
mkdirSync(folder,{recursive:true});
const count=+process.argv[6]||8;
const rain=process.argv[7]==="wet";
const scatter=process.argv[8]==="scatter";
const sites=scatter?Array.from({length:288},(_,i)=>{
  const a=(i+.481)*.7548776662,b=(i+.29)*.569840291;
  const x=+(2*(a%1-.5)*(b%1<.616?41.12:16.03)).toFixed(3);
  const z=+(54.6-(b%1)*202.51).toFixed(3);
  return [x,z];
}):portraitSites;
const subset=!scatter&&process.argv[8]?process.argv[8].split(",").map(Number):sites.map((_,i)=>i);
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[];
assert(count>0&&Number.isInteger(count));
try{
  const width=+process.argv[4]||848,height=+process.argv[5]||545;
  const p=await browser.newPage({viewport:{width,height},isMobile:width<600,hasTouch:width<600,
    deviceScaleFactor:1,locale:"zh-CN"});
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
  await p.waitForTimeout(612);

  await p.evaluate(rain=>{
    const s=window.__yongheSanctuary.stage;
    s.reduceMotion=true;
    s.setLight("noon",rain?"rain":"sunny",true);
    if(!s.startSeasonView())throw Error("no pose");
    s.railForSeasons(innerHeight<501?.233:innerWidth>850?.154:.244);
    const canvas=s.renderer,cam=s.camera,scene=s.scene;
    let sample;
    const setTarget=canvas.setRenderTarget;
    canvas.setRenderTarget=function(t,...args){
      if(t?.isWebGLRenderTarget)sample=t;
      return setTarget.call(this,t,...args);
    };
    s.tick(.016,0);
    canvas.setRenderTarget=setTarget;
    if(!sample)throw Error("missing game target");
    const h=296,w=Math.ceil(h*cam.aspect),n=w*h;
    const rt=new sample.constructor(w,h);
    const ink=new s.playerRig.shadow.material.constructor({color:0xffffff,side:2,toneMapped:false,fog:false});
    const bytes=new Uint8Array(4*n),pos=cam.position.clone();
    const count=bottom=>{
      canvas.readRenderTargetPixels(rt,0,0,w,h,bytes);
      let area=0,head=0;
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        if(bytes[(i+j*w)*4]<180)continue;
        area++;
        if(j>=bottom)head++;
      }
      return {area,head};
    };
    window.probe=(x,z,a,p,d)=>{
      s.teleportTo(x,z);s.setOrbit(a,p,d);
      s.tick(.042,0);s.tick(.042,0);
      if(!s.poseForSeasons(true))return {skipped:true,px:s.playerX,pz:s.playerZ};
      s.tick(.042,0);s.tick(.042,0);s.tick(.042,0);
      const old=canvas.getRenderTarget(),bg=scene.background,clear=canvas.autoClear;
      const color=canvas.getClearColor(ink.color.clone()),alpha=canvas.getClearAlpha();
      const shadow=canvas.shadowMap.autoUpdate,rig=s.playerRig;
      const body=rig.body;
      const bottom=(1+pos.set(0,.15,.23).applyMatrix4(body.skeleton.bones[3].matrixWorld).project(cam).y)*.5*h;
      const material=body.material,show=material.visible;
      const stats={px:s.playerX,pz:s.playerZ,eye:cam.position.toArray(),near:cam.near,distance:s.catchPose.distance,
        cut:s.cutBack,paper:s.paperOverhead,visible:rig.group.visible};
      try{
        canvas.autoClear=false;canvas.shadowMap.autoUpdate=false;
        scene.background=null;canvas.setRenderTarget(rt);canvas.setClearColor(0,1);canvas.clear();
        // Keep the real skin weights, skeleton, paper, petal, trees and
        // all opaque architecture. Compare the projected face on its own
        // to the same face depth tested against the complete scene.
        body.material=ink;
        canvas.render(body,cam);
        const alone=count(bottom);
        ink.visible=false;
        canvas.clear();canvas.render(scene,cam);
        canvas.clear(true,false,false);
        ink.visible=true;
        canvas.render(body,cam);
        const live=count(bottom);
        stats.head=alone.head;stats.pixels=alone.area;
        stats.face=live.head/Math.max(1,alone.head);stats.body=live.area/Math.max(1,alone.area);
        // A passing cat can nuzzle the sitter's shins. Measure its actual
        // overlap separately and still require an unobstructed face.
        stats.withoutCats=stats.body;
        if(stats.body<.92){
          const cats=s.cats.filter(c=>c.rig.group.visible);
          for(const c of cats)c.rig.group.visible=false;
          try{
            ink.visible=false;
            canvas.clear();canvas.render(scene,cam);
            canvas.clear(true,false,false);ink.visible=true;
            canvas.render(body,cam);
            stats.withoutCats=count(bottom).area/Math.max(1,alone.area);
          }finally{for(const c of cats)c.rig.group.visible=true}
        }
        // Verify both eye rays all the way to the raised paper's edge.
        let margin=42;
        const item=s.arch.shelter.rolls.get(rig).item;
        if(item?.mesh.visible&&item.spread>.999){
          const inv=item.mesh.matrixWorld.clone().invert();
          const q=cam.position.clone().applyMatrix4(inv);
          for(const dx of [-.159,.159]){
            const eye=pos.clone().set(dx,.317,.341).applyMatrix4(body.skeleton.bones[3].matrixWorld).applyMatrix4(inv);
            const steps=Math.ceil(eye.distanceTo(q)*150);
            for(let n=0;n<steps;n++){
              pos.lerpVectors(eye,q,n/steps);
              const r=Math.hypot(pos.x,pos.z)/1.269;
              if(r>1.023)continue;
              margin=Math.min(margin,1.954-.154*r-.242*r*r-pos.y);
            }
          }
        }
        stats.margin=margin;
        return stats;
      }finally{
        ink.visible=true;body.material=material;material.visible=show;
        scene.background=bg;scene.overrideMaterial=null;canvas.autoClear=clear;
        canvas.shadowMap.autoUpdate=shadow;canvas.setClearColor(color,alpha);
        canvas.setRenderTarget(old);
      }
    };
    window.finish=()=>{rt.dispose();ink.dispose()};
  },rain);
  const all=[];
  const fail=r=>r.skipped||!r.visible||r.head<80||r.face<.965||r.body<.76||r.withoutCats<.9||r.margin<.04;
  for(const id of subset){
    const [x,z]=sites[id];
    for(let i=0;i<count;i++){
      const angle=Math.PI*2*((i/count+(scatter?.61803398875*id:0))%1);
      const pitch=[.17,.92,.3,.655][(i+(scatter?id:0))%4];
      const distance=[9,4.8,7.23,11.44][(i+id)%4];
      const test=await p.evaluate(q=>window.probe(...q),[x,z,angle,pitch,distance]);
      const row={id,i,x,z,angle,pitch,reach:distance,...test};
      all.push(row);
      if(fail(test)){
        await p.waitForTimeout(88);
        await p.screenshot({path:folder+"/"+id+"-"+i+".jpg",quality:94});
      }
    }
  }
  writeFileSync(folder+"/result.json",JSON.stringify(all));
  const min=k=>Math.min(...all.filter(r=>!r.skipped).map(r=>r[k])).toFixed(3);
  console.log(all.length,"angles",all.filter(r=>r.paper>.1).length,"with umbrellas",
    "lowest visible fraction",min("face"),"head",min("body"),"all",min("withoutCats"),"excluding cats");
  const missed=all.filter(fail);
  if(missed.length){
    console.log("Blocked",missed.length,JSON.stringify(missed.slice(0,3)));
  }
  await p.evaluate(()=>window.finish());
  assert.deepEqual(errors,[]);
  assert.equal(all.length,count*subset.length);
  assert.equal(missed.length,0);
}finally {await browser.close()}
