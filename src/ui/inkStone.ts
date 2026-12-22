import type {SanctuaryWorldState} from "../types/sanctuary";
import {onLetteringReady} from "../rituals/inscription";
import {signature} from "../rituals/gardenCarving";
import {InkSheet,bookFrom,collected,inks,plants,plates,tones,
  type Chop,type InkChange,type Plant,type PressLens} from "../rituals/gardenPress";
import {width,height,top,left,iw,ih,RubbingPaper} from "../rituals/inkPaper";
import "./inkStone.css";

export interface PressView{
  onSteleProgress:InkChange;
  onSteleZone:(zone?:DOMRect)=>void;
  onSteleGesture:(x:number,y:number,zoom?:number)=>void;
  onDetail?:(subject:PressLens|null)=>void;
}
const stamps:Chop[]=["square","round","leaf"];
const names=["方印","圆印","叶印"];
const cutName=(k:Plant)=>plates[k].season+plates[k].plant;
type Mode="desk"|"stone"|"mount";
const mark=(v:boolean)=>String(v);
const learn={
  orchid:"碑的东面刻蒙古文。转到南面，可以找到满文。",
  bamboo:"碑的南面刻满文。朝里走来，先迎上这一面。",
  mum:"碑的西面刻藏文。绕到背面，就到了北面。",
  plum:"碑的北面刻汉文。绕过两个转角，就回到南面。"
};

function saveImage(image:HTMLCanvasElement,label:string){
  return new Promise<boolean>(resolve=>{
    image.toBlob(blob=>{
      if(!blob){resolve(false);return}
      const a=document.createElement("a"),url=URL.createObjectURL(blob);
      a.href=url;a.download="雍和拾音·"+label+".png";
      a.click();
      window.setTimeout(()=>URL.revokeObjectURL(url),30000);
      resolve(true);
    },"image/png");
  });
}

