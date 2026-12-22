// Exercise the actual runtime level of detail, pose and depth buffer in a
// compiled Chrome tab. The scene is unchanged in the distributed build.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
import {join} from "node:path";
const target=new URL(process.argv[2]||"http://127.0.0.1:5287/");
assert.equal(target.hostname,"127.0.0.1");
target.search="?e2e=1&day=1";
const dir=process.argv[3]||".work/atelier/day-depth";
const sizes=(process.argv[4]||"1230,391").split(",").map(Number);
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[];
try{
 for(const width of sizes){
  const touch=width<900;
  const height=width===320?568:width===568?320:width===844?391:touch?844:Math.round(width*9/16);
  const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:touch,isMobile:touch,locale:"zh-CN"});
  p.on("pageerror",e=>errors.push(e.name));
  p.on("console",m=>{if(m.type()==="error"&&/GL|THREE|shader/i.test(m.text()))errors.push(m.text().split("?")[0].slice(0,262))});
  await p.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch(),source=await response.text();
    const text=source.replace(/window\.__yongheSanctuary=\{residentFrames:\(\)=>(\w+)\.residentFrames\(/,
      "window.__yongheSanctuary={stage:$1,residentFrames:()=>$1.residentFrames(");
    assert(text!==source,"stage bridge");
    await route.fulfill({response,body:text});
  });
  const shot=async name=>p.screenshot({path:join(dir,width+"-"+name+".jpg"),quality:95});
  const wait=ms=>p.waitForTimeout(ms);
  await p.goto(target.href);
  await p.waitForFunction(()=>window.__yongheSanctuary?.stage);
  await p.locator("#arrival").waitFor({state:"detached"});


  await p.locator(".dy-lens[open]").waitFor({timeout:6600});

  const result=await p.evaluate(samples=>{
    const s=window.__yongheSanctuary.stage,day=s.cinema.visit;
    day.pause(true);
    const canvas=s.renderer,cam=s.camera,scene=s.scene;
    let sample;
    const setTarget=canvas.setRenderTarget;
    canvas.setRenderTarget=function(t,...args){
      if(t?.isWebGLRenderTarget)sample=t;
      return setTarget.call(this,t,...args);
    };
    day.goto(0);s.tick(.016,0);
    canvas.setRenderTarget=setTarget;
    if(!sample)throw Error("missing game target");
    const h=296,w=Math.ceil(h*cam.aspect);
    const rt=new sample.constructor(w,h);
    const ink=new s.playerRig.shadow.material.constructor({color:0xffffff,side:2,toneMapped:false,fog:false});
    const bytes=new Uint8Array(4*w*h),pos=cam.position.clone(),short=cam.clone();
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
    const report=[];
    for(let no=0;no<64;no++){
      day.goto(no);if(day.cut!==no)break;
      const duration=day.take.seconds,start=day.elapsed;
      for(let n=0;n<=samples;n++){
        day.seek(start+.001+(duration-.002)*n/samples);
        s.tick(.016,0);
        const old=canvas.getRenderTarget(),bg=scene.background,clear=canvas.autoClear;
        const color=canvas.getClearColor(ink.color.clone()),alpha=canvas.getClearAlpha();
        const shadow=canvas.shadowMap.autoUpdate,cast=s.npcs.filter(p=>p.rig.group.visible);
        let near=0,heads=[];
        try{
          canvas.autoClear=false;canvas.shadowMap.autoUpdate=false;
          scene.background=null;canvas.setRenderTarget(rt);canvas.setClearColor(0,1);canvas.clear();
          scene.overrideMaterial=ink;
          short.copy(cam);short.far=Math.min(.79,day.aim.distanceTo(cam.position)*.4);
          short.updateProjectionMatrix();short.updateMatrixWorld(true);
          canvas.render(scene,short);
          near=count(0).area/(w*h);
          scene.overrideMaterial=null;
          for(const {def,rig} of cast){
            if(day.id==="sweep"&&def.id!=="monk_mingchen")continue;
            const body=rig.body;
            const bottom=(1+pos.set(0,.117,.23).applyMatrix4(body.skeleton.bones[3].matrixWorld).project(cam).y)*.5*h;
            const material=body.material;
            try{
              body.material=ink;
              canvas.clear();canvas.render(body,cam);
              const alone=count(bottom);
              rig.group.visible=false;
              canvas.clear();canvas.render(scene,cam);
              canvas.clear(true,false,false);
              rig.group.visible=true;
              canvas.render(body,cam);
              const live=count(bottom);
              heads.push({who:def.id,area:alone.head,kept:live.head/Math.max(1,alone.head)});
            }finally{body.material=material;rig.group.visible=true}
          }
        }finally{
          scene.background=bg;scene.overrideMaterial=null;canvas.autoClear=clear;
          canvas.shadowMap.autoUpdate=shadow;canvas.setRenderTarget(old);
          canvas.setClearColor(color,alpha);
        }
        report.push({id:day.id,n,near,heads});
      }
    }
    rt.dispose();ink.dispose();
    return report;
  },Number(process.argv[5]||8));
  const heads=result.flatMap(d=>d.heads.map(h=>({id:d.id,n:d.n,...h})));
  const blocked=result.filter(d=>d.near>.016);
  const missed=heads.filter(f=>f.area<6||f.kept<.9);
  console.log(width,result.length,"frames",heads.length,"heads",blocked.length,"foreground",missed.length,"hidden");
  console.log(JSON.stringify({blocked:blocked.slice(0,3),missed:missed.slice(0,3)}));
  await import("node:fs").then(fs=>fs.writeFileSync(join(dir,width+".json"),JSON.stringify(result)));
  assert.equal(result.length,18*(Number(process.argv[5]||8)+1));
  assert.equal(heads.length,result.length);
  assert.equal(blocked.length,0,"foreground inside the camera clearance");
  assert.equal(missed.length,0,"a cast member is obscured");
  await p.close();
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
