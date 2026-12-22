import type {RainWindow} from "../scene/atelier/ouLens";
import type {SanctuaryAudioEngine} from "../audio/SanctuaryAudio";
import {aNote,rainWave} from "../audio/china";
import {courtyard} from "../audio/echoScore";
import {clamp,glazes,marks,song,tones,RainSong,airs,type Stroke} from "../rituals/waterMusic";
import "./porcelainRain.css";

type Hooks={
  audio:SanctuaryAudioEngine;
  unlockAudio:()=>void;
  toggleMute:()=>void;
  leave:()=>void;
  photo:(label:string)=>void;
};
type Phrase={list:readonly Stroke[];first:number;bus?:GainNode;room?:GainNode;queued:number;next:number;custom:boolean};
const icon=(d:string)=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
 stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const left=icon('<path d="M15 5l-7 7 7 7"/>'),right=icon('<path d="M9 5l7 7-7 7"/>');
const camera=icon('<path d="M3 6h5l2-3h4l2 3h5v14H3z"/><circle cx="12" cy="13" r="4"/>');
const exit=icon('<path d="M6 6l12 12M6 18L18 6"/>');
const sound=icon('<path d="M4 10v4h4l5 4V6l-5 4zM16 8a6 6 0 010 8M19 5a10 10 0 010 14"/>');
const mute=icon('<path d="M4 10v4h4l5 4V6l-5 4zM17 10l5 5m0-5l-5 5"/>');
const words=(e:Element,text:string)=>{if(e.textContent!==text)e.textContent=text};
const position=(el:HTMLElement,p:{x:number;y:number})=>{
  const x=(50+50*p.x).toFixed(3)+"%",y=(50-50*p.y).toFixed(3)+"%";
  if(el.style.left!==x)el.style.left=x;
  if(el.style.top!==y)el.style.top=y;
};