export function rubbing(parent:HTMLElement,state:SanctuaryWorldState,v:PressView,signal:AbortSignal){
  const book=bookFrom(state);
  let sheet=new InkSheet(book),mode:Mode="desk",classic=false;
  const body=document.createElement("div");
  body.className="ink-stone";
  body.innerHTML=`
    <div class="ink-field">
      <div class="ink-scroll">
        <canvas class="ys-stele-canvas" id="ys-stele-canvas" width="${width}" height="${height}"></canvas>
        <span class="ink-pad" aria-hidden="true" hidden></span>
      </div>
      <div class="ink-orbit" role="group" aria-label="拖动换个角度" hidden>
        <button type="button" data-step="-1" aria-label="看上一面">‹</button>
        <button type="button" data-step="1" aria-label="看下一面">›</button>
        <span class="ink-zoom">
          <button type="button" data-size=".816" aria-label="拉远">−</button>
          <button type="button" data-size="1" aria-label="回到正面">归位</button>
          <button type="button" data-size="1.228" aria-label="拉近">＋</button>
        </span>
      </div>
    </div>
    <div class="ink-tools">
      <div class="ink-tabs" role="group" aria-label="拓印、观碑或赏屏">
        <button type="button" data-press="desk">拓花笺</button>
        <button type="button" data-press="stone">绕碑看</button>
        <button type="button" data-press="mount">赏屏风</button>
      </div>
      <div class="ink-heading"><h2></h2><span class="ink-count"></span></div>
      <p class="ink-verse"></p>
      <div class="ink-plants" role="group" aria-label="四时花板">
        ${plants.map(k=>`<button type="button" data-plant="${k}"><span>${cutName(k)}</span><i aria-hidden="true"></i></button>`).join("")}
      </div>
      <div class="ink-desk">
        <div class="ink-supplies">
          <div class="ink-pigment" role="group" aria-label="选墨色">
            ${tones.map(k=>`<button type="button" data-dye="${k}" title="${inks[k].name}" aria-label="${inks[k].name}" style="--dye:${inks[k].dye}"><span></span><small>${inks[k].name}</small></button>`).join("")}
          </div>
          <div class="ink-seals" role="group" aria-label="选印章">
            ${stamps.map((s,i)=>`<button type="button" data-cut="${s}" aria-label="${names[i]}" title="${names[i]}"><canvas width="82" height="82" aria-hidden="true"></canvas></button>`).join("")}
          </div>
        </div>
        <div class="ink-ratio" role="status"><span id="ys-stele-pct"></span><div class="ink-trail"><i></i></div></div>
        <p class="ink-note"></p>
        <div class="ink-actions">
          <button type="button" class="ink-take" data-testid="stele-dab-btn" autofocus>轻拍拓包</button>
          <button type="button" class="ink-again" hidden>再拓一张</button>
          <button type="button" class="ink-original" hidden>旧笺</button>
        </div>
      </div>
      <div class="ink-story" hidden>
        <p class="ink-history"></p>
        <p class="ink-intro"></p>
        <div class="ink-actions">
          <button type="button" class="ink-return"></button>
          <button type="button" class="ink-file" hidden>保存屏风</button>
        </div>
      </div>
      <div class="ink-quiet" role="status"></div>
    </div>`;
  parent.append(body);
  const el=<T extends HTMLElement=HTMLElement>(q:string)=>body.querySelector<T>(q)!;
  const all=(q:string)=>[...body.querySelectorAll<HTMLButtonElement>(q)];
  const canvas=el<HTMLCanvasElement>("#ys-stele-canvas");
  const paper=new RubbingPaper(canvas.getContext("2d")!);
  const pad=el(".ink-pad"),field=el(".ink-field"),orbit=el(".ink-orbit");
  const pct=el("#ys-stele-pct"),bar=el(".ink-trail i"),note=el(".ink-note");
  const btn=el<HTMLButtonElement>(".ink-take"),again=el(".ink-again"),old=el(".ink-original");
  const count=el(".ink-count"),heading=el("h2"),verse=el(".ink-verse"),story=el(".ink-story");
  const desk=el(".ink-desk"),scroll=el(".ink-scroll");
  const file=el<HTMLButtonElement>(".ink-file"),status=el(".ink-quiet");
  const cards=all("[data-plant]"),dyes=all("[data-dye]"),cuts=all("[data-cut]"),modes=all("[data-press]");
  let owner:number|undefined,lastX=0,lastY=0,soundAt=0,pending=false,gesture:number|undefined;
  let timer=0,rerender=0;
  function area(){
    if(!signal.aborted)v.onSteleZone(field.getBoundingClientRect());
  }
  function inspect(){
    const lens=mode==="desk"?"printDesk":mode==="mount"?"inkAlbum":plates[book.open].lens;
    v.onDetail?.(lens);area();
  }
  function milestones(){
    const n=collected(book);
    count.textContent=n===4?"四扇齐了":`已藏 ${n} / 4`;
    for(const [i,card] of cards.entries()){
      const k=plants[i],p=book.sheets[k].progress;
      const label=mode==="stone"?plates[k].side+"面":cutName(k);
      card.firstElementChild!.textContent=label;
      card.dataset.done=mark(p===1);
      card.setAttribute("aria-label",label+(p===1?"，已藏":p>0?"，未拓完":""));
      card.setAttribute("aria-pressed",mark(k===book.open));
    }
  }
  function render(){
    if(signal.aborted||mode!=="desk")return;
    paper.render(sheet,classic);
    const done=sheet.done;
    const a=sheet.amount;
    pct.textContent=done?"已钤印":a?`已拓 ${a}%`:"待上墨";
    bar.style.width=a+"%";
    btn.textContent=done?"保存拓片":"轻拍拓包";
    again.hidden=!done;
    scroll.dataset.ready=mark(done);
    note.textContent=done?(sheet.practice?"试拓已成。原先收好的花笺还在屏风上。":
      collected(book)===4?"四季齐了。到「赏屏风」收下整幅四时拓屏。":"这张已上屏。还可以试试别的墨色和印章。"):
      sheet.practice?"尽管试拓，已收好的那张会留在屏风上。":"按住纸面慢慢抹开，也可以轻拍拓包。";
    if(done)milestones();
  }
  function decorate(){
    const {ink,stamp}=sheet.page;
    for(const [i,b] of dyes.entries())b.setAttribute("aria-pressed",mark(tones[i]===ink));
    for(const [i,b] of cuts.entries()){
      const c=b.querySelector("canvas")!.getContext("2d")!;
      c.clearRect(0,0,82,82);
      signature(c,book.open,stamps[i],41,41,i===2?59:68);
      b.setAttribute("aria-pressed",mark(stamps[i]===stamp));
    }
    el(".ink-seals").hidden=classic;
    old.hidden=!(book.original&&book.open==="bamboo");
    old.textContent=classic?"花笺":"旧笺";
    old.setAttribute("aria-pressed",mark(classic));
  }

  function update(){
    const k=book.open,p=plates[k],mount=mode==="mount",work=mode==="desk";
    body.dataset.sheet=mode;
    scroll.hidden=desk.hidden=!work;
    story.hidden=orbit.hidden=work;
    for(const b of modes)b.setAttribute("aria-pressed",mark(mode===b.dataset.press));
    for(const b of all("[data-step]"))b.hidden=mount;
    heading.textContent=work?p.title:mount?"四时拓屏":`${p.side}面 · ${cutName(k)}`;
    verse.textContent=work?p.verse.join("，")+"。":mount?"春兰　夏竹　秋菊　冬梅":"原碑的"+p.side+"面 · "+p.script;
    status.textContent="";
    milestones();
    canvas.setAttribute("aria-label",`${classic?"旧笺":cutName(k)}，${p.verse.join("，")}。在纸面移动上墨，或按轻拍拓包。`);
    if(work){decorate();render()}
    else{
      el(".ink-history").textContent=mount?p.hint:`北京雍和宫正殿前的《喇嘛说》方碑刻于1792年。${learn[k]}`;
      el(".ink-intro").textContent=mount?(collected(book)===4?"四幅已装裱。春兰在最右，往左读到冬梅。":
        "颜色浅的是底稿。拓好一张，守碑人就替你装上一扇。"):
        "园中把亭子移到了西院。眼前的花木图和题诗是新作，拓印只用案上的木板。";
      el(".ink-return").textContent="去拓"+cutName(k);
      file.hidden=!mount||collected(book)<4;
    }
    inspect();
    cancelAnimationFrame(rerender);rerender=requestAnimationFrame(area);
  }
  function persist(final=false){
    if(!pending)return;
    if(sheet.done||final||performance.now()-soundAt>=119){
      pending=false;soundAt=performance.now();
      if(!sheet.practice)v.onSteleProgress(book,sheet.done?"finish":"dab");
    }
  }
  function end(){
    if(owner!==undefined&&canvas.hasPointerCapture(owner))canvas.releasePointerCapture(owner);
    owner=undefined;pad.hidden=true;persist(true);
  }
  function turn(next:Plant){
    if(book.open===next)return;
    end();
    book.open=next;classic=false;
    sheet=new InkSheet(book);
    v.onSteleProgress(book,"turn");
    update();
  }
  function tab(m:Mode){
    if(m===mode)return;
    end();gesture=undefined;mode=m;update();
  }

  // Replaying a stroke always uses its unscaled page coordinate. Pointer
  // capture ends even when released outside the paper or during a page turn.
  function dab(x:number,y:number){
    if(!sheet.dab(x,y))return;
    pending=true;
  }
  function sample(e:PointerEvent,first:boolean){
    const r=canvas.getBoundingClientRect();
    const sx=(e.clientX-r.left)/r.width,sy=(e.clientY-r.top)/r.height;
    const x=(sx*width-left)/iw,y=(sy*height-top)/ih;
    pad.hidden=x<-.22||x>1.22||y<-.13||y>1.13;
    if(pad.hidden)return;
    pad.style.left=(100*sx)+"%";pad.style.top=(100*sy)+"%";
    const dist=Math.hypot((lastX-x)*iw,(lastY-y)*ih);
    if(!first&&dist<38)return;
    const steps=first?1:Math.ceil(dist/66);
    for(let i=1;i<=steps;i++)dab(lastX+(x-lastX)*i/steps,lastY+(y-lastY)*i/steps);
    lastX=x;lastY=y;
    if(pending){render();persist()}
    if(sheet.done)end();
  }
  canvas.addEventListener("pointerdown",e=>{
    if(e.button!==0||owner!==undefined||sheet.done||!e.isPrimary)return;
    owner=e.pointerId;canvas.setPointerCapture(owner);sample(e,true);
  });
  canvas.addEventListener("pointermove",e=>{if(e.pointerId===owner)sample(e,false)});
  for(const ev of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(ev,e=>{
    if((e as PointerEvent).pointerId===owner)end();
  });
  async function download(album=false){
    if(status.textContent||signal.aborted)return;
    const label=album?"四时拓屏":plates[book.open].title+(classic?"·旧笺":"");
    status.textContent="正在装裱…";
    try{
      const image=album?RubbingPaper.screen(book):canvas;
      if(!await saveImage(image,label))throw Error("PNG unavailable");
      status.textContent="已生成「"+label+"」";
    }catch{status.textContent="图片没有存好，请再试一次。"}
    if(signal.aborted)return;
    clearTimeout(timer);timer=window.setTimeout(()=>{status.textContent=""},1320);
  }
  btn.addEventListener("click",()=>{
    end();
    if(sheet.done){void download();return}
    const [x,y]=sheet.lightest();
    dab(x,y);render();persist(true);
  });
  again.addEventListener("click",()=>{
    end();sheet.reset();status.textContent="";render();btn.focus();
  });
  old.addEventListener("click",()=>{
    end();classic=!classic;decorate();render();
  });
  for(const [i,b] of dyes.entries())b.addEventListener("click",()=>{
    if(tones[i]===sheet.page.ink)return;
    end();sheet.page.ink=tones[i];v.onSteleProgress(book,"colour");decorate();render();
  });
  for(const [i,b] of cuts.entries())b.addEventListener("click",()=>{
    if(stamps[i]===sheet.page.stamp)return;
    end();sheet.page.stamp=stamps[i];v.onSteleProgress(book,"chop");decorate();render();
  });
  for(const [i,b] of cards.entries())b.addEventListener("click",()=>turn(plants[i]));
  for(const t of modes)t.addEventListener("click",()=>tab(t.dataset.press as Mode));
  el(".ink-return").addEventListener("click",()=>{tab("desk");btn.focus()});
  file.addEventListener("click",()=>void download(true));
  const cycle=(step:number)=>turn(plants[(plants.indexOf(book.open)+step+4)%4]);
  for(const t of all("[data-step]"))t.addEventListener("click",()=>cycle(+t.dataset.step!));
  function magnify(a:number){if(a===1)inspect();else v.onSteleGesture(0,0,a)}
  for(const t of all("[data-size]"))t.addEventListener("click",()=>magnify(+t.dataset.size!));
  let dragX=0,dragY=0;
  orbit.addEventListener("pointerdown",e=>{
    if((e.target as Element).closest("button")||gesture!=null||e.button!==0)return;
    orbit.setPointerCapture(e.pointerId);
    gesture=e.pointerId;dragX=e.clientX;dragY=e.clientY;
  });
  orbit.addEventListener("pointermove",e=>{
    if(e.pointerId!==gesture)return;
    v.onSteleGesture((dragX-e.clientX)*.005,(e.clientY-dragY)*.006);
    dragX=e.clientX;dragY=e.clientY;
  });
  for(const ev of ["lostpointercapture","pointerup","pointercancel"])orbit.addEventListener(ev,e=>{
    if(gesture===(e as PointerEvent).pointerId)gesture=undefined;
  });
  orbit.addEventListener("wheel",e=>{
    e.preventDefault();magnify(Math.exp(-.0018*e.deltaY));
  },{passive:false});
  parent.closest("dialog")?.addEventListener("keydown",e=>{
    if(e.isComposing||e.altKey||e.metaKey||e.ctrlKey)return;
    const right=e.key==="ArrowRight";
    if(right||e.key==="ArrowLeft"){e.preventDefault();cycle(right?1:-1)}
    if(mode==="desk")return;
    if(["+","=","-","0"].includes(e.key)){
      e.preventDefault();magnify(e.key==="0"?1:e.key==="-"?.816:1.228);
    }
  },{signal});
  const observer=new ResizeObserver(()=>{end();area()});
  observer.observe(field);
  window.addEventListener("blur",end,{signal});
  window.addEventListener("pagehide",end,{signal});
  window.addEventListener("resize",area,{signal});
  signal.addEventListener("abort",()=>{
    end();clearTimeout(timer);cancelAnimationFrame(rerender);
    observer.disconnect();v.onSteleZone();v.onDetail?.(null);
  },{once:true});
  const refresh=()=>{paper.invalidate();render()};
  refresh();
  if(book.original)onLetteringReady(refresh);
  update();
  btn.focus({preventScroll:true});
}
