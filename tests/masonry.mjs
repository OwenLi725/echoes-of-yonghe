// The horizontal near plane must not leave a hole underneath the stone.
// Draw and inspect each pose before presentation clears the GL buffer.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
import {join} from "node:path";
const target=new URL(process.argv[2]||"http://127.0.0.1:5244/");
assert.equal(target.hostname,"127.0.0.1");
target.search="?e2e=1";
const dir=process.argv[3]||".work/atelier/masonry";
const sizes=(process.argv[4]||"1152,391,844,2268").split(",").map(Number);
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[];
try{
 for(const width of sizes){
  const touch=width<900;
  const height=width===391?844:width===844?391:735;
  const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:touch,isMobile:touch,locale:"zh-CN"});
  p.on("pageerror",e=>errors.push(e.name));
  p.on("console",m=>{if(m.type()==="error"&&/GL|THREE|shader/i.test(m.text()))errors.push(m.text().split("?")[0].slice(0,262))});
  await p.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch(),source=await response.text();
    const text=source.replace(/window\.__yongheSanctuary=\{residentFrames:\(\)=>(\w+)\.residentFrames\(/,
      "window.__yongheSanctuary={stage:$1,residentFrames:()=>$1.residentFrames(");
    assert.notEqual(text,source);
    await route.fulfill({response,body:text});
  });
  const shot=async name=>p.screenshot({path:join(dir,width+"-"+name+".jpg"),quality:95});
  await p.goto(target.href);
  await p.waitForFunction(()=>window.__yongheSanctuary);
  await p.locator("#arrival").waitFor({state:"detached"});
  await p.evaluate(()=>window.__yongheSanctuary.setAtmosphere("noon","rain"));
  await p.waitForTimeout(620);
  const readings=[];
  for(const [x,z,center,tilt] of [[-19.36,9.016,180,.231],[20.133,9.016,180,.231],
    [-23.216,8.621,121,.154],[-22.013,9.045,137,.284]]){
    await p.evaluate(([x,z])=>window.__yongheSanctuary.teleportTo(x,z),[x,z]);
    await p.waitForTimeout(380);
    readings.push(...await p.evaluate(([center,tilt])=>{
      const g=window.__yongheSanctuary,s=g.stage;
      const canvas=s.renderer.domElement;
      const c=new OffscreenCanvas(208,120).getContext("2d",{willReadFrequently:true});
      const samples=[];
      for(let a=center-55;a<=center+55;a+=5){
        g.setOrbit(a/180*Math.PI,tilt,6.005);
        s.postProcessing.render(0);
        c.drawImage(canvas,0,0,208,120);
        const frame=c.getImageData(0,0,208,120).data;
        let peak=0;
        // No pale untextured triangle may touch either lower corner.
        for(const columns of [0,194]){
          let white=0;
          for(let row=108;row<120;row++)for(let i=columns;i<columns+14;i++){
            const k=4*(row*208+i),r=frame[k],b=frame[k+2],green=frame[k+1];
            if(Math.min(r,b,green)>177&&Math.max(r,b,green)-Math.min(r,b,green)<13)white++;
          }
          peak=Math.max(peak,white);
        }
        samples.push([s.playerX,s.playerZ,a,peak,frame[3],frame[4*(208*60+104)+3]]);
      }
      return samples;
    },[center,tilt]));
    await p.evaluate(deg=>window.__yongheSanctuary.setOrbit(deg/180*Math.PI,.231,6.005),center-25);
    await p.waitForTimeout(357);
    await shot(String(x));
  }
  const worst=readings.reduce((a,b)=>a[3]>=b[3]?a:b);
  console.log(width,readings.length,"poses. Worst pale edge",worst.slice(0,4));
  assert(readings.every(r=>r[4]>0&&r[5]>0),"live game pixels");
  assert(worst[3]<45,"stone or visible sky through paving");
  await p.close();
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
