import {RitualClock} from "../rituals/ritualClock";
import "./northernRoom.css";
import "./offerRoom.css";
import type {SanctuaryStage} from "../scene/SanctuaryStage";
import type {ShrineLens} from "../scene/ritualView";

interface Visit {
  stage:SanctuaryStage;
  quiet:boolean;
  capture(label:string):void;
  sound(cue:"lift"|"fire"|"waft"|"prayer"):void;
  offered():Promise<boolean>;
}
const lenses:Record<ShrineLens,string>={incense:"敬香",ding:"观鼎",lions:"狮足",turret:"双檐"};
const note:Record<ShrineLens,string>={
  ding:"朝冠耳向外翻卷，鼎盖像一座小小的亭子。",
  lions:"鼎腹下的三只狮子，托起了整座铜鼎。",
  turret:"从六扇火焰门往里望，能望见对面的天光。",
  incense:""
};
import {shutter as glyph,exit as cross} from "./visitBar";
const track=["请香","点香","轻摆","三拜","入炉"];
const captions=[
  ["从香架取三炷香","请香"],
  ["将香头靠近莲花灯","点香"],
  ["左右轻划，让明火熄灭","轻摆"],
  ["双手持香，静心一拜","第一拜"],
  ["缓缓起身，再拜一次","第二拜"],
  ["最后一拜，将香安放入炉","第三拜"],
  ["清香已入炉，愿此刻安宁。","礼成"]
];
const movement=["请香","灯火引香","留一点红","一拜","二拜","三拜","安放入炉"];

