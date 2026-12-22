// Render the real note generators into two channels. The public controls
// supply the same delays as the 3D pendulum and drum head.
import {rolldown} from "rolldown";
import {chromium} from "playwright";
import assert from "node:assert/strict";
async function script(input,name){
  const bundle=await rolldown({input});
  const {output}=await bundle.generate({format:"iife",name});
  await bundle.close();
  return {content:output[0].code};
}
const browser=await chromium.launch({channel:"chrome",headless:true});
try {
  const page=await browser.newPage();
  await page.addScriptTag(await script("src/audio/towerNotes.ts","Tones"));
  await page.addScriptTag(await script("src/audio/ChantingSynth.ts","Pair"));
  await page.addScriptTag(await script("src/audio/pearLute.ts","Lute"));
  await page.addScriptTag(await script("src/audio/bamboo.ts","Bamboo"));
  await page.addScriptTag(await script("src/audio/strandNotes.ts","Gems"));
  await page.addScriptTag(await script("src/audio/teaSounds.ts","Tea"));
  await page.addScriptTag(await script("src/audio/wingBeats.ts","Doves"));
  const pass=await page.evaluate(async()=>{
    const rate=48000;
    const context=new OfflineAudioContext(2,rate,rate);
    window.Doves.flightSound(context,context.destination,-.79,.92,.86);
    const samples=await context.startRendering();
    const energy=(channel,start,finish)=>Math.sqrt(samples.getChannelData(channel)
      .slice(start*rate,finish*rate).reduce((p,x)=>p+x*x,0)/(rate*(finish-start)));
    return [energy(0,0,.23),energy(1,0,.23),energy(0,.68,.92),energy(1,.68,.92),
      energy(0,.955,1)+energy(1,.955,1)];
  });
  console.log("wings first/last/stopped",pass.map(v=>v.toFixed(6)));
  const [left,right,endL,endR,silence]=pass;
  assert(left>.002&&left<.073&&left>1.77*right&&endR>1.77*endL&&endR<left&&silence===0);
  const notes=await page.evaluate(async()=>{
    const rate=44100;
    const result={};
    for(const name of ["soft","bell","centre","rim","phrase","fish","bowl","repeats","seven","four","sixteenths","flute","teaching","rattle","softRattle","casting",
      "sandalwood","incenseAsh","jade","obsidianGold","complete","fastStrand","pot","pour","sip","serve","saucer"]){
      const bell=["soft","bell"].includes(name);
      const ctx=new OfflineAudioContext(2,rate*(bell?10:4),rate);
      if(bell)window.Tones.morningBell(ctx,ctx.destination,name==="soft"?.34:1,.219);
      else if(name==="rattle"||name==="softRattle")window.Bamboo.bambooRattle(ctx,ctx.destination,name==="rattle"?1:.379,-.58,.044,3);
      else if(name==="casting"){
        for(let i=0;i<7;i++)window.Bamboo.bambooRattle(ctx,ctx.destination,.928,.68*(i%2?1:-1),.044+i*.165,i);
      }
      else if(["sandalwood","incenseAsh","jade","obsidianGold"].includes(name)){
        window.Gems.beadContact(ctx,ctx.destination,name,18,false,.044,2);
      }else if(name==="complete")window.Gems.beadContact(ctx,ctx.destination,"jade",0,true,.044,1);
      else if(name==="pot")window.Tea.teaSound(ctx,ctx.destination,"warm",0,.044);
      else if(name==="pour"){
        for(let i=0;i<24;i++)window.Tea.teaSound(ctx,ctx.destination,"water",i/23,.044+.097*i);
      }
      else if(name==="sip")window.Tea.teaSound(ctx,ctx.destination,"sip",1,.044);
      else if(name==="serve")window.Tea.teaSound(ctx,ctx.destination,"place",2,.044);
      else if(name==="saucer")window.Tea.teaSound(ctx,ctx.destination,"rest",1,.044);
      else if(name==="fastStrand"){
        for(let i=0;i<108;i++)window.Gems.beadContact(ctx,ctx.destination,"incenseAsh",(i+1)%108,(i+1)%27===0,.044+i*.019,i);
      }
      else if(name==="flute")window.Bamboo.bambooTone(ctx,ctx.destination,0,.711,1,-.347,.044);
      else if(name==="teaching"){
        for(const [i,n] of [3,0,1].entries()){
          window.Bamboo.bambooTone(ctx,ctx.destination,n,i===2?.8:.481,.917,.49,.044+i*.502);
        }
      }
      else if(name==="four")for(let i=0;i<4;i++)window.Lute.luteVoice(ctx,ctx.destination,i,1);
      else if(name==="sixteenths")for(let j=0;j<32;j++)window.Lute.luteVoice(ctx,ctx.destination,j%4,j%5===0?.44:.94,.048*j);
      else if(name==="fish")window.Pair.playWoodenFishKnock(ctx,ctx.destination,.34,true);
      else if(name==="bowl")window.Pair.playSingingBowlChime(ctx,ctx.destination,.22);
      else if(name==="repeats"){
        for(let i=0;i<20;i++){
          window.Pair.playWoodenFishKnock(ctx,ctx.destination,.34,true,.08*i);
          window.Pair.playSingingBowlChime(ctx,ctx.destination,.22,.08*i);
        }
      }
      else if(name==="seven"){
        for(let i=0;i<7;i++)window.Tones.wheelNote(ctx,ctx.destination,i,i===6,11);
      }
      else if(name==="phrase"){
        for(let i=0;i<15;i++)window.Tones.eveningDrum(ctx,ctx.destination,i%3===1,i%3===1?.716:0,.044+i*.148);
      }else window.Tones.eveningDrum(ctx,ctx.destination,name==="rim",name==="rim"?.728:0,.044);
      const buffer=await ctx.startRendering(),left=buffer.getChannelData(0),right=buffer.getChannelData(1);
      const begin=left.findIndex(x=>Math.abs(x)>.0001);
      let sum=0,delta=0,max=0,tail=0,bright=0,full=0;
      for(let i=0;i<left.length;i++){
        const s=left[i]*.5+right[i]*.5;
        if(!Number.isFinite(s))throw Error("non-finite "+i);
        const power=s*s;
        delta+=Math.abs(right[i]-left[i]);
        sum+=power;
        max=Math.max(max,Math.abs(left[i]),Math.abs(right[i]));
        if(i>begin+rate*(bell?2:.18))tail+=power;
        if(i>begin&&i-begin<rate*.093){
          bright+=(s-.5*left[i-1]-.5*right[i-1])**2;
          full+=power;
        }
      }
      const round=x=>+x.toFixed(6);
      result[name]={onset:Math.round(begin*1000/rate),max:round(max),energy:round(sum/rate),tail:round(tail/sum),tone:round(bright/full),width:round(delta/rate)};
    }
    return result;
  });
  console.log("onset (ms), peak, squared energy, late weight, brightness, stereo difference");
  for(const [name,n] of Object.entries(notes)){
    console.log(name,...Object.values(n));
    const quiet=name==="sip"||name==="pour";
    assert(n.max<1&&n.max>(quiet?.011:.045)&&n.width>(name==="sip"?.00048:name==="saucer"?.00061:.001),name+" dynamic range");
    const bell=["soft","bell"].includes(name);
    assert(Math.abs(n.onset-(bell?219:["fish","bowl","repeats","seven","four","sixteenths"].includes(name)?0:44))<
      (quiet?11:3),name+" onset");
  }
  assert(notes.pour.tail>.8&&notes.pour.energy>notes.sip.energy*2);
  assert(notes.saucer.tail>notes.serve.tail);
  assert(notes.complete.tail>.16);
  assert(notes.sandalwood.tail<.001);
  assert(notes.incenseAsh.tone>notes.sandalwood.tone*1.75);
  assert(notes.fastStrand.energy>notes.complete.energy*4);
  assert(notes.rattle.energy>notes.softRattle.energy*4);
  assert(notes.rattle.tail<.0001);
  assert(notes.casting.energy>notes.rattle.energy*3.6);
  assert(notes.teaching.energy>notes.flute.energy*1.62);
  assert(notes.flute.tail>.56);
  assert(notes.bell.energy>3*notes.soft.energy);
  assert(notes.bell.tail>.003);
  assert(notes.centre.tail>notes.rim.tail);
  assert(notes.fish.tail<.011,"short wood");
  assert(notes.bowl.tail>.187,"sustained harmonic beating");
  assert(notes.bowl.tone<notes.fish.tone,"lower bowl");
  assert(notes.rim.tone>notes.centre.tone*2);
}finally {await browser.close()}
