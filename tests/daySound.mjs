// Exercise every live cue in the same order and mix it to a stereo master
// for the camera export. No user media devices or network resources.
import {rolldown} from "rolldown";
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
import {join} from "node:path";
import {measureAndEncode,sendWave} from "./audioKit.mjs";
const dir=process.argv[2]||".work/atelier/dayMusic";
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true});
try{
  const p=await browser.newPage({offline:true});
  await p.evaluate(measureAndEncode);
  for(const [file,name] of [["data/oneDay","Film"],["audio/dayScore","Suite"],["audio/courtRain","Rain"]]){
    const pack=await rolldown({input:"src/"+file+".ts"});
    const body=await pack.generate({format:"iife",name});
    await pack.close();
    await p.addScriptTag({content:body.output[0].code});
  }
  const result=await p.evaluate(async()=>{
    const {daySeconds:length,cuts,starts}=window.Film;
    const {dayCues:notes,cueSound}=window.Suite;
    const rate=48000,n=rate*length;
    const ctx=new OfflineAudioContext(2,n,rate),mix=ctx.createGain();
    mix.gain.setValueAtTime(0,0);
    mix.gain.linearRampToValueAtTime(.873,.24);
    mix.gain.setValueAtTime(.873,length-1.424);
    mix.gain.linearRampToValueAtTime(0,length-.031);
    mix.connect(ctx.destination);
    const channel=g=>{const bus=ctx.createGain();bus.gain.value=g;bus.connect(mix);return bus};
    const output={music:channel(.519),air:channel(.612),effects:channel(.71)};
    for(const cue of notes)cueSound(output,cue,cue.at);
    const court=new window.Rain.CourtRain(ctx,output.air);
    const cover={rain:.371,turn:.958,song:1,buddha:1,spray:.169,scent:.837};
    for(const [i,{take}] of cuts.entries()){
      if(!(take.id in cover)&&take.id!=="flute")continue;
      ctx.suspend(starts[i]).then(()=>{court.frame(cover[take.id]??-1);return ctx.resume()});
    }
    const signal=await ctx.startRendering();
    court.stop();
    const stats=window.signalStats(signal,[[0,length],[length-.028,length],...cuts.map(({take},i)=>
      [starts[i],starts[i]+take.seconds])],true);
    return {stats,n,length,count:notes.length,names:cuts.map(c=>c.take.id)};
  });
  const [whole,tail,...sections]=result.stats;
  console.log(result.n,result.length,result.count,whole.map(it=>it.toFixed(6)).join(" "),"tail",tail[0]);
  for(const [i,s] of sections.entries())console.log(result.names[i],s.map(it=>it.toFixed(5)).join(" "));
  assert(whole[0]<.8&&whole[1]>.002&&whole[2]>.002&&whole[3]>.001);
  assert(tail[0]<1e-6);
  assert(sections.every(s=>s.every(Number.isFinite)&&s[1]>.00045&&s[2]>.00045));
  await sendWave(p,result,join(dir,"day.wav"));
}finally{await browser.close()}
