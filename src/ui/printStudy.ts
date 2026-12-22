import {platesFromHall,type HallCarvings,type HallPlates} from "../scene/atelier/plateRelief";
import {palettes,printHall} from "./hallImpression";
import "./printStudy.css";

export class PrintStudy {
  private host:HTMLDialogElement|undefined;
  private plates?:HallPlates;
  private selected=0;
  private cancel?:AbortController;
  constructor(private readonly carvings:HallCarvings){}

  open(){
    if(this.host?.open)return;
    const d=document.createElement("dialog");
    this.host=d;
    d.className="hp-paper";d.setAttribute("aria-label","盘龙衔珠纹样笺");
    d.innerHTML=`
      <section class="hp-viewport" aria-label="图笺预览"><button type="button" class="hp-sheet" disabled aria-label="放大图笺" aria-pressed="false"></button></section>
      <footer>
        <button type="button" class="hp-back" autofocus><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M22 12H3M12 3L3 12l9 9"/></svg>返回</button>
        <div role="group" aria-label="选版色">${palettes.map((d,i)=>`<button type="button" class="hp-dye" aria-pressed="false" title="${d.name} · ${i+1}"><i></i>${d.name}</button>`).join("")}</div>
        <span role="status">正在拓印</span>
      </footer>`;
    document.body.appendChild(d);
    const back=d.querySelector<HTMLButtonElement>(".hp-back")!;
    const book=d.querySelector<HTMLButtonElement>(".hp-sheet")!;
    const area=d.querySelector<HTMLElement>(".hp-viewport")!;
    const ready=d.querySelector<HTMLElement>("[role=status]")!;
    const buttons=Array.from(d.querySelectorAll<HTMLButtonElement>(".hp-dye"));
    const stop=new AbortController();
    this.cancel=stop;
    let url="",version=0,large=false;

    const release=()=>{if(url){URL.revokeObjectURL(url);url=""}};
    const resize=(big:boolean)=>{
      large=big;
      d.dataset.closeup=String(large);
      book.setAttribute("aria-pressed",String(big));
      book.setAttribute("aria-label",big?"缩回全图":"放大图笺");
      area.scrollLeft=(area.scrollWidth-area.clientWidth)/2;
      area.scrollTop=big?(area.scrollHeight-area.clientHeight)*.392:0;
    };
    const produce=async()=>{
      if(!this.plates||stop.signal.aborted)return;
      const take=++version;
      const dye=palettes[this.selected];
      ready.textContent="正在装裱";release();
      const cancelled=()=>!d.open||take!==version||stop.signal.aborted;
      const page=await printHall(this.plates,dye,this.carvings.frieze,cancelled);
      if(!page||cancelled())return;
      page.setAttribute("aria-label","盘龙衔珠 · "+dye.name);
      book.replaceChildren(page);
      book.disabled=false;
      page.toBlob(blob=>{
        if(!d.open||take!==version||stop.signal.aborted)return;
        const a=document.createElement("a");
        a.download="雍和拾音·盘龙衔珠·"+dye.name+".png";
        a.textContent="保存图笺";
        a.href=blob?(url=URL.createObjectURL(blob)):page.toDataURL("image/png");
        ready.replaceChildren(a);
      },"image/png");
    };
    const retry=()=>{if(d.open)ready.textContent="请返回重试"};
    const choose=(i:number)=>{
      buttons.forEach((v,j)=>v.setAttribute("aria-pressed",String(i===j)));
      if(this.selected===i)return;
      this.selected=i;void produce().catch(retry);
    };
    buttons.forEach((btn,i)=>btn.onclick=()=>choose(i));
    choose(this.selected);
    back.onclick=()=>{if(large)resize(false);else d.close()};
    book.onclick=()=>resize(!large);
    d.addEventListener("keydown",e=>{
      if(e.altKey||e.ctrlKey||e.metaKey)return;
      e.stopPropagation();
      if(["1","2","3"].includes(e.key))choose(Number(e.key)-1);
      else if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
        if(large&&e.target===book)return;
        e.preventDefault();
        choose((this.selected+(e.key==="ArrowLeft"?2:1))%3);
        buttons[this.selected].focus({preventScroll:true});
      }else if(e.key==="Escape"&&large){e.preventDefault();resize(false)}
    });
    d.addEventListener("close",()=>{
      stop.abort();release();d.remove();
      if(this.host===d){this.host=undefined;this.cancel=undefined}
    },{once:true});
    d.showModal();
    const prepare=async()=>{
      if(!this.plates){
        const result=await platesFromHall(this.carvings,stop.signal);
        if(!result||stop.signal.aborted)return;
        this.plates=result;
      }
      await produce();
    };
    requestAnimationFrame(()=>void prepare().catch(retry));
  }
  leave(){this.cancel?.abort();if(this.host?.open)this.host.close()}
  dispose(){this.leave();this.plates=undefined}
}
