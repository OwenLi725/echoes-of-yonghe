import "./northernRoom.css";
import "./skyVisit.css";
import type {SanctuaryStage} from "../scene/SanctuaryStage";
import type {TimeOfDay,WeatherType} from "../types/sanctuary";
import {stories,scrolls,type Scroll} from "../rituals/starPaths";
import {NightTrace} from "./skyTrace";
import {laySilk,showBook,seasonTabs} from "./skyBook";
import {exit,shutter} from "./visitBar";

interface Visit{
  stage:SanctuaryStage;
  quiet:boolean;
  done(i:Scroll):boolean;
  complete(i:Scroll):Promise<boolean>;
  sound(i:number):void;
  photo(title:string):void;
  restore():{timeOfDay:TimeOfDay;weather:WeatherType};
}
type XY={x:number;y:number};
const arrow='<svg width="16" height="20" viewBox="0 0 16 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m11 4-6 6 6 6"/></svg>';
const book='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true"><path d="M2 4q5-1.5 10 1.5Q17 2.5 22 4v15q-6-1-10 1.1Q7.5 17 2 19ZM12 5v15M5 8l4 .7M5 11l4 .7M5 14l4 .7M19 8l-4 .7M19 11l-4 .7M19 14l-4 .7"/></svg>';
const view='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2"/><path d="M1 12h6m10 0h6M12 1v6m0 10v6"/></svg>';
const seasonCount=["还没落笔","已收一卷","已收两卷","已收三卷","四时齐了"];
const between=(a:XY,b:XY)=>Math.hypot(b.x-a.x,b.y-a.y);

