import "./northernRoom.css";
import "./wheelRoom.css";
import type {SanctuaryStage} from "../scene/SanctuaryStage";
import {visitBar,frameVisit} from "./visitBar";
import {WORLD_PRAYER_WHEELS as rows} from "../world/worldLayout";
import {WHEEL_RESONANCE_SPEED} from "../rituals/tactileRituals";
import {BrushStroke} from "../rituals/rolling";

interface Visit {
  stage:SanctuaryStage;
  blessed:boolean;
  meet():void;
  capture(name:string):void;
  flush():Promise<boolean>;
  silent():boolean;
}

const lotus='<svg width="22" height="22" aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M16 26Q6 16 16 5Q26 16 16 26ZM16 26Q4 22 6 9Q9 10 12 14M16 26Q28 22 26 9Q23 10 20 14M16 26Q4 27 1 17L7 18M16 26Q28 27 31 17L25 18"/></svg>';

export function visitGallery(v:Visit){
  const {stage}=v,bank=stage.wheelBank;
  const dlg=document.createElement("dialog");
  dlg.className="nv in-scene wheel-room";
  dlg.dataset.mode="wheels";
  dlg.setAttribute("aria-label","七轮听风");
  dlg.innerHTML=`
    <div class="nv-image"></div>
    <header class="nv-head">
      <h2>七轮听风</h2>
      <nav class="nv-nav" aria-label="转经廊">
        <button data-long aria-pressed="true">全廊</button>
        <button data-study aria-pressed="false">近赏</button>
      </nav>
      ${visitBar}
    </header>
    <section class="nv-dock">
      <div class="wr-line">
        <div class="wr-row" role="group" aria-label="依次拂动经筒">
          ${rows.map((w,i)=>`<button data-metal="${i}" aria-label="第 ${i+1} 座 · ${i===6?"莲花":w.syllable}" aria-keyshortcuts="${i+1}" title="${i+1}">
            ${i===6?lotus:w.syllable}<i aria-hidden="true"></i>
          </button>`).join("")}
        </div>
        <button class="nv-primary" data-passage autofocus>连拂</button>
      </div>
      <p><span role="status"></span><button data-keeper hidden>找清风法师</button></p>
    </section>`;
  document.body.append(dlg);
  const at=(s:string)=>dlg.querySelector<HTMLElement>(s)!;
  const screen=at(".nv-image"),note=at("[role=status]"),entire=at("[data-long]"),close=at("[data-study]");
  const buttons=Array.from(dlg.querySelectorAll<HTMLElement>("[data-metal]"));
  const bars=buttons.map(b=>b.querySelector("i")!);
  const aid=at("[data-passage]"),keeper=at("[data-keeper]");
  let blessed=v.blessed,meet=false;
  keeper.onclick=()=>{
    if(!blessed)return;
    meet=true;dlg.close();
  };
  const resize=frameVisit(dlg,stage,()=>v.capture("七轮听风"));
  let study=false,selected=3,frame=0,next=-1,time=0,previous=performance.now();
  let received=bank.resonanceTriggeredCount,saved=true;
  let displayed="",signature="",finger=-1,sweep:BrushStroke|null=null;
  let lastX=0,lastY=0,moved=false;
  const levels=new Int16Array(7).fill(-1);
  const paint=()=>{
    let playing=0,mask=0;
    for(const body of bank.wheels){
      const speed=body.omega,i=body.index;
      if(speed>=WHEEL_RESONANCE_SPEED){playing++;mask|=1<<i}
      const level=Math.round(speed*1.79);
      if(levels[i]!==level){
        levels[i]=level;
        bars[i].style.transform="scaleX("+level*.04+")";
      }
    }
    const sig=[mask,study,selected,next>=0,bank.resonanceActive,saved,blessed].join(".");
    if(signature===sig)return;
    signature=sig;
    dlg.dataset.count=String(playing);
    dlg.dataset.sounding=String(bank.resonanceActive);
    dlg.dataset.view=study?"inlay":"wheels";
    dlg.dataset.visit=String(selected);
    dlg.dataset.pacing=String(next>=0);
    close.setAttribute("aria-pressed",String(study));
    entire.setAttribute("aria-pressed",String(!study));
    for(let i=0;i<buttons.length;i++){
      buttons[i].classList.toggle("nv-lit",!!(mask&(1<<i)));
      buttons[i].setAttribute("aria-current",String(study&&i===selected));
    }
    aid.textContent=next>=0?"停手":"连拂";
    keeper.hidden=!blessed||study||next>=0;
    const msg=!keeper.hidden?(!saved?"仅存本页":bank.resonanceActive?"七轮齐转":"东廊西头"):
      !saved?"七轮齐转，仅在本页保留。":
      bank.resonanceActive?"七轮齐转，愿你一路顺风。":
      study?"拖动看莲瓣，轻点转动经筒":
      next>=0?"从第一座拂到莲花印":
      playing?"已有 "+playing+" 座在转，拂过余下的经筒":
      v.silent()?"沿经筒横向轻划，让七轮一起转动":"沿经筒横向轻划，听七轮齐鸣";
    if(msg!==displayed){note.textContent=msg;displayed=msg}
  };
  const tick=(now:number)=>{
    if(!dlg.open)return;
    const dt=Math.max(0,Math.min(.1,(now-previous)*.001));previous=now;
    if(!document.hidden&&!document.querySelector("dialog.ys-postcard[open]")){
      if(next!==-1){
        time-=dt;
        if(time<=0){
          selected=next;
          stage.turnWheel(next,9.261);
          time+=.196;
          next=next===6?-1:next+1;
        }
      }
      if(received!==bank.resonanceTriggeredCount){
        received=bank.resonanceTriggeredCount;
        blessed=true;saved=true;
        void v.flush().then(ok=>{saved=ok});
      }
      paint();
    }
    frame=requestAnimationFrame(tick);
  };
  const view=(near:boolean,index=selected)=>{
    next=-1;
    selected=index;
    if(near)stage.studyWheel(index);
    else if(study)stage.viewDetail("wheels");
    study=near;
    paint();
  };
  entire.onclick=()=>view(false);
  close.onclick=()=>view(true);
  const play=(i:number)=>{
    if(study&&i!==selected){view(true,i);return}
    next=-1;selected=i;
    stage.turnWheel(i);paint();
  };
  buttons.forEach((b,i)=>b.onclick=()=>play(i));
  aid.onclick=()=>{
    if(next>=0)next=-1;
    else{
      time=study?.562:0;
      if(study)view(false);
      next=0;
    }
    paint();
  };
  screen.onpointerdown=e=>{
    if(finger!==-1||e.button!==0)return;
    finger=e.pointerId;next=-1;
    lastX=e.clientX;lastY=e.clientY;moved=false;
    screen.setPointerCapture(finger);
    if(!study){
      sweep=new BrushStroke((i,force,extra)=>{
        if(!extra)selected=i;
        stage.turnWheel(i,force,extra);
      });
      sweep.pass(stage.onWheelRail(e.clientX,e.clientY),e.timeStamp);
      // Reflect a tap during the input itself. The next presentation may
      // be delayed, especially when a second finger reaches the glass.
      paint();
    }
  };
  const slide=(e:PointerEvent)=>{
    if(e.pointerId!==finger)return;
    if(sweep){
      sweep.pass(stage.onWheelRail(e.clientX,e.clientY),e.timeStamp);
      paint();
      return;
    }
    const dx=e.clientX-lastX,dy=e.clientY-lastY;
    if(!moved&&Math.hypot(dx,dy)<6)return;
    moved=true;lastX=e.clientX;lastY=e.clientY;
    stage.detailGesture(-dx*3.18/innerWidth,dy*3.34/innerHeight);
  };
  screen.onpointermove=slide;
  const stop=()=>{finger=-1;sweep=null};
  screen.onpointerup=e=>{
    if(e.pointerId!==finger)return;
    slide(e);
    if(study&&!moved)play(selected);
    stop();
  };
  screen.onpointercancel=screen.onlostpointercapture=e=>{if(e.pointerId===finger)stop()};
  screen.onwheel=e=>{
    e.preventDefault();
    if(study)stage.detailGesture(0,0,Math.exp(-e.deltaY*.00084));
  };
  dlg.onkeydown=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
    if(/^[1-7]$/.test(e.key)){
      e.preventDefault();
      if(!e.repeat)play(Number(e.key)-1);
    }else if(e.key==="ArrowRight"||e.key==="ArrowLeft"){
      e.preventDefault();
      const i=(selected+(e.key==="ArrowRight"?1:6))%7;
      if(study)view(true,i);
      buttons[i].focus({preventScroll:true});selected=i;
    }else if(e.repeat&&(e.key==="Enter"||e.key===" "))e.preventDefault();
  };
  dlg.onclose=()=>{
    stop();cancelAnimationFrame(frame);
    stage.viewDetail(null);dlg.remove();
    if(meet)v.meet();
  };
  dlg.showModal();stage.viewDetail("wheels");paint();resize();
  frame=requestAnimationFrame(tick);
}