export function porcelainRain(view:RainWindow,cb:Hooks){
  const prior=document.activeElement as HTMLElement|null;
  const audio=cb.audio,s=view.score,part=new RainSong(s,()=>performance.now()*.001);
  audio.soloInstrument(true);
  const el=document.createElement("dialog");
  el.className="ou-window";
  el.setAttribute("aria-label","接雨成曲");
  el.lang="zh-CN";
  el.innerHTML=`
    <header>
      <section class="ou-plate ou-heading">
        <button data-prev title="上一院（←）" aria-label="上一院">${left}</button>
        <div><strong>接雨成曲</strong><small></small></div>
        <button data-next title="下一院（→）" aria-label="下一院">${right}</button>
      </section>
      <nav class="ou-plate" aria-label="声音、留影和离开">
        <button data-sound></button>
        <button data-photo title="留影（P）" aria-label="留影">${camera}</button>
        <button data-leave title="回原处（Esc）" aria-label="回原处">${exit}</button>
      </nav>
    </header>
    <div class="ou-play" aria-label="五音" role="group">${tones.map((tone,i)=>`
      <button class="ou-key" data-ou="${i}" aria-keyshortcuts="${i+1}" aria-label="${glazes[i]}盏，${tone}，数字键${i+1}">
        <span><i>${i+1}</i>${tone}</span></button>`).join("")}</div>
    <div class="ou-fill" hidden aria-hidden="true"><i></i><b></b></div>
    <footer>
      <div class="ou-hint" aria-live="polite"></div>
      <div class="ou-plate ou-deck">
        <div class="ou-tune"><span></span><button data-match>一键调音</button></div>
        <div class="ou-song" hidden>
          <div class="ou-notes" aria-hidden="true"></div>
          <div class="ou-tools">
            <button data-hear>听示范</button>
            <button data-write>录一段</button>
            <button data-replay hidden>回放</button>
            <button data-save hidden>存曲</button>
            <button data-restart>重调</button>
          </div>
        </div>
      </div>
    </footer>`;
  const button=(name:string)=>el.querySelector<HTMLButtonElement>("button[data-"+name+"]")!;
  const keys=[...el.querySelectorAll<HTMLButtonElement>(".ou-key")];
  const info=el.querySelector("small")!,hint=el.querySelector<HTMLElement>(".ou-hint")!;
  const track=el.querySelector<HTMLElement>(".ou-notes")!,tune=el.querySelector<HTMLElement>(".ou-tune")!,bars=track.parentElement!;
  const meter=el.querySelector<HTMLElement>(".ou-fill")!,amount=meter.querySelector("i")!;
  const label=meter.querySelector("b")!,count=tune.querySelector("span")!;
  let playing:Phrase|undefined,done=false,busy=false,frame=0,display=-1,staff="";
  let result="",expires=0;
  const say=(msg:string,duration=2.14)=>{result=msg;expires=s.clock+duration};
  function voice(){
    const a=audio.getState(),gain=a.settings.master>0&&a.settings.sfx>0,on=!a.muted&&gain;
    const k=button("sound"),title=!gain?"设置中的音量为零":a.muted?"庭院已静音，点击恢复":audio.ready?"静音":"开启声音";
    if(k.title!==title){
      k.title=title;k.setAttribute("aria-label",title);
      k.innerHTML=on?sound:mute;
    }
  }
  function stop(){
    if(!playing)return;
    const bus=playing.bus;
    if(bus){
      bus.gain.setTargetAtTime(0,bus.context.currentTime,.017);
      window.setTimeout(()=>bus.disconnect(),128);
    }
    playing=undefined;
  }
  function listen(custom=false){
    if(!s.tuned||s.lift||part.recording)return;
    const again=playing?.custom===custom;
    stop();
    if(again)return;
    cb.unlockAudio();
    const list=custom?part.custom:song(s.air);
    if(!list.length)return;
    part.fresh=custom;
    part.attempted=-1;
    const sink=audio.instrumentOutput();
    const bus=sink?.context.createGain();
    if(sink&&bus)bus.connect(sink);
    const room=bus?courtyard(bus):undefined;
    const first=(sink?.context.currentTime??s.clock)+.104;
    playing={list,bus,room,first,next:0,queued:0,custom};
    schedule(playing,-.104);
    expires=0;
  }
  // Keep the near future on the audio clock. A long personal score
  // can be interrupted without starting dozens of unplayed voices.
  function schedule(phrase:Phrase,offset:number){
    const {list,room,first}=phrase;
    if(!room)return;
    while(phrase.queued<list.length&&list[phrase.queued].at<=offset+.243){
      const i=phrase.queued++;
      if(list[i].at>=offset-.133)aNote(room,Math.max(first,room.context.currentTime-list[i].at),list,i);
    }
  }
  function strike(i:number,assist=false,force=.862){
    if(busy)return;
    cb.unlockAudio();
    if(s.tuned&&s.lift){s.tap(i,force);return}
    stop();
    expires=0;
    const won=part.done;
    part.press(i,force,assist);
    if(!won&&part.done){
      listen();
      say("《"+s.air.name+"》 · "+(part.found===4?"四院都奏齐了":"琴声接上了你的最后一音"),2.16);
    }
  }
  function page(delta:number){
    if(part.recording||busy||s.lift)return;
    stop();expires=0;
    view.goto((s.index+delta+airs.length)%airs.length);
    part.page();display=-1;
  }
  async function save(){
    if(!part.custom.length||part.recording||busy)return;
    stop();
    busy=true;say("正在把这一段写成乐曲…",18);
    try{
      const data=await rainWave(part.custom);
      if(done)return;
      const link=document.createElement("a");
      const file=URL.createObjectURL(data);
      link.download="雍和拾音·"+s.air.court+"·我的雨曲.wav";
      link.href=file;link.hidden=true;el.append(link);
      link.click();link.remove();
      window.setTimeout(()=>URL.revokeObjectURL(file),20000);
      say("已生成立体声 WAV，带着雨声。",3.22);
    }catch{say("这次没能存下。音符还在，可以再试。",3.871)}
    finally{busy=false}
  }
  function caption(){
    if(s.clock<expires)return result;
    if(playing)return playing.custom?"回放我的雨曲":"《"+s.air.name+"》 · 听琴和瓷盏一问一答";
    if(part.recording)return part.notes.length?"已录 "+part.notes.length+" 音 · "+Math.floor(part.seconds)+" 秒":"敲第一音开始。只记音符，最长 24 秒。";
    if(s.tuned&&s.lift)return "五音调齐了，等最后一盏归位。";
    if(!s.tuned){
      if(s.active!==-1){
        const i=s.active;
        if(s.filled[i]===marks[i])return glazes[i]+"盏 · "+tones[i]+"音准了，松手吧";
        return glazes[i]+"盏 · 继续按住，让水涨到金线";
      }
      if(s.last>=0&&s.clock-s.lastAt<1.416&&s.filled[s.last]<marks[s.last])
        return s.filled[s.last]>0?"水还在盏里，按住就能接着调。":"轻敲听音，按住接雨。";
      return s.matched?"接满的盏可以轻敲。再调好其余几盏。":"按住瓷盏接雨，水到金线时松手。";
    }
    if(part.fresh)return "这是你的曲子，离开前记得存下。";
    if(part.done)return "《"+s.air.name+"》已奏完 · "+part.found+" / 4 院　可自由敲奏";
    const note=tones[part.next];
    if(part.attempted>=0&&s.clock-part.at<1.12)return "刚才是「"+tones[part.attempted]+"」，试试「"+note+"」。";
    return "《"+s.air.name+"》 · 跟着金光敲「"+note+"」";
  }
  const events=new Map<number,number>();
  const pressed=new Set<number>();
  const releaseAll=()=>{events.clear();pressed.clear();s.stop()};
  let drag:{id:number;x:number;y:number;az:number;tilt:number}|undefined;
  const rest=()=>{drag=undefined;releaseAll();stop();if(part.recording)part.finish()};
  function leave(){
    if(done)return;
    done=true;
    rest();
    audio.soloInstrument(false);
    window.removeEventListener("blur",rest);
    document.removeEventListener("visibilitychange",rest);
    cancelAnimationFrame(frame);
    if(el.open)el.close();
    el.remove();cb.leave();
    if(prior?.isConnected)prior.focus({preventScroll:true});
  }
  function refresh(){
    if(done)return;
    if(part.finished)part.finish();
    const ph=playing;
    if(ph){
      const offset=(ph.bus?.context.currentTime??s.clock)-ph.first;
      schedule(ph,offset);
      while(ph.next<ph.list.length&&ph.list[ph.next].at<=offset+.008){
        const note=ph.list[ph.next++];
        s.strikes[note.note]=s.clock;s.voice[note.note]=note.force;
      }
      if(offset>ph.list[ph.list.length-1].at+2.723)stop();
    }
    const now=playing,live=now?.list[Math.max(0,now.next-1)];
    view.call=s.lift?-1:now?(live?.note??-1):part.next;
    if(display!==s.index){
      display=s.index;
      words(info,["一","二","三","四"][s.index]+" · "+s.air.court);
    }
    const lock=busy||!!s.lift;
    button("prev").disabled=button("next").disabled=lock||part.recording;
    button("match").disabled=button("restart").disabled=lock;
    button("hear").disabled=button("save").disabled=button("replay").disabled=lock||part.recording;
    button("write").disabled=lock;
    button("photo").disabled=lock||part.recording;
    button("restart").hidden=part.recording;
    button("replay").hidden=button("save").hidden=!part.custom.length||part.recording;
    button("hear").hidden=part.recording;
    words(button("write"),part.recording?(part.notes.length?"录好了":"取消"):(part.custom.length?"再录":"录一段"));
    words(button("hear"),now&&!now.custom?"停下":"听示范");
    words(button("replay"),now?.custom?"停下":"回放");
    words(button("save"),busy?"存曲中":"存曲");
    el.classList.toggle("ou-record",part.recording);
    voice();
    words(hint,caption());
    tune.hidden=s.tuned;
    bars.hidden=!s.tuned;
    words(count,"已调 "+s.matched+" / 5");
    if(s.tuned){
      const custom=part.recording||now?.custom||part.fresh&&!now;
      const cursor=now?now.next-1:custom?part.notes.length-1:part.progress[part.index];
      const first=custom?Math.max(0,Math.min(part.notes.length-12,cursor-(now?4:11))):0;
      const sequence=custom?part.notes.slice(first,first+12).map(n=>n.note):part.motif.map(n=>n[0]);
      const mark=cursor-first;
      const id=sequence.join("")+"/"+mark+"/"+custom;
      if(staff!==id){
        staff=id;
        track.innerHTML=sequence.length?sequence.map((n,i)=>'<b class="'+(i===mark?"ou-current":i<mark?"ou-past":"")+'">'+tones[n]+"</b>").join(""):"轻敲瓷盏";
      }
    }
    for(let i=0;i<5;i++){
      const k=keys[i];
      position(k,view.targets[i]);
      k.classList.toggle("ou-ok",s.filled[i]===marks[i]);
      k.classList.toggle("ou-on",i===view.call);
      k.classList.toggle("ou-strike",s.clock-s.strikes[i]<.168);
      k.classList.toggle("ou-away",i===s.active&&s.distance>.183);
      k.classList.toggle("ou-back",i===part.attempted&&s.clock-part.at<.227);
    }
    meter.hidden=s.active<0||s.distance<.88;
    if(!meter.hidden){
      const i=s.active;
      position(meter,view.point);
      const fraction=clamp(s.filled[i]/marks[i]);
      amount.style.height=100*fraction+"%";
      words(label,tones[i]);meter.classList.toggle("ou-full",fraction===1);
    }
    frame=requestAnimationFrame(refresh);
  }
  keys.forEach((key,i)=>{
    const up=(e:PointerEvent)=>{
      const held=events.get(e.pointerId);
      events.delete(e.pointerId);
      if(held!==undefined)s.release(held);
    };
    key.onpointerdown=e=>{
      if(e.button!==0)return;
      e.preventDefault();
      events.set(e.pointerId,i);
      key.setPointerCapture(e.pointerId);
      strike(i,false,e.pointerType==="pen"?.524+e.pressure*.453:.862);
    };
    key.onpointerup=key.onpointercancel=key.onlostpointercapture=up;
    key.onpointermove=e=>{
      if(!s.tuned||!events.has(e.pointerId)||!e.buttons)return;
      const next=document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>("[data-ou]");
      if(!next)return;
      const value=Number(next.dataset.ou);
      if(value===events.get(e.pointerId))return;
      strike(value,false,.649);
      events.set(e.pointerId,value);
    };
    // A native click from a keyboard or a switch can finish a fill
    // without holding a key. Captured pointers already sounded on press.
    key.onclick=e=>{if(e.detail===0)strike(i,true)};
    key.oncontextmenu=e=>e.preventDefault();
  });
  el.onpointerdown=e=>{
    if(e.target!==el||e.button!==0||drag||events.size)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,az:view.yaw,tilt:view.pitch};
    el.setPointerCapture(e.pointerId);
  };
  el.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const span=Math.max(300,Math.min(innerWidth,innerHeight));
    const sweep=span<600?.196:.297;
    view.yaw=Math.max(-sweep,Math.min(sweep,drag.az-(e.clientX-drag.x)*1.05/span));
    view.pitch=Math.max(-.13,Math.min(.25,drag.tilt+(e.clientY-drag.y)*.87/span));
  };
  el.onpointerup=el.onlostpointercapture=el.onpointercancel=e=>{
    if(drag?.id===e.pointerId)drag=undefined;
  };
  // A press on the icon also unlocks the court audio. Keep the
  // action the visitor saw before the audio context started.
  const speaker=button("sound");
  let muteIntent:boolean|undefined;
  const remember=()=>{muteIntent=speaker.title==="静音"};
  speaker.onpointerdown=e=>{if(e.button===0)remember()};
  speaker.onpointercancel=()=>{muteIntent=undefined};
  speaker.onkeydown=e=>{if(!e.repeat&&(e.key==="Enter"||e.key===" "))remember()};
  speaker.onclick=()=>{
    const mute=muteIntent??(speaker.title==="静音");
    muteIntent=undefined;
    const a=audio.getState();
    if(!a.settings.sfx||!a.settings.master){say("请到庭院设置里调高音效和主音量。");return}
    if(a.muted!==mute)cb.toggleMute();
    cb.unlockAudio();
    voice();
  };
  button("next").onclick=()=>page(1);
  button("prev").onclick=()=>page(-1);
  button("match").onclick=()=>{
    cb.unlockAudio();
    s.tune();expires=0;
    button("match").blur();keys[0].focus({preventScroll:true});
  };
  button("restart").onclick=()=>{stop();expires=0;s.startOver();part.page()};
  button("write").onclick=()=>{
    cb.unlockAudio();stop();expires=0;
    if(part.recording)part.finish();
    else part.write();
  };
  button("hear").onclick=()=>listen();
  button("replay").onclick=()=>listen(true);
  button("save").onclick=save;
  button("photo").onclick=()=>{rest();cb.photo(s.air.court+"·接雨成曲")};
  button("leave").onclick=leave;
  el.onkeydown=e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
    const i=Number(e.key)-1;
    if(i>=0&&i<5){
      e.preventDefault();
      if(!e.repeat&&!pressed.has(i)){pressed.add(i);strike(i)}
    }else if(!e.repeat){
      if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
        e.preventDefault();
        page(e.key==="ArrowLeft"?-1:1);
      }else if(e.key.toLowerCase()==="p")button("photo").click();
      else if(e.key==="Home"){view.yaw=view.pitch=0}
    }
  };
  el.onkeyup=e=>{
    const i=Number(e.key)-1;
    if(pressed.delete(i))s.release(i);
  };
  el.onclose=()=>leave();
  el.oncancel=e=>{e.preventDefault();leave()};
  window.addEventListener("blur",rest);
  document.addEventListener("visibilitychange",rest);
  document.body.append(el);el.showModal();
  refresh();keys[0].focus({preventScroll:true});
}
