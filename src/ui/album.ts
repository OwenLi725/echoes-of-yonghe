import "./album.css";
import {DISCOVERY_BY_ID as all,type DiscoveryId as Id} from "../data/discoveries";
import {activeSeal,journeys,sections,trailNote} from "../data/album";
import type {SanctuaryWorldState as World} from "../types/sanctuary";
import {ZONE_ORDER} from "../world/worldLayout";
import {countDiscoveries,getWorldRank} from "../state/sanctuaryStore";
import {blends} from "../rituals/teaService";
import {openTeaMark} from "./teaMark";
import glaze from "../assets/palace/teaGlazes.webp?inline";
import {impression} from "./seals";
import {paintLeaf,spread} from "./albumPaper";
import {lightCount} from "../rituals/sunThread";
import {hillCount} from "../rituals/lanternHill";
import {keepLotCard} from "./lotCard";

const fmt=new Intl.DateTimeFormat("zh-CN",{month:"long",day:"numeric",year:"numeric",timeZone:"Asia/Shanghai"});
const glyph=(line:string)=>`<svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.65">${line}</svg>`;
const store=glyph('<path d="M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4M12 3v13M7 11l5 5 5-5"/>');
const walker=glyph('<circle cx="14" cy="4" r="2"/><path d="M5 12l3-3 4-1 4 4h4M9 14l4-6M4 20l4-1 2-5 4 2 1 5"/>');
const go=glyph('<path d="M4 12h16M14 6l6 6-6 6"/>');
const friends=glyph('<circle cx="8" cy="8" r="3.5"/><path d="M2 20v-1a6 6 0 1 1 12 0v1M14 5a3.5 3.5 0 1 1 .5 6.5m1 1.5c4 0 6.5 3 6.5 7"/>');
const badge=glyph('<path d="M3 5h18v14H3zM6 2v20M18 2v20M9 8h6m-6 4h6M9 16h2"/>');

type Position={seal:Id;page:number};
export interface TurningPages{
  remember:(next:Position)=>void;
  last?:Position;
  meet:()=>void;
  mountain:()=>void;
  light:()=>void;
  follow:(id:Id,walk:boolean)=>void;
}

