import {dayCues} from "../audio/dayScore";
import {DayVisit} from "../scene/DayVisit";
import {cuts,starts,type Passage} from "../data/oneDay";
import type {SanctuaryAudioEngine} from "../audio/SanctuaryAudio";
import "./daylight.css";

type Hooks={leave:(at?:Passage)=>void;photo:(title:string)=>void;audio:SanctuaryAudioEngine};
const icon=(path:string)=>'<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';
const left=icon('<path d="M15 4l-8 8 8 8"/>'),right=icon('<path d="M9 4l8 8-8 8"/>');
const lens=icon('<path d="M3 6h5l1.4-2h5.2L16 6h5a1 1 0 011 1v12a1 1 0 01-1 1H3a1 1 0 01-1-1V7a1 1 0 011-1Z"/><circle cx="12" cy="13" r="4"/>');
const pause=icon('<path d="M8 5v14M16 5v14"/>'),play=icon('<path d="M7 4l12 8-12 8Z"/>');
const close=icon('<path d="M6 6l12 12M18 6L6 18"/>');
const time=(t:number)=>Math.floor(t/60)+"∶"+String(Math.floor(t%60)).padStart(2,"0");

export function daylight(visit:DayVisit,cb:Hooks){
  const prior=document.activeElement as HTMLElement|null;
  const d=document.createElement("dialog");
  d.className="dy-lens";
  d.setAttribute("aria-label","云游一日");
  d.innerHTML=`
    <div class="dy-brow">
      <div class="dy-index"><b>云游</b><div><strong></strong><small></small></div></div>
      <nav aria-label="原声、留影与离开">
        <button data-sound hidden title="听原声" aria-label="听原声">
          ${icon('<path d="M4 9h4l6-5v16l-6-5H4zM18 9q3 3 0 6M20.5 6q6 6 0 12"/>')}
        </button>
        <button data-photo title="留影（P）" aria-label="留影">${lens}</button>
        <button data-leave title="回到原处（Esc）" aria-label="回到原处">${close}</button>
      </nav>
    </div>
    <section class="dy-dock">
      <p aria-live="polite"></p>
      <div class="dy-bar">
        <button data-prev aria-label="上一景" title="上一景（←）">${left}</button>
        <button data-play></button>
        <button data-next aria-label="下一景" title="下一景（→）">${right}</button>
        <span class="dy-clock"></span>
        <div class="dy-range"><input type="range" min="0" max="${visit.length}" step=".1" value="0" aria-label="游览进度"></div>
        <span class="dy-total">${time(visit.length)}</span>
        <button data-stay>从这里逛</button>
      </div>
    </section>`;
  const get=(name:string)=>d.querySelector<HTMLButtonElement>("button[data-"+name+"]")!;
  const dial=d.querySelector("input")!,clock=d.querySelector<HTMLElement>(".dy-clock")!;
  const title=d.querySelector("strong")!,where=d.querySelector("small")!,caption=d.querySelector("p")!;
  const button=get("play"),listen=get("sound");
  const audio=cb.audio;
  audio.guidedVisit(true);
  const first=audio.getState();
  listen.hidden=first.muted||first.unlocked||visit.reduced;
  listen.onclick=()=>audio.unlock();
  let last=-1,previous="",second=-1,done=false,frame=0,revision=-1,at=-1;
  function leave(here=false){
    if(done)return;
    done=true;
    cancelAnimationFrame(frame);
    audio.guidedVisit(false);
    if(d.open)d.close();
    d.remove();
    cb.leave(here?visit.chapter:undefined);
    if(prior?.isConnected)prior.focus({preventScroll:true});
  }
  function refresh(){
    if(done)return;
    if(last!==visit.cut){
      last=visit.cut;
      const c=visit.chapter;
      title.textContent=c.name;
      where.textContent=String(visit.item.index+1).padStart(2,"0")+" · "+c.place;
      get("prev").disabled=!last;
      get("next").disabled=last===cuts.length-1;
      d.dataset.take=visit.id;
    }
    const label=visit.done?"再看一遍":visit.reduced?(last===cuts.length-1?"看完":"下一幅"):visit.quiet?"继续":"暂停";
    if(previous!==label){
      previous=label;
      button.innerHTML=visit.quiet?play:pause;
      button.title=label+"（空格）";button.setAttribute("aria-label",label);
      d.classList.toggle("dy-end",visit.done);
      if(visit.done){
        caption.textContent="一日将尽，选一处留下来吧。";
        get("stay").focus({preventScroll:true});
      }
    }
    if(!visit.done&&caption.textContent!==visit.subtitle)caption.textContent=visit.subtitle;
    if(second!==Math.floor(visit.elapsed*10)){
      second=Math.floor(visit.elapsed*10);
      dial.value=String(visit.elapsed);
      const text=time(visit.elapsed);
      dial.setAttribute("aria-valuetext",text+" · "+visit.chapter.name);
      clock.textContent=text;
      dial.style.setProperty("--dy-at",100*visit.elapsed/visit.length+"%");
    }
  }
  function update(){
    if(done)return;
    refresh();
    if(!listen.hidden&&audio.getState().unlocked)listen.hidden=true;
    if(revision!==visit.jump||visit.quiet||document.hidden)audio.clearPhrase();
    if(revision!==visit.jump){
      revision=visit.jump;
      at=visit.elapsed;
    }
    if(!visit.quiet&&!document.hidden&&visit.elapsed-at<.41){
      for(const note of dayCues)if(note.at>at&&note.at<=visit.elapsed)audio.perform(note);
    }
    at=visit.elapsed;
    frame=requestAnimationFrame(update);
  }
  const move=(k:number)=>{visit.goto(visit.cut+k);refresh()};
  const hold=()=>{visit.play();refresh()};
  const photo=()=>{
    if(document.querySelector(".ys-postcard[open]"))return;
    const rest=visit.quiet;
    visit.pause(true);refresh();
    cb.photo("云游一日 · "+visit.chapter.place);
    const card=document.querySelector<HTMLDialogElement>(".ys-postcard[open]");
    const finish=()=>{if(!done){visit.pause(rest);refresh()}};
    if(card)card.addEventListener("close",finish,{once:true});
    else finish();
  };
  get("leave").onclick=()=>leave();
  get("stay").onclick=()=>leave(true);
  get("photo").onclick=photo;
  get("prev").onclick=()=>move(-1);
  get("next").onclick=()=>move(1);
  button.onclick=hold;
  const range=dial.parentElement!;
  for(const item of cuts){
    if(item.take!==item.chapter.takes[0]||!item.index)continue;
    const mark=document.createElement("i");
    mark.style.left=100*starts[cuts.indexOf(item)]/visit.length+"%";
    range.appendChild(mark);
  }
  dial.oninput=()=>{visit.seek(+dial.value);refresh()};
  d.oncancel=e=>{e.preventDefault();leave()};
  d.onclose=()=>leave();
  d.onkeydown=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
    if(e.key===" "){e.preventDefault();if(!e.repeat)hold();return}
    if(e.key.toLowerCase()==="p"&&!e.repeat){e.preventDefault();photo()}
    if(e.target===dial)return;
    if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
      e.preventDefault();move(e.key==="ArrowLeft"?-1:1);
    }
  };
  document.body.appendChild(d);
  d.showModal();refresh();button.focus({preventScroll:true});
  update();
}
