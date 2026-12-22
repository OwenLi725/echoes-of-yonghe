import type {SanctuaryWishRecord} from "../types/sanctuary";
import type {PaperPreview} from "../scene/atelier/paperLights";
import {sanitizeWishText} from "../state/sanctuaryStore";
import paper from "../assets/palace/songwood.webp?inline";
import "./waterLetter.css";

type Style=SanctuaryWishRecord["style"];
const palettes:Record<Style,[string,string]>={
  gold:["琉璃金莲","#d78517"],pink:["粉荷映水","#d25068"],
  ivory:["素宣白莲","#f4eace"],jade:["翠玉青莲","#287065"],
};
type Preview=(view:PaperPreview|null)=>void;
const lotus=`<svg viewBox="-24 -32 48 36" aria-hidden="true" fill="currentColor" stroke="var(--thread)" stroke-width="1.45" stroke-linejoin="round">
<path d="M1 -1Q-11 -1 -23 -17Q-6 -17 1 -1M-1 -1Q11 -1 23 -17Q6 -17 -1 -1"/>
<path d="M1 0Q-16 -7 -14 -26Q1 -18 1 0M-1 0Q16 -7 14 -26Q-1 -18 -1 0"/>
<path d="M0 0Q-13 -15 0 -31Q13 -15 0 0Z"/>
<path d="M-16 0Q0 5 16 0" stroke="#905b20" fill="none"/></svg>`;

function position(body:HTMLElement,signal:AbortSignal,style:()=>Style,show?:Preview){
  const panel=body.closest("dialog")!;
  // Share the lantern paper with the 3D preview in both offline entries.
  panel.style.setProperty("--letter-fibres",'url("'+paper+'")');
  function frame(){
    if(signal.aborted||!panel.open)return;
    const portrait=matchMedia("(max-aspect-ratio: 9/10)").matches;
    const r=panel.getBoundingClientRect();
    const w=portrait?1:Math.max(.18,r.left/innerWidth);
    const h=portrait?Math.max(.18,r.top/innerHeight):1;
    show?.({style:style(),x:w*.50,y:h*.49,w,h});
  }
  frame();
  const observer=new ResizeObserver(frame);
  observer.observe(panel);
  window.addEventListener("resize",frame,{signal});
  window.visualViewport?.addEventListener("resize",frame,{signal});
  panel.addEventListener("transitionend",frame,{signal});
  signal.addEventListener("abort",()=>{observer.disconnect();panel.style.removeProperty("--letter-fibres");show?.(null)},{once:true});
  return frame;
}

export function writeLetter(body:HTMLElement,signal:AbortSignal,exit:()=>void,save:(text:string,style:Style)=>Promise<void>,show?:Preview){
  let chosen:Style="gold";
  const f=document.createElement("form");
  f.className="paper-letter";
  f.innerHTML=`<div class="letter-label"><label for="ys-wish-input">写下此刻心愿</label>
    <span class="letter-ink" aria-hidden="true">0 / 60</span></div>
    <textarea id="ys-wish-input" rows="3" maxlength="60" aria-describedby="letter-care" placeholder="愿家人岁岁平安，心有明灯，所行皆坦途。"></textarea>
    <div class="letter-styles" role="group" id="ys-wish-styles" aria-label="选一盏莲灯">
    ${(Object.keys(palettes) as Style[]).map(id=>{
      const [name,colour]=palettes[id];
      return `<button type="button" style="--petal:${colour}" data-style="${id}" aria-pressed="${chosen===id}">${lotus}${name}</button>`;
    }).join("")}</div>
    <p id="letter-care">莲灯在水上漂三天。心愿只存于此浏览器，清除网站数据后无法找回。</p>
    <div class="letter-actions">
      <button type="button" id="ys-wish-cancel">暂不放灯</button>
      <button type="submit" class="ys-btn-primary" data-testid="wish-submit-btn">放灯</button>
    </div>`;
  body.appendChild(f);
  const draw=position(body,signal,()=>chosen,show);
  const dyes=f.querySelectorAll<HTMLButtonElement>("button[data-style]");
  dyes.forEach(b=>b.onclick=()=>{
    chosen=b.dataset.style as Style;
    dyes.forEach(other=>other.setAttribute("aria-pressed",String(b===other)));
    draw();
  });
  const input=f.querySelector("textarea")!;
  const update=()=>{f.querySelector(".letter-ink")!.textContent=input.value.length+" / 60"};
  input.oninput=update;
  if(!matchMedia("(pointer: coarse)").matches)input.focus({preventScroll:true});
  f.querySelector<HTMLButtonElement>("#ys-wish-cancel")!.onclick=exit;
  f.onsubmit=async e=>{
    e.preventDefault();
    const send=f.querySelector<HTMLButtonElement>('[type="submit"]')!;
    if(send.disabled||signal.aborted)return;
    send.disabled=true;
    await save(sanitizeWishText(input.value)||"岁岁平安，心灯常明",chosen);
    if(!signal.aborted)exit();
  };
}

export function readLetter(body:HTMLElement,signal:AbortSignal,w:SanctuaryWishRecord,exit:()=>void,book:()=>void,show?:Preview){
  const day=new Intl.DateTimeFormat("zh-CN",{year:"numeric",month:"long",day:"numeric"}).format(w.createdAtMs);
  const sheet=document.createElement("div");
  sheet.className="paper-letter";
  sheet.innerHTML=`<div class="letter-label"><span>${palettes[w.style][0]}</span><small>${day}</small></div>
    <blockquote></blockquote>
    <p class="letter-privacy">这段心愿只保存在此浏览器的愿簿里。</p>
    <div class="letter-actions">
      <button type="button">回到水边</button>
      <button type="button" class="ys-btn-primary">翻开愿簿</button>
    </div>`;
  sheet.querySelector("blockquote")!.textContent=w.text;
  const [back,open]=sheet.querySelectorAll("button");
  back.onclick=exit;
  open.onclick=()=>{exit();book()};
  body.appendChild(sheet);
  position(body,signal,()=>w.style,show);
}
