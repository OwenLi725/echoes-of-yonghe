// Measure the final skinned vertices with Three's own CPU skinning, independently
// of the camera fitter. No gallery pose fixture or stage access in shipped code.
import {chromium} from "playwright";
import {strict as assert} from "node:assert";
import {writeFileSync,mkdirSync} from "node:fs";
const url=new URL(process.argv[2]??"http://127.0.0.1:5240/");
assert.equal(url.hostname,"127.0.0.1");
url.search="?e2e=1";
const folder=process.argv[3]||".work/atelier/mirror-frames";
mkdirSync(folder,{recursive:true});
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

  const metrics=await p.evaluate(hairs=>{
    const s=window.__yongheSanctuary.stage, initial=s.playerRig.getLook();
    const viewer=new s.previewRenderer.constructor(initial),camera=viewer.camera,rig=viewer.rig;
    const canvas=document.createElement("canvas");
    canvas.width=720;canvas.height=900;canvas.hidden=true;document.body.appendChild(canvas);
    viewer.plate.draw=()=>{};
    const anchor=camera.position.clone();
    const report={},v=rig.group.position.clone(),vp=camera.projectionMatrix.clone();
    const bodies=["slim","petite","tall","balanced"],poses=["still","walking","greeting","chanting"];
    let time=1,seq=0;
    for(const hairStyle of hairs){
      const stats=report[hairStyle]={cases:0,beyond:0,maxX:0,maxY:0,minSpan:2,maxSpan:0,most:0,example:"",tested:0,drift:0};
      for(const body of bodies){
        const look={...initial,body,hairStyle};viewer.setTarget(canvas,0,look,{action:"still",close:true});
        const mesh=rig.body,skin=mesh.geometry.getAttribute("skinIndex"),selected=[];
        for(let i=0;i<skin.count;i++){
          let j=skin.getX(i),name=mesh.skeleton.bones[j].name;
          if(["head","locks","pendant","tips","silk","second chain","second drop","left earring","right earring"].includes(name))selected.push(i);
        }
        if(selected.length<300)throw Error("Missing head "+mesh.skeleton.bones.map(b=>b.name).join(","));
        // Exact UI headings and offsets between camera-path knots. A
        // second pass holds each heading for a complete stride and samples
        // nonuniform times. Also cover long hair in the rear three-quarter.
        for(let k=0;k<24;k++)for(let pass=0;pass<5;pass++){
          const action=pass?poses[pass-1]:poses[(k+bodies.indexOf(body))%4];
          const yaw=(k*15+(pass?3.127*pass:0))*Math.PI/180;
          viewer.setTarget(canvas,yaw,look,{action,close:true});
          viewer.turning=yaw;
          viewer.renderIfActive(s.renderer,time+=1/30,seq++%7===0);
          if(pass){
            anchor.copy(camera.position);
            for(let j=0;j<(13*k+5*pass)%22+6;j++){
              viewer.renderIfActive(s.renderer,time+=1/31,false);
              stats.drift=Math.max(stats.drift,camera.position.distanceTo(anchor));
            }
          }
          camera.updateMatrixWorld(true);rig.group.updateMatrixWorld(true);
          vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(mesh.matrixWorld);
          let x1=100,x2=-100,y1=100,y2=-100;
          for(const i of selected){
            mesh.getVertexPosition(i,v).applyMatrix4(vp);
            x1=Math.min(x1,v.x);x2=Math.max(x2,v.x);y1=Math.min(y1,v.y);y2=Math.max(y2,v.y);
          }
          const x=Math.max(-x1,x2),y=Math.max(-y1,y2);
          stats.cases++;stats.tested+=selected.length;
          stats.minSpan=Math.min(stats.minSpan,x2-x1);stats.maxSpan=Math.max(stats.maxSpan,x2-x1);
          if(Math.max(x,y)>stats.most){stats.most=Math.max(x,y);stats.example=[body,yaw*180/Math.PI,action,x1,x2,y1,y2].join(" ")}
          stats.maxX=Math.max(stats.maxX,x);stats.maxY=Math.max(stats.maxY,y);
          if(x>1||y>1)stats.beyond++;
        }
      }
    }
    viewer.dispose();canvas.remove();
    return report;
  },["bun","ponytail","longFlow","twinBuns","shortModern","zenCrown","braids","wave","lowCoil","workScarf","bob","halfKnot"]);
  writeFileSync(folder+"/framing.json",JSON.stringify(metrics,null,2));
  let count=0,excess=0,vertices=0;
  for(const [key,m] of Object.entries(metrics)){
    count+=m.cases;excess+=m.beyond;vertices+=m.tested;
    console.log(key,m.beyond,...[m.maxX,m.maxY,m.minSpan,m.maxSpan].map(x=>x.toFixed(3)),m.example.split(" ").slice(0,3).join(" "));
  }
  console.log({count,excess,vertices});
  assert.equal(errors.length,0);assert.equal(excess,0);
  for(const m of Object.values(metrics)){
    assert.equal(m.drift,0,"lens drift at fixed azimuth");
    assert(m.maxX<.956&&m.maxY<.956&&m.minSpan>.90,"framing "+m.example);
  }
}finally{await browser.close()}
