import type {DiscoveryId,SanctuaryWorldState as World} from "../types/sanctuary";
import type {NoteIndex} from "../rituals/northernArts";
import {journeys} from "../data/album";
import {allLit,beginLanterns,changeLamp,designs,lanterns,outings,restoreLanterns,ribbons,solution,tickets,type LanternGame} from "../rituals/nineLanterns";
import {impression} from "./seals";
import {exit} from "./visitBar";
import {makeBookmark,windowPaper} from "./ticketPrint";
import {saveInk} from "./saveInk";
import "./gardenTicket.css";

type Page="stamps"|"lights"|"prints";
export type TicketStop=DiscoveryId|"rain"|"duet"|"beasts";
type Options={
  visit:(id:TicketStop,walk:boolean)=>void;
  tone:(note:NoteIndex)=>void;
  save:(state:LanternGame)=>void;
  won:()=>void;
};
const caption=["左上","上方","右上","左边","正中","右边","左下","下方","右下"];
const petals=Array.from({length:8},(_,i)=>`<path transform="rotate(${45*i} 32 32)" d="M32 29Q22 18 32 5Q42 18 32 29Z"/>`).join("");
const flower=`<svg viewBox="0 0 64 64" aria-hidden="true">${petals}<circle cx="32" cy="32" r="6"/></svg>`;
const lines=["上排","中排","下排","左列","中列","右列","左上到右下","右上到左下","点亮九盏灯"];
const pages:readonly [Page,string][]= [["stamps","集印"],["lights","花窗点灯"],["prints","藏签"]];

