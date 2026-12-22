import {RitualClock} from "../rituals/ritualClock";
import {blends,TeaService,type TeaSound} from "../rituals/teaService";
import {openTeaMark} from "./teaMark";
import glaze from "../assets/palace/teaGlazes.webp?inline";

export interface TeaTable{
  onTeaSession:(visit:TeaService|null)=>void;
  onTeaSound:TeaSound;
  onTeaComplete:(blend:number)=>number;
  onOpenFocusFromTea:()=>void;
}

export function teaTable(root:HTMLElement,signal:AbortSignal,cb:TeaTable,close:()=>void,count:number,quiet:boolean){
  const visit=new TeaService(count,quiet,cb.onTeaSound);
  cb.onTeaSession(visit);
  const wrap=document.createElement("section");
  wrap.className="pine-tea";
  wrap.style.setProperty("--tea-foil",`url("${glaze}")`);
  wrap.innerHTML=`
    <button class="tea-air" tabindex="-1" type="button" aria-label="轻点茶具"></button>
    <div class="tea-corner"><span>松风茶亭</span><b></b></div>
    <div class="tea-slip">
      <div class="tea-blends" role="group" aria-label="挑选茶叶">
        ${blends.map((blend,i)=>`<button type="button" data-infusion="${i}" aria-pressed="${!i}">
          <i style="background-position:100% ${i*50}%"></i>
          <span>${blend.label}</span></button>`).join("")}
      </div>
      <div class="tea-readout">
        <div class="tea-beats"><i></i><i></i><i></i></div>
        <div class="tea-mark"><div role="progressbar" aria-label="斟茶进度" aria-valuemax="100" aria-valuemin="0"><i></i></div>
          <span></span></div>
      </div>
      <div class="tea-description">
        <p id="ys-tea-desc" aria-live="polite"></p>
        <div id="ys-tea-actions">
          <button type="button" class="tea-keep">看茶笺</button>
          <button type="button" class="tea-main" autofocus>温壶注泉</button>
          <button type="button" class="tea-leave">离座</button>
        </div>
      </div>
    </div>`;
  root.appendChild(wrap);
  const el=<T extends HTMLElement=HTMLElement>(selector:string)=>wrap.querySelector<T>(selector)!;
  const main=el<HTMLButtonElement>(".tea-main");
  const air=el<HTMLButtonElement>(".tea-air");
  const name=el(".tea-corner b");
  const desc=el("#ys-tea-desc");
  const progress=el("[role=progressbar]");
  const measure=el(".tea-mark span"),fill=el(".tea-mark i");
  const stages=Array.from(wrap.querySelectorAll<HTMLElement>(".tea-beats i"));
  const menu=Array.from(wrap.querySelectorAll<HTMLButtonElement>("[data-infusion]"));
  const clock=new RitualClock();
  let last="",shown=-1,frame=-1,focusAfter=false;
  let down:{node:HTMLButtonElement;id:number;start:number;last:number;moved:boolean;began:number;startLevel:number;pour:boolean;ready:boolean}|null=null;
  let pressed=false,spaceAt=0,spacePour=false,startLevel=0;
  const draw=()=>{
    const {step,state,blend,canAct}=visit;
    const k=state.breathsCompleted;
    const key=[step,k,blend,canAct,visit.pouring].join("-");
    const percent=Math.round(visit.level*100);
    if(percent!==shown){
      measure.textContent=percent+"%";
      progress.setAttribute("aria-valuenow",String(percent));
      fill.style.transform=`scaleX(${visit.level})`;
      shown=percent;
    }
    if(key===last)return;
    last=key;
    wrap.dataset.brew=step;
    wrap.classList.toggle("running",visit.pouring);
    name.textContent=visit.infusion.label+" · "+state.completedCount+" 盏";
    for(const [i,m] of menu.entries())m.setAttribute("aria-pressed",String(i===blend));
    for(const [i,m] of stages.entries())m.classList.toggle("filled",i<k);
    air.setAttribute("aria-label",step==="steep"?"按住茶壶斟茶":step==="warm"?"提起茶壶":"左右拖动转杯");
    let label="温壶注泉",words="挑一款茶，等一声水响。";
    if(step==="steep"){
      label=visit.pouring?"松手停水":!canAct?"正在斟茶":"按住斟茶";
      words=canAct?"按住壶身斟茶，也可以轻点两次。":"水声渐细，等茶汤落稳。";
    }else if(step==="sip"){
      label=canAct?["捧起闻香","尝一口","饮尽还盏"][k]:"稍候";
      words=canAct?["捧起茶盏，闻一闻茶香。","左右转杯，细看杯沿的花纹。","再尝一口，看看盏底藏着什么。"][k]:
        ["茶已斟好，慢慢捧起。","松针摇动，听见风了吗？","放下茶盏，等一等回甘。"][k];
    }else if(step==="complete"){
      label="静坐";words=visit.infusion.note;
    }
    if(desc.textContent!==words)desc.textContent=words;
    if(main.textContent!==label)main.textContent=label;
    const waiting=!canAct&&step!=="complete";
    if(waiting&&document.activeElement===main)focusAfter=true;
    main.disabled=waiting;
    if(!waiting&&focusAfter){
      focusAfter=false;
      const active=document.activeElement;
      if(!active||active===document.body||active===root.closest("dialog")||active===main){
        (step==="complete"?el(".tea-keep"):main).focus({preventScroll:true});
      }
    }
  };
  const tap=()=>{
    if(signal.aborted)return;
    if(visit.step==="complete"){
      close();
      cb.onOpenFocusFromTea();
    }else{
      clock.restart();visit.tap();draw();
    }
  };
  for(const [i,m] of menu.entries())m.onclick=()=>{visit.select(i);draw()};
  let date=0;
  el(".tea-leave").onclick=close;
  el(".tea-keep").onclick=()=>{if(date)openTeaMark(pane,visit.blend,date)};
  const cancel=()=>{
    if(down?.node.hasPointerCapture(down.id))down.node.releasePointerCapture(down.id);
    down=null;
    pressed=false;
    visit.release();
    draw();
  };
  for(const node of [air,main]){
    node.addEventListener("pointerdown",e=>{
      if(down||pressed||e.button!==0||!e.isPrimary)return;
      node.setPointerCapture(e.pointerId);
      const pour=visit.step==="steep";
      down={node,id:e.pointerId,start:e.clientX,last:e.clientX,moved:false,began:performance.now(),startLevel:visit.level,pour,ready:visit.canAct||visit.step==="complete"};
      if(pour){clock.restart();visit.press();draw()}
    });
    node.addEventListener("pointermove",e=>{
      if(!down||e.pointerId!==down.id||visit.step==="steep")return;
      if(Math.abs(e.clientX-down.start)>5)down.moved=true;
      if(down.moved&&node===air)visit.rotate((e.clientX-down.last)*6/Math.min(innerWidth,680));
      down.last=e.clientX;
    });
    node.addEventListener("pointerup",e=>{
      if(!down||e.pointerId!==down.id)return;
      // A short press before the host has raised the pot is a tap.
      // Releasing after a sustained pour must never sip or pour again.
      const click=down.ready&&!down.moved&&(!down.pour||visit.step==="steep"&&
        (performance.now()-down.began<230||visit.level===down.startLevel));
      cancel();
      if(click&&(node===main||visit.step!=="complete"))tap();
    });
    node.addEventListener("pointercancel",cancel);
    node.addEventListener("lostpointercapture",e=>{if(down&&e.pointerId===down.id)cancel()});
    node.addEventListener("click",e=>{if(e.detail===0&&!pressed&&!(node===air&&visit.step==="complete"))tap()});
    node.addEventListener("contextmenu",e=>e.preventDefault());
  }
  const pane=root.closest("dialog")!;
  pane.addEventListener("keydown",e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.code==="ArrowLeft"||e.code==="ArrowRight"){
      e.preventDefault();
      const d=e.code==="ArrowLeft"?-1:1;
      if(visit.step==="warm"){
        visit.select((visit.blend+3+d)%3);
        draw();
        if(menu.includes(document.activeElement as HTMLButtonElement))menu[visit.blend].focus();
      }else visit.rotate(d*.256);
    }
    if(e.code==="Enter"&&e.repeat)e.preventDefault();
    if(e.code==="Space"&&document.activeElement===main){
      e.preventDefault();
      if(e.repeat||pressed||down)return;
      pressed=true;spaceAt=performance.now();spacePour=visit.step==="steep";startLevel=visit.level;
      if(visit.step==="steep"){clock.restart();visit.press();draw()}
    }
  },{signal});
  window.addEventListener("keyup",e=>{
    if(!pressed||e.code!=="Space")return;
    e.preventDefault();
    const quick=spacePour?visit.step==="steep"&&(performance.now()-spaceAt<230||visit.level===startLevel):
      visit.canAct||visit.step==="complete";
    cancel();
    if(quick)tap();
  },{signal});
  window.addEventListener("blur",cancel,{signal});
  document.addEventListener("visibilitychange",()=>{clock.restart();cancel()},{signal});
  const run=(now:number)=>{
    if(signal.aborted||!pane.open)return;
    const dt=clock.read(now,document.hidden||!!document.querySelector("dialog.ys-postcard[open]"));
    const done=dt>0&&visit.tick(dt);
    if(done)date=cb.onTeaComplete(visit.blend);
    draw();
    frame=requestAnimationFrame(run);
  };
  signal.addEventListener("abort",()=>{
    cancelAnimationFrame(frame);
    visit.close();
    cb.onTeaSession(null);
    wrap.remove();
  },{once:true});
  draw();
  main.focus({preventScroll:true});
  frame=requestAnimationFrame(run);
}
