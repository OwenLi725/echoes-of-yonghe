import type {SanctuaryStage} from "../scene/SanctuaryStage";
import type {Season} from "../types/sanctuary";
import {seasonTiles} from "./seasons";
import {SEASON_LABELS} from "../calendar/beijingCalendar";
import {fourPrint,mounts,sequence,type Mount} from "./fourPrint";
import "./fourSeasons.css";

interface Tour {
  stage:Pick<SanctuaryStage,"startSeasonView"|"seeSeason"|"fourPlates"|"canCatch"|"poseForSeasons"|"railForSeasons">;
  name:string;
  selected:Season;
  portrait?:boolean;
  end(keep?:Season):void;
}
const glyph='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 7l4-1 5 1 5-1 4 1v13l-4-1-5 1-5-1-4 1ZM7 6v13m5-12v13m5-14v13M3 10V4l4-1 5 1 5-1 4 1v6"/></svg>';

const invitation={spring:"接玉兰",summer:"引蜻蜓",autumn:"接银杏",winter:"捧新雪"};
export function openFourSeasons({stage,name,selected,end,portrait}:Tour){
  if(document.querySelector("dialog[open]")||!stage.startSeasonView())return;
  const dialog=document.createElement("dialog");
  dialog.className="fs-frame";
  dialog.setAttribute("aria-label","四时同景");
  dialog.innerHTML=`
    <div class="fs-rail">
      <header><h2>四时同景</h2><span></span></header>
      <button type="button" class="fs-gesture" title="转身入画（C）" aria-keyshortcuts="C">
        <svg viewBox="0 0 28 28" aria-hidden="true">
          <circle cx="13.8" cy="8.3" r="4.3"/>
          <path d="M5 22q0-6 7-6.5 3 0 4 2.5m-6 4.5q8-1 12-6m-2-6 2 3 2-3-2-3Z"/>
        </svg><span></span>
      </button>
      <button type="button" class="fs-exit" aria-label="返回原景" title="返回原景（Esc）">×</button>
      ${seasonTiles(selected)}
      <nav>
        <button type="button" class="fs-make">${glyph}合成四景</button>
        <button type="button" class="fs-stay"></button>
      </nav>
      <p class="fs-status" role="status"></p>
    </div>
    <div class="fs-proof" hidden>
      <div class="fs-print"></div>
      <footer>
        <button type="button" class="fs-back">返回</button>
        <div class="fs-switch" role="group" aria-label="装裱">
          ${(Object.keys(mounts) as Mount[]).map(k=>'<button type="button" data-mount="'+k+'">'+mounts[k]+'</button>').join("")}
        </div>
        <span class="fs-download" role="status"></span>
      </footer>
    </div>`;
  const $=<E extends HTMLElement>(name:string)=>dialog.querySelector<E>(name)!;
  const rail=$(".fs-rail"),proof=$(".fs-proof"),print=$(".fs-print");
  const save=$(".fs-download"),status=$(".fs-status");
  const make=$<HTMLButtonElement>(".fs-make"),stay=$<HTMLButtonElement>(".fs-stay");
  const exit=$<HTMLButtonElement>(".fs-exit");
  const tiles=[...dialog.querySelectorAll<HTMLButtonElement>("[data-season]")];
  const choices=[...dialog.querySelectorAll<HTMLButtonElement>("[data-mount]")];
  const pose=$<HTMLButtonElement>(".fs-gesture");
  const stop=new AbortController();
  const footer=()=>{
    if(!rail.hidden&&!rail.hasAttribute("aria-busy")){
      stage.railForSeasons((innerHeight-rail.getBoundingClientRect().top)/Math.max(1,innerHeight));
    }
  };
  const measure=new ResizeObserver(footer);
  measure.observe(rail);
  window.addEventListener("resize",footer,{signal:stop.signal});
  const stamp=new Intl.DateTimeFormat("zh-CN",{timeZone:"Asia/Shanghai",year:"numeric",month:"long",day:"numeric"});
  let keep:Season|undefined,season=selected,mode:Mount="album";
  let bands:{left:number;right:number}[]=[];
  let photos:HTMLCanvasElement[]=[],date=new Date();
  let shot=false,url="",edition=0,posing=false,posed=false,wide=false;
  $("header span").textContent=name;
  function refresh(){
    stay.textContent="留在"+SEASON_LABELS[season]+"天";
    pose.hidden=!stage.canCatch&&!posing;
    pose.setAttribute("aria-pressed",String(posing));
    $(".fs-gesture span").textContent=posing?"看风景":invitation[season];
    for(const t of tiles)t.setAttribute("aria-pressed",String(t.dataset.season===season));
  }
  pose.onclick=()=>{
    if(shot||!proof.hidden||stop.signal.aborted)return;
    footer();
    if(stage.poseForSeasons(!posing))posing=!posing;
    status.textContent="";
    refresh();
  };
  function change(s:Season){
    if(shot||!proof.hidden||stop.signal.aborted)return;
    stage.seeSeason(s);season=s;refresh();
    status.textContent="";
  }
  function release(){
    edition++;
    if(url){
      const old=url;
      setTimeout(()=>URL.revokeObjectURL(old),3000);
      url="";
    }
    save.replaceChildren();
    print.replaceChildren();
  }
  function fill(style:Mount){
    release();
    const id=edition;
    mode=style;
    for(const b of choices){
      b.hidden=b.dataset.mount==="scroll"&&photos[0].width/photos[0].height<1.08;
      b.setAttribute("aria-pressed",String(b.dataset.mount===mode));
    }
    const card=fourPrint(photos,name,date,style,matchMedia("(pointer:coarse)").matches,bands,posed,wide);
    print.append(card);
    save.textContent="装裱中";
    card.toBlob(data=>{
      if(!dialog.open||id!==edition)return;
      if(!data){
        const retry=document.createElement("button");
        retry.type="button";retry.textContent="重试";
        retry.onclick=()=>fill(mode);
        save.replaceChildren(retry);return;
      }
      const link=document.createElement("a");
      link.download=["四时同景",name,mounts[style],stamp.format(date)].join("·")+".png";
      link.href=url=URL.createObjectURL(data);
      link.textContent="保存图片";
      save.replaceChildren(link);
    },"image/png");
  }
  function back(){
    release();
    photos.length=0;proof.hidden=true;rail.hidden=false;
    dialog.classList.remove("fs-mounted");
    make.focus({preventScroll:true});
  }
  for(const t of tiles)t.onclick=()=>change(t.dataset.season as Season);
  for(const b of choices)b.onclick=()=>fill(b.dataset.mount as Mount);
  $<HTMLButtonElement>(".fs-back").onclick=back;
  make.onclick=async()=>{
    if(shot)return;
    date=new Date();
    shot=true;
    pose.disabled=make.disabled=stay.disabled=true;
    for(const t of tiles)t.disabled=true;
    rail.setAttribute("aria-busy","true");
    status.textContent="正在取景";
    try{
      const take=await stage.fourPlates(sequence,stop.signal,i=>{
        status.textContent="正在取景　"+SEASON_LABELS[sequence[i]]+"　"+(i+1)+" / 4";
      });
      if(!dialog.open)return;
      photos=take.sheets;bands=take.bands;posed=take.posed;wide=take.wide;
      rail.hidden=true;proof.hidden=false;
      dialog.classList.add("fs-mounted");
      if(mode==="scroll"&&photos[0].width/photos[0].height<1.08)mode="screen";
      fill(mode);
      status.textContent="";
      $<HTMLButtonElement>('[data-mount="'+mode+'"]').focus({preventScroll:true});
    }catch{
      if(dialog.open){
        back();
        status.textContent="画面刚刚变了，请重新取景。";
      }
    }finally{
      shot=false;
      pose.disabled=make.disabled=stay.disabled=false;
      for(const t of tiles)t.disabled=false;
      rail.removeAttribute("aria-busy");
    }
  };
  function leave(){
    stop.abort();
    dialog.close();
  }
  exit.onclick=leave;
  stay.onclick=()=>{if(!shot){keep=season;leave()}};
  dialog.addEventListener("keydown",e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
    const k=e.key.toLowerCase();
    if(k==="escape"){
      e.preventDefault();e.stopPropagation();
      if(proof.hidden)leave();else back();
      return;
    }
    if(!proof.hidden||shot)return;
    if(k==="p"){e.preventDefault();make.click();return}
    if(k==="c"&&!e.repeat&&!pose.hidden){e.preventDefault();pose.click();return}
    if(k==="t"&&!e.repeat){e.preventDefault();e.stopPropagation();leave();return}
    const step=k==="arrowleft"?-1:k==="arrowright"?1:0;
    const i=step?(sequence.indexOf(season)+4+step)%4:/^[1-4]$/.test(k)?Number(k)-1:-1;
    if(i<0)return;
    e.preventDefault();
    change(sequence[i]);
    tiles[i].focus({preventScroll:true});
  });
  const clean=()=>{
    measure.disconnect();
    stop.abort();
    release();
    photos.length=0;
    dialog.remove();
    end(keep);
  };
  dialog.addEventListener("cancel",e=>{
    e.preventDefault();
    if(proof.hidden)leave();else back();
  });
  dialog.addEventListener("close",clean,{once:true});
  refresh();
  document.body.appendChild(dialog);
  try{
    dialog.showModal();
    if(portrait&&!pose.hidden)pose.click();
    tiles[sequence.indexOf(season)].focus({preventScroll:true});
  }catch{clean()}
}
