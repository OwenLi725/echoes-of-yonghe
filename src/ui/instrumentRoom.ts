import "./northernRoom.css";
import "./instrumentRoom.css";
import type {SanctuaryStage} from "../scene/SanctuaryStage";
import type {ChantingState,ChantBeatInfo} from "../types/sanctuary";
import type {Instrument} from "../rituals/instrumentMotion";

interface Lesson {
  stage:SanctuaryStage;
  hall:boolean;
  lit:boolean;
  muted:boolean;
  motion:boolean;
  read():ChantingState;
  tap(key:Instrument):ChantBeatInfo;
  picture(name:string):void;
}

import {shutter as glass,exit} from "./visitBar";

export function playInstruments(lesson:Lesson){
  const {stage,hall}=lesson;
  const name=hall?"正殿课诵":"随行木鱼";
  const dlg=document.createElement("dialog");
  dlg.className="nv in-scene chanting";
  dlg.dataset.mode="woodfish";
  dlg.setAttribute("aria-labelledby","ys-instrument-name");
  dlg.innerHTML=`
    <div class="nv-image"></div>
    <header class="nv-head">
      <h2 id="ys-instrument-name">${name}<button type="button" data-nimbus aria-pressed="false" hidden>观佛光</button></h2>
      <div class="sutra">
        <p id="ys-wf-verse"></p>
        <small id="ys-wf-pinyin"></small>
      </div>
      <div class="nv-actions">
        <button data-photo aria-label="拍照">${glass}</button>
        <button data-exit aria-label="关闭">${exit}</button>
      </div>
    </header>
    <section class="nv-dock">
      <div class="chant-cue"><span role="status">光点合拢时，跟着轻叩</span><span id="ys-wf-streak"></span></div>
      <div class="chant-wire" aria-hidden="true"><i></i><b></b><i></i></div>
      <div class="chant-keys">
        <button id="ys-wf-fish-btn" aria-label="轻叩木鱼" title="空格键" autofocus>木鱼<kbd>空格</kbd></button>
        <button id="ys-wf-bowl-btn" aria-label="叩响铜颂钵" title="J 键">颂钵<kbd>J</kbd></button>
        <button id="ys-wf-auto-btn" aria-pressed="false">自动叩击</button>
      </div>
    </section>`;
  document.body.append(dlg);
  const at=(css:string)=>dlg.querySelector<HTMLElement>(css)!;
  const head=at(".nv-head"),surface=at(".nv-image"),dock=at(".nv-dock");
  const wire=at(".chant-wire"),message=at("[role=status]");
  const fish=at("#ys-wf-fish-btn"),bowl=at("#ys-wf-bowl-btn"),auto=at("#ys-wf-auto-btn");
  const stats=at("#ys-wf-streak"),verse=at("#ys-wf-verse"),pinyin=at("#ys-wf-pinyin");
  let raf=0,last=-1,previous=-1,armed=false,firstAuto=0,expiry=-1,lastKey="",hits=0,displayStreak=-1;
  const cue=lesson.muted?"已静音 · 看光点合拢":"光点合拢时，跟着轻叩";
  let looking=false;
  const light=at("[data-nimbus]");
  light.hidden=!hall||!lesson.lit;
  light.onclick=()=>{
    looking=!looking;
    light.setAttribute("aria-pressed",String(looking));
    light.textContent=looking?"看木鱼":"观佛光";
    stage.viewDetail(looking?"radiance":"chant");
  };
  function resize(){
    if(dlg.open)stage.frameDetail(head.getBoundingClientRect().bottom+9,
      innerHeight-dock.getBoundingClientRect().top+4,innerHeight);
  }
  const observer=new ResizeObserver(resize);
  observer.observe(head);observer.observe(dock);
  at("[data-photo]").onclick=()=>lesson.picture(looking?"三世佛光":"木鱼与颂钵");
  at("[data-exit]").onclick=()=>dlg.close();
  function strike(key:Instrument){
    if(!dlg.open||document.querySelector("dialog.ys-postcard[open]"))return;
    const beat=lesson.tap(key);
    hits++;
    lastKey=key;
    dlg.dataset.strike=key;
    expiry=performance.now()+119;
    message.textContent=armed?"随拍轻叩":beat.onBeat?beat.streak>=5?"五拍相和":"正合拍":
      beat.deltaMs<335?"差一点，等光点合拢":"下一拍再试";
    if(!hall)stats.textContent="已叩 "+hits+" 声";
    if(light.hidden&&hall&&beat.onBeat&&beat.streak>=5){
      light.hidden=false;
      message.textContent="五拍相和 · 抬头观佛光";
    }
    previous=beat.beatIndex;
  }
  function setAutomatic(next:boolean){
    armed=next;
    const snap=lesson.read();
    firstAuto=snap.beatIndex+1;
    auto.textContent=armed?"停止自动":"自动叩击";
    auto.setAttribute("aria-pressed",String(armed));
    message.textContent=armed?"从下一拍开始":cue;
    expiry=-1;delete dlg.dataset.strike;lastKey="";
  }
  function userTap(key:Instrument){
    if(armed)setAutomatic(false);
    strike(key);
  }
  function tick(){
    if(!dlg.open)return;
    const s=lesson.read();
    if(hall&&displayStreak!==s.resonanceStreak) {
      displayStreak=s.resonanceStreak;
      stats.textContent="连拍 "+displayStreak;
    }
    if(last!==s.beatIndex){
      last=s.beatIndex;
      verse.textContent=s.currentVerse.line;
      pinyin.textContent=s.currentVerse.pinyinHint;
      if(armed&&last>=firstAuto&&previous!==last&&!document.hidden&&s.beatPhase<.181)strike("woodfish");
    }
    const t=performance.now();
    const centred=Math.min(s.beatPhase,1-s.beatPhase)*2;
    if(lesson.motion)wire.style.setProperty("--beat",String(centred));
    const live=centred<=2*s.toleranceMs/s.beatPeriodMs;
    wire.classList.toggle("in-time",live);
    if(expiry>0&&t>expiry&&lastKey){delete dlg.dataset.strike;lastKey=""}
    if(expiry>0&&t>expiry+2060){message.textContent=cue;expiry=-1}
    raf=requestAnimationFrame(tick);
  }
  const key=(e:KeyboardEvent)=>{
    if(dlg!==document.querySelector("dialog.chanting[open]")||document.querySelector("dialog.ys-postcard[open]")||
      e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return;
    const k=e.key.toLowerCase();
    if(k===" "||k==="j"){
      if(k===" "&&e.target instanceof HTMLButtonElement&&e.target!==fish)return;
      e.preventDefault();
      if(!e.repeat)userTap(k==="j"?"bowl":"woodfish");
    }else if(k==="arrowleft"||k==="arrowright"||k==="arrowup"||k==="arrowdown"){
      e.preventDefault();
      stage.detailGesture(k==="arrowleft"?-.15:k==="arrowright"?.15:0,
        k==="arrowup"?.14:k==="arrowdown"?-.14:0);
    }
  };
  dlg.addEventListener("keydown",key);
  fish.onclick=()=>userTap("woodfish");
  bowl.onclick=()=>userTap("bowl");
  auto.onclick=()=>setAutomatic(!armed);
  let px=0,py=0,capture=-1,dragged=false;
  surface.onpointerdown=e=>{
    if(e.button||capture!==-1)return;
    capture=e.pointerId;px=e.clientX;py=e.clientY;dragged=false;
    surface.setPointerCapture(capture);
  };
  surface.onpointermove=e=>{
    if(capture!==e.pointerId)return;
    const dx=e.clientX-px,dy=e.clientY-py;
    if(!dragged&&Math.hypot(dx,dy)<6)return;
    stage.detailGesture(-dx*2.47/innerWidth,dy*3.26/innerHeight);
    dragged=true;
    px=e.clientX;py=e.clientY;
  };
  surface.onpointerup=e=>{
    if(capture!==e.pointerId)return;
    capture=-1;
    if(dragged||looking)return;
    const key=stage.instrumentAt(e.clientX,e.clientY);
    if(key)userTap(key);
  };
  surface.onpointercancel=surface.onlostpointercapture=e=>{
    if(e.pointerId===capture)capture=-1;
  };
  surface.onwheel=e=>{
    e.preventDefault();
    stage.detailGesture(0,0,Math.exp(-.00071*e.deltaY));
  };
  dlg.onclose=()=>{
    observer.disconnect();
    cancelAnimationFrame(raf);
    stage.viewDetail(null);
    dlg.remove();
  };
  message.textContent=cue;
  stats.textContent=hall?"连拍 "+lesson.read().resonanceStreak:"已叩 0 声";
  dlg.showModal();
  stage.viewDetail("chant");
  tick();resize();
}
