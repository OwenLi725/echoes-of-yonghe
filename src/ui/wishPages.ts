import "./wishPages.css";
import {paintLeaf} from "./albumPaper";
import {KOI_VARIETY_META,KOI_HATCH_THRESHOLDS} from "../data/koiNames";
import type {SanctuaryWishRecord as Wish,SanctuaryWorldState as World} from "../types/sanctuary";
import type {JournalDialogCallbacks} from "./journalDialogs";
import {sanitizeWishText} from "../state/sanctuaryStore";

type Actions=Pick<JournalDialogCallbacks,"onStudyKoi"|"onRipple"|"onVisitPond"|"onRenameKoi"|"onFeedKoiFromJournal"|
  "onOpenWishComposer"|"onAscendWish"|"onFulfillWish"|"storageReady">;

const day=new Intl.DateTimeFormat("zh-CN",{timeZone:"Asia/Shanghai",day:"numeric",month:"long",year:"numeric"});
const date=(n:number)=>Number.isFinite(n)&&n>0&&n<=253402185599999?day.format(n):"往日";
const short=(n:number)=>date(n).split("年").pop()!;
const timeLeft=(w:Wish)=>{
  if(w.ascendedAtMs)return "已化孔明灯升空";
  if(w.fulfilledAtMs)return "已还愿";
  const min=Math.min(4320,Math.ceil((w.expiresAtMs-Date.now())/60000));
  if(min<=0)return "已收进愿簿";
  return min>=60?"还在水上 · 约 "+Math.ceil(min/60)+" 小时":"还在水上 · "+min+" 分钟";
};
const icon=(inside:string,w=19)=>`<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.56" aria-hidden="true">${inside}</svg>`;
const flower=icon('<path d="M12 19C6 16 9 7 12 4C15 7 18 16 12 19ZM12 19C5 19 3 14 3 8L8 11M12 19C19 19 21 14 21 8L16 11M3 20H21"/>');
const lock=icon('<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7A4 4 0 0 1 16 7V10M12 14V17"/>',16);
const up=icon('<path d="M5 7Q12 1 19 7L16 18H8ZM8 18Q12 15 16 18M12 20V22M9 19L8 21M15 19L16 21"/>');
const quill=icon('<path d="M18 3L21 6L9 18L4 20L6 15ZM14 7L17 10M13 20H21"/>',17);
const wave=icon('<path d="M3 7Q6 4 9 7T15 7T21 7M3 12Q6 9 9 12T15 12T21 12M3 17Q6 14 9 17T15 17T21 17"/>');
const habits=[
  "你低头看水时，它也仰起脸来。",
  "白鳞带着几笔淡墨，爱绕着铜盏游。",
  "一尾碎金，把桥影剪成两半。",
  "游到荷叶底下，几乎要和影子融在一起。",
  "朱红的斑点落在雪白的背上，像几瓣花。",
  "身子一转，金鳞就比水面的夕阳更亮。",
  "常在桥东的流水里，背上一抹青。",
  "住在金水桥东，银白的尾巴扫过水草。",
  "沿着水岸往东看，那一点橘红就是它。"
];
const carp=icon('<path d="M7 12C11 6 16 6 22 12C16 18 11 18 7 12L2 8V16ZM18 12H17.5M15 8Q12 12 15 16"/>',20);

