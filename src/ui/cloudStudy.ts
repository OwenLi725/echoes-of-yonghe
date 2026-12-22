import {forms,formText,type Form} from "../rituals/cloudScroll";
import {hasForm,SunThread,lightCount,pathFor,type Arc} from "../rituals/sunThread";
import {lightLength} from "../audio/cloudChimes";
import {printCloud} from "./cloudPrint";
import {inscription} from "./lotCard";
import {saveInk} from "./saveInk";
import type {SanctuaryStage} from "../scene/SanctuaryStage";
import "./cloudStudy.css";

type Visit={
  stage:SanctuaryStage;quiet:boolean;seen:number;temporary:boolean;
  save:(v:number)=>Promise<boolean>;muted:()=>boolean;
  play:(form:Form,n:number,pan:number)=>void;music:()=>undefined|(()=>void);
};
const icon=(d:string)=>`<svg viewBox="0 0 32 32" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const back=icon("M11 6 3 15l8 9M4 15h15a8 8 0 0 1 8 8v3");
const exit=icon("m7 7 18 18M7 25 25 7");
const scroll=icon("M5 5v23M27 5v23M5 8h22M5 24h22M16 12v8m-4-4 4 4 4-4");
const pearl=icon("M7 20q-5-5 1-13q-1 7 4 5Q18 7 16 2q9 6 5 12 4 0 4-5 8 14-8 20Q6 29 5 21m6 0a5 5 0 1 0 10 0 5 5 0 1 0-10 0M14 20l1-1");
const loop=icon("M7 10A11 11 0 1 1 5 20M7 4v7h7");
const marks:Record<Form,string>={
  column:"M11 3h10v26H11zM7 3h18M7 29h18M6 24c-6-6 21-6 20-12q0-3-3-4M6 17C1 11 24 10 25 6M7 28q3-3 10-4t9-5",
  earth:"M2 22q4-4 7 0t7 0t7 0t7 0M2 27q4-4 7 0t7 0t7 0t7 0M2 16q5-11 11-3t12-2l-5-2 6-4v3l4 2-1 5-5-1",
  profile:"M5 9l7 2-3-6 10 6h5l4 5 1 4-3 1-6-2-5 3 8 2 3-1-2 4-9-1-5-8-6 3 6-7ZM19 14h1M24 2l-6 5V3M3 27l5-3",
  stride:"M3 18q0-8 6-7 4-9 10-1 7-3 8 5 6 3-1 6H4q-4 0-1-3M8 26h12m-5-9q-4-4 1-6t6 5M23 25h5",
  rain:"M3 15q-2-6 5-7 4-7 9 0 9-4 9 4 7 2 1 6H6q-4 0-3-3ZM11 13q2-5 5-2t5 0M11 21l-4 6M19 21l-4 6M26 21l-4 6",
  front:"M16 6a10 10 0 1 1-.01 0M16 11a5 5 0 1 0 .01 0M4 3l5 6M28 3l-5 6M6 27l3-3M26 27l-3-3M1 16h4M27 16h4M16 1v3m0 24v3"
};
const roman="一二三四五六";

export function seekClouds(visit:Visit){
  if(document.querySelector("dialog[open]"))return;
  const book=new SunThread(visit.seen);
  const modal=document.createElement("dialog");
  modal.className="in-scene fl";
  modal.dataset.mode="cloud";
  modal.setAttribute("aria-labelledby","fl-title");
  modal.innerHTML=`
    <div class="fl-air" tabindex="0" role="group" autofocus
      aria-label="金漆木雕。方向键选龙，回车近看，空格引光。拖动或轻点发光处也可以。"></div>
    <div class="fl-vignette" aria-hidden="true"></div>
    <header class="fl-heading"><i>${pearl}</i><h2 id="fl-title">引光寻龙</h2><span>照佛楼</span></header>
    <button type="button" class="fl-close" title="离开照佛楼" aria-label="离开照佛楼" data-leave>${exit}</button>
    <div class="fl-projection" aria-hidden="true">
      <div class="fl-pilot" hidden><i></i><b></b></div>
    </div>
    <div class="fl-zoom" role="group" aria-label="看龙首" hidden>
      <button type="button" data-shrink aria-label="缩小">−</button>
      <button type="button" data-reset aria-label="回正">${loop}</button>
      <button type="button" data-grow aria-label="放大">＋</button>
    </div>
    <section class="fl-paper">
      <div class="fl-count"><i></i><span>楠木云龙</span><b></b><i></i></div>
      <div class="fl-set" role="group" aria-label="云龙六式">
        ${forms.map(f=>`<button type="button" data-form="${f}"><i>${icon(marks[f])}</i><span>${formText[f].name}</span></button>`).join("")}
      </div>
      <div class="fl-prompt" aria-live="polite" aria-atomic="true"><h3></h3><p></p></div>
      <div class="fl-thread" aria-hidden="true">${forms.map(()=>"<i></i>").join("")}</div>
      <div class="fl-actions">
        <button type="button" class="fl-main" data-go></button>
        <button type="button" data-again hidden>${loop}再引一次</button>
        <button type="button" data-print hidden>${scroll}<span></span></button>
        <button type="button" data-all hidden>${back}看全龛</button>
      </div>
      <div class="fl-help"></div>
    </section>
    <output class="fl-note" role="status" hidden></output>`;
  document.body.append(modal);
  const get=<E extends HTMLElement=HTMLElement>(s:string)=>modal.querySelector<E>(s)!;
  const air=get(".fl-air"),pointer=get(".fl-pilot"),note=get(".fl-note"),counter=get(".fl-count b");
  const title=get("h3"),hint=get(".fl-prompt p"),help=get(".fl-help"),zoom=get(".fl-zoom");
  const main=get<HTMLButtonElement>("[data-go]"),again=get("[data-again]"),all=get("[data-all]");
  const print=get<HTMLButtonElement>("[data-print]");
  const choices=[...modal.querySelectorAll<HTMLButtonElement>("[data-form]")];
  const points=[...modal.querySelectorAll(".fl-thread i")];
  const lens=visit.stage.mountLight(book);
  let muted:(()=>void)|undefined;
  let auto=false,playing=false,stopAt=0,mark=0,cue=false,saveProblem=visit.temporary;
  let pointerId=-1,px=0,py=0,pressedAt=0,total=0,timer=0,frame=0;
  let field=air.getBoundingClientRect();
  const fit=()=>{
    if(!modal.open)return;
    field=air.getBoundingClientRect();
    lens.frame(innerWidth,innerHeight,field);
  };
  const watcher=new ResizeObserver(fit);
  function tell(s:string){
    clearTimeout(timer);note.hidden=false;note.textContent=s;
    timer=window.setTimeout(()=>{note.hidden=true},2786);
  }
  function stop(){
    muted?.();muted=undefined;
    auto=playing=false;
    pointerId=-1;book.lift();
  }
  function paint(){
    const mode=book.mode,look=mode==="seek",draw=mode==="guide",near=mode==="admire",full=mode==="festival";
    const ready=book.complete;
    const f=book.suggested,data=formText[f];
    modal.dataset.phase=mode;
    modal.dataset.step=String(book.step);
    modal.dataset.focus=f;
    counter.textContent=lightCount(book.seen)+" / 6";
    for(const [i,button] of choices.entries()){
      const done=hasForm(book.seen,forms[i]);
      button.setAttribute("aria-pressed",String(!full&&forms[i]===f));
      button.dataset.seen=String(done);
      button.setAttribute("aria-label",formText[forms[i]].name+(done?"，已引光":"，看线索"));
    }
    points.forEach((p,k)=>p.setAttribute("data-lit",String(k<book.step||full)));
    pointer.hidden=!(draw||look&&cue)||auto;
    title.textContent=full?"云起 · 六式合鸣":draw?data.name+" · 第"+roman[book.step]+"点":near?data.name:
      ready&&!cue?"六式已齐":"寻"+data.name;
    hint.textContent=full?"一脉光从供桌升起，九十九条云龙次第相应。":near?data.verse:
      draw?book.step?"沿着金鳞，把光送到下一点。":"从龙尾亮处起，依次划过六点。":
      ready&&!cue?"再看一条龙，或听六段曲子在一处相逢。":data.clue;
    main.textContent=look?ready&&!cue?"六式合鸣":"近看"+data.name:draw?auto?"暂停引光":"随光描一遍":
      near?ready?"六式合鸣":"再找一条":playing?"停下合奏":"重听一遍";
    main.setAttribute("aria-pressed",String(auto||playing));
    all.hidden=look&&!cue;
    again.hidden=!near;
    print.hidden=!(near||full);
    print.querySelector("span")!.textContent=full?"存长卷":"留画";
    zoom.hidden=!near;
    help.textContent=(saveProblem?"只在本页 · ":"")+(full?visit.muted()?"已静音，仍可看光":"六段合为一曲":
      near?"拖动转看，滚轮可放大":draw?auto?"随光走完，随时可以接手":"也可逐点轻触，或按空格":
      cue?"点光圈，近看这一式":"点木雕找龙，点图纹看提示");
  }
  function choose(f?:Form){
    stop();
    book.choose(f);cue=!!f;
    lens.center(cue);
    paint();
  }
  function enter(a:Arc,repeat=false){
    stop();cue=false;
    book.find(a,repeat);lens.center();
    visit.play(a.form,0,a.mount.at[0]*.086);
    paint();
  }
  function concert(){
    stop();
    if(!book.concert())return;
    cue=false;lens.center();
    muted=visit.music();playing=true;stopAt=performance.now()+lightLength*1000;
    paint();
  }
  function advance(){
    const arc=book.selected!;
    const p=arc.beads[arc.stops[book.step-1]];
    visit.play(arc.form,book.step,p[0]*.102);
    if(book.mode==="admire"){
      stop();
      lens.center();
      if((visit.seen&book.seen)!==book.seen){
        const mask=book.seen;
        visit.save(mask).then(ok=>{
          if(ok)visit.seen|=mask;
          saveProblem=!ok||visit.temporary;
          if(!modal.open)return;
          if(!ok)tell("未能写入本机，记录暂存在这一页。");
          paint();
        }).catch(()=>{saveProblem=true;if(modal.open){tell("记录暂存在本页。");paint()}});
      }
    }
    paint();
  }
  function go(){
    if(book.mode==="seek"){
      if(book.complete&&!cue)concert();
      else enter(book.hint);
    }else if(book.mode==="guide"){
      auto=!auto;mark=performance.now()+317;book.lift();
      paint();
    }else if(book.mode==="admire"){
      if(book.complete)concert();
      else choose();
    }else if(playing){
      muted?.();muted=undefined;playing=false;paint();
    }else concert();
  }
  function tick(now:number){
    if(!modal.open)return;
    if(!document.hidden&&auto&&now>=mark){
      mark=now+(visit.quiet?354:723);
      if(book.advance())advance();
    }
    if(playing&&now>stopAt){muted?.();muted=undefined;playing=false;paint()}
    if(!pointer.hidden){
      const spot=book.goal??book.hint.beads.at(-1)!;
      const {x,y}=lens.project(spot);
      // The next point may still be outside the hall during a pan. Bring
      // its halo in on the real carving and leave room for the widest pulse.
      const distance=Math.min(x-field.left,field.right-x,y-field.top,field.bottom-y);
      const size=Math.max(0,Math.min(1,(distance-1.6)/28));
      pointer.style.transform=size>0?
        "translate3d("+x.toFixed(2)+"px,"+y.toFixed(2)+"px,0) scale("+size.toFixed(3)+")":
        "translate3d(0,0,0) scale(0)";
    }
    frame=requestAnimationFrame(tick);
  }
  choices.forEach((b,i)=>b.onclick=()=>{
    const f=forms[i];
    if(hasForm(book.seen,f)||book.mode==="seek"&&book.suggested===f&&cue)enter(pathFor(f));
    else choose(f);
  });
  main.onclick=go;
  all.onclick=()=>choose();
  again.onclick=()=>enter(book.selected!,true);
  get("[data-leave]").onclick=()=>modal.close();
  get("[data-shrink]").onclick=()=>lens.zoomBy(.793);
  get("[data-grow]").onclick=()=>lens.zoomBy(1.261);
  get("[data-reset]").onclick=()=>lens.center();
  // Keep just the last mounting for a second download. It is private
  // to this visit and invalidates when the inscription changes at midnight.
  let mounting:{key:string,blob:Blob}|undefined;
  print.onclick=async()=>{
    print.disabled=true;
    const text=get("[data-print] span"),label=text.textContent;
    const many=book.mode==="festival",form=book.suggested;
    try{
      const date=new Date(),name="照佛楼 · "+(many?"云龙六式":formText[form].name)+".png";
      const key=name+inscription(date);
      if(mounting?.key!==key){
        text.textContent="装裱中";
        await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
        if(!modal.open)return;
        const sheets=visit.stage.dragonPlates(many?[...forms]:[form]);
        const image=printCloud(sheets,date);
        sheets.clear();
        const blob=await new Promise<Blob|null>(done=>image.toBlob(done,"image/png"));
        if(!modal.open)return;
        if(!blob)throw Error("No paper");
        mounting={key,blob};
      }
      saveInk(mounting.blob,name);
    }catch{if(modal.open)tell("未能装裱，请稍后再试。")}
    finally{print.disabled=false;text.textContent=label;paint()}
  };
  function pass(e:PointerEvent){
    if(lens.trace(e.clientX,e.clientY,e.pointerType!=="mouse"))advance();
  }
  air.onpointerdown=e=>{
    if(e.button!==0||pointerId!==-1)return;
    air.focus({preventScroll:true});
    if(auto){auto=false;paint()}
    pointerId=e.pointerId;px=e.clientX;py=e.clientY;total=0;pressedAt=performance.now();
    air.setPointerCapture(e.pointerId);
    if(book.mode==="guide")pass(e);
    else lens.explore(px,py);
  };
  air.onpointermove=e=>{
    if(e.pointerId!==pointerId){
      if(pointerId<0&&e.pointerType==="mouse")lens.explore(e.clientX,e.clientY);
      return;
    }
    const dx=e.clientX-px,dy=e.clientY-py;
    px=e.clientX;py=e.clientY;
    total+=Math.hypot(dx,dy);
    if(book.mode==="guide")pass(e);
    else if(book.mode==="admire")lens.spin(dx,dy);
    else lens.explore(px,py);
  };
  function cancel(e:PointerEvent){
    if(pointerId!==e.pointerId)return;
    pointerId=-1;book.lift();lens.rest();
  }
  air.onpointerup=e=>{
    if(pointerId!==e.pointerId)return;
    const x=e.clientX,y=e.clientY;
    if(book.mode==="seek"&&total<14&&performance.now()-pressedAt<934){
      const pick=lens.pick(x,y,e.pointerType!=="mouse");
      if(pick)enter(pick);
      else{cue=true;lens.center(true);paint()}
    }else if(book.mode==="guide"&&Math.hypot(px-x,py-y)>.1)pass(e);
    cancel(e);
  };
  air.onpointercancel=air.onlostpointercapture=cancel;
  air.onpointerleave=()=>{if(pointerId<0)lens.rest()};
  air.addEventListener("wheel",e=>{
    if(book.mode!=="admire")return;
    e.preventDefault();lens.zoomBy(Math.exp(-Math.sign(e.deltaY)*.155));
  },{passive:false});
  modal.onkeydown=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
      const i=(forms.indexOf(book.suggested)+(e.key==="ArrowLeft"?-1:1)+forms.length)%forms.length;
      choose(forms[i]);air.focus({preventScroll:true});
    }else if((e.key===" "||e.key==="Enter")&&(e.target===air||e.target===modal)){
      if(!e.repeat){
        if(book.mode==="guide"){auto=false;if(book.advance())advance()}
        else go();
      }
    }else if(book.mode==="admire"&&(e.key==="+"||e.key==="="||e.key==="-")){
      lens.zoomBy(e.key==="-"?.79:1.266);
    }else if(e.key==="Home"||e.key==="Escape"&&(cue||book.mode!=="seek")){
      choose();air.focus({preventScroll:true});
    }else return;
    e.preventDefault();e.stopPropagation();
  };
  const idle=()=>{
    if(document.hidden){stop();paint()}
  };
  document.addEventListener("visibilitychange",idle);
  window.addEventListener("resize",fit);
  modal.onclose=()=>{
    mounting=undefined;
    stop();clearTimeout(timer);watcher.disconnect();cancelAnimationFrame(frame);
    window.removeEventListener("resize",fit);
    document.removeEventListener("visibilitychange",idle);
    visit.stage.releaseLight();modal.remove();
  };
  paint();modal.showModal();fit();watcher.observe(air);
  frame=requestAnimationFrame(tick);
}