export function gardenTicket(world:World,opts:Options,page:Page="stamps"){
  if(document.querySelector("dialog[open]"))return;
  const dlg=document.createElement("dialog");
  dlg.className="gt-card";dlg.lang="zh-CN";dlg.setAttribute("aria-label","九宫游帖");
  dlg.innerHTML=`<header><strong>九宫游帖</strong><nav aria-label="游帖内容">${pages.map(([p,title])=>
    `<button data-tab="${p}">${title}</button>`).join("")}</nav>
    <button class="gt-exit" aria-label="收起游帖">${exit}</button></header>
    <div class="gt-leaf"></div>`;
  const get=<T extends HTMLElement=HTMLButtonElement>(selector:string)=>dlg.querySelector<T>(selector)!;
  const leaf=get<HTMLDivElement>(".gt-leaf");
  let game=restoreLanterns(world.lanternGame);
  const history:LanternGame[]=[];
  const book=()=>tickets(world.discoveries,game.solved);
  const vacant=book().marks.indexOf(false);
  let picked=Math.max(0,vacant),highlight=-1,serial=0;
  let ribbon=Math.max(0,book().earned.lastIndexOf(true));
  function launch(id:TicketStop,walk=false){
    dlg.close();
    opts.visit(id,walk);
  }
  function stamps(){
    const {marks,lines:total}=book();
    const [id,title,note]=outings[picked];
    const site=journeys[id];
    const active=marks[picked];
    leaf.innerHTML=`<div class="gt-board" role="group" aria-label="九种游园活动"></div>
      <section class="gt-side">
        <p class="gt-label">已集 ${marks.filter(Boolean).length} / 9 印　·　连成 ${total} / 8 线</p>
        <h2>${title} <small>${site.label}</small></h2>
        <p class="gt-note">${note}</p>
        <div class="gt-row"><button data-go class="gt-main">${active?"再玩一次":"现在就去"}</button><button data-walk>漫步前往</button></div>
        <p class="gt-tip">${total?`<button data-keep>已有 ${total} 枚连线书签，去看看 ›</button>`:"横、竖或斜着集齐三印，收一枚书签。"}</p>
        <div class="gt-more"><button data-visit="duet">柳下和鸣</button><button data-visit="rain">接雨成曲</button><button data-visit="beasts">檐上寻兽</button></div>
      </section>`;
    const board=get<HTMLDivElement>(".gt-board");
    outings.forEach(([key,name],i)=>{
      const b=document.createElement("button");
      b.dataset.stop=key;
      b.setAttribute("aria-pressed",String(i===picked));
      b.setAttribute("aria-label",name+(marks[i]?"，已集印":"，待集印"));
      b.innerHTML=`<span>${name}</span>`;
      b.prepend(impression(key,marks[i],176));
      if(marks[i])b.classList.add("gt-stamped");
      b.onclick=()=>{picked=i;stamps();get(`[data-stop="${key}"]`).focus({preventScroll:true})};
      board.append(b);
    });
    get("[data-go]").onclick=()=>launch(id);
    get("[data-walk]").onclick=()=>launch(id,true);
    if(total)get("[data-keep]").onclick=()=>{ribbon=book().earned.slice(0,8).lastIndexOf(true);show("prints")};
    for(const key of ["rain","duet","beasts"] as const)get(`[data-visit="${key}"]`).onclick=()=>launch(key);
  }

  function drawLamps(){
    const {left,lit}=solution(game.board);
    get(".gt-extra b").textContent=`已解 ${game.solved} / ${designs.length} 局`;
    const complete=game.board===allLit,least=solution(lanterns(game.round)).left;
    for(const [i,b]of Array.from(dlg.querySelectorAll<HTMLButtonElement>("[data-lamp]")).entries()){
      const on=!!(game.board&(1<<i));
      b.setAttribute("aria-pressed",String(on));
      b.setAttribute("aria-label",caption[i]+(on?"，亮":"，暗")+(i===highlight?"，试试这盏":""));
      b.classList.toggle("gt-suggest",i===highlight);
      b.disabled=complete;
    }
    get("h2").textContent=complete?"九灯齐明":"点亮九盏灯";
    get(".gt-label").textContent=`第 ${game.round+1} 局　·　已亮 ${lit} / 9　·　${game.turns} 步`;
    get(".gt-note").textContent=complete?
      (game.turns===least?"正好用最少的步数点亮了花窗。":`这一局最少只需 ${least} 步，再试试？`):
      "轻点一盏灯，它和上下左右相邻的灯会一起切换明暗。";
    get(".gt-tip").textContent=complete?
      "「九灯长明」已收入藏签。":highlight>=0?`先点${caption[highlight]}那盏，最快还需 ${left} 步。`:
      `从这里最快 ${left} 步。点错了也能接着解。`;
    get("[data-back]").disabled=!history.length||complete;
    get("[data-help]").textContent=complete?"收书签":"提示";
    get("[data-next]").textContent=complete?"下一局":"重来";
  }
  function update(next:LanternGame){
    game=next;highlight=-1;opts.save(game);drawLamps();
  }
  function flip(i:number){
    const changed=changeLamp(game,i);
    if(changed===game)return;
    history.push(game);
    if(history.length>64)history.shift();
    update(changed);
    if(game.board===allLit){
      opts.won();
      get("[data-next]").focus({preventScroll:true});
    }else opts.tone(([0,2,4,1,3,2,4,1,0] as const)[i]);
  }
  function lights(){
    leaf.innerHTML=`<div class="gt-board gt-lattice" role="group" aria-label="九盏花灯">
      ${caption.map((_,i)=>`<button data-lamp="${i}" aria-keyshortcuts="${i+1}">${flower}<span>${i+1}</span></button>`).join("")}
      </div>
      <section class="gt-side"><p class="gt-label"></p><h2></h2><p class="gt-note"></p>
        <p class="gt-tip" role="status" aria-live="polite"></p>
        <div class="gt-row"><button data-back>撤回</button><button data-help>提示</button><button class="gt-main" data-next>重来</button></div>
        <p class="gt-extra"><b></b><span>　·　可按数字 1–9</span></p>
      </section>`;
    for(let i=0;i<9;i++)get(`[data-lamp="${i}"]`).onclick=()=>flip(i);
    get("[data-back]").onclick=()=>{const prev=history.pop();if(prev)update(prev)};
    get("[data-help]").onclick=()=>{
      if(game.board===allLit){ribbon=8;show("prints");return}
      highlight=solution(game.board).next;
      drawLamps();get(`[data-lamp="${highlight}"]`).focus({preventScroll:true});
    };
    get("[data-next]").onclick=()=>{
      history.length=0;update(beginLanterns(game,true));get('[data-lamp="4"]').focus({preventScroll:true});
    };
    drawLamps();
  }

  async function prints(){
    const job=++serial;
    const {earned,marks}=book();
    const open=earned[ribbon];
    const [cells,title,verse]=ribbons[ribbon];
    const todo=cells.filter(i=>!marks[i]).map(i=>outings[i][1]).join("、");
    leaf.innerHTML=`<div class="gt-picture"></div>
      <section class="gt-side">
        <p class="gt-label">已收 ${earned.filter(Boolean).length} / 9 枚书签</p>
        <h2>${title}</h2><p class="gt-note">${open?verse:ribbon===8?"点亮一整扇花窗，就能收下这枚书签。":`${lines[ribbon]}连线，还差${todo}。`}</p>
        <div class="gt-collection">${ribbons.map(([,t],i)=>`<button data-print="${i}" aria-label="${t}，${earned[i]?"已收":"待收"}" class="${earned[i]?"ready":""}" aria-pressed="${i===ribbon}">${t}</button>`).join("")}</div>
        <button class="gt-main" data-save>${open?"保存书签":ribbon===8?"去点灯":"去集印"}</button>
      </section>`;
    for(let i=0;i<9;i++)get(`[data-print="${i}"]`).onclick=()=>{
      ribbon=i;void prints();get(`[data-print="${i}"]`).focus({preventScroll:true});
    };
    const picture=get<HTMLDivElement>(".gt-picture");
    const save=get("[data-save]");
    if(!open){
      picture.innerHTML=`<div class="gt-shadow"><span>${title}</span></div>`;
      const preview=new Image();
      preview.alt="";preview.src=windowPaper(ribbon);
      picture.firstElementChild!.prepend(preview);
      save.onclick=()=>{
        if(ribbon!==8)picked=cells.find(i=>!marks[i])??0;
        show(ribbon===8?"lights":"stamps");
      };
      return;
    }
    save.disabled=true;
    try{
      const paper=await makeBookmark(ribbon);
      if(job!==serial||!dlg.open)return;
      paper.setAttribute("aria-label",title+"书签");picture.replaceChildren(paper);
      const blob=await new Promise<Blob|null>(resolve=>paper.toBlob(resolve,"image/png"));
      if(!blob)throw Error("No bookmark data");
      if(job!==serial||!dlg.open)return;
      save.disabled=false;
      save.onclick=()=>saveInk(blob,title+".png");
    }catch{
      if(job!==serial||!dlg.open)return;
      save.disabled=false;save.textContent="重试";save.onclick=()=>void prints();
    }
  }

  function show(next:Page){
    serial++;page=next;
    for(const [p]of pages)get(`[data-tab="${p}"]`).setAttribute("aria-pressed",String(p===page));
    if(page==="stamps")stamps();
    if(page==="lights")lights();
    if(page==="prints")void prints();
  }
  for(const [p]of pages)get(`[data-tab="${p}"]`).onclick=()=>show(p);
  get(".gt-exit").onclick=()=>dlg.close();
  dlg.addEventListener("close",()=>{serial++;dlg.remove()},{once:true});
  dlg.addEventListener("keydown",e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return;
    if(e.key.toLowerCase()==="l"){
      e.preventDefault();e.stopPropagation();
      if(!e.repeat)dlg.close();
      return;
    }
    if(page==="lights"&&/^[1-9]$/.test(e.key)){
      e.preventDefault();e.stopPropagation();
      if(!e.repeat)flip(Number(e.key)-1);
      return;
    }
    const b=e.target;
    if(!(b instanceof HTMLButtonElement))return;
    const grid=b.closest(".gt-board,.gt-collection");
    if(!grid)return;
    const moves:Record<string,number>={ArrowUp:6,ArrowDown:3,ArrowLeft:2,ArrowRight:1};
    if(!Object.hasOwn(moves,e.key))return;
    const all=Array.from(grid.querySelectorAll("button"));
    const pos=all.indexOf(b);
    const target=moves[e.key]<3?pos-pos%3+(pos+moves[e.key])%3:(pos+moves[e.key])%9;
    e.preventDefault();e.stopPropagation();all[target].focus();
  });
  document.body.append(dlg);show(page);dlg.showModal();
  get(`[data-tab="${page}"]`).focus({preventScroll:true});
}