export function visitCenser(v:Visit){
  const stage=v.stage;
  const dlg=document.createElement("dialog");
  dlg.className="nv offerings in-scene";
  dlg.dataset.mode="incense";
  dlg.setAttribute("aria-label","铜鼎前的三炷香");
  const views=(Object.keys(lenses) as ShrineLens[]);
  dlg.innerHTML=`
    <div class="nv-image"></div>
    <header class="nv-head">
      <h2>三炷清香</h2>
      <nav class="nv-nav" aria-label="敬香与观鼎">
        ${views.map(l=>`<button data-view="${l}">${lenses[l]}</button>`).join("")}
      </nav>
      <div class="nv-actions">
        <button data-photo aria-label="拍照">${glyph}</button>
        <button data-exit aria-label="关闭">${cross}</button>
      </div>
    </header>
    <section class="nv-dock">
      <div class="of-course" aria-hidden="true">${track.map(t=>`<span>${t}</span>`).join("")}</div>
      <div class="of-next">
        <p role="status"></p>
        <button class="nv-primary" data-advance data-testid="incense-take-btn" autofocus>请香</button>
      </div>
    </section>`;
  document.body.append(dlg);
  const session=stage.startOffering();
  const at=(s:string)=>dlg.querySelector<HTMLElement>(s)!;
  const head=at(".nv-head"),dock=at(".nv-dock"),status=at("[role=status]"),screen=at(".nv-image");
  const steps=Array.from(dlg.querySelectorAll<HTMLElement>(".of-course span"));
  const next=at("[data-advance]") as HTMLButtonElement;
  const clock=new RitualClock();
  let lens:ShrineLens="incense",frame=0,last="",received=false,soundAt=0;
  let saved=true;
  const beats=["从香架取香","将香头靠近莲花灯","轻轻一摆，留下红色香火","静心一拜","再拜","三拜","把三炷香安放入炉"];
  const resizing=()=>{
    if(dlg.open)stage.frameDetail(head.getBoundingClientRect().bottom+3,
      innerHeight-dock.getBoundingClientRect().top+7,innerHeight);
  };
  const observer=new ResizeObserver(resizing);
  observer.observe(head);observer.observe(dock);
  const paint=()=>{
    const incense=lens==="incense",moving=session.moving,order=session.order;
    const stageNo=session.tick>=6?4:Math.min(3,moving?order-1:order);
    const id=[lens,moving,stageNo,order].join(".");
    if(last===id)return;
    last=id;
    dlg.dataset.view=lens;
    dlg.dataset.ready=String(!moving);
    dlg.dataset.step=session.step;
    for(const name of views)at("[data-view="+name+"]").setAttribute("aria-pressed",String(lens===name));
    steps.forEach((s,i)=>s.dataset.state=i<stageNo||session.done?"passed":i===stageNo?"present":"");
    const [message,cta]=captions[order];
    status.textContent=incense?moving?beats[session.tick>=6?6:order-1]:received&&!saved?"清香已入炉，仅在本页保留。":message:note[lens];
    next.textContent=incense?moving?movement[session.tick>=6?6:order-1]:cta:"回香案";
    next.dataset.testid=incense&&order===0?"incense-take-btn":"incense-next-btn";
    next.setAttribute("aria-disabled",String(incense&&moving));
    resizing();
  };
  const go=(l:ShrineLens)=>{
    if(l===lens)return;
    lens=l;
    clock.restart();
    session.paused=lens!=="incense";
    stage.viewDetail(lens);
    paint();
  };
  for(const l of views)at("[data-view="+l+"]").onclick=()=>go(l);
  const advance=()=>{
    if(lens!=="incense"){go("incense");return}
    if(session.done){dlg.close();return}
    if(session.start()){
      clock.restart();
      next.style.setProperty("--of-progress","0%");
      paint();
    }
  };
  next.onclick=advance;
  at("[data-photo]").onclick=()=>v.capture(lens==="incense"?"三炷清香":"御制铜鼎");
  at("[data-exit]").onclick=()=>dlg.close();
  const cue=()=>{
    const when=[.302,1.831,2.421,3.349,4.349,5.349];
    const t=session.tick;
    while(soundAt<when.length&&t>=when[soundAt]){
      v.sound(soundAt===0?"lift":soundAt===1?"fire":soundAt===2?"waft":"prayer");soundAt++;
    }
  };
  const animate=(now:number)=>{
    if(!dlg.open)return;
    const dt=clock.read(now,document.hidden||!!document.querySelector("dialog.ys-postcard[open]"));
    if(dt>0&&session.moving&&!session.paused){
      if(session.update(dt,v.quiet)&&!received){
        received=true;
        void v.offered().then(ok=>{
          if(!dlg.open||ok)return;
          saved=false;last="";paint();
        });
      }
      cue();
      paint();
      const sweep=session.stop===8?Math.min(1,(session.tick-5)/3):session.tick-(session.stop-1);
      next.style.setProperty("--of-progress",Math.round(sweep*100)+"%");
    }
    frame=requestAnimationFrame(animate);
  };
  let finger=-1,x=0,y=0,moved=false,travel=0,waft=false;
  screen.onpointerdown=e=>{
    if(finger!==-1||e.button!==0)return;
    finger=e.pointerId;x=e.clientX;y=e.clientY;
    moved=false;travel=0;
    waft=lens==="incense"&&session.step==="wave"&&!session.moving;
    screen.setPointerCapture(finger);
  };
  screen.onpointermove=e=>{
    if(e.pointerId!==finger)return;
    const dx=e.clientX-x,dy=e.clientY-y;
    if(!moved&&Math.hypot(dx,dy)<6)return;
    moved=true;
    if(waft){
      travel+=Math.abs(dx);
      if(travel>=Math.min(89,innerWidth*.162)&&!session.moving)advance();
    }else stage.detailGesture(-dx*(lens==="incense"?2.83:1.32)/innerWidth,dy*3.14/innerHeight);
    x=e.clientX;y=e.clientY;
  };
  screen.onpointerup=e=>{
    if(e.pointerId!==finger)return;
    finger=-1;
    if(!moved&&lens==="incense"&&!session.done)advance();
  };
  screen.onpointercancel=screen.onlostpointercapture=e=>{if(e.pointerId===finger)finger=-1};
  screen.onwheel=e=>{
    e.preventDefault();
    stage.detailGesture(0,0,Math.exp(-e.deltaY*.00084));
  };
  dlg.onkeydown=e=>{
    if(e.metaKey||e.altKey||e.ctrlKey||e.isComposing)return;
    if(e.key.startsWith("Arrow")){
      e.preventDefault();
      stage.detailGesture(e.key==="ArrowLeft"?-.1:e.key==="ArrowRight"?.1:0,
        e.key==="ArrowDown"?-.127:e.key==="ArrowUp"?.127:0);
    }else if(e.key===" "||e.key==="Enter"){
      if(e.repeat){e.preventDefault();return}
      if(e.target===next||!(e.target instanceof HTMLButtonElement)){
        e.preventDefault();advance();
      }
    }
  };
  document.addEventListener("visibilitychange",clock.restart);
  dlg.onclose=()=>{
    document.removeEventListener("visibilitychange",clock.restart);
    observer.disconnect();
    cancelAnimationFrame(frame);
    stage.endOffering();
    dlg.remove();
  };
  dlg.showModal();paint();frame=requestAnimationFrame(animate);
}