function slip(w:Wish,cb:Actions,exit:()=>void){
  const card=document.createElement("article");
  const done=!!w.fulfilledAtMs;
  card.className="wl-entry";
  card.dataset.flame=w.style;
  card.innerHTML=`
    <header><span>${flower}<time>${date(w.createdAtMs)}</time></span><strong>${timeLeft(w)}</strong></header>
    <blockquote></blockquote>
    ${w.fulfilledNote?`<div class="wl-reply"><b>${w.fulfilledAtMs?short(w.fulfilledAtMs):""} · 还愿</b><p></p></div>`:""}
    ${w.ascendedAtMs?"":`<footer>
      ${done?"":`<button type="button" data-write>${quill}写下还愿感言</button>`}
      <button type="button" data-rise>${up}化孔明灯升空</button>
    </footer>`}`;
  card.querySelector("blockquote")!.textContent=w.text;
  if(w.fulfilledNote)card.querySelector(".wl-reply p")!.textContent=w.fulfilledNote;
  const foot=card.querySelector("footer");
  if(!foot)return card;
  const depart=foot.querySelector<HTMLButtonElement>("[data-rise]")!;
  const fulfill=foot.querySelector<HTMLButtonElement>("[data-write]");
  depart.onclick=async()=>{
    for(const button of foot.querySelectorAll("button"))button.disabled=true;
    await cb.onAscendWish(w.id);
    if(depart.isConnected)exit();
  };
  if(!fulfill)return card;
  fulfill.onclick=()=>{
    const write=document.createElement("div");
    write.className="wl-edit";
    write.innerHTML=`
      <textarea maxlength="60" rows="2" placeholder="当初的心愿，后来怎样了？" aria-label="还愿感言" autocomplete="off" spellcheck="false"></textarea>
      <div><span></span><button type="button" data-back>取消</button>
      <button type="button" data-save class="wl-main">记入愿簿</button></div>`;
    const note=write.querySelector("textarea")!;
    const save=write.querySelector<HTMLButtonElement>("[data-save]")!;
    const back=write.querySelector<HTMLButtonElement>("[data-back]")!;
    const counter=write.querySelector("span")!;
    const update=()=>{counter.textContent=note.value.length+" / 60"};
    update();note.oninput=update;
    foot.replaceWith(write);
    note.focus();
    write.scrollIntoView({block:"nearest"});
    back.onclick=()=>{write.replaceWith(foot);fulfill.focus({preventScroll:true})};
    save.onclick=async()=>{
      if(save.disabled)return;
      const value=sanitizeWishText(note.value);
      if(note.value.trim()&&!value){counter.textContent="请写下感言";note.focus();return}
      back.disabled=save.disabled=note.disabled=true;
      await cb.onFulfillWish(w.id,value||"心愿圆满，特来还愿致谢");
      if(save.isConnected)exit();
    };
    note.addEventListener("keydown",e=>{
      if(e.isComposing)return;
      if(e.key==="Escape"){
        e.preventDefault();e.stopPropagation();back.click();
      }else if(e.key==="Enter"&&(e.metaKey||e.ctrlKey)){
        e.preventDefault();save.click();
      }
    });
  };
  return card;
}

