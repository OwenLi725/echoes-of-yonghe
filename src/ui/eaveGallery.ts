import {companions,valid} from "../rituals/eaveChorus";
import {vistas,type EaveLens} from "../scene/atelier/eaveLens";
import {answer,chimeLength,chimeScore,collectChimes,perform} from "../audio/eaveNotes";
import type {SanctuaryAudioEngine} from "../audio/SanctuaryAudio";
import "./eaveGallery.css";

type Hooks={
  audio:SanctuaryAudioEngine;
  unlockAudio:()=>void;
  toggleMute:()=>void;
  leave:()=>void;
  photo:(label:string)=>void;
};
type Phrase={bus:GainNode;start:number;queued:number;heard:number};
type Finger={x:number;y:number;sx:number;sy:number;key:number;moved:boolean};
const icon=(d:string)=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
 stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const left=icon('<path d="M15 5l-7 7 7 7"/>'),right=icon('<path d="M9 5l7 7-7 7"/>');
const camera=icon('<path d="M3 6h5l2-3h4l2 3h5v14H3z"/><circle cx="12" cy="13" r="4"/>');
const exit=icon('<path d="M6 6l12 12M6 18L18 6"/>');
const sound=icon('<path d="M4 10v4h4l5 4V6l-5 4zM16 8a6 6 0 010 8M19 5a10 10 0 010 14"/>');
const mute=icon('<path d="M4 10v4h4l5 4V6l-5 4zM17 10l5 5m0-5l-5 5"/>');
const close=icon('<circle cx="10" cy="10" r="6.8"/><path d="M16 16l5 5M7 10h6M10 7v6"/>');
const wide=icon('<circle cx="10" cy="10" r="6.8"/><path d="M16 16l5 5M7 10h6"/>');
const sun=icon('<circle cx="12" cy="12" r="4.6"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12l1 1M5 19l1-1M18 6l1-1"/>');
const snow=icon('<path d="M12 2v20M3 7l18 10M3 17L21 7M9 4l3 2 3-2M9 20l3-2 3 2M4 10l3-1-1-4m14 5-3-1 1-4M4 14l3 1-1 4m14-5-3 1 1 4"/>');
const mist=icon('<path d="M2 12h20M6 16h12M3 20h18M6 12a6 6 0 0 1 12 0M12 2v1M4 5l1 1m15-1-1 1"/>');
const seal=icon('<path d="M1 10q5 1 11-7 6 8 11 7l-4 3H5zM7 13v6m10-6v6M4 20h16m-10-6v4m4-4v4"/><path d="M5 10h14"/>');
const save=icon('<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>');
const refresh=icon('<path d="M4 4v6h6M4 10a8 8 0 1 1 2 8"/>');
const step=(name:string,svg:string,caption:string,shortcut="")=>
  `<button data-ev="${name}" title="${caption}${shortcut}" aria-label="${caption}">${svg}</button>`;
const say=(e:Element,v:string)=>{if(e.textContent!==v)e.textContent=v};
const mark=(e:HTMLButtonElement,v:string)=>{if(e.title!==v){e.title=v;e.setAttribute("aria-label",v)}};

