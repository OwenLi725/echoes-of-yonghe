import {LanternHill,scenes,hasLight,hillCount} from "../rituals/lanternHill";
import type {SanctuaryStage} from "../scene/SanctuaryStage";
import {hillBars} from "../audio/hillNotes";
import {mountPictures,pitches} from "./hillPrint";
import {keepLotCard} from "./lotCard";
import "./lanternStudy.css";

interface Visit {
  seen:number;
  stage:SanctuaryStage;
  play:(i:number)=>void;
  music:()=>undefined|(()=>void);
  muted:()=>boolean;
  save:(v:number)=>Promise<boolean>;
  temporary:boolean;
}

const icon=(shape:string)=>`<svg width="24" height="24" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.58" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${shape}</svg>`;
const kin=[
  '<path d="M3 23Q16 -1 29 23H3Z M9 23Q16 9 23 23M7 16v-5m18 5v-5M5 27q4 -2 9 0t11 0"/>',
  '<path d="M6 27h22M12 27q7-6 3-11t5-8M17 21l7-6M14 16l-5-3M2 15q-1-5 3-5 2-5 7-1t2 6H2ZM12 7q2-5 6-3 6-4 9 3Zm7 10q-1-5 3-5 6-5 8 5z"/>',
  '<path d="M15 8q-2-5-7-4l3 5-6 4 4 2-2 4 6-2v-4q7 1 4 6-2 7-11 4M21 8C30 10 29 25 15 25Q6 25 3 20M13 6l3-4m-5 11h.1M15 29q13 0 14-11"/>',
  '<path d="m6 27 15-23 4 3L10 29 6 27Zm3-4 3 2M19 8l3 2M9 6q1 7-6 6 2-6 6-6M23 16q7-4 6 1t-8 6m-3-11h.3m-3 4h.3m-3 4h.3"/>',
  '<path d="M2 12h6q3-3 5 1-1 5 5 4Q20 5 29 3L22 14l6-3q0 8-6 9l6 6m-9-5 4 6m-4-6q-9-1-9-7l-8-2ZM15 10q-1-5-6-7l-2 4"/>'
].map(icon);
const lantern=icon('<path d="M11 5h10m-10 21h10M16 1v4m0 21v5M13 26v3m6-3v3M11 7Q1 16 11 23h10q10-7 0-16Z M14 7q-6 8 0 16m4-16q6 8 0 16M6 15h20"/>');
const close=icon('<path d="m8 8 16 16m0-16L8 24"/>');
const loop=icon('<path d="M6 17a10 10 0 1 1 4 8M6 8v9h9"/>');
const note=icon('<path d="M13 22V9l14-5v15m-14-5 14-5"/><ellipse cx="9" cy="23" rx="4" ry="3"/><ellipse cx="23" cy="20" rx="4" ry="3"/>');
const frame=icon('<path d="M5 8h22v16H5zM8 4v24M24 4v24M12 20l4-6 5 6m-2-8h1"/>');

