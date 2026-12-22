import "./northernRoom.css";
import "./starRoom.css";
import type {SanctuaryStage} from "../scene/SanctuaryStage";
import {StarDial,advance,bandOf,dipper,nudge,notch,type Band,type Trace} from "../rituals/sevenStars";
import {visitBar,frameVisit} from "./visitBar";

interface Visit{
  stage:SanctuaryStage;
  dial:StarDial;
  quiet:boolean;
  complete():Promise<boolean>;
  sound(i:number):void;
  turn(b:Band):void;
  vault():void;
  photo(title:string):void;
}

const rings=[2,1,0] as const;
const terms=["内环","中环","外环"];
const reverse='<svg viewBox="0 0 32 32" width="23" height="23" fill="none" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor" aria-hidden="true"><path d="M5.5 5.5v8h8"/><path d="M6 13a10.8 10.8 0 1 1 .7 8.2"/></svg>';

export function starRoom(v:Visit){
  const {dial,stage}=v;
  const dlg=document.createElement("dialog");
  dlg.className="nv in-scene star-room";
  dlg.setAttribute("aria-labelledby","star-title");
  dlg.innerHTML=`
    <div class="nv-image"></div>
    <header class="nv-head">
      <div class="st-count" aria-live="polite"><span></span> <b></b></div>
      <h2 id="star-title">北斗星盘</h2>
      ${visitBar}
    </header>
    <div class="st-thread" hidden aria-hidden="true"></div>
    <section class="nv-dock">
      <p role="status"></p>
      <div class="st-controls" role="group" aria-label="转动星环">
        <button data-turn="-1" title="左方向键" aria-label="逆时针转一格">${reverse}</button>
        ${rings.map((i,j)=>`<button data-band="${i}" title="数字键 ${j+1}" aria-label="${terms[i]}"><i></i>${terms[i]}</button>`).join("")}
        <button data-turn="1" title="右方向键" aria-label="顺时针转一格">${reverse}</button>
      </div>
      <div class="st-register" role="group" aria-label="北斗七星" hidden>
        ${dipper.map((p,i)=>`<button data-star="${i}" title="数字键 ${i+1}">${p.name}</button>`).join("")}
      </div>
      <div class="st-ends">
        <button data-hint>给我提示</button>
        <button data-replay hidden>重新排星</button>
        <button data-listen hidden>听七星</button>
        <button data-rise hidden>升起浑仪</button>
        <button data-drawer>夜色小匣</button>
      </div>
    </section>`;
  document.body.append(dlg);
  const find=(s:string)=>dlg.querySelector<HTMLElement>(s)!;
  const act=(s:string)=>find("[data-"+s+"]") as HTMLButtonElement;
  const surface=find(".nv-image"),message=find("[role=status]"),focus=find(".st-thread");
  const status=find(".st-count span"),count=find(".st-count b"),title=find("h2");
  const play=find(".st-controls"),register=find(".st-register");
  const rise=act("rise"),guide=act("hint"),replay=act("replay"),listen=act("listen"),drawer=act("drawer");
  const move=Array.from(dlg.querySelectorAll<HTMLButtonElement>("[data-turn]"));
  const choices=rings.map(i=>act("band='"+i+"'"));
  const stars=dipper.map((_,i)=>act("star='"+i+"'"));
  let lifted=dial.solved,openBox=false,saved=true,hint=false,heard=-1,next=-1,noEarlier=0;
  let minY=0,maxY=0;
  let raf=0,timer=0,op=0,stored=0,prior=performance.now(),passed=0;
  let finger=-1,previous:Trace|undefined,tilt=0,slid=false,lastX=0,lastY=0;
  const resize=frameVisit(dlg,stage,()=>v.photo(lifted?"七星浑仪":"北斗星盘"));
  const measure=()=>{
    if(!dlg.open)return;
    resize();
    minY=find(".nv-head").getBoundingClientRect().bottom+3;
    maxY=find(".nv-dock").getBoundingClientRect().top-3;
  };
  const safe=(p:{visible:boolean;x:number;y:number})=>p.visible&&p.x>34&&p.x<innerWidth-34&&p.y>minY+12&&p.y<maxY-12;
  const listenTo=(i:number)=>{
    heard=i;
    stage.lightStar(i);
    if(i>=0)v.sound(i);
    focus.hidden=i<0;
    if(i>=0)focus.textContent=dipper[i].name;
    stars.forEach((a,j)=>a.setAttribute("aria-pressed",String(j===i)));
  };
  const hush=()=>{
    next=-1;listenTo(-1);
    clearTimeout(timer);
  };
  function paint(line=""){
    const done=dial.solved;
    const i=dial.selected;
    dlg.dataset.solved=String(done);
    dlg.dataset.where=lifted?"globe":"dial";
    dlg.dataset.band=String(i);
    dlg.dataset.locked=String(dial.count);
    title.textContent=lifted?"七星浑仪":"北斗星盘";
    status.textContent=done?"七星归位":"星珠归位";
    count.textContent=dial.count+" / 7";
    play.hidden=guide.hidden=done;
    register.hidden=listen.hidden=!lifted;
    rise.hidden=replay.hidden=!done;
    drawer.classList.toggle("nv-primary",done);
    rise.textContent=lifted?"看星盘":"升起浑仪";
    listen.textContent=next<0?"听七星":"停一下";
    for(const [j,b] of choices.entries()){
      const k=rings[j];
      b.disabled=dial.locked(k);
      b.setAttribute("aria-pressed",String(i===k&&!done));
      b.setAttribute("aria-label",terms[k]+(b.disabled?"已归位":""));
    }
    const by=nudge(dial.position[i]);
    const tip=terms[i]+(by>0?"顺时针":"逆时针")+"再转 "+Math.abs(by)+" 格";
    const msg=lifted?"拖动看浑仪，点星名听一听":
      done?"七星归位，夜色小匣已打开":hint?tip:"沿圆环拖动，让星珠落进金圈";
    message.textContent=!saved?"已在本页完成，浏览器暂时无法保存":line||msg;
    measure();
  }
  function change(raised:boolean){
    hush();lifted=raised;
    stage.watchStars(dial,raised);
    paint();
  }
  function sequence(delay=0){
    listenTo(-1);
    next=0;noEarlier=performance.now()+delay;
    paint();
  }
  const resetDrag=()=>{
    if(finger>=0&&surface.hasPointerCapture(finger))surface.releasePointerCapture(finger);
    finger=-1;previous=undefined;dial.cancel();
  };
  function activate(i:Band){
    if(!dial.choose(i))return;
    hint=false;paint();
  }
  function seat(value:number){
    if(dial.solved||!Number.isFinite(value))return;
    const i=dial.selected;
    const from=dial.position[i];
    const just=dial.settle(value);
    if(notch(from)!==notch(dial.position[i]))v.turn(i);
    if(just){
      hint=false;
      const indices=dipper.map((p,k)=>p.band===i?k:-1).filter(k=>k>=0);
      v.sound(indices[0]);
      if(!dial.solved){
        paint(terms[i]+"归位了，再转"+terms[dial.selected]);
      }else{
        const id=++op;
        const attempt=++stored;
        void v.complete().catch(()=>false).then(ok=>{
          if(dlg.open&&stored===attempt&&!ok){saved=false;paint()}
        });
        if(!v.quiet)timer=window.setTimeout(()=>{
          if(id!==op||!dlg.open||!dial.solved)return;
          change(true);sequence(731);
        },1194);
        paint();
      }
    }else paint();
  }
  function step(by:number){
    resetDrag();
    if(!dial.solved)seat(dial.position[dial.selected]+by);
  }
  function single(i:number){
    if(!lifted)return;
    if(!safe(stage.starPoint(i)))stage.watchStars(dial,true);
    next=-1;listenTo(i);
    paint(i<4?"天枢、天璇、天玑、天权，是斗身":"玉衡、开阳、摇光，是斗柄");
  }
  for(const a of choices)a.onclick=()=>{resetDrag();activate(Number(a.dataset.band) as Band)};
  for(const a of move)a.onclick=()=>step(Number(a.dataset.turn));
  for(const [i,b] of stars.entries())b.onclick=()=>single(i);
  guide.onclick=()=>{hint=!hint;paint()};
  listen.onclick=()=>{
    if(next<0){
      stage.watchStars(dial,true);
      sequence(v.quiet?0:618);
    }else{hush();paint()}
  };
  rise.onclick=()=>{op++;change(!lifted)};
  replay.onclick=()=>{
    resetDrag();op++;dial.reset();hint=false;change(false);
    move[0].focus({preventScroll:true});
  };
  drawer.onclick=()=>{openBox=true;dlg.close()};
  surface.onpointerdown=e=>{
    if(finger!==-1||e.button!==0||!e.isPrimary)return;
    if(!lifted){
      if(dial.solved)return;
      const p=stage.onDial(e.clientX,e.clientY);
      if(!p)return;
      const i=bandOf(Math.hypot(p.x,p.z));
      if(i===null||dial.locked(i))return;
      activate(i);
      previous=p;tilt=dial.position[i];
    }else{
      hush();paint();
    }
    lastX=e.clientX;lastY=e.clientY;
    slid=false;
    finger=e.pointerId;surface.setPointerCapture(finger);
  };
  const drag=(e:PointerEvent)=>{
    if(finger!==e.pointerId)return;
    const dx=e.clientX-lastX,dy=e.clientY-lastY;
    if(!slid&&Math.hypot(dx,dy)<4)return;
    lastX=e.clientX;lastY=e.clientY;slid=true;
    if(lifted){
      stage.detailGesture(-dx*2.15/innerWidth,dy*2.691/innerHeight);
      return;
    }
    const p=stage.onDial(e.clientX,e.clientY);
    if(!p||Math.hypot(p.x,p.z)<.062){previous=undefined;return}
    if(previous){
      tilt+=advance(previous,p);dial.drag(tilt);
    }
    previous=p;
  };
  surface.onpointermove=drag;
  surface.onpointerup=e=>{
    if(finger!==e.pointerId)return;
    drag(e);finger=-1;
    if(lifted){
      if(!slid){
        let near=-1,d=34;
        for(let i=0;i<7;i++){
          const p=stage.starPoint(i);
          const r=Math.hypot(p.x-e.clientX,p.y-e.clientY);
          if(safe(p)&&r<d){near=i;d=r}
        }
        if(near>=0)single(near);
      }
      return;
    }
    if(slid)seat(tilt);
    else if(previous){
      const i=dial.selected;
      // A touch on a place for a star nudges that band by one division.
      const p=previous;
      const touch=dipper.some(q=>i===q.band&&Math.hypot(q.x-p.x,q.z-p.z)<.099);
      if(touch)step(Math.sign(nudge(dial.position[i])));
      else paint(terms[i]+"已选中，拖动或用两侧箭头转动");
    }
    previous=undefined;
  };
  surface.onlostpointercapture=surface.onpointercancel=e=>{if(e.pointerId===finger)resetDrag()};
  surface.onwheel=e=>{
    e.preventDefault();
    if(lifted)stage.detailGesture(0,0,Math.exp(-e.deltaY*.001));
  };
  dlg.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
    if(/^[1-7]$/.test(e.key)){
      e.preventDefault();if(e.repeat)return;
      const k=Number(e.key)-1;
      if(lifted)single(k);
      else if(k<3&&!dial.solved){resetDrag();activate(rings[k])}
    }else if(e.key==="ArrowRight"||e.key==="ArrowLeft"){
      e.preventDefault();
      const d=e.key==="ArrowRight"?1:-1;
      if(lifted)stage.detailGesture(.108*d,0);
      else if(!e.repeat)step(d);
    }
  };
  const animate=(now:number)=>{
    if(!dlg.open)return;
    const dt=Math.min(.112,(now-prior)/1000);prior=now;
    if(lifted&&next>=0&&now>=noEarlier){
      passed-=dt;
      if(passed<=0){
        if(next<7){
          listenTo(next);next++;
          passed=next===4?1.045:next===7?1.437:.67;
          paint(heard<4?"斗身 · "+dipper[heard].name:"斗柄 · "+dipper[heard].name);
        }else{hush();passed=0;paint()}
      }
    }else passed=0;
    if(heard>=0){
      const p=stage.starPoint(heard);
      focus.hidden=!safe(p);
      focus.classList.toggle("st-under",p.y<minY+57);
      focus.style.transform=`translate(${Math.round(p.x)}px,${Math.round(p.y)}px)`;
    }
    raf=requestAnimationFrame(animate);
  };
  surface.ondblclick=()=>{if(lifted)stage.watchStars(dial,true)};
  const hide=()=>{
    if(document.hidden){resetDrag();if(lifted)hush();paint()}
  };
  dlg.onclose=()=>{
    op++;hush();resetDrag();cancelAnimationFrame(raf);
    document.removeEventListener("visibilitychange",hide);
    window.removeEventListener("resize",measure);
    stage.watchStars(null);dlg.remove();
    if(openBox)v.vault();
  };
  document.addEventListener("visibilitychange",hide);
  window.addEventListener("resize",measure);
  dlg.showModal();
  stage.watchStars(dial,lifted);paint();
  raf=requestAnimationFrame(animate);
}
