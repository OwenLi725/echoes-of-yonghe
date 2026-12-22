// Observe the compiled, loopback-only build. Expose a reference through
// the existing test bridge for this page only. The release is unchanged.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
import {join} from "node:path";

export async function visit(name,screens,run,withTraffic=false){
  const target=new URL(process.argv[2]||"http://127.0.0.1:8820/");
  assert.equal(target.hostname,"127.0.0.1");
  target.search="?e2e=1";
  const dir=process.argv[3]||".work/atelier/"+name;
  const sizes=(process.argv[4]||screens).split(",").map(Number);
  mkdirSync(dir,{recursive:true});
  const browser=await chromium.launch({channel:"chrome",headless:true,
    args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
  const errors=[];
  try{
   for(const width of sizes){
    const touch=width<900;
    const height=width===320?568:width===844?390:width===568?320:width===360?800:width===430?932:touch?844:734;
    const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:touch,isMobile:touch,locale:"zh-CN"});
    if(process.argv.includes("--compact"))await p.addInitScript(()=>{
      const api=WebGL2RenderingContext.prototype,prior=api.getExtension;
      api.getExtension=function(id){
        return id.toLowerCase()==="webgl_multi_draw"?null:prior.call(this,id);
      };
    });
    p.on("pageerror",e=>errors.push(e.name));
    p.on("console",m=>{if(m.type()==="error"&&/GL|THREE|shader/i.test(m.text()))errors.push(m.text().split("?")[0].slice(0,262))});
    await p.route("**/assets/index-*.js",async route=>{
      const response=await route.fetch(),source=await response.text();
      // A street take advances the actual travellers on the same clock
      // as the view. Keep the extra reference inside this test tab.
      const clock=withTraffic?source.match(/\.prepareViews\(([\w$]+)\.residentLooks\(\)\)/)?.[1]:"";
      if(withTraffic)assert(clock,"No crowd clock in this build");
      const extra=clock?"sim:"+clock+",":"";
      const text=source.replace(/window\.__yongheSanctuary=\{residentFrames:\(\)=>(\w+)\.residentFrames\(/,
        "window.__yongheSanctuary={"+extra+"stage:$1,residentFrames:()=>$1.residentFrames(");
      assert.notEqual(text,source);
      await route.fulfill({response,body:text});
    });
    const shot=async name=>p.screenshot({path:join(dir,width+"-"+name+".jpg"),quality:95});
    const wait=ms=>p.waitForTimeout(ms);
    await p.goto(target.href);
    await p.waitForFunction(()=>window.__yongheSanctuary?.stage);
    await p.locator("#arrival").waitFor({state:"detached"});
    await run({p,width,touch,dir,wait,shot});
    await p.close();
   }
   assert.deepEqual(errors,[]);
  }finally{await browser.close()}
}
