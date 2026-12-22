import type {CompanionView} from "../scene/CompanionView";
import type {Promenade} from "../data/promenades";
import "./stroll.css";

const path=(p:string)=>`<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.76" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${p}"/></svg>`;
const close=path("M5 5l14 14M19 5L5 19");
const home=path("M6 19H4V9l8-6 8 6v10H6ZM10 19v-6h4v6");
const camera=path("M4 7h3l2-3h6l2 3h3a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V9a2 2 0 012-2ZM16 13a4 4 0 11-8 0 4 4 0 118 0");
const folder=path("M3 4l9 2 9-2v15l-9 2-9-2V4ZM12 6v15M6 10l3 .7m6 0 3-.7M6 14l3 .7m6 0 3-.7");
const play=path("M7 4l12 8-12 8V4Z");
const rest=path("M8 5v14m8-14v14");
const more=path("M5 12h14m-6-6 6 6-6 6");

interface Actions{
  onFinish:(item:Promenade)=>void;
  onPhoto:(item:Promenade)=>void;
  onNotes:(item:Promenade,leave:()=>void)=>void;
  onExit:()=>void;
}

export function walkTogether(view:CompanionView,cb:Actions){
  const {pair,reduced}=view;
  const rain=pair.sharingRain,book=pair.playbill;
  const d=document.createElement("dialog");
  d.className="rw-path";
  d.setAttribute("aria-label",book.title);
  d.innerHTML=`
    <header>
      <div class="rw-title"><b>${rain?"听<br>雨":"同<br>行"}</b><span><strong>${book.title}</strong><small>${book.byline}</small></span></div>
      <nav>
        <button type="button" data-photo title="拍照 (P)" aria-label="拍照">${camera}<span>拍照</span></button>
        <button type="button" data-wait></button>
        <button type="button" data-exit title="离开 (Esc)" aria-label="离开">${close}</button>
      </nav>
    </header>
    <section>
      <div class="rw-voice" role="status" aria-live="polite" aria-atomic="true" hidden>
        <span></span><p></p>
      </div>
      <div class="rw-here" hidden>${rain?"去"+book.end+"听雨":"一道去"+book.end}</div>
      <div class="rw-memory" hidden>
        <p>${book.keepsake}</p>
        <div>
          <button type="button" data-return>${home}接着逛</button>
          <button type="button" data-card>${camera}留影</button>
          <button type="button" data-unfold>${folder}展笺</button>
        </div>
      </div>
    </section>`;
  const button=(s:string)=>d.querySelector<HTMLButtonElement>("button[data-"+s+"]")!;
  if(rain)button("unfold").remove();
  const caption=d.querySelector<HTMLElement>(".rw-voice")!;
  const by=caption.querySelector("span")!,phrase=caption.querySelector("p")!;
  const closeup=d.querySelector<HTMLElement>(".rw-memory")!;
  const still=d.querySelector<HTMLElement>(".rw-here")!;
  const pause=button("wait");
  let seen=false,done=false,prior="",waited:boolean|undefined,timer=0;
  const before=document.activeElement as HTMLElement|null;
  const end=()=>{
    if(done)return;
    done=true;
    cancelAnimationFrame(timer);
    cb.onExit();
    if(d.open)d.close();
    d.remove();
    if(before?.isConnected)before.focus({preventScroll:true});
  };
  const photo=()=>{
    if(done||document.querySelector(".ys-postcard[open]"))return;
    const was=pair.still;
    pair.pause(true);cb.onPhoto(book);
    const card=document.querySelector<HTMLDialogElement>(".ys-postcard[open]");
    if(card)card.addEventListener("close",()=>{if(!done)pair.pause(was)},{once:true});
    else pair.pause(was);
  };
  const hold=()=>{
    if(pair.complete)return;
    if(reduced)pair.advancePage();
    else pair.pause(!pair.still);
    refresh();
  };
  function refresh(){
    if(pair.complete&&!seen){
      seen=true;
      pause.hidden=true;closeup.hidden=false;
      if(!rain)cb.onFinish(book);
      button(rain?"return":"unfold").focus({preventScroll:true});
    }
    const cue=pair.complete?undefined:pair.line;
    const turn=pair.index+"-"+pair.passage+"-"+String(cue?.[2]);
    if(prior!==turn){
      prior=turn;
      d.dataset.leg=String(pair.index);d.dataset.place=pair.passage;
      caption.hidden=!cue;
      by.textContent=cue?pair.actors[cue[1]].def.name:"";
      phrase.textContent=cue?.[2]??"";
      still.hidden=!!cue||seen||!!pair.index||pair.passage!=="approach";
    }
    if(waited!==pair.still){
      waited=pair.still;
      const label=reduced?"下一句":pair.still?"继续":"停一停";
      pause.innerHTML=(reduced?more:pair.still?play:rest)+"<span>"+label+"</span>";
      pause.setAttribute("aria-label",label);pause.title=label+"（空格）";
    }
  }
  const frame=()=>{
    if(!done){refresh();timer=requestAnimationFrame(frame)}
  };
  button("photo").onclick=button("card").onclick=photo;
  button("exit").onclick=button("return").onclick=end;
  if(!rain)button("unfold").onclick=()=>cb.onNotes(book,end);
  pause.onclick=hold;
  d.oncancel=e=>{e.preventDefault();end()};
  d.onclose=end;
  d.onkeydown=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||e.isComposing)return;
    if(e.key===" "&&!pair.complete){e.preventDefault();hold()}
    if(e.key.toLowerCase()==="p"){e.preventDefault();photo()}
  };
  document.body.appendChild(d);frame();d.showModal();
  pause.focus({preventScroll:true});
}
