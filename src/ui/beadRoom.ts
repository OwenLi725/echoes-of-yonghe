import "./northernRoom.css";
import "./beadRoom.css";
import {frameVisit,visitBar} from "./visitBar";
import {BEAD_MATERIALS,BEAD_ROUND_TOTAL,stepBreathCycle,setBeadMaterial,advancePrayerBead,
  type PrayerBeadsRuntime,type BreathPhase} from "../rituals/prayerBeads";
import {BeadStroke} from "../rituals/thread";
import type {BeadMaterialId} from "../types/sanctuary";
import type {SanctuaryStage} from "../scene/SanctuaryStage";

interface Visit {
  stage:SanctuaryStage;
  quiet:boolean;
  dark:boolean;
  seek():void;
  unlocked:boolean;
  initial:PrayerBeadsRuntime;
  sampleStone:boolean;
  hear(m:BeadMaterialId,count:number,quarter:boolean):void;
  save(next:PrayerBeadsRuntime,merit:number,steps?:number):void;
  flush():Promise<boolean>;
  capture(s:string):void;
  leave(next:PrayerBeadsRuntime,volatile:boolean):void;
}
const short=["檀香","白瓷","碧玉","黑曜"];
const timing:Record<BreathPhase,[string,number]>={inhale:["吸气",4],hold:["稍停",2],exhale:["呼气",6]};