export function skyVisit(v:Visit){
  const {stage,done,quiet}=v,scope=stage.nightView;
  const dlg=document.createElement("dialog");
  dlg.className="nv in-scene sky-visit";
  dlg.setAttribute("aria-labelledby","sw-title");
  dlg.innerHTML=`
    <div class="sw-field nv-image">
      <div class="sw-lines"></div>
      <div class="sw-lens"></div>
    </div>
    <header class="nv-head">
      <div class="sw-left">
        <button data-return hidden>${arrow}<span>云台</span></button>
        <b class="sw-progress"></b>
      </div>
      <h2 id="sw-title">四时观星</h2>
      <div class="nv-actions">
        <button data-book aria-label="四时星簿">${book}<span>星簿</span><b></b></button>
        <button data-photo aria-label="拍照">${shutter}</button>
        <button data-exit aria-label="关闭">${exit}</button>
      </div>
    </header>
    <div class="sw-side" role="group" aria-label="调整视野">
      <button data-plus aria-label="放大">＋</button>
      <button data-centre aria-label="回到原处" title="回到原处">${view}</button>
      <button data-minus aria-label="缩小">−</button>
    </div>
    <div class="sw-mount nv-dock">
      <p>拖动镜筒，选一季看星</p>
      <nav aria-label="选一个夜晚">${seasonTabs(done)}</nav>
    </div>
    <section class="sw-guide nv-dock" hidden>
      <div class="sw-caption">
        <h3></h3>
        <p role="status"></p>
      </div>
      <div class="sw-tools">
        <button data-look>只看星空</button>
        <button data-hint>指给我看</button>
        <button data-song hidden>听星音</button>
        <button data-retry hidden>再连一次</button>
        <button data-sheet class="nv-primary" hidden>看星笺</button>
        <button data-next class="nv-primary" hidden>下一季</button>
      </div>
    </section>
    <button data-recall hidden>回到星图</button>
    <div class="sw-blink" hidden></div>`;
  laySilk(dlg);
  document.body.append(dlg);
  const get=(s:string)=>dlg.querySelector<HTMLElement>(s)!;
  const act=(n:string)=>get("[data-"+n+"]") as HTMLButtonElement;
  const title=get("h2"),head=get(".nv-head"),side=get(".sw-side"),mount=get(".sw-mount");
  const controls=get(".sw-guide"),cap=get("h3"),note=get("[role=status]"),progress=get(".sw-progress");
  const surface=get(".sw-field"),pass=get(".sw-blink");
  const tiles=scrolls.map(i=>act("scroll='"+i+"'"));
  const back=act("return"),hint=act("hint"),again=act("retry"),album=act("book"),sheet=act("sheet");
  const next=act("next"),song=act("song"),recall=act("recall");
  const trace=new NightTrace(get(".sw-lines"),scope,choose);
  let scene:Scroll=scrolls.find(j=>!done(j))??0;
  let n=0,ghost=0,finished=false,direct=false,justSky=false,unsafe=false;
  let hearing=-1,melody=-1,wait=0,last=performance.now(),flashAt=0;
  let seq=0,raf=0,blind=0,showing:HTMLDialogElement|null=null;
  let area={w:innerWidth,h:innerHeight,top:0,left:0,bottom:0,right:0};
  const now=()=>stories[scene];
  const freeFingers=new Map<number,XY>();
  let primary=-1,slid=false,started=-1,writing=false,prev={x:0,y:0},first=prev,scale=0;

  function fit(){
    if(!dlg.open||justSky)return;
    const panel=(scope.active?controls:mount).getBoundingClientRect();
    dlg.style.setProperty("--sw-h",panel.height+"px");
    const top=head.getBoundingClientRect().bottom+4;
    const margin=side.getBoundingClientRect();
    const flat=margin.width>margin.height;
    const low=flat?Math.min(panel.top,margin.top):panel.top;
    const foot=innerHeight-low+7;
    const reserve=!flat&&scope.active&&margin.width?innerWidth-margin.left+7:0;
    area={w:innerWidth,h:innerHeight,top,left:0,bottom:foot,right:reserve};
    stage.frameDetail(top,foot,area.h);
    scope.resize(area);
    side.style.top=(top+Math.max(1,low-top)*.5)+"px";
    if(scope.active)trace.update(area,ghost,direct,justSky,hearing);
  }
  function hush(){
    melody=hearing=-1;
    song.textContent="听星音";song.setAttribute("aria-pressed","false");
  }
  function press(j:number){
    hearing=j;
    flashAt=performance.now()+697;
    const s=now();
    v.sound(s.air[j]??(j+2)%7);
  }
  function status(msg?:string){
    const count=scrolls.filter(done).length;
    album.querySelector("b")!.textContent=count+"/4";
    tiles.forEach((b,k)=>b.dataset.won=String(done(k as Scroll)));
    progress.textContent=count?seasonCount[count]:"望山云台";
    if(!scope.active){
      title.textContent="四时观星";
      return;
    }
    const s=now();
    title.textContent=s.season+" · "+s.name;
    dlg.dataset.progress=String(n);
    dlg.dataset.complete=String(finished);
    dlg.dataset.season=String(scene);
    dlg.dataset.saved=String(!unsafe);
    progress.textContent=n+" / "+s.n;
    cap.textContent=finished?unsafe?"只留在这一页":s.title:now().names[n];
    note.textContent=msg??(finished?s.learn:n?s.clue[n]:"点亮"+s.names[0]+"，再依次连起星星");
    hint.hidden=finished;
    again.hidden=song.hidden=sheet.hidden=next.hidden=!finished;
    next.textContent=count===4?"四时合卷":"下一季";
  }
  function shades(){
    if(quiet)return;
    clearTimeout(blind);
    pass.hidden=true;
    // A short blink at the eyepiece conceals the change of clock.
    void pass.offsetWidth;
    pass.hidden=false;
    blind=window.setTimeout(()=>{pass.hidden=true},661);
  }
  function clear(){
    for(const id of [...freeFingers.keys()]){
      if(surface.hasPointerCapture(id))surface.releasePointerCapture(id);
    }
    primary=started=-1;freeFingers.clear();writing=slid=false;scale=0;
    ghost=n;trace.rubber(n);
  }
  function showGuides(on:boolean){
    justSky=!on;
    dlg.classList.toggle("sw-empty",justSky);
    recall.hidden=!justSky;
    if(justSky){
      hush();clear();recall.focus({preventScroll:true});
      scope.resize({w:innerWidth,h:innerHeight,top:0,bottom:0,left:0,right:0},quiet);
    }else{
      fit();
      back.focus({preventScroll:true});
    }
    trace.update(area,ghost,direct,justSky,hearing);
  }
  function start(j:Scroll){
    clear();hush();seq++;wait=0;
    n=ghost=0;
    scene=j;finished=direct=false;
    dlg.classList.remove("sw-empty");
    recall.hidden=true;justSky=false;
    mount.hidden=true;back.hidden=controls.hidden=false;
    dlg.dataset.mode="chart";
    stage.liftInstrument(j,area);
    trace.load();status();fit();
    trace.update(area,0,false,false);
    back.focus({preventScroll:true});
    shades();
  }
  function returnToDeck(){
    clear();hush();seq++;
    ghost=n=0;finished=justSky=direct=false;
    trace.forget();
    const {timeOfDay,weather}=v.restore();
    stage.closeInstrument(timeOfDay,weather,false);
    dlg.classList.remove("sw-empty");
    mount.hidden=false;back.hidden=controls.hidden=recall.hidden=true;
    dlg.dataset.mode="deck";
    status();fit();
    tiles[scene].focus({preventScroll:true});
    shades();
  }
  function hear(){
    if(melody>=0){hush();return}
    melody=0;wait=0;
    song.setAttribute("aria-pressed","true");song.textContent="停下";
  }
  function commit(count:number){
    if(count<=n||finished)return;
    const s=now();
    n=ghost=Math.min(count,s.n);
    direct=false;
    if(n===s.n){
      const order=++seq;
      const first=!done(scene);
      finished=true;
      scope.reveal(true,quiet);
      const saved=v.complete(scene);
      status(first?"收进星簿了 · 福慧 +5":undefined);
      if(first)wait=1.97;
      saved.then(ok=>{
        if(!dlg.open||order!==seq)return;
        unsafe=!ok;
        if(!ok)status();
      },()=>{
        if(!dlg.open||order!==seq)return;
        unsafe=true;status();
      });
    }else status();
    fit();
  }
  function choose(index:number){
    if(!scope.active||justSky||showing)return;
    clear();hush();
    if(index<0||index>=now().hip.length)return;
    if(!finished&&index>=now().n)return;
    if(!trace.knots[index].visible){scope.face(index,quiet)}
    if(index===n&&!finished){press(index);commit(index+1);return}
    if(index<n||finished){press(index);return}
    status("这是"+now().names[index]+"，先找"+now().names[n]+"。");
  }
  function viewBook(){
    clear();hush();
    if(showing)return;
    const actual=scope.active?scene:scrolls.find(j=>done(j))??0;
    showing=showBook(actual,done,j=>{
      showing=null;
      if(dlg.open&&j!==null)start(j);
    });
  }
  function direction(x:number,y:number,f=1){
    if(scope.active){
      scope.turn(x,y,f);
      direct=false;
    }else{
      if(x||y)stage.exploreInstrument(x,y);
      if(f!==1)stage.detailGesture(0,0,f);
    }
  }
  function original(){
    if(scope.active)scope.reset(quiet);
    else stage.viewInstrument();
  }
  function draw(){
    if(!dlg.open)return;
    const stamp=performance.now(),dt=Math.min(.123,(stamp-last)/1000);
    last=stamp;
    if(scope.active&&!showing){
      if(melody>=0){
        wait-=dt;
        if(wait<=0&&melody<now().n){
          press(melody++);
          wait=melody===now().n?1.478:.715;
        }else if(wait<=0)hush();
      }else{
        if(wait>0){
          wait-=dt;if(wait<=0&&finished)status();
        }
        if(hearing>=0&&stamp>=flashAt)hearing=-1;
      }
      trace.update(area,ghost,direct,justSky,hearing);
    }
    raf=requestAnimationFrame(draw);
  }
  for(const j of scrolls)tiles[j].onclick=()=>start(j);
  act("exit").onclick=()=>dlg.close();
  act("photo").onclick=()=>v.photo(scope.active?now().name:"望山云台");
  album.onclick=sheet.onclick=viewBook;
  back.onclick=returnToDeck;
  next.onclick=()=>{
    if(scrolls.every(done)){viewBook();return}
    for(let j=1;j<=4;j++){
      const k=(scene+j)%4 as Scroll;
      if(!done(k)){start(k);return}
    }
  };
  again.onclick=()=>start(scene);
  act("centre").onclick=original;
  act("plus").onclick=()=>direction(0,0,1.311);
  act("minus").onclick=()=>direction(0,0,1/1.311);
  act("look").onclick=()=>showGuides(false);recall.onclick=()=>showGuides(true);
  song.onclick=hear;
  hint.onclick=()=>{
    clear();hush();direct=true;
    if(!trace.knots[n].visible)scope.reset(quiet);
    status("点一下金圈里的"+now().names[n]);
  };
  const point=(e:PointerEvent)=>({x:e.clientX,y:e.clientY});
  function down(e:PointerEvent){
    if(e.button!==0||showing||freeFingers.size>=2)return;
    const pos=point(e);
    freeFingers.set(e.pointerId,pos);
    surface.setPointerCapture(e.pointerId);
    if(freeFingers.size===2){
      const [a,b]=freeFingers.values();
      scale=between(a,b);slid=true;
      writing=false;ghost=n;trace.rubber(n);
      return;
    }
    primary=e.pointerId;
    first=prev=pos;slid=false;ghost=n;
    started=scope.active&&!justSky?trace.at(pos):-1;
    writing=started>=0&&!finished&&(started===n||started===n-1);
    if(writing){
      hush();
      // Preview the entire stroke until release. A cancelled drag awards
      // neither a discovery nor progress, including the final syllable.
      if(started===n){press(n);ghost++}
      trace.rubber(ghost,pos);
    }
  }
  function move(e:PointerEvent){
    if(!freeFingers.has(e.pointerId))return;
    const p=point(e);
    freeFingers.set(e.pointerId,p);
    if(freeFingers.size===2){
      const [a,b]=freeFingers.values();
      const size=between(a,b);
      if(scale>14&&size>14)direction(0,0,size/scale);
      scale=size;
      return;
    }
    if(primary!==e.pointerId)return;
    if(!slid&&between(first,p)>6)slid=true;
    if(writing){
      if(slid){
        const k=trace.next(prev,p,ghost);
        for(;ghost<k;ghost++)press(ghost);
        trace.rubber(ghost,p);
      }
    }else if(slid)direction(p.x-prev.x,p.y-prev.y);
    prev=p;
  }
  surface.onpointerdown=down;
  surface.onpointermove=move;
  surface.onpointerup=e=>{
    if(!freeFingers.has(e.pointerId))return;
    move(e);
    if(freeFingers.size===2){clear();return}
    const hit=started,drag=slid,finish=writing,total=ghost;
    clear();
    if(finish)commit(total);
    else if(!drag&&hit>=0)choose(hit);
  };
  surface.onpointercancel=surface.onlostpointercapture=e=>{
    if(freeFingers.has(e.pointerId))clear();
  };
  surface.onwheel=e=>{
    e.preventDefault();
    if(e.deltaY&&!writing)direction(0,0,Math.exp(Math.max(-.4,Math.min(.4,-.0027*e.deltaY))));
  };
  surface.ondblclick=e=>{
    if(!scope.active||trace.at({x:e.clientX,y:e.clientY})<0)original();
  };
  dlg.onkeydown=e=>{
    if(showing||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
    const key=e.key;
    if(/^[1-8]$/.test(key)){
      e.preventDefault();if(e.repeat||justSky)return;
      const i=Number(key)-1;
      if(!scope.active){if(i<4)start(i as Scroll)}
      else choose(i);
      return;
    }
    if(key==="ArrowLeft"||key==="ArrowRight"||key==="ArrowUp"||key==="ArrowDown"){
      e.preventDefault();
      direction(key==="ArrowLeft"?30:key==="ArrowRight"?-30:0,key==="ArrowUp"?27:key==="ArrowDown"?-27:0);
    }
    if(key==="-"||key==="+"||key==="="||key==="0"){
      e.preventDefault();
      if(key==="0")original();
      else direction(0,0,key==="-"?.882:1.134);
    }
  };
  // Handle Escape while we own the top level. Each press moves one
  // level back even after a sequence of Escapes with no intervening click.
  function stepBack(e:Event){
    if(!dlg.open||showing||!scope.active||!e.cancelable)return;
    e.preventDefault();
    if(justSky)showGuides(true);
    else returnToDeck();
  }
  function escape(e:KeyboardEvent){
    if(e.key!=="Escape"||e.isComposing||!dlg.open||showing)return;
    if(e.repeat){e.preventDefault();return}
    stepBack(e);
  }
  document.addEventListener("keydown",escape,true);
  dlg.oncancel=stepBack;
  function visibility(){
    if(document.hidden){clear();hush()}
  }
  const observer=new ResizeObserver(fit);
  observer.observe(controls);observer.observe(mount);observer.observe(head);
  function resize(){
    clear();
    if(justSky)scope.resize({w:innerWidth,h:innerHeight,top:0,bottom:0,left:0,right:0});
    else fit();
  }
  document.addEventListener("visibilitychange",visibility);
  window.addEventListener("resize",resize);
  dlg.onclose=()=>{
    clear();hush();seq++;
    showing?.close();
    observer.disconnect();
    document.removeEventListener("keydown",escape,true);
    document.removeEventListener("visibilitychange",visibility);
    window.removeEventListener("resize",resize);
    clearTimeout(blind);
    cancelAnimationFrame(raf);
    const {timeOfDay,weather}=v.restore();
    stage.closeInstrument(timeOfDay,weather,true);
    dlg.remove();
  };
  dlg.dataset.mode="deck";
  stage.viewInstrument();
  dlg.showModal();status();fit();
  tiles[scene].focus({preventScroll:true});
  raf=requestAnimationFrame(draw);
}