export function openImpressions(body:HTMLElement,world:World,control:TurningPages){
  const owned=world.discoveries;
  const book=body.closest("dialog")!;
  const {current,next,progress}=getWorldRank(world.merit);
  let {page,seal}=control.last??activeSeal(owned);
  const el=document.createElement("section");
  el.className="yx";
  el.setAttribute("aria-label","五卷印谱");
  el.style.setProperty("--tea-glaze",`url("${glaze}")`);
  const tabs=sections.map((s,i)=>`<button type="button" data-scroll="${i}" aria-label="${s.title}">
    <i>${s.key}</i>${s.short}</button>`).join("");
  const count=countDiscoveries(world);
  el.innerHTML=`
    <div class="yx-left">
      <div class="yx-paint" aria-hidden="true">
        <div class="yx-image"></div><div class="yx-overlay"><b></b><span></span></div>
      </div>
      <article class="yx-story" aria-live="polite">
        <div class="yx-heading">
          <div class="yx-print"></div>
          <div><b></b><h2></h2></div>
        </div>
        <p></p>
        <div class="yx-actions">
          <button type="button" data-walk>${walker}走过去</button>
          <button type="button" data-travel><span></span>${go}</button>
        </div>
      </article>
    </div>
    <div class="yx-right">
      <nav class="yx-tabs" aria-label="翻卷">${tabs}</nav>
      <div class="yx-row"><span></span><i></i><b></b></div>
      <div class="yx-seals" role="group" aria-label="选择一枚印"></div>
      <div class="yx-tools">
        <button type="button" data-info title="游历足迹">${badge}<span>足迹</span></button>
        <button type="button" data-friends aria-label="相逢册" title="相逢册 · 访友与留影">${friends}<span>相逢</span></button>
        <button type="button" data-print title="保存五卷印谱">${store}<span>存印谱</span></button>
        <div class="yx-cups" role="group" aria-label="茶笺">
          <b>茶笺</b>
          ${blends.map((blend,i)=>`<button type="button" data-cup="${i}"><i style="background-position:100% ${50*i}%"></i></button>`).join("")}
        </div>
      </div>
      <div class="yx-total"><i></i><span>收印 ${count} / 40</span>· <b>${current.title}</b> · 福慧 ${world.merit}<i></i></div>
    </div>`;
  body.append(el);
  const find=<T extends HTMLElement=HTMLElement>(s:string)=>el.querySelector<T>(s)!;
  const allBtns=(s:string)=>Array.from(el.querySelectorAll<HTMLButtonElement>(s));
  const nav=allBtns("[data-scroll]"),art=find(".yx-image");
  const tray=find(".yx-seals");
  const slots=sections[0].list.map(()=>{
    const b=document.createElement("button");
    b.type="button";
    b.innerHTML='<i></i><span></span>';
    tray.append(b);return b;
  });

  function describe(){
    const record=all[seal];
    const entry=journeys[seal];
    const date=owned[seal];
    let info=date?"收印于 "+fmt.format(date):trailNote(seal,world)||"待寻";
    if(!date&&entry.cat)info="去看"+entry.label.slice(1);
    find(".yx-story b").textContent=info;
    find(".yx-story h2").textContent=record.title;
    find(".yx-story p").textContent=date?record.lore:record.hint;
    find(".yx-print").replaceChildren(impression(seal,!!date,310));
    find("[data-travel] span").textContent=entry.open==="weather"?"选天时":entry.open==="echo"?"打开拾音":
      entry.open==="chant"?"敲木鱼":entry.open==="beads"?"拨念珠":entry.cat?entry.label:"去"+entry.label;
    for(const slot of slots)slot.setAttribute("aria-pressed",String(slot.dataset.seal===seal));
    control.remember({seal,page});
  }

  function paint(){
    const section=sections[page];
    for(const [i,button] of nav.entries())button.setAttribute("aria-pressed",String(page===i));
    paintLeaf(art,page);
    find(".yx-overlay b").textContent=section.title;
    find(".yx-overlay span").textContent=section.line;
    find(".yx-row span").textContent="卷"+section.key+" · "+section.title;
    const n=section.list.filter(x=>owned[x]).length;
    find(".yx-row b").textContent=n===8?"八印齐全":"已收 "+n+" / 8";
    for(const [i,id] of section.list.entries()){
      const mark=all[id],has=!!owned[id];
      const b=slots[i];
      b.classList.toggle("earned",has);
      b.dataset.seal=id;
      b.setAttribute("aria-label",mark.title+"，"+(has?"已收":"待寻"));
      b.querySelector("i")!.replaceChildren(impression(id,has));
      b.querySelector("span")!.textContent=mark.title;
    }
    describe();
    el.scrollTop=0;
  }
  function open(i:number,id?:Id){
    page=(i+nav.length)%nav.length;
    const list=sections[page].list;
    seal=id??list.find(x=>!owned[x])??list[0];
    paint();
    if(!world.settings.reduceMotion){
      art.animate([{opacity:.61,transform:"translateX(4px)"},{opacity:1,transform:"none"}],{duration:295,easing:"ease-out"});
      tray.animate([{opacity:.51},{opacity:1}],{duration:207});
    }
  }
  for(const [i,b] of nav.entries())b.onclick=()=>{if(page!==i)open(i)};
  for(const [i,b] of slots.entries()){
    b.onclick=()=>{
      seal=sections[page].list[i];
      describe();
      const desc=find(".yx-story");
      if(matchMedia("(max-width:715px) and (orientation:portrait)").matches){
        const room=el.getBoundingClientRect();
        const under=desc.getBoundingClientRect().bottom-room.bottom;
        if(under>1)el.scrollBy({top:under+9,behavior:world.settings.reduceMotion?"instant":"smooth"});
      }
    };
  }
  el.addEventListener("keydown",e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    const k=e.key;
    const j=slots.indexOf(e.target as HTMLButtonElement);
    if(k==="PageDown"||k==="PageUp"||nav.includes(e.target as HTMLButtonElement)&&(k==="ArrowLeft"||k==="ArrowRight")){
      e.preventDefault();
      open(page+(k==="PageUp"||k==="ArrowLeft"?-1:1));
      nav[page].focus({preventScroll:true});
    }else if(j>=0&&["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","End"].includes(k)){
      const step=k==="ArrowLeft"?-1:k==="ArrowRight"?1:k==="ArrowUp"?-4:4;
      const index=k==="Home"?0:k==="End"?7:(j+8+step)%8;
      e.preventDefault();slots[index].focus();slots[index].click();
    }
  });
  let start:{x:number;y:number;id:number}|null=null;
  const painting=find(".yx-paint");
  painting.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    painting.setPointerCapture(e.pointerId);
    start={x:e.clientX,y:e.clientY,id:e.pointerId};
  };
  painting.onpointerup=e=>{
    if(!start||start.id!==e.pointerId)return;
    const dx=e.clientX-start.x;
    if(Math.abs(dx)>36&&Math.abs(dx)>Math.abs(e.clientY-start.y)*1.4)open(page+(dx<0?1:-1));
    start=null;
  };
  painting.onpointercancel=()=>{start=null};
  find("[data-walk]").onclick=()=>control.follow(seal,true);
  find("[data-travel]").onclick=()=>control.follow(seal,false);
  for(const [i,b] of allBtns("[data-cup]").entries()){
    const t=world.teaLeaves?.[i];
    const label=blends[i].label+(t?" · 查看茶笺":" · 去茶亭收集");
    b.classList.toggle("blank",!t);
    b.setAttribute("aria-label",label);b.title=label;
    b.onclick=()=>t?openTeaMark(book,i,t):control.follow("three_teas",false);
  }
  find("[data-friends]").onclick=control.meet;
  const save=find<HTMLButtonElement>("[data-print]");
  save.onclick=async()=>{
    const label=save.querySelector("span")!;
    save.disabled=true;label.textContent="装裱中";
    try{
      const canvas=document.createElement("canvas");
      const file=await spread(canvas,owned);
      if(book.open&&el.isConnected)keepLotCard(canvas,file);
      label.textContent="存印谱";
    }catch{label.textContent="再试一次"}
    finally{save.disabled=false}
  };
  find("[data-info]").onclick=()=>{
    const d=document.createElement("dialog");
    d.className="yx-inside";
    d.setAttribute("aria-label","游历足迹");
    d.setAttribute("closedby","any");
    d.innerHTML=`
      <header><i>${current.sealChar}</i><h3>${current.title} · 第${current.level}境</h3><button aria-label="关闭足迹" type="button">×</button></header>
      <p>${current.unlockSummary}</p>
      <meter min="0" max="1" value="${progress}" aria-label="境界进度"></meter>
      <p>${next?"离「"+next.title+"」还差 "+Math.max(0,next.minMerit-world.merit)+" 福慧":"九鲤圆满"}</p>
      <dl>${[["走过",world.visitedZones.length+" / "+ZONE_ORDER.length+" 处"],["收印",count+" / 40 枚"],
        ["连续来访",world.streak+" 天"],["拨珠",world.beadRounds+" 串"],["品茶",world.teaBrewCount+" 盏"],
        ["福慧",String(world.merit)]].map(([name,v])=>`<div><dt>${name}</dt><dd>${v}</dd></div>`).join("")}</dl>
        <button type="button" class="yx-hill">五百罗汉山 · ${hillCount(world.hillLights??0)} / 5 景 <span>借灯看山　›</span></button>
        <button type="button" class="yx-sun">照佛楼 · ${lightCount(world.cloudLight??0)} / 6 式 <span>引光寻龙　›</span></button>`;
    const close=()=>d.close();
    d.querySelector<HTMLButtonElement>(".yx-hill")!.onclick=()=>{d.close();control.mountain()};
    d.querySelector<HTMLButtonElement>(".yx-sun")!.onclick=()=>{d.close();control.light()};
    d.querySelector("button")!.onclick=close;
    book.addEventListener("close",close);
    d.addEventListener("close",()=>{book.removeEventListener("close",close);d.remove()},{once:true});
    document.body.append(d);d.showModal();
  };
  paint();
}
