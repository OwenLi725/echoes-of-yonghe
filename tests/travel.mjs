// Production renderer, including the real post-processing targets. Inject
// four slow intervals into the adaptive controller only. This deliberately
// exercises the fallback on a fast GPU and is not a performance benchmark.
import {chromium} from "playwright";
import {strict as assert} from "node:assert";
import {mkdirSync,writeFileSync} from "node:fs";
const base=new URL(process.argv[2]||"http://127.0.0.1:5222/");
assert.equal(base.hostname,"127.0.0.1");
const out=process.argv[3]||".work/atelier/travel";
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
try{
  const p=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:2,locale:"zh-CN"});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.name));
  p.on("console",m=>{if(m.type()==="error"&&!/ws:|WebSocket/.test(m.text()))errors.push("console")});
  await p.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch(),raw=await response.text();
    const body=raw.replace(/await (\w+)\.prepareViews\((\w+)\.residentLooks\(\)\)/,"$&,window.checkMotion($1)");
    assert.notEqual(body,raw);
    await route.fulfill({response,body});
  });
  await p.addInitScript(()=>{
    window.checkMotion=s=>{
      const renderer=s.renderer,live=renderer.domElement,post=s.postProcessing;
      const changes=[],frames=[],targets=[];
      const watcher=new MutationObserver(m=>changes.push(m.length));
      watcher.observe(live,{attributes:true,attributeFilter:["width","height"]});
      const bind=renderer.setRenderTarget;
      renderer.setRenderTarget=function(target,...args){
        if(target&&target.depthTexture&&target.width>400&&target.height>300){
          targets.push([target.width,target.height,target.texture.id]);
        }
        return bind.call(this,target,...args);
      };
      const render=post.render;
      post.render=function(...args){
        targets.length=0;
        render.apply(this,args);
        frames.push([s.activeTier,!!args[3],s.playerSpeed,targets[0]?.slice(),live.width,live.height]);
      };
      window.loadWalk=()=>{
        for(let i=0;i<4;i++)s.load.frame(.093,false,s.activeTier);
      };
      window.moving=()=>s.load.travelling&&s.playerSpeed>.45;
      window.rest=()=>!s.load.travelling&&s.playerSpeed<.01;
      window.results=()=>({changes,frames});
      window.compare=()=>{
        const sample=document.createElement("canvas");
        sample.width=1024;sample.height=640;
        const c=sample.getContext("2d",{willReadFrequently:true});
        const frame=travel=>{
          render.call(post,0,0,0,travel);
          c.drawImage(live,0,0,1024,640);
          const bytes=c.getImageData(0,0,1024,640).data;
          return {data:sample.toDataURL("image/png").split(",")[1],bytes};
        };
        const a=frame(false),b=frame(true),r=frame(false);
        let dist=0,again=0,bright=0;
        for(let i=0;i<a.bytes.length;i+=4){
          dist+=Math.abs(a.bytes[i+1]-b.bytes[i+1]);
          bright+=b.bytes[i+1];
          again+=Math.abs(a.bytes[i+1]-r.bytes[i+1]);
        }
        return {main:a.data,walk:b.data,light:bright/655360,delta:dist/655360,restored:again/655360};
      };
    };
  });
  await p.goto(base.href);
  await p.locator("#arrival").waitFor({state:"detached"});
  for(let k=0;k<4;k++){
    await p.evaluate(()=>window.loadWalk());
    await p.keyboard.down("w");
    await p.waitForFunction(()=>window.moving(),null,{timeout:5100});
    await p.waitForTimeout(1330);
    if(k===1)await p.screenshot({path:out+"/motion.jpg",quality:94,scale:"css"});
    await p.keyboard.up("w");
    await p.waitForFunction(()=>window.rest(),null,{timeout:5100});
    if(k===0||k===3){
      const {main,walk,light,delta,restored}=await p.evaluate(()=>window.compare());
      writeFileSync(out+"/"+k+"-still.png",Buffer.from(main,"base64"));
      writeFileSync(out+"/"+k+"-walk.png",Buffer.from(walk,"base64"));
      console.log("Same pose",k,"green mean / difference / restored",light.toFixed(2),delta.toFixed(3),restored.toFixed(4));
      assert(light>25&&light<230&&delta>.01&&delta<19&&restored<.006);
    }
  }
  const {changes,frames}=await p.evaluate(()=>window.results());
  const small=frames.filter(f=>f[1]&&f[3]);
  assert(small.length>20);
  const targets=new Set(small.map(f=>f[3][2]));
  console.log("Frames",frames.length,"moving",small.length,"targets",targets.size,small[0][3].slice(0,2),"visible changes",changes.length);
  assert.equal(targets.size,1);
  assert.deepEqual(changes,[]);
  assert(frames.at(-1)[3][0]>small[0][3][0]);
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
