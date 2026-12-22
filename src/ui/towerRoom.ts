import "./northernRoom.css";
import "./towerRoom.css";
import {computeBellStrikePower} from "../rituals/tactileRituals";
import {DrumRound,type Stroke} from "../rituals/towerMusic";
import type {TowerKind} from "../world/towerPlan";
import type {SanctuaryStage} from "../scene/SanctuaryStage";

interface TowerPlayer {
  stage:SanctuaryStage;
  muted():boolean;
  photo(name:string):void;
  bell(power:number):void;
  drum(hit:Stroke):void;
}
import {shutter,exit as close} from "./visitBar";

export function visitTower(visit:TowerPlayer,kind:TowerKind){
  const {stage}=visit;
  const isBell=kind==="bell",name=isBell?"东楼晨钟":"西楼暮鼓";
  const dialog=document.createElement("dialog");
  dialog.className="nv in-scene paired-tower";
  dialog.dataset.mode=kind;
  dialog.setAttribute("aria-labelledby","tower-title");
  dialog.innerHTML=`
    <div class="nv-image"></div>
    <header class="nv-head">
      <h2 id="tower-title">${name}</h2>
      <div class="nv-actions">
        <button data-photo aria-label="拍照">${shutter}</button>
        <button data-exit aria-label="关闭" title="走下楼梯">${close}</button>
      </div>
    </header>
    <section class="nv-dock">
      <p role="status" aria-live="polite"></p>
      ${isBell?`
        <div class="tower-line">
          <input aria-label="钟槌拉距" type="range" min="15" max="100" step="1" value="68" id="ys-bell-slider">
          <button id="ys-bell-strike-btn" class="nv-primary" autofocus>松手撞钟</button>
        </div>
      `:`
        <div class="drum-pattern" hidden></div>
        <div class="tower-line">
          <button id="ys-drum-center-btn" class="nv-primary" autofocus>鼓心</button>
          <button id="ys-drum-rim-btn">鼓边</button>
          <button data-follow aria-pressed="false">跟着敲</button>
        </div>
      `}
    </section>
  `;
  document.body.append(dialog);
  function find<E extends HTMLElement=HTMLElement>(css:string){return dialog.querySelector<E>(css)!}
  const head=find(".nv-head"),dock=find(".nv-dock"),grip=find(".nv-image");
  const message=find("[role=status]");
  const say=(s:string)=>{message.textContent=s+(visit.muted()?" · 已静音":"")};
  const frame=()=>{
    if(dialog.open)stage.frameDetail(head.getBoundingClientRect().bottom+3,innerHeight-dock.getBoundingClientRect().top+4,innerHeight);
  };
  const observer=new ResizeObserver(frame);
  observer.observe(head);observer.observe(dock);
  find("[data-photo]").onclick=()=>visit.photo(name);
  find("[data-exit]").onclick=()=>dialog.close();
  let raf=0,timer=0;
  dialog.onclose=()=>{
    observer.disconnect();
    window.cancelAnimationFrame(raf);
    window.clearTimeout(timer);
    if(isBell)stage.pullBell(0);
    stage.viewDetail(null);
    dialog.remove();
  };
  if(isBell){
    const slider=find<HTMLInputElement>("#ys-bell-slider");
    const strike=find("#ys-bell-strike-btn");
    let initial=0,startX=0,capture:number|null=null,recent=-Infinity,rings=0;
    let key=false;
    const set=(value:number)=>{
      const v=Math.min(100,Math.max(15,Math.round(value)));
      slider.value=String(v);
      stage.pullBell(v/100);
      say(v>79?"松手听钟声越过屋脊":v>42?"松手让钟槌落下":"轻轻一叩，听一听余音");
    };
    const ring=()=>{
      const now=performance.now();
      if(now-recent<345)return;
      recent=now;
      const power=computeBellStrikePower(+slider.value/100);
      visit.bell(power);
      rings++;
      say((rings===3?"三声入云":power>.734?"余音越过院墙":power>.478?"窗棂也轻轻颤动":"一声轻响")+" · 第 "+rings+" 声");
    };
    slider.oninput=()=>set(+slider.value);
    strike.onclick=ring;
    const begin=()=>{
      initial=performance.now();
      window.cancelAnimationFrame(raf);
      const draw=()=>{
        set(15+(performance.now()-initial)*.074);
        if(+slider.value<100)raf=window.requestAnimationFrame(draw);
      };
      draw();
    };
    const end=()=>{
      window.cancelAnimationFrame(raf);
      if(performance.now()-initial<156)set(61);
      ring();
    };
    grip.onpointerdown=e=>{
      if(capture!==null||key||e.button!==0)return;
      e.preventDefault();capture=e.pointerId;startX=e.clientX;
      grip.setPointerCapture(capture);begin();
    };
    grip.onpointermove=e=>{
      if(e.pointerId!==capture||Math.abs(e.clientX-startX)<5)return;
      window.cancelAnimationFrame(raf);
      set(15+Math.abs(e.clientX-startX)*85/Math.min(284,innerWidth*.34));
    };
    grip.onpointerup=e=>{
      if(e.pointerId===capture){capture=null;end()}
    };
    grip.onlostpointercapture=grip.onpointercancel=e=>{
      if(capture===e.pointerId){
        capture=null;
        window.cancelAnimationFrame(raf);
        stage.pullBell(0);
        say("按住钟槌，松手撞钟");
      }
    };
    dialog.onkeydown=e=>{
      if(e.code!=="Space"||e.metaKey||e.ctrlKey||e.altKey)return;
      if(e.target!==strike&&e.target!==slider&&e.target!==dialog)return;
      e.preventDefault();
      if(!e.repeat&&capture===null){key=true;begin()}
    };
    dialog.onkeyup=e=>{
      if(key&&e.code==="Space"){key=false;e.preventDefault();end()}
    };
    stage.pullBell(+slider.value/100);
    say("按住钟槌再松手，也可以拖动下方滑杆");
  }else{
    const guide=find("[data-follow]"),pattern=find(".drum-pattern");
    const rim=find("#ys-drum-rim-btn"),middle=find("#ys-drum-center-btn");
    let reading=false,round=new DrumRound(),finish=false;
    const reset=()=>{
      say("照着鼓点敲 · 第 "+(1+round.turns%3)+" 句");
      pattern.innerHTML=round.call.map((t,i)=>'<span class="'+(i<round.step?"struck":i===round.step?"next":"")+'">'+(t?"边":"心")+'</span>').join("");
    };
    const free=()=>say("点一点鼓面，试试鼓心和鼓边的声音");
    guide.onclick=()=>{
      reading=!reading;round=new DrumRound();finish=false;
      window.clearTimeout(timer);
      guide.textContent=reading?"随心敲":"跟着敲";
      guide.setAttribute("aria-pressed",String(reading));
      pattern.hidden=!reading;
      if(reading)reset();else free();
    };
    const beat=(stroke?:Stroke)=>{
      if(!stroke){say("点在鼓面上，越靠边声音越清亮");return}
      visit.drum(stroke);
      const button=stroke.rim?rim:middle;
      if(!matchMedia("(prefers-reduced-motion:reduce)").matches)
        button.animate([{transform:"translateY(2px)",filter:"brightness(1.7)"},{transform:"none"}],{duration:166});
      if(!reading){say(stroke.rim?"鼓边 · 清亮短促":"鼓心 · 低音回荡");return}
      if(finish)return;
      const response=round.answer(stroke.rim);
      if(response==="complete"){
        finish=true;
        for(const n of pattern.children)n.className="struck";
        say(round.turns===3?"三句都敲完了，听听最后一声":"敲对了，下一句长一点");
        timer=window.setTimeout(()=>{
          finish=false;
          if(round.turns===3)guide.click();
          else reset();
        },1067);
      }else{
        reset();
        if(response==="retry")say("从亮起的鼓点接下去");
      }
    };
    middle.onclick=()=>beat({x:0,y:0,rim:false});
    rim.onclick=()=>beat({x:.713,y:.173,rim:true});
    grip.onpointerdown=e=>{
      if(e.button===0){e.preventDefault();beat(stage.onDrum(e.clientX,e.clientY))}
    };
    dialog.onkeydown=e=>{
      if(e.metaKey||e.altKey||e.ctrlKey||e.repeat)return;
      if(e.key==="1"||e.key==="2"){
        e.preventDefault();
        (e.key==="1"?middle:rim).click();
      }
    };
    free();
  }
  dialog.showModal();
  stage.viewDetail(kind);
  frame();
}
