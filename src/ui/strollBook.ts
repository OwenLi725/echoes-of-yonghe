import {promenades,type Stroll} from "../data/promenades";
import {poemPaper} from "./lotCard";
import {keepsakes,printWalk} from "./strollPrint";
import "./strollBook.css";

interface Actions{
  temporary:boolean;
  journey:(story:Stroll)=>void;
  sound:(pan:number)=>void;
}
const glyph=(d:string)=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
  stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const x=glyph("M5 5l14 14M19 5L5 19");
const save=glyph("M4 15v5h16v-5 M12 3v12m-5-5 5 5 5-5");
const next=glyph("M4 12h16m-6-6 6 6-6 6");
const back=glyph("M20 12H4m6-6-6 6 6 6");
const glass=glyph("M18 10a8 8 0 1 0-16 0 8 8 0 0 0 16 0m-2 6 6 6M10 6v8m-4-4h8");
const copies=["一","二","三"];
const count=promenades.length;

export function openStrollBook(done:readonly Stroll[],initial:Stroll|undefined,cb:Actions){
  const previous=document.activeElement as HTMLElement|null;
  const d=document.createElement("dialog");
  d.className="rw-notes";
  d.setAttribute("aria-label","同行笺");
  d.setAttribute("closedby","any");
  d.innerHTML=`
    <header>
      <h1>同行笺</h1>
      <span>${cb.temporary?"本次已收":"已收"} ${done.length} / ${count}</span>
      <nav aria-label="翻看同行笺">${promenades.map(({key},i)=>{
        const filled=done.includes(key),name=keepsakes[key].place;
        return `<button type="button" data-leaf="${key}" aria-label="第${copies[i]}笺，${name}，${filled?"已收":"未收"}" class="${filled?"collected":""}">${name}</button>`;
      }).join("")}</nav>
      <button type="button" aria-label="合上同行笺" data-shut>${x}</button>
    </header>
    <section>
      <article class="rn-paper">
        <div class="rn-front">
          <img alt="">
          <div>
            <strong></strong>
            <h2></h2>
            <p></p>
            <small>同行一程，收下这幅画。</small>
          </div>
        </div>
        <div class="rn-spread" hidden>
          ${[0,1].map(i=>`
          <figure>
            <button type="button" data-study="${i}"><img alt="">${glass}</button>
            <figcaption></figcaption>
          </figure>`).join("")}
          <i></i>
        </div>
      </article>
    </section>
    <footer>
      <div class="rn-colophon" aria-live="polite">
        <b></b><strong></strong><span></span>
      </div>
      <button type="button" data-turn></button>
      <button type="button" data-journey></button>
      <button type="button" data-save-note>${save}存笺</button>
    </footer>
    <div role="status" hidden></div>`;
  const el=<H extends HTMLElement=HTMLElement>(s:string)=>d.querySelector<H>(s)!;
  const button=(s:string)=>el<HTMLButtonElement>("[data-"+s+"]");
  const nav=Array.from(d.querySelectorAll<HTMLButtonElement>("[data-leaf]"));
  const image=Array.from(d.querySelectorAll<HTMLImageElement>(".rn-spread img"));
  const text=Array.from(d.querySelectorAll("figcaption"));
  const cover=el(".rn-front"),painting=el(".rn-spread");
  const corner=button("turn"),take=button("save-note"),go=button("journey");
  if(cb.temporary){
    take.title="仅在当前页面保留，请存笺留念。";
    el("header span").textContent+=" · 临时";
  }
  const status=el("[role=status]");
  let index=0,side=0,stamp=0,closed=false;
  const warn=(line:string)=>{
    status.hidden=!line;status.textContent=line;
  };
  const end=()=>{
    if(closed)return;
    stamp++;closed=true;
    if(d.open)d.close();
    d.remove();
    if(previous?.isConnected)previous.focus({preventScroll:true});
  };
  const pick=(i:number)=>{
    side=(i+2)%2;
    d.dataset.side=String(side);
    corner.innerHTML=side?back+"前一幅":"后一幅"+next;
  };
  const select=(i:number,focus=false)=>{
    index=(i+count)%count;
    const {key,title,invite}=promenades[index];
    const data=keepsakes[key],have=done.includes(key);
    const run=++stamp;
    warn("");pick(0);
    d.style.setProperty("--thread",data.silk);
    d.dataset.collected=String(have);
    nav.forEach((b,j)=>b.setAttribute("aria-pressed",String(j===index)));
    const number="第"+copies[index]+"笺";
    el(".rn-colophon b").textContent=copies[index];
    el(".rn-colophon strong").textContent=title;
    el(".rn-colophon span").textContent=data.names;
    go.innerHTML=have?"再同行":invite+next;
    take.hidden=corner.hidden=painting.hidden=!have;
    cover.hidden=have;
    take.disabled=true;
    if(have){
      const pages=image.map((p,j)=>{
        p.alt=data.description[j];
        p.parentElement!.setAttribute("aria-label","放大第"+copies[j]+"幅，"+data.description[j]);
        text[j].textContent=data.caption[j];
        p.src=data.illustration;
        return p.decode();
      });
      Promise.all(pages).then(()=>{
        if(stamp===run)take.disabled=false;
      }).catch(()=>{
        if(stamp===run)warn("画还没铺开。请合上再试一次。");
      });
    }else{
      const art=el<HTMLImageElement>(".rn-front img");
      if(!art.src)art.src=poemPaper;
      el(".rn-front strong").textContent=number+" · "+data.names;
      el(".rn-front h2").textContent=title;
      el(".rn-front p").textContent=data.lead;
    }
    if(focus){
      cb.sound((index-1)*.48);
      nav[index].focus({preventScroll:true});
    }
  };
  const enlarge=(first:number)=>{
    const {key,title}=promenades[index];
    if(!done.includes(key))return;
    const page=keepsakes[key];
    const view=document.createElement("dialog");
    view.className="rn-view";
    view.setAttribute("aria-label","近看"+title);
    view.setAttribute("closedby","any");
    view.innerHTML=`
      <button type="button" data-flip="0" aria-label="切换画面"><img alt=""></button>
      <div>
        <button type="button" data-flip="1" aria-label="换一幅">${next}</button>
        <p aria-live="polite"></p>
        <button type="button" data-fold aria-label="收起">${x}</button>
      </div>`;
    let n=first;
    const picture=view.querySelector("img")!;
    picture.src=page.illustration;
    const display=()=>{
      picture.style.objectPosition=n?"right center":"left center";
      picture.alt=page.description[n];
      const caption=page.caption[n].split(/(?<=，)/u).map(line=>{
        const phrase=document.createElement("span");
        phrase.textContent=line;
        return phrase;
      });
      view.querySelector("p")!.replaceChildren(...caption);
      pick(n);
    };
    const turn=()=>{n=1-n;display();cb.sound(n?.27:-.27)};
    for(const b of view.querySelectorAll<HTMLButtonElement>("[data-flip]"))b.onclick=turn;
    view.querySelector<HTMLButtonElement>("[data-fold]")!.onclick=()=>view.close();
    view.onkeydown=e=>{
      if(["ArrowRight","ArrowLeft"].includes(e.key)){e.preventDefault();turn()}
    };
    view.onclose=()=>{
      view.remove();
      if(!closed)button("study='"+n+"'").focus({preventScroll:true});
    };
    display();
    document.body.appendChild(view);view.showModal();
  };
  nav.forEach((b,i)=>b.onclick=()=>select(i,true));
  button("shut").onclick=end;
  go.onclick=()=>{end();cb.journey(promenades[index].key)};
  corner.onclick=()=>{pick(1-side);cb.sound(side?.35:-.35)};
  take.onclick=()=>{
    if(take.disabled||take.hidden)return;
    try{
      printWalk(promenades[index],image[0]);
      warn("");
    }catch{warn("这次没能保存，请再试一次。")}
  };
  image.forEach((p,i)=>p.parentElement!.onclick=()=>enlarge(i));
  d.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
    if(e.key==="ArrowRight"||e.key==="ArrowLeft"){
      e.preventDefault();select(index+(e.key==="ArrowRight"?1:-1),true);
    }
  };
  d.onclose=end;
  d.oncancel=e=>{e.preventDefault();end()};
  select(Math.max(0,promenades.findIndex(s=>s.key===(initial??done.at(-1)))));
  document.body.appendChild(d);d.showModal();
  nav[index].focus({preventScroll:true});
}
