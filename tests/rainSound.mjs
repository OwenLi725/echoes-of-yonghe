import {measureAndEncode,sendWave} from "./audioKit.mjs";
// Render the original music and rain into stereo PCM without opening
// any system audio devices. Check levels, tails, image and shelter.
import {rolldown} from "rolldown";
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
import {join} from "node:path";
const dir=process.argv[2]||".work/atelier/sound";
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true});
try{
  const p=await browser.newPage({offline:true});
  await p.evaluate(measureAndEncode);
  for(const [file,name] of [["courtRain","Rain"],["cloudChimes","Cloud"]]){
    const pack=await rolldown({input:"src/audio/"+file+".ts"});
    const body=await pack.generate({format:"iife",name});
    await pack.close();
    await p.addScriptTag({content:body.output[0].code});
  }
  for(const kind of ["roof","paper","music"]){
    const result=await p.evaluate(async kind=>{
      const rate=48000;
      const first=performance.now();
      const long=kind==="music"?window.Cloud.lightLength+.43:9.5;
      const ctx=new OfflineAudioContext(2,Math.round(rate*long),rate);
      let roof;
      if(kind==="music")window.Cloud.silkRefrain(ctx,ctx.destination);
      else{
        roof=new window.Rain.CourtRain(ctx,ctx.destination);
        roof.frame(0);
        ctx.suspend(3.151).then(()=>{if(kind==="paper")roof.frame(0,1);else roof.frame(1);return ctx.resume()});
        ctx.suspend(6.813).then(()=>{roof.frame(-1);return ctx.resume()});
      }
      const ready=performance.now()-first;
      const audio=await ctx.startRendering(),n=audio.length;
      roof?.stop();
      const stats=window.signalStats(audio,kind==="music"?
        [[0,long],[12.221,13.693],[long-.391,long]]:[[1,3.11],[4.51,6.813],[9.33,9.5]],kind==="music");
      return {stats,n,ready};
    },kind);
    const [main,second,tail]=result.stats;
    console.log(kind,result.n,Math.round(result.ready)+"ms",JSON.stringify(result.stats.map(a=>a.map(v=>+v.toFixed(7)))));
    assert(main[0]<.64&&main[1]>.003&&main[2]>.003&&main[3]>.0008);
    assert(second[0]<main[0]*2&&second[1]>0&&second[2]>0);
    assert(tail[0]<1e-6,"tail at rest");
    if(kind==="roof"){
      assert(second[4]<.56*main[4]);
      assert(second[1]<main[1]*.84&&second[2]<main[2]*.84);
    }else if(kind==="paper"){
      assert(second[4]<.7*main[4]);
      assert(second[3]>.0005);
      assert(second[1]>.48*main[1]&&second[1]<main[1]*1.56);
    }else{
      assert(second[0]<.015&&second[1]<.001);
      await sendWave(p,result,join(dir,"scroll.wav"));
    }
  }
}finally{await browser.close()}
