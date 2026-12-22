import type {SanctuaryStage} from "../scene/SanctuaryStage";
import type {CatId,WorldCatPlacement} from "../types/sanctuary";
import {NORTH_ENTRY} from "../world/northPlan";
import {SCENIC_ZONES,resolveZoneAt} from "../world/worldLayout";
import {paintedWalk,printWalk,type Leaf} from "./pairCard";
import {saveInk} from "./saveInk";
import "./pairBook.css";

const paw='<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 18C4 15 9 10 12 10S20 15 19 18C18 22 15 20 12 20S6 22 5 18"/><ellipse cx="4.3" cy="10" rx="2.1" ry="3"/><ellipse cx="19.7" cy="10" rx="2.1" ry="3"/><ellipse cx="9.15" cy="5.3" rx="2.35" ry="3.1"/><ellipse cx="14.85" cy="5.3" rx="2.35" ry="3.1"/></svg>';

export function openPairBook(stage:SanctuaryStage,season:number,home:(cat:WorldCatPlacement)=>void,sound:(id:CatId)=>void){
  const cat=stage.companion,sheet=stage.gardenSheet;
  if(!cat||!sheet||!sheet.person.length)return;
  const date=new Date();
  const d=document.createElement("dialog");
  d.className="pw-book";
  d.setAttribute("aria-label","与"+cat.name+"同行的足迹");
  d.setAttribute("closedby","any");
  const place=sheet.places.map(p=>SCENIC_ZONES[p].shortName);
  const last=sheet.person.at(-1)!;
  const here=SCENIC_ZONES[resolveZoneAt(last.x,last.z)].shortName;
  const heading=place.length===1?place[0]:place[0]===here?"回到"+here:place[0]+" · "+here;
  const passage=stage.waitingOutside?cat.name+"在门外等你。":sheet.waits>0?
    "你进殿时，"+cat.name+"在门外等了你"+(sheet.waits===1?"一":sheet.waits)+"回。":
    sheet.steps>11?"停下来时，"+cat.name+"会回头看看你。":"往前走走，"+cat.name+"会跟上来。";
  const length=sheet.steps>0?sheet.steps+" 步":Math.round(sheet.metres)+" 米";
  d.innerHTML=`
    <header>
      <h1>${paw}与${cat.name}同行</h1>
      <span>${length} · ${place.length} 处风景</span>
      <button type="button" aria-label="关闭足迹" data-back>×</button>
    </header>
    <div class="pw-main">
      <section>
        <div class="pw-chart"></div>
        <div class="pw-key">
          <span><i></i>我的脚步</span><span>${paw}${cat.name}</span>
          <div class="pw-leaves" role="group" aria-label="切换庭院"></div>
        </div>
      </section>
      <aside>
        <button class="pw-frame" type="button" aria-label="换个合影动作">
          <canvas width="720" height="600"></canvas>
          <small>换动作</small>
        </button>
        <div class="pw-words">
          <h2>${heading}</h2>
          <p>${passage}</p>
          <p role="status">送它回去前，记得存下游园图。</p>
        </div>
      </aside>
    </div>
    <footer>
      <button type="button" data-home>送它回去</button>
      <button type="button" data-keep>继续走</button>
      <button type="button" data-save disabled>存游园图</button>
    </footer>`;
  const button=(q:string)=>d.querySelector<HTMLButtonElement>(q)!;
  const image=d.querySelector("canvas")!,photo=button(".pw-frame"),capture=button("[data-save]");
  const key=d.querySelector(".pw-leaves")!,chart=d.querySelector(".pw-chart")!;
  const status=d.querySelector('[role="status"]')!;
  let leaves:Leaf[]=[],ready=false,writing=false,epoch=0,done=false,pose=0;
  let timer=0;
  const poses=[0,2,4,1];
  function sync(){
    photo.disabled=writing;
    capture.disabled=writing||!ready||!leaves.length;
    capture.textContent=writing?"落印中":"存游园图";
  }
  function leave(){
    if(done)return;
    done=true;
    epoch++;
    clearTimeout(timer);
    stage.arrangeSitting(null);
    if(d.open)d.close();
    d.remove();
  }
  const offer=()=>{
    ready=false;
    sync();
    stage.arrangeSitting({canvas:image,subject:cat,together:true,season,gesture:poses[pose],turn:0,close:false});
    clearTimeout(timer);
    timer=window.setTimeout(()=>{
      if(done||ready)return;
      status.textContent="点合影重新入画。";
    },4800);
  };
  const failed=()=>{
    ready=false;sync();
    status.textContent="点合影重新入画。";
  };
  image.addEventListener("sitting-error",failed);
  image.addEventListener("sitting-ready",()=>{
    if(!d.open)return;
    clearTimeout(timer);ready=true;sync();
    status.textContent=poses[pose]===4?"轻轻把手放在它的耳后。":"送它回去前，记得存下游园图。";
  });
  image.addEventListener("sitting-purr",()=>{if(d.open)sound(cat.id)});
  photo.onclick=()=>{
    if(writing)return;
    if(ready)pose=(pose+1)%poses.length;
    else stage.arrangeSitting(null);
    offer();
  };
  const page=(i:number)=>{
    const leaf=leaves[i];
    chart.replaceChildren(leaf.canvas);
    [...key.children].forEach((el,j)=>el.setAttribute("aria-pressed",String(i===j)));
  };
  const printLeaves=async()=>{
    chart.textContent="正在画足迹…";
    try{
      leaves=await paintedWalk(sheet);
      if(!d.open)return;
      if(!leaves.length)throw Error("Empty map");
      for(const [i,leaf] of leaves.entries()){
        const place=leaf.back?"北院":"前院";
        const b=document.createElement("button");
        b.type="button";b.textContent=place;
        b.onclick=()=>page(i);key.appendChild(b);
        b.disabled=leaves.length===1;
        leaf.canvas.setAttribute("role","img");
        leaf.canvas.setAttribute("aria-label",place+"游园图，青线是我的足迹，朱砂色是"+cat.name+"的爪印");
      }
      const back=sheet.person.at(-1)!.z<NORTH_ENTRY;
      page(Math.max(0,leaves.findIndex(leaf=>leaf.back===back)));sync();
    }catch{
      if(!d.open)return;
      const retry=document.createElement("button");
      retry.textContent="重画足迹";retry.type="button";retry.onclick=printLeaves;chart.replaceChildren(retry);
    }
  };
  capture.onclick=()=>{
    if(!ready||writing||!leaves.length)return;
    const turn=++epoch,now=performance.now();
    writing=true;sync();
    const frame=document.createElement("canvas");frame.width=1080;frame.height=900;
    const finish=(blob:Blob|null)=>{
      if(turn!==epoch||!d.open)return;
      if(blob)saveInk(blob,"与"+cat.name+"同行.png");
      status.textContent=blob?"游园图已生成。":"暂时没存好，换个动作再试一次。";
      writing=false;sync();
    };
    const expose=()=>{
      if(turn!==epoch||!d.open)return;
      try{
        if(stage.takeSitting(frame))printWalk(leaves,frame,cat,sheet,date).toBlob(finish,"image/png");
        else if(performance.now()-now<3300)requestAnimationFrame(expose);
        else finish(null);
      }catch{finish(null)}
    };
    expose();
  };
  button("[data-home]").onclick=()=>{leave();home(cat)};
  button("[data-back]").onclick=button("[data-keep]").onclick=leave;
  d.addEventListener("close",leave,{once:true});
  document.body.appendChild(d);d.showModal();
  void printLeaves();offer();
}
