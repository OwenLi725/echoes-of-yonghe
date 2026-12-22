import {measureAndEncode,sendWave} from "./audioKit.mjs";
import {rolldown} from "rolldown";
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
import {join} from "node:path";

// Render without an audio device. Test motion from heel to toe, stereo
// placement and the gap between steps. Keep level checks on raw PCM.
const dir=process.argv[2]||".work/atelier/foley";
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true});
try{
  const p=await browser.newPage({offline:true});
  await p.evaluate(measureAndEncode);
  const pack=await rolldown({input:"src/audio/footsteps.ts"});
  const body=await pack.generate({format:"iife",name:"Tap"});
  await pack.close();
  await p.addScriptTag({content:body.output[0].code});
  for(const rate of [44100,48000]){
    const summary=await p.evaluate(async rate=>{
      const floors=["stone","grass","wet","snow","wood","hall"];
      const step=.414,duration=step*6*floors.length+.197;
      const ctx=new OfflineAudioContext(2,Math.round(duration*rate),rate);
      const shoes=new window.Tap.CourtyardSteps();
      let slow=0;
      const series=[];
      for(const [j,floor]of floors.entries()){
        const indoor=floor==="hall";
        for(let i=0;i<6;i++){
          const side=i%2===0?1:-1;
          const time=(j*6+i)*step+.088;
          const start=performance.now();
          shoes.play(ctx,ctx.destination,indoor?"wood":floor,indoor,
            {side,pan:-side*.276,speed:2.144+.636*i,brush:floor==="grass"?.987:0},time);
          slow=Math.max(slow,performance.now()-start);
          for(const [a,b] of [[-.016,-.001],[0,.024],[.024,.137],[0,.317],[.302,.394]])series.push([time+a,time+b]);
        }
      }
      const audio=await ctx.startRendering();
      const [all,...parts]=window.signalStats(audio,[[0,duration],...series],rate===48000);
      return {all,parts,n:audio.length,floors,slow};
    },rate);
    const {all,parts,floors}=summary;
    console.log("Hz",rate,"peak",all[0].toFixed(5),"slowest call",summary.slow.toFixed(2));
    assert(all[0]<.106&&all[0]>.026);
    const colour=new Map();
    for(const [j,floor]of floors.entries()){
      const data=[];
      for(let i=0;i<6;i++){
        const at=(j*6+i)*5;
        const [before,heel,toe,sole,tail]=parts.slice(at,at+5);
        assert(heel.every(Number.isFinite)&&toe.every(Number.isFinite)&&sole.every(Number.isFinite));
        const l=sole[1],r=sole[2],rms=Math.hypot(l,r);
        assert(i%2===0?l>r*1.35:r>l*1.35);
        assert(heel[0]>.013&&toe[0]>.003);
        assert(rms>.00124&&rms<.01);
        assert(before[0]<.0004&&tail[0]<.00089);
        data.push([sole[4]/l,rms,tail[0],sole[0]]);
      }
      const avg=k=>data.reduce((s,d)=>s+d[k],0)/data.length;
      const high=avg(0);
      colour.set(floor,high);
      console.log(floor,"colour",high.toFixed(4),"level",avg(1).toFixed(6),"end",avg(2).toFixed(7));
      assert(new Set(data.map(d=>d[3].toFixed(5))).size>=5);
    }
    assert(colour.get("wet")>colour.get("stone")*1.25);
    assert(colour.get("grass")>colour.get("stone"));
    assert(colour.get("snow")>colour.get("wood")*1.4);
    if(rate===48000)await sendWave(p,summary,join(dir,"shoe.wav"));
  }
}finally{await browser.close()}