export function visitBeads(v:Visit){
  const dlg=document.createElement("dialog");
  const {stage,quiet}=v;
  dlg.className="nv in-scene bead-room";
  dlg.dataset.mode="beads";
  dlg.setAttribute("aria-label","百八念珠");
  dlg.innerHTML=`
    <div class="nv-image"></div>
    <header class="nv-head">
      <h2>百八念珠</h2>
      <nav class="nv-nav" aria-label="念珠材质">
        ${BEAD_MATERIALS.map(({id,labelZh,requiresUnlock},i)=>
          `<button data-mineral="${id}" aria-label="${labelZh}${requiresUnlock&&!v.unlocked?'，查看获取方式':''}" title="${labelZh}"${requiresUnlock&&!v.unlocked?' data-sealed="true"':''}>
            <i aria-hidden="true"></i><span>${short[i]}</span>
          </button>`).join("")}
      </nav>
      ${visitBar}
    </header>
    <section class="nv-dock">
      <div class="bd-lower">
        <div class="bd-number" aria-live="polite">
          <div id="ys-beads-counter"></div>
          <div aria-hidden="true" class="bd-thread"><i></i></div>
        </div>
        <button data-breathe id="ys-beads-breath-toggle" aria-label="呼吸引导" title="吸气四秒，稍停两秒，呼气六秒">
          <svg width="23" height="23" viewBox="0 0 28 28" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
            <path d="M3 10h10c5.8 0 4.8-9-1-6a3 3 0 0 0-1.5 2M3 14h19c6 0 4-9-1-6a3 3 0 0 0-1 1.5M6 18h11c6.6 0 5.1 9-.53 6.1a3 3 0 0 1-1.5-2.2"/>
          </svg><span></span>
        </button>
        <button data-macro aria-pressed="false" title="切换整串或近看">近看</button>
        <button class="nv-primary" data-testid="beads-count-btn" autofocus>拨一颗</button>
      </div>
      <p class="bd-note" role="status"></p>
      <button data-keeper hidden>去御碑亭 <span aria-hidden="true">→</span></button>
    </section>
  `;
  document.body.append(dlg);
  const find=(s:string)=>dlg.querySelector<HTMLElement>(s)!;
  const nav=Array.from(dlg.querySelectorAll<HTMLButtonElement>("[data-mineral]"));
  const screen=find(".nv-image"),listen=find("[data-breathe]"),phase=find("[data-breathe] span");
  const macro=find("[data-macro]"),number=find("#ys-beads-counter"),note=find(".bd-note");
  const button=find("[data-testid]"),progress=find(".bd-thread i");
  const resize=frameVisit(dlg,stage,()=>v.capture("正殿 · "+BEAD_MATERIALS.find(m=>m.id===rt.material)!.labelZh));
  const sweep=new BeadStroke();
  let rt={...v.initial},close=false;
  if(v.sampleStone&&v.unlocked)rt.material="obsidianGold";
  let last=performance.now(),raf=0,tipUntil=-1,quarter=-Infinity,press=-Infinity;
  let finger=-1,changed=false,failed=false,saving=0,lastPhase="";
  const host=find("[data-keeper]");
  let seek=false;
  host.onclick=()=>{seek=true;dlg.close()};
  const materials=()=>{
    for(const el of nav)el.setAttribute("aria-pressed",String(el.dataset.mineral===rt.material));
  };
  const tip=(msg:string,period=2772)=>{
    host.hidden=true;
    note.textContent=msg;
    tipUntil=performance.now()+period;
  };
  const count=()=>{
    number.innerHTML=`<span>${rt.count}<small> / ${BEAD_ROUND_TOTAL}</small></span> <em>${rt.rounds} 串</em>`;
    progress.style.width=(100*rt.count/BEAD_ROUND_TOTAL)+"%";
  };
  const draw=(delta:number,jump=false)=>{
    const step=stepBreathCycle(rt,delta);
    rt=step.runtime;
    const u=step.phaseProgress;
    const t=step.phase==="inhale"?u:step.phase==="hold"?1:1-u;
    const [label,duration]=timing[step.phase];
    const stamp=rt.breathEnabled?label+" "+Math.ceil(duration*(1-u)):"随息";
    if(stamp!==lastPhase){phase.textContent=lastPhase=stamp}
    const now=performance.now();
    if(tipUntil>=0&&now>=tipUntil){
      note.textContent=failed?"这一页还没保存，请稍后再试。":rt.breathEnabled?
        "跟着莲心，慢慢呼吸。":"轻点或滑动珠串，每拨一下记一颗。";
      tipUntil=-1;
    }
    const elapsed=Math.max(0,(now-press)/274);
    const lift=elapsed<1?Math.sin(Math.PI*Math.sqrt(elapsed)):0;
    stage.thread({
      active:rt.count,material:rt.material,engaged:true,
      breath:rt.breathEnabled&&!quiet?.5-.5*Math.cos(Math.PI*t):-1,
      touched:quiet?0:lift,partial:quiet?0:sweep.fraction,
      quarter:quiet?0:Math.max(0,1-(now-quarter)/1370)
    },close,jump);
  };
  const check=()=>{
    const revision=++saving;
    void v.flush().then(ok=>{
      if(saving!==revision||!dlg.isConnected)return;
      const warn=failed;
      failed=!ok;
      if(failed)tip("尚未保存，离开这一页后可能会丢失。",8134);
      else if(warn)tip("刚才的进度已保存。");
    });
  };
  const advance=(steps:number)=>{
    if(steps<=0||!dlg.open)return;
    let merit=0,ring=false;
    if(!host.hidden)tip("轻点或滑动珠串，每拨一下记一颗。");
    press=performance.now();
    for(let i=0;i<steps;i++){
      const b=advancePrayerBead(rt);
      rt=b.runtime;
      merit+=b.meritDelta;
      if(b.quarterMilestone){
        quarter=press;ring=true;
        tip(b.completedRound?"一百零八颗，拨完了第 "+rt.rounds+" 串。":
          "已拨 "+rt.count+" 颗，再过 "+(BEAD_ROUND_TOTAL-rt.count)+" 颗便是一串。",3990);
      }
    }
    changed=true;
    v.hear(rt.material,rt.count,ring);
    v.save(rt,merit,steps);
    if(ring)check();
    count();draw(0);
  };
  for(const el of nav){
    el.onclick=()=>{
      if(el.dataset.sealed==="true"){
        tip(v.dark?"灯亮了，奇门居士正在御碑亭等你。":"傍晚或入夜后，去御碑亭找奇门居士。",Infinity);
        host.hidden=false;
        resize();
        return;
      }
      const m=el.dataset.mineral as BeadMaterialId;
      if(rt.material!==m){
        changed=true;
        rt=setBeadMaterial(rt,m);
        v.save(rt,0);
        v.hear(m,rt.count,false);
        materials();draw(0);
      }
      tip(BEAD_MATERIALS.find(e=>e.id===m)!.labelZh+" · 轻点或滑动珠串。");
    };
  }
  macro.onclick=()=>{
    close=!close;
    macro.setAttribute("aria-pressed",String(close));
    macro.textContent=close?"全串":"近看";
    draw(0);
  };
  const setGuide=()=>listen.setAttribute("aria-pressed",String(rt.breathEnabled));
  listen.onclick=()=>{
    rt={...rt,breathElapsedMs:0,breathEnabled:!rt.breathEnabled};
    setGuide();draw(0);
    tip(rt.breathEnabled?"吸气四秒，稍停两秒，呼气六秒。":"呼吸引导已关闭，按自己的节奏拨珠。");
  };
  button.onclick=()=>advance(1);
  screen.onpointerdown=e=>{
    if(e.button!==0||finger!==-1||!e.isPrimary)return;
    e.preventDefault();finger=e.pointerId;
    screen.setPointerCapture(finger);
    sweep.start(e.clientX,e.clientY,Math.min(innerWidth,innerHeight));
    button.focus({preventScroll:true});
  };
  screen.onpointermove=e=>{
    if(e.pointerId!==finger)return;
    advance(sweep.pull(e.clientX,e.clientY));
  };
  screen.onpointerup=e=>{
    if(finger!==e.pointerId)return;
    finger=-1;
    advance(sweep.pull(e.clientX,e.clientY)+sweep.stop());
  };
  screen.onpointercancel=screen.onlostpointercapture=e=>{
    if(finger===e.pointerId){sweep.stop(true);finger=-1}
  };
  dlg.onkeydown=e=>{
    if(e.isComposing||e.altKey||e.metaKey||e.ctrlKey)return;
    if(e.key.toLowerCase()==="f"&&!e.repeat){e.preventDefault();macro.click()}
    if(e.key===" "||e.key==="Enter"){
      if(e.repeat)e.preventDefault();
      else if(e.target===dlg||e.target===screen){e.preventDefault();advance(1)}
    }
  };
  const loop=(now:number)=>{
    if(!dlg.open)return;
    const ms=Math.min(150,Math.max(0,now-last));last=now;
    draw(ms);
    raf=requestAnimationFrame(loop);
  };
  dlg.onclose=()=>{
    cancelAnimationFrame(raf);
    sweep.stop(true);finger=-1;
    stage.thread({active:0,material:changed?rt.material:v.initial.material,breath:-1,quarter:0,touched:0,partial:0,engaged:false});
    stage.viewDetail(null);
    dlg.remove();
    if(seek)v.seek();
    if(changed)void v.flush().then(ok=>v.leave(rt,!ok));
    else v.leave(rt,false);
  };
  rt.breathElapsedMs=0;
  dlg.showModal();stage.viewDetail("beads");
  materials();count();setGuide();resize();
  tip(v.sampleStone?"轻拨一颗，就能把这串黑曜留下。":"轻点或滑动珠串，每拨一下记一颗。",7141);
  draw(0,true);
  raf=requestAnimationFrame(loop);
}