export function openWishPages(body:HTMLElement,state:World,wishes:readonly Wish[],cb:Actions,exit:()=>void){
  const book=document.createElement("section");
  book.className="wl";
  book.dataset.side="paper";
  book.setAttribute("aria-label","私密心愿簿和锦鲤");
  book.innerHTML=`
    <nav class="wl-jump" aria-label="心愿与锦鲤">
      <button type="button" data-side-tab="paper" aria-pressed="true">${flower}心愿簿 · ${wishes.length}</button>
      <button type="button" data-side-tab="pond" aria-pressed="false">${carp}<span></span></button>
    </nav>
    <div class="wl-letter">
      <div class="wl-river">
        <div class="yx-image" aria-hidden="true"></div>
        <div><h2>私密心愿簿</h2><p>灯在水上漂三天，心愿留在这里。</p></div>
      </div>
      <div class="wl-head">
        <h3>我的莲灯 <span>${wishes.length} 盏</span></h3>
        <button class="wl-main" type="button" id="ys-j-new-wish">${flower}放流新莲灯</button>
      </div>
      <p class="wl-private">${lock}<span></span></p>
      <div class="wl-find" hidden>
        <input type="search" maxlength="60" aria-label="在本机查找心愿" placeholder="查找心愿或感言" spellcheck="false" autocomplete="off"/>
        <button data-shut type="button" aria-pressed="false">遮住文字</button>
      </div>
      <div class="wl-list"></div>
      <div class="wl-silent" hidden><b></b><p></p></div>
    </div>
    <div class="wl-pond">
      <header class="wl-head">
        <h2>锦鲤小谱 <span></span></h2>
        <button type="button" data-pond>${wave}去池边</button>
      </header>
      <div class="wl-glass">
        <button class="wl-water" type="button" aria-label="轻点水面，逗一逗锦鲤"><canvas width="720" height="480"></canvas></button>
        <button type="button" data-prev aria-label="上一尾">${icon('<path d="M15 5L8 12L15 19"/>',23)}</button>
        <button type="button" data-next aria-label="下一尾">${icon('<path d="M9 5L16 12L9 19"/>',23)}</button>
      </div>
      <div class="wl-fish" role="group" aria-label="选择锦鲤"></div>
      <article class="wl-name">
        <div class="wl-species"><h3></h3><b></b><button type="button" data-edit>${quill}赐名</button></div>
        <div class="wl-id" hidden>
          <input id="wl-caption" type="text" maxlength="12" aria-label="锦鲤赐名" autocomplete="off" spellcheck="false"/>
          <button type="button" data-dismiss>取消</button>
          <button type="button" class="wl-main" data-keep>记好</button>
        </div>
        <p class="wl-bio"></p>
      </article>
      <p class="wl-haiku"></p>
      <div class="wl-tail"><span role="status" aria-live="polite"></span><button class="wl-main" type="button" id="ys-j-feed-koi">${carp}洒饵喂鲤</button></div>
    </div>`;
  body.appendChild(book);
  const at=<E extends HTMLElement=HTMLElement>(selector:string)=>book.querySelector<E>(selector)!;
  const btn=(s:string)=>at<HTMLButtonElement>(s);
  paintLeaf(at(".yx-image"),5);
  const privacy=at(".wl-private");
  const status=at(".wl-tail span");
  function local(allowed=cb.storageReady()){
    privacy.classList.toggle("wl-temp",!allowed);
    at(".wl-private span").textContent=allowed?"只存在这个浏览器里，清除网站数据后会丢失。":"浏览器未能保存。心愿只在本页，关闭后会丢失。";
  }
  local();
  btn("#ys-j-new-wish").onclick=()=>{exit();cb.onOpenWishComposer()};
  btn("[data-pond]").onclick=()=>{exit();cb.onVisitPond()};
  const list=at(".wl-list"),find=at(".wl-find");
  const pages=[...wishes].sort((a,b)=>b.createdAtMs-a.createdAtMs);
  const search=at<HTMLInputElement>(".wl-find input"),cover=btn("[data-shut]");
  find.hidden=pages.length===0;
  search.hidden=pages.length<3;
  const empty=at(".wl-silent");
  function silence(title:string,subtitle:string){
    empty.querySelector("b")!.textContent=title;
    empty.querySelector("p")!.textContent=subtitle;
    empty.hidden=false;
  }
  const entries=pages.map(w=>slip(w,cb,exit));
  list.append(...entries);
  let closed=false;
  if(!pages.length)silence("愿簿还是空的","为自己或牵挂的人，放一盏灯吧。");
  function filter(){
    const query=search.value.trim().toLocaleLowerCase();
    let count=0;
    for(const [i,w] of pages.entries()){
      const hit=!query||[w.text,w.fulfilledNote,date(w.createdAtMs)].some(v=>v.toLocaleLowerCase().includes(query));
      entries[i].hidden=!hit;if(hit)count++;
    }
    if(!count)silence("没有找到","换个字试试，或清空搜索框。");
    else empty.hidden=true;
    list.scrollTop=0;
  }
  search.addEventListener("input",filter);
  cover.onclick=()=>{
    closed=!closed;
    cover.setAttribute("aria-pressed",String(closed));cover.textContent=closed?"展开文字":"遮住文字";
    search.value="";search.hidden=closed||pages.length<3;
    list.hidden=closed;
    if(closed){
      list.replaceChildren();
      silence("已遮住文字","点「展开文字」可继续阅读。");
    }else{list.append(...entries);filter()}
  };

  const pond=at(".wl-pond"),frame=at<HTMLCanvasElement>(".wl-water canvas");
  const pool=btn(".wl-water"),buttons=at(".wl-fish"),heading=at(".wl-species");
  const form=at(".wl-id"),edit=btn("[data-edit]"),keep=btn("[data-keep]"),cancel=btn("[data-dismiss]");
  const name=at<HTMLInputElement>("#wl-caption"),meal=btn("#ys-j-feed-koi");
  const visitors=state.koi;
  const tools=[...book.querySelectorAll<HTMLButtonElement>("[data-side-tab]")];
  let index=0,writing=false;
  const leaves=window.matchMedia("(max-width:760px) and (min-height:521px), (max-width:524px)");
  const glass=()=>{
    if(!book.isConnected)return;
    cb.onStudyKoi(!leaves.matches||book.dataset.side==="pond"?frame:null,index);
  };
  for(const button of tools){
    button.onclick=()=>{
      book.dataset.side=button.dataset.sideTab;
      for(const other of tools)other.setAttribute("aria-pressed",String(other===button));
      book.scrollTop=0;glass();
    };
  }
  const watch=new ResizeObserver(()=>{
    if(!book.isConnected)return;
    glass();
  });
  watch.observe(frame);
  const explain=()=>{
    const next=KOI_HATCH_THRESHOLDS[visitors.length];
    if(next===undefined)return "九尾齐聚，满池生光。";
    return "再积 "+Math.max(0,next-state.merit)+" 福慧，就有新鱼来。";
  };
  function info(){
    const k=visitors[index],meta=KOI_VARIETY_META[k.variety];
    heading.querySelector("h3")!.textContent=k.name;
    heading.querySelector("b")!.textContent=meta.label;
    at(".wl-bio").textContent=meta.subtitle+" · "+short(k.createdAtMs)+"初见 · 已喂 "+k.feedCount+" 次";
    status.textContent=explain();
    at(".wl-haiku").textContent=habits[index];
  }
  const swatches:HTMLButtonElement[]=[];
  function badges(){
    at(".wl-pond h2 span").textContent=visitors.length+" / 9";
    at('[data-side-tab="pond"] span').textContent="锦鲤 · "+visitors.length;
    for(const [i,k] of visitors.entries()){
      let dot=swatches[i];
      if(!dot){
        dot=document.createElement("button");
        dot.type="button";dot.dataset.fish=String(i);
        dot.innerHTML=`<i aria-hidden="true"></i>`;
        dot.dataset.family=k.variety;
        dot.onclick=()=>choose(i);
        swatches.push(dot);
        buttons.append(dot);
      }
      dot.title=k.name;
      dot.setAttribute("aria-label","第 "+(i+1)+" 尾 · "+k.name);
      dot.setAttribute("aria-pressed",String(index===i));
      dot.tabIndex=i===index?0:-1;
    }
  }
  function writingName(active:boolean){
    form.hidden=!active;heading.hidden=active;
    if(active){
      name.value=visitors[index].name;
      name.focus();name.select();
    }else name.value="";
  }
  function choose(next:number){
    if(writing||!visitors.length)return;
    writingName(false);
    index=(next+visitors.length)%visitors.length;
    badges();info();glass();
  }
  btn("[data-next]").onclick=()=>choose(index+1);
  btn("[data-prev]").onclick=()=>choose(index-1);
  pond.addEventListener("keydown",e=>{
    if(["INPUT","TEXTAREA"].includes((e.target as HTMLElement).tagName)||e.metaKey||e.altKey||e.ctrlKey)return;
    if(e.key!=="ArrowLeft"&&e.key!=="ArrowRight")return;
    e.preventDefault();
    choose(index+(e.key==="ArrowLeft"?-1:1));
    if(buttons.contains(e.target as Node))swatches[index].focus({preventScroll:true});
  });
  pool.onclick=e=>{
    const r=frame.getBoundingClientRect();
    // Account for the symmetrical crop of the glass in a short landscape.
    const scale=Math.max(r.width/frame.width,r.height/frame.height);
    const clamp=(v:number)=>Math.min(1,Math.max(0,.5+v));
    cb.onRipple(e.detail?clamp((e.clientX-r.x-.5*r.width)/(scale*frame.width)):.39,
      e.detail?clamp((e.clientY-r.y-.5*r.height)/(scale*frame.height)):.53);
  };
  edit.onclick=()=>writingName(true);
  cancel.onclick=()=>{writingName(false);edit.focus({preventScroll:true});info()};
  name.onkeydown=e=>{
    if(e.isComposing)return;
    if(e.key==="Enter"||e.key==="Escape"){
      e.preventDefault();e.stopPropagation();
      if(e.key==="Escape")cancel.click();else keep.click();
    }
  };
  keep.onclick=async()=>{
    const value=sanitizeWishText(name.value).slice(0,12);
    if(!value){status.textContent="请给它起一个名字。";name.focus();return}
    if(writing)return;
    writing=keep.disabled=cancel.disabled=name.disabled=true;
    const ok=await cb.onRenameKoi(index,value);
    writing=keep.disabled=cancel.disabled=name.disabled=false;
    if(!book.isConnected)return;
    badges();info();writingName(false);local(ok);
    status.textContent=ok?"新名字已经记好了。":"名字只在本页，关闭后会丢失。";
    edit.focus({preventScroll:true});
  };
  meal.onclick=async()=>{
    if(meal.disabled)return;
    meal.disabled=true;
    const before=visitors.length;
    const saved=cb.onFeedKoiFromJournal();
    badges();glass();info();
    const reply=visitors.length>before?"池里多了一尾锦鲤。":"鱼食入水 · +1 福慧";
    status.textContent=reply;
    const [ok]=await Promise.all([saved,new Promise<void>(resolve=>setTimeout(resolve,984))]);
    if(!book.isConnected)return;
    meal.disabled=false;local(ok);
    if(!ok)status.textContent="喂食记录只留在本页。";
  };
  choose(0);
  return ()=>watch.disconnect();
}