export function borrowLight(visit:Visit){
  if(document.querySelector("dialog[open]"))return;
  const {stage}=visit,study=new LanternHill(visit.seen);
  const modal=document.createElement("dialog");
  modal.className="in-scene mh";
  modal.dataset.mode="hill";
  modal.setAttribute("aria-labelledby","mh-title");
  modal.innerHTML=`
    <div class="mh-space" role="group" tabindex="0" aria-label="五百罗汉山，移动灯光找出五处小景，左右键选择，回车键近看" autofocus></div>
    <div class="mh-shade" aria-hidden="true"></div>
    <header class="mh-head"><span>${lantern}</span><h2 id="mh-title">借灯看山</h2><b>法轮殿 · 五百罗汉山</b></header>
    <div class="mh-tools" role="group" aria-label="观察">
      <button data-less aria-label="缩小" title="缩小">−</button>
      <button data-whole title="看全山" aria-label="看全山">${loop}</button>
      <button data-more aria-label="放大" title="放大">＋</button>
    </div>
    <button class="mh-close" data-exit title="还灯离开" aria-label="还灯离开">${close}</button>
    <section class="mh-note">
      <div class="mh-rule"><i></i><b></b><i></i></div>
      <div class="mh-steps" role="group" aria-label="山中五景">
      ${scenes.map((s,i)=>`<button data-cast="${i}" title="${s.short}">${kin[i]}<span>${s.short}</span></button>`).join("")}
      </div>
      <div class="mh-text" aria-live="polite" aria-atomic="true">
        <b class="mh-poem"></b><h3></h3><p></p>
      </div>
      <div class="mh-controls">
        <button data-back>看全山</button>
        <button data-next class="mh-hot">循光找</button>
        <button data-tune>${note}<span>听满山</span></button>
        <button data-print>${frame}<span>存长卷</span></button>
      </div>
      <small class="mh-help"></small>
    </section>
    <div class="mh-pointer" aria-hidden="true"></div>
    <div class="mh-tip" role="status" hidden></div>`;
  document.body.append(modal);
  const find=<E extends HTMLElement=HTMLElement>(s:string)=>modal.querySelector<E>(s)!;
  const space=find(".mh-space"),cursor=find(".mh-pointer"),tip=find(".mh-tip");
  const row=Array.from(modal.querySelectorAll<HTMLButtonElement>("[data-cast]"));
  const label=find(".mh-rule b"),title=find(".mh-text h3"),words=find(".mh-text p"),subtitle=find(".mh-poem"),help=find(".mh-help");
  const back=find<HTMLButtonElement>("[data-back]"),next=find<HTMLButtonElement>("[data-next]"),
    tune=find<HTMLButtonElement>("[data-tune]"),print=find<HTMLButtonElement>("[data-print]");
  const lens=stage.mountHill();
  let cue=-1,preview=-1,last=0,announce=0,timer=0,playing=false,epoch=0;
  let mute:(()=>void)|undefined;
  let duration=0;
  const fit=()=>{
    if(modal.open)lens.frame(innerWidth,innerHeight,space.getBoundingClientRect());
  };
  const resize=new ResizeObserver(fit);
  function tell(message:string){
    clearTimeout(announce);
    tip.hidden=false;tip.textContent=message;
    announce=window.setTimeout(()=>{tip.hidden=true},2483);
  }
  function clearHover(){
    cursor.style.opacity="0";preview=-1;
  }
  function update(){
    const k=study.selected,far=k<0;
    const n=hillCount(study.seen),done=study.complete;
    const target=far?cue<0?study.next:cue:k;
    const detail=scenes[target];
    modal.dataset.selected=String(k);
    modal.dataset.seen=String(study.seen);
    modal.dataset.guide=String(cue);
    modal.dataset.playing=String(playing);
    label.textContent=done?"五景齐明":"已照见 "+n+" / 5";
    row.forEach((b,i)=>{
      const lit=hasLight(study.seen,i);
      b.classList.toggle("mh-lit",lit);
      b.setAttribute("aria-pressed",String(i===k||i===cue));
      b.setAttribute("aria-label",scenes[i].name+(lit?"，近看":"，找一找"));
    });
    subtitle.textContent=playing?"山中五音   ·   "+(detail?pitches[target]:"尾声"):
      far?"法轮殿   ·   五百罗汉山":detail.alloy+"铸   ·   "+pitches[k]+"音";
    title.textContent=far?cue>=0?"找一找"+detail.short:done?"一山五音":n===0?"灯从桥畔起":"再借一盏灯":detail.name;
    words.textContent=far?
      cue>=0?detail.hint:done?"石桥到塔顶，五处灯光连成一首曲子。听完，还能把山景装成长卷。":
      (n===0?"移灯照山，点一下小像。":"")+detail.hint:detail.story;
    back.hidden=far&&cue===-1&&!lens.enlarged;
    next.hidden=done&&cue===-1;
    next.textContent=!far?"寻下一景":cue>=0?"走近看":"照亮线索";
    tune.hidden=!done;
    tune.querySelector("span")!.textContent=playing?"停在这里":visit.muted()?"游五景":"听满山";
    print.hidden=far&&!done;
    print.querySelector("span")!.textContent=done?"存长卷":"存这一景";
    back.textContent="看全山";
    if(playing){
      back.hidden=next.hidden=print.hidden=true;
    }
    help.textContent=(visit.temporary?"仅本页留存 · ":"")+(playing?(visit.muted()?"已静音，随灯看山":"五种音色依次响起"):
      far?lens.enlarged?"拖动看山，点小像近看":"点图案找线索，双指可放大":"拖动转看，点图案可换景");
  }
  function stop(){
    playing=false;
    if(mute)mute();
    mute=undefined;
    cancelAnimationFrame(timer);
  }
  function retreat(){
    stop();clearHover();
    study.leave();cue=-1;lens.see();
    update();
  }
  function guide(i:number){
    if(!scenes[i])return;
    stop();clearHover();
    study.selected=-1;study.interest=cue=i;
    lens.guide(i);update();
  }
  function inspect(index:number){
    if(!scenes[index])return;
    stop();clearHover();
    const fresh=study.inspect(index);
    study.interest=index;cue=-1;
    lens.see(index);visit.play(index);update();
    if(fresh){
      const round=++epoch;
      if(study.complete)tell("五景齐明，听一曲山中五音");
      void visit.save(study.seen).then(ok=>{
        if(!ok&&modal.open&&round===epoch)tell("这次进度暂存在本页");
      });
    }
  }
  function changeSize(k:number,x?:number,y?:number){
    if(playing)stop();
    lens.magnify(k,x,y);clearHover();update();
  }
  function play(){
    if(playing){stop();update();return}
    if(!study.complete)return;
    clearHover();cue=-1;
    playing=true;mute=visit.music();
    last=-1;duration=performance.now();
    function move(){
      if(!playing||!modal.open)return;
      const t=(performance.now()-duration)/1000;
      let k=0;
      while(k+1<hillBars.length&&t>=hillBars[k+1])k++;
      if(k!==last){
        last=k;
        study.selected=study.interest=k<scenes.length?k:-1;
        lens.see(study.selected);update();
      }
      if(t>=17.813){stop();update();return}
      timer=requestAnimationFrame(move);
    }
    move();
  }
  function save(){
    const all=study.complete;
    if(!all&&study.selected<0)return;
    const which=all?[-1,0,1,2,3,4]:[study.selected];
    print.disabled=true;
    try{
      const pictures=stage.hillPrints(which);
      const card=mountPictures(pictures,all?-1:study.selected);
      const filename=all?"五百罗汉山":scenes[study.selected].name;
      keepLotCard(card,"雍和拾音·"+filename+".png");
      tell(all?"已绘成长卷，可在下载中查看":"画笺已备好，可在下载中查看");
    }catch{
      tell("这次没有印好，请稍后再试");
    }finally{
      print.disabled=false;
    }
  }
  row.forEach((b,i)=>b.onclick=()=>hasLight(study.seen,i)||cue===i?inspect(i):guide(i));
  next.onclick=()=>cue>=0?inspect(cue):guide(study.next);
  back.onclick=retreat;tune.onclick=play;print.onclick=save;
  find("[data-whole]").onclick=retreat;
  find("[data-less]").onclick=()=>changeSize(.711);
  find("[data-more]").onclick=()=>changeSize(1.435);
  find("[data-exit]").onclick=()=>modal.close();
  const fingers=new Map<number,{x:number;y:number}>();
  let moved=0;
  const pinch=()=>{
    const [a,b]=fingers.values();
    return b?Math.hypot(a.x-b.x,a.y-b.y):0;
  };
  const lamp=(e:PointerEvent)=>{
    const k=stage.shineOnHill(e.clientX,e.clientY,e.pointerType!=="mouse");
    if(study.selected<0){
      cursor.style.transform="translate3d("+e.clientX+"px,"+e.clientY+"px,0)";
      cursor.style.opacity="1";
      if(preview!==k||k===-1)cursor.classList.toggle("near",k!==-1);
      preview=k;
    }
    return k;
  };
  space.onpointerdown=e=>{
    if(e.pointerType==="mouse"&&e.button!==0)return;
    space.setPointerCapture(e.pointerId);
    if(playing){stop();update()}
    moved=fingers.size?77:0;
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    space.classList.add("mh-down");
    if(fingers.size===1)lamp(e);
  };
  space.onpointermove=e=>{
    if(playing)return;
    const p=fingers.get(e.pointerId);
    if(!p){
      if(study.selected<0&&e.pointerType==="mouse")lamp(e);
      return;
    }
    const dx=e.clientX-p.x,dy=e.clientY-p.y,old=pinch();
    p.x=e.clientX;p.y=e.clientY;
    moved+=Math.hypot(dx,dy);
    if(fingers.size>1){
      if(old>8&&pinch()>8){
        const [a,b]=fingers.values();
        changeSize(pinch()/old,(a.x+b.x)/2,(a.y+b.y)/2);
      }
      return;
    }
    if(moved>=5)lens.twist(dx,dy);
    lamp(e);
  };
  const forget=(e:PointerEvent)=>{
    fingers.delete(e.pointerId);
    if(fingers.size===0)space.classList.remove("mh-down");
  };
  space.onpointerup=e=>{
    if(!fingers.has(e.pointerId))return;
    forget(e);
    if(fingers.size||moved>11)return;
    const i=lamp(e);
    if(study.selected>=0)return;
    if(i>=0)inspect(i);
    else if(cue>=0){lens.guide(cue);tell("顺着灯光看，也可以点“走近看”")}
    else if(!study.complete)tell(scenes[study.next].hint);
  };
  space.onpointerleave=clearHover;
  space.onpointercancel=space.onlostpointercapture=forget;
  space.addEventListener("wheel",e=>{
    e.preventDefault();
    changeSize(Math.exp(-Math.max(-120,Math.min(120,e.deltaY))*.0031),e.clientX,e.clientY);
  },{passive:false});
  modal.onkeydown=e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
      const i=study.turn(e.key==="ArrowLeft"?-1:1);
      if(hasLight(study.seen,i))inspect(i);
      else guide(i);
      space.focus({preventScroll:true});
    }else if(e.key==="Enter"||e.key===" "){
      if(e.target!==space&&e.target!==modal)return;
      if(cue!==-1)inspect(cue);
      else if(study.selected!==-1)retreat();
      else if(study.complete)play();
      else guide(study.next);
    }else if(e.key==="+"||e.key==="=")changeSize(1.45);
    else if(e.key==="-")changeSize(.69);
    else if(e.key==="Home")retreat();
    else if(e.key==="Escape"&&(cue>=0||study.selected>=0||playing||lens.enlarged))retreat();
    else return;
    e.stopPropagation();e.preventDefault();
  };
  function onVisibility(){
    if(document.hidden&&playing){stop();update()}
  }
  document.addEventListener("visibilitychange",onVisibility);
  window.addEventListener("resize",fit);
  modal.onclose=()=>{
    stop();
    document.removeEventListener("visibilitychange",onVisibility);
    window.removeEventListener("resize",fit);
    resize.disconnect();clearTimeout(announce);
    stage.releaseHill();modal.remove();
  };
  update();modal.showModal();fit();resize.observe(space);
}
