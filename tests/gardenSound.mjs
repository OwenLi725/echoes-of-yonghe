// Run against the served game. Listen after the real gain stages and
// inspect the moving listener. No audio, names or wish data are exported.
import {chromium} from "playwright";
import assert from "node:assert/strict";
const url=new URL(process.argv[2]||"http://127.0.0.1:8820/");
assert.equal(url.hostname,"127.0.0.1");
url.search="?e2e=1";
const widths=(process.argv[4]||"1260,391,568").split(",").map(Number);
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"]:[]});
try{
  for(const width of widths){
    const touch=width<900;
    const height=width===568?320:touch?844:762;
    const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,locale:"zh-CN"});
    const errors=[];
    p.on("pageerror",e=>errors.push(e.name));
    p.on("console",m=>{if(m.type()==="error")errors.push("console")});
    await p.route("**/assets/index-*.js",async route=>{
      const response=await route.fetch(),source=await response.text();
      const stage=source.replace(/window\.__yongheSanctuary=\{residentFrames:\(\)=>(\w+)\.residentFrames\(/,
        "window.__yongheSanctuary={stage:$1,residentFrames:()=>$1.residentFrames(");
      const body=stage.replace(/hearGarden\(\w+,\w+\)\{/,"$&window.__sound=this;");
      assert(stage!==source&&stage!==body,"stage and mixer probes");
      await route.fulfill({response,body});
    });
    await p.addInitScript(limited=>{
      window.played=0;
      for(const klass of [AudioBufferSourceNode,OscillatorNode]){
        const play=klass.prototype.start;
        klass.prototype.start=function(...args){
          window.played++;
          return play.apply(this,args);
        };
      }
      if(limited)BaseAudioContext.prototype.createConvolver=()=>{
        throw new DOMException("Unsupported impulse response","NotSupportedError");
      };
    },width===568);
    await p.goto(url.href,{waitUntil:"networkidle"});
    await p.waitForFunction(()=>window.__yongheSanctuary?.stage&&window.__sound);
    await p.locator("#arrival").waitFor({state:"detached"});
    const prior=await p.evaluate(()=>[window.played,window.__sound.getState().unlocked]);
    assert.deepEqual(prior,[0,false],"no playback before the gesture");
    const gesture=()=>touch?p.touchscreen.tap(Math.round(width*.51),Math.round(height*.32)):p.keyboard.press("Shift");
    await gesture();
    await p.waitForFunction(()=>window.__sound.ready,null,{timeout:4711});
    const result=await p.evaluate(async()=>{
      const game=window.__yongheSanctuary,s=game.stage,a=window.__sound,c=a.ctx;
      const before=a.getState().settings;
      const baseline={...before,muted:false,master:.878,ambience:.84,chanting:0,music:.772,sfx:0};
      a.applySettings(baseline);
      const air=a.air;
      const sources=[...air.sources];
      const meter=node=>{
        const m=c.createAnalyser();
        m.fftSize=4096;node.connect(m);
        const data=new Float32Array(m.fftSize);
        return ()=>{
          m.getFloatTimeDomainData(data);
          let total=0;
          for(const d of data)total+=d*d;
          return Math.sqrt(total/data.length);
        };
      };
      const here=meter(air.here),post=meter(a.masterGain),flow=meter(air.flow),song=meter(a.musicGain);
      const readings=[];
      const pause=seconds=>new Promise((resolve,reject)=>{
        const now=c.currentTime,end=now+seconds,start=performance.now();
        const frame=()=>{
          if(c.currentTime>=end)resolve();
          else if(performance.now()-start>seconds*1000+5440)reject(Error("audio clock"));
          else requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
      });
      const read=async(label,seconds)=>{
        await pause(seconds);
        const v=s.listeningPoint;
        const row={label,season:v.season,day:v.day,z:v.z,room:v.roof,axis:v.rightZ,
          wind:air.wind.gain.value,pan:air.side.pan.value,water:air.flow.gain.value,
          birds:air.call,ripples:air.lap,crickets:air.buzz,bed:air.here.gain.value,
          here:here(),post:post(),flow:flow(),song:song(),voices:a.strings.notes.size};
        readings.push(row);return row;
      };
      const pose=(z,yaw=0,season="spring",day="dawn",sky="sunny")=>{
        game.setAtmosphere(day,sky);
        s.changeSeason(season);
        game.teleportTo(.21,z);game.setOrbit(yaw,.19,7.23);
      };
      pose(47);
      await read("gate",1.333);
      pose(21.3,Math.PI/2);
      await read("river",1.735);
      let loudest=0;
      for(let j=0;j<20;j++){
        loudest=Math.max(loudest,song());
        if(loudest>.000023&&a.strings.notes.size)break;
        await pause(.143);
      }
      a.guidedVisit(true);
      await read("tour",.768);
      a.guidedVisit(false);
      game.setOrbit(-Math.PI/2,.19,7.23);
      await read("turn",1.561);
      pose(21.3,0,"winter","night","snow");
      await read("snow",2.01);
      pose(-34.81,0,"spring");
      await read("inside",1.69);
      pose(46,0,"summer","dusk");
      await read("evening",1.342);
      a.applySettings({...baseline,music:0,ambience:0});
      await read("zero",.86);
      a.applySettings({...baseline,music:0});
      await read("air",.797);
      a.listenToScore(true);
      await read("score",.78);
      const duck=a.ambienceGain.gain.value;
      a.listenToScore(false);
      a.applySettings({...baseline,muted:true});
      await read("muted",.978);
      a.applySettings(baseline);
      for(let i=0;i<5;i++){a.guidedVisit(true);a.guidedVisit(false)}
      await read("back",.807);
      game.setAtmosphere("noon","rain");
      game.teleportTo(6.51,-25.563);
      game.setOrbit(0,.27,5.63);
      await read("spill",1.717);
      game.setOrbit(Math.PI,.27,5.63);
      await read("reverse",1.4);
      game.setAtmosphere("noon","sunny");
      await read("dry",2.056);
      const same=a.air===air&&air.sources.length===3&&sources.every((s,i)=>s===air.sources[i]);
      a.applySettings(before);
      const total=window.played;
      await c.suspend();
      return {readings,same,loudest,duck,total};
    });
    assert.equal(await p.evaluate(()=>window.__sound.ctx.state),"suspended");
    await gesture();
    await p.waitForFunction(()=>window.__sound.ready,null,{timeout:2741});
    const end=await p.evaluate(async()=>{
      const a=window.__sound,air=a.air,c=a.ctx;
      const before=[c.state,air.sources.length];
      a.dispose();
      await new Promise(resolve=>setTimeout(resolve,234));
      return [...before,c.state,air.sources.length];
    });
    await p.close();
    for(const row of result.readings){
      console.log(width,...Object.values(row).map(v=>typeof v==="number"?+v.toFixed(7):v));
    }
    const [gate,river,tour,turn,snow,inside,evening,zero,air,score,muted,back,spill,reverse,dry]=result.readings;
    assert.equal(gate.water,0);
    assert(gate.birds>0&&gate.here>.00005);
    assert(river.water>.064&&river.flow>.001&&river.pan*turn.pan<-.24);
    assert(river.ripples>0&&turn.flow>.001&&turn.pan*turn.axis<-.47);
    assert(tour.here<.000003&&tour.song<.000008&&tour.voices===0);
    assert(snow.season==="winter"&&snow.water<.001&&snow.birds===turn.birds&&snow.ripples===turn.ripples);
    assert(inside.room>.965&&inside.wind<gate.wind*.191);
    assert(evening.crickets>0&&evening.here>.000051);
    assert(zero.post<.00001&&zero.here<.00001&&zero.voices===0);
    assert(air.here>.000051&&air.post>.000032&&air.song<.00001);
    assert(score.song<.00001&&result.duck<.075);
    assert(muted.post<.00001&&back.post>.00005);
    assert(spill.pan>.218&&reverse.pan<-.218,"the sound stays at the mouths");
    assert(spill.flow>.00046&&reverse.flow>.00046&&spill.water>.021);
    assert(dry.water<.001&&dry.flow<.00015);
    assert(result.same&&result.loudest>.000023&&result.total>8);
    assert.deepEqual(end,["running",3,"closed",0]);
    assert.deepEqual(errors,[]);
    console.log("PASS",width,"gesture, motion, weather, room, mix, resume, close",result.loudest.toFixed(6));
  }
}finally{await browser.close()}