export function eaveGallery(lens:EaveLens,cb:Hooks){
  const before=document.activeElement as HTMLElement|null;
  const {audio}=cb,hunt=lens.hunt;
  const dialog=document.createElement("dialog");
  dialog.className="ev-sky";
  dialog.lang="zh-CN";
  dialog.setAttribute("aria-label","檐上寻兽");
  dialog.innerHTML=`
    <div class="ev-figures" aria-label="正殿东南角的七兽与骑凤仙人" role="group">
      ${companions.map((p,i)=>`<button type="button" aria-label="${p.name}" aria-keyshortcuts="${i+1}" data-beast="${i}"><i></i></button>`).join("")}
    </div>
    <header>
      <div class="ev-crest"><span>${seal}</span><div><strong>檐上寻兽</strong><small>雍和宫 · 东南角</small></div></div>
      <nav class="ev-plate" aria-label="天色、声音、留影和离开">
        ${step("sky",sun+"<span>晴光</span>","换天色")}
        ${step("sound",sound,"开启声音")}
        ${step("photo",camera,"留影","（P）")}
        ${step("leave",exit,"回到原处","（Esc）")}
      </nav>
    </header>
    <div class="ev-string" aria-label="七声" role="group">
      ${companions.slice(0,7).map((p,i)=>`<button type="button" data-tone="${i}" aria-label="第${i+1}音"><i></i><span></span></button>`).join("")}
    </div>
    <footer>
      <div class="ev-poem" aria-live="polite" aria-atomic="true"><em></em><p></p></div>
      <nav class="ev-plate ev-nav" aria-label="寻兽和取景">
        ${step("left",left,"往左","（←）")}
        ${step("close",close,"拉近","（＋）")}
        ${step("again",refresh,"重新寻兽")}
        ${step("act","给个提示","给个提示")}
        ${step("save",save,"保存铃曲")}
        ${step("gallery","望远","屋脊七景")}
        ${step("right",right,"往右","（→）")}
      </nav>
    </footer>
    <div class="ev-feedback" role="status" hidden></div>`;
  const actions=new Map(Array.from(dialog.querySelectorAll<HTMLButtonElement>("[data-ev]"),b=>[b.dataset.ev!,b]));
  const button=(key:string)=>actions.get(key)!;
  const targets=Array.from(dialog.querySelectorAll<HTMLButtonElement>("[data-beast]"));
  const beads=Array.from(dialog.querySelectorAll<HTMLButtonElement>("[data-tone]"));
  const feedback=dialog.querySelector<HTMLElement>(".ev-feedback")!;
  const label=dialog.querySelector("em")!,poem=dialog.querySelector("p")!;
  const meter=dialog.querySelector<HTMLElement>(".ev-string")!;
  const row=dialog.querySelector<HTMLElement>(".ev-figures")!;
  const heading=dialog.querySelector("strong")!,location=dialog.querySelector("small")!;
  const fingers=new Map<number,Finger>();
  const speaker=button("sound"),lensButton=button("close");
  let done=false,busy=false,playing:Phrase|undefined,muteIntent:boolean|undefined;
  let request=0,flash=0,note=-1,until=0,pinch=0;
  let lastSky=-1,voice="",detail=-1,lastAction="";
  function show(message:string,length=2.1){
    feedback.hidden=false;say(feedback,message);until=performance.now()+length*1000;
  }
  function stop(){
    if(!playing)return;
    const g=playing.bus;
    g.gain.cancelScheduledValues(g.context.currentTime);
    g.gain.setTargetAtTime(0,g.context.currentTime,.018);
    setTimeout(()=>g.disconnect(),176);playing=undefined;
  }
  function output(){
    const a=audio.getState();
    if(a.muted||!a.settings.master||!a.settings.sfx)return;
    return audio.instrumentOutput();
  }
  function play(){
    if(playing){stop();return}
    cb.unlockAudio();
    const out=output();
    if(!out){show("打开右上角的声音，再听铃曲。");return}
    const bus=out.context.createGain();
    bus.connect(out);
    playing={bus,start:bus.context.currentTime+.072,queued:0,heard:0};
    cue(playing);
  }
  function cue(part:Phrase){
    const t=part.bus.context.currentTime-part.start;
    if(t>chimeLength){stop();return}
    // Short look-ahead allows immediate silence on leaving or changing tabs.
    while(part.queued<chimeScore.length&&chimeScore[part.queued].time<t+.237){
      const sound=chimeScore[part.queued++];
      if(sound.time>=t-.069)perform(part.bus,sound,Math.max(part.start,part.bus.context.currentTime-sound.time));
    }
    while(part.heard<chimeScore.length&&chimeScore[part.heard].time<=t+.012){
      const n=chimeScore[part.heard++];
      if(!n.string&&n.time>t-.158)ring(n.index);
    }
  }
  function ring(i:number){note=i;flash=performance.now()+(lens.reduced?168:365)}
  function tap(i:number,fromKeyboard=false){
    if(done||lens.picture||!valid(i))return;
    if(hunt.showing&&i!==hunt.target){show("点“下一谜”，接着往下找。");return}
    cb.unlockAudio();stop();
    feedback.hidden=true;
    const state=hunt.tap(i);
    if(state==="none")return;
    if(state==="chorus"){play();return}
    const out=output();
    if(out)answer(out,i,out.context.currentTime,state==="other"?.48:1);
    ring(i);
    if(state==="guide"){
      show("我是骑凤仙人，七只小兽都在我身后。",3.232);
      hunt.last=-1;
    }else if(state==="found"){
      lens.mark(i,true);
      if(fromKeyboard)button("act").focus({preventScroll:true});
    }else if(state==="finish"){
      lens.mark(3.5,false);
      show("七声齐了，听一曲《檐风》。",2.43);
      if(out)play();
    }else if(state==="other"){
      const p=companions[i];
      show("这是"+p.name+"，再看一眼谜面。",1.716);
      hunt.last=-1;
    }else if(fromKeyboard&&hunt.complete)lens.mark(i,false);
    write();
  }
  function solve(){
    if(lens.picture){lens.look(-1);write();return}
    if(hunt.complete){play();write();return}
    feedback.hidden=true;
    if(hunt.next()){
      lens.centerRow();
    }else{
      const again=hunt.hinted;
      hunt.hint();lens.mark(hunt.target,true);
      if(again)lens.enlarge(.16);
    }
    write();
  }
  async function download(){
    if(!hunt.complete||busy)return;
    busy=true;write();show("正在收好这一曲…",20);
    try{
      const data=await collectChimes();
      if(done)return;
      const link=document.createElement("a");
      const file=URL.createObjectURL(data);
      link.download="雍和拾音·檐风.wav";link.href=file;
      link.hidden=true;dialog.append(link);link.click();link.remove();
      window.setTimeout(()=>URL.revokeObjectURL(file),20000);
      show("已生成立体声 WAV。");
    }catch{show("暂时没存下，七声都还在。")}
    finally{busy=false}
  }
  function voiceLabel(){
    const a=audio.getState();
    const target=a.settings.sfx===0||a.settings.master===0?"音量为零":a.muted?"恢复声音":audio.ready?"静音":"开启声音";
    if(voice===target)return;
    voice=target;mark(speaker,voice);speaker.innerHTML=target==="静音"?sound:mute;
  }
  function write(){
    const other=lens.picture,complete=hunt.complete;
    const state=[lens.view,lens.sky,lens.close,lens.center<.001,lens.center>6.999,hunt.count,hunt.showing,
      hunt.hinted,hunt.last,!!playing,busy].join("/");
    if(lastAction===state)return;
    lastAction=state;
    const act=button("act");
    const action=other?"回到屋脊":complete?(playing?"停一停":"听合奏"):hunt.showing?"下一谜":hunt.hinted?"再看近些":"给个提示";
    say(act,action);mark(act,action);
    say(heading,other?"屋脊七景":"檐上寻兽");
    say(location,other?"雍和宫 · 取景":complete?"七声已齐":"东南角 · "+hunt.count+" / 7");
    meter.hidden=row.hidden=other;
    dialog.classList.toggle("ev-playable",complete&&!other);
    button("gallery").hidden=other;
    button("save").hidden=button("again").hidden=!complete||other;
    button("save").disabled=busy;
    button("left").disabled=!other&&lens.center<.001;
    button("right").disabled=!other&&lens.center>6.999;
    mark(button("left"),other?"上一景":"往左");
    mark(button("right"),other?"下一景":"往右");
    if(detail!==Number(lens.close)){
      detail=Number(lens.close);lensButton.innerHTML=lens.close?wide:close;
      mark(lensButton,lens.close?"拉远":"拉近");
    }
    if(lastSky!==lens.sky){
      lastSky=lens.sky;
      const el=button("sky");
      el.innerHTML=[sun,snow,mist][lastSky]+"<span>"+lens.chapter.name+"</span>";
      mark(el,"换天色，当前"+lens.chapter.name);
    }
    const selected=companions[hunt.target];
    const head=other?(lens.view+1)+" / "+vistas.length:complete?playing?"合奏 · 檐风":"七声":hunt.showing?
      selected.name+" · "+selected.tone:"第"+"一二三四五六七"[hunt.count]+"谜";
    say(label,head);
    say(poem,other?lens.title:playing?"听琴与檐铃，一声一答。":
      hunt.hinted?"点一下"+selected.name+"。"+selected.clue:hunt.text);
    for(let i=0;i<7;i++){
      const b=beads[i],found=hunt.found(i),p=companions[i];
      if(b.classList.toggle("ev-found",found)){
        say(b.querySelector("span")!,p.tone);
        mark(b,p.name+" · "+p.tone);
      }else{
        say(b.querySelector("span")!,"");mark(b,"移到第"+(i+1)+"只小兽");
      }
    }
  }
  function frame(){
    if(done)return;
    const now=performance.now();
    if(now>until&&!feedback.hidden)feedback.hidden=true;
    if(playing)cue(playing);
    if(now>flash)note=-1;
    voiceLabel();write();
    if(!lens.picture){
      const w=dialog.clientWidth,h=dialog.clientHeight;
      for(let i=0;i<8;i++){
        const box=lens.touchBounds(i,w,h),el=targets[i];
        if(!box&&!el.hidden)el.hidden=true;
        if(box){
          if(el.hidden)el.hidden=false;
          const p=el.style;
          const set=(name:string,n:number)=>{const a=n.toFixed(2)+"px";if(p.getPropertyValue(name)!==a)p.setProperty(name,a)};
          set("left",box.x);set("top",box.y);set("width",box.width);set("height",box.height);
          el.classList.toggle("ev-on",note===i);
          el.classList.toggle("ev-tip",hunt.hinted&&hunt.target===i);
        }
        if(i<7)beads[i].classList.toggle("ev-on",note===i);
      }
    }
    request=requestAnimationFrame(frame);
  }
  const span=()=>{
    const [a,b]=Array.from(fingers.values());
    return b?Math.max(8,Math.hypot(a.x-b.x,a.y-b.y)):0;
  };
  const drag=dialog.querySelector<HTMLElement>(".ev-figures")!;
  drag.onpointerdown=e=>{
    if(e.button!==0||fingers.size>=2)return;
    const hit=(e.target as HTMLElement).closest<HTMLElement>("[data-beast]");
    const found=lens.pick(e.clientX/dialog.clientWidth,e.clientY/dialog.clientHeight);
    const key=found<0?Number(hit?.dataset.beast??-1):found;
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,key,moved:false});
    drag.setPointerCapture(e.pointerId);
    if(fingers.size>1){for(const f of fingers.values())f.moved=true;pinch=span()}
  };
  drag.onpointermove=e=>{
    const f=fingers.get(e.pointerId);if(!f)return;
    const dx=e.clientX-f.x,dy=e.clientY-f.y;
    if(!f.moved&&Math.hypot(e.clientX-f.sx,e.clientY-f.sy)<6)return;
    f.moved=true;f.x=e.clientX;f.y=e.clientY;
    if(fingers.size===1)lens.turn(dx/dialog.clientWidth,dy/dialog.clientHeight,e.shiftKey);
    else{
      const next=span();
      lens.enlarge(Math.log(next/pinch)*1.21);
      lens.turn(.5*dx/dialog.clientWidth,.5*dy/dialog.clientHeight,true);
      pinch=next;
    }
  };
  drag.onlostpointercapture=drag.onpointercancel=e=>{fingers.delete(e.pointerId)};
  drag.onpointerup=e=>{
    const f=fingers.get(e.pointerId);fingers.delete(e.pointerId);
    if(!f||f.moved||Math.hypot(f.sx-e.clientX,f.sy-e.clientY)>7)return;
    tap(f.key);
  };
  dialog.addEventListener("wheel",e=>{
    if(e.ctrlKey||e.metaKey)return;
    e.preventDefault();lens.enlarge(-Math.sign(e.deltaY)*.154);
  },{passive:false});
  const idle=()=>{fingers.clear();stop()};
  const hidden=()=>{if(document.hidden)idle()};
  function leave(){
    if(done)return;
    done=true;cancelAnimationFrame(request);idle();audio.soloInstrument(false);
    window.removeEventListener("blur",idle);
    document.removeEventListener("visibilitychange",hidden);
    if(dialog.open)dialog.close();
    dialog.remove();cb.leave();
    if(before?.isConnected)before.focus({preventScroll:true});
  }
  for(const [i,t] of targets.entries())t.onclick=e=>{if(e.detail===0)tap(i,true)};
  for(const [i,b] of beads.entries())b.onclick=()=>{
    if(hunt.complete)tap(i,true);
    else{lens.mark(i,true);if(hunt.found(i))show(companions[i].name+" · "+companions[i].tone)}
  };
  const remember=()=>{muteIntent=voice==="静音"};
  speaker.onpointerdown=e=>{if(e.button===0)remember()};
  speaker.onpointercancel=()=>{muteIntent=undefined};
  speaker.onkeydown=e=>{if(!e.repeat&&(e.key==="Enter"||e.key===" "))remember()};
  speaker.onclick=()=>{
    const mute=muteIntent??(voice==="静音");
    muteIntent=undefined;
    const a=audio.getState();
    if(!a.settings.sfx||!a.settings.master){show("请先在庭院设置里调高音量。");return}
    if(a.muted!==mute)cb.toggleMute();
    if(mute)stop();
    cb.unlockAudio();voiceLabel();
  };
  button("leave").onclick=leave;
  button("photo").onclick=()=>{idle();cb.photo("雍和宫 · "+lens.title)};
  button("left").onclick=()=>lens.move(-1);
  button("right").onclick=()=>lens.move(1);
  button("sky").onclick=()=>lens.nextLight();
  button("close").onclick=()=>lens.enlarge(lens.close?-1:1);
  button("act").onclick=solve;
  button("gallery").onclick=()=>{idle();lens.look(0);write()};
  button("save").onclick=download;
  button("again").onclick=()=>{idle();hunt.reset();lens.centerRow();write()};
  dialog.onkeydown=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
    const key=e.key.toLowerCase();
    if(key==="arrowleft"||key==="arrowright")lens.move(key==="arrowleft"?-1:1);
    else if(key==="arrowup"||key==="+"||key==="=")lens.enlarge(.18);
    else if(key==="arrowdown"||key==="-")lens.enlarge(-.18);
    else if(key==="p"&&!e.repeat)button("photo").click();
    else if(key==="escape")leave();
    else if(key===" "&&!e.repeat&&!(e.target instanceof HTMLButtonElement))tap(lens.current,true);
    else if(!e.repeat&&/^[1-8]$/.test(key))tap(Number(key)-1,true);
    else return;
    e.preventDefault();e.stopPropagation();
  };
  dialog.oncancel=e=>{e.preventDefault();leave()};
  dialog.onclose=leave;
  audio.soloInstrument(true);
  window.addEventListener("blur",idle);
  document.addEventListener("visibilitychange",hidden);
  document.body.append(dialog);
  dialog.showModal();
  dialog.focus({preventScroll:true});frame();
}
