import {saveInk} from "./saveInk";
import silk from "../assets/palace/seasonOfStars.webp?inline";
import {nightPaper} from "./starPaper";
import {stories,scrolls,dataCredit,chartSource,chartTerms,chartDownload,type Scroll} from "../rituals/starPaths";
import {exit} from "./visitBar";

export function laySilk(frame:HTMLElement){
  frame.style.setProperty("--paint","url('"+silk+"')");
}
export function silkPicture(i:Scroll){
  return `<i class="sw-paint paint-${i}" aria-hidden="true"></i>`;
}
export function seasonTabs(done:(i:Scroll)=>boolean){
  return scrolls.map(i=>`<button data-scroll="${i}" aria-label="${stories[i].season}夜 · ${stories[i].name}"
    class="sw-choice" data-won="${done(i)}">${silkPicture(i)}
    <span><b>${stories[i].season}</b><em>${stories[i].name}</em></span></button>`).join("");
}

export function showBook(i:Scroll,done:(n:Scroll)=>boolean,read:(n:Scroll|null)=>void){
  const book=document.createElement("dialog");
  book.className="sw-book in-scene";
  book.setAttribute("aria-labelledby","sw-heading");
  const complete=scrolls.every(done);
  let next:Scroll|null=null;
  let printing=false;
  book.innerHTML=`
    <header>
      <h2 id="sw-heading">四时星簿</h2>
      <span>${scrolls.filter(done).length} / 4</span>
      <button data-leave aria-label="合上星簿">${exit}</button>
    </header>
    <div class="sw-shelf">
      <div class="sw-facing"></div>
      <div class="sw-verso">
        <nav aria-label="查看四季星图">
          ${scrolls.map(j=>`<button data-page="${j}" aria-label="${stories[j].season}夜">${stories[j].season}</button>`).join("")}
        </nav>
        <h3></h3><p class="sw-tale"></p>
        <p class="sw-learn"></p>
        <div class="sw-print">
          <button data-open></button>
          <button data-leaf>保存星笺</button>
          <button data-all ${complete?"":"hidden"}>保存四时合卷</button>
        </div>
        <p class="sw-receipt" role="status"></p>
      </div>
    </div>
    <details>
      <summary>这些星星从哪里来</summary>
      <p>在北纬 40 度的天空里，选了四个不同的夜晚。6,317 颗星沿用星表的位置、亮度和颜色。月相、云气和流星是为故事画的。</p>
      <p>${dataCredit}<br>取亮于或等于 6.20 等的恒星，保留五列，把赤经换算成度，数值经过舍入。改编星表沿用原许可。</p>
      <p class="sw-source"><b>星表来源</b> ${chartSource}<br><b>许可</b> ${chartTerms}</p>
      <button data-save-chart>保存星表 CSV</button>
    </details>`;
  laySilk(book);
  document.body.append(book);
  const get=(q:string)=>book.querySelector<HTMLElement>(q)!;
  const query=(n:string)=>get("[data-"+n+"]") as HTMLButtonElement;
  const tabs=scrolls.map(j=>query("page='"+j+"'"));
  const single=query("leaf"),all=query("all"),again=query("open"),feedback=get(".sw-receipt");
  const show=(j:Scroll)=>{
    i=j;
    const s=stories[i],earned=done(i);
    tabs.forEach((button,k)=>{
      button.setAttribute("aria-pressed",String(i===k));
      button.dataset.got=String(done(k as Scroll));
    });
    book.dataset.complete=String(earned);
    get(".sw-facing").innerHTML=silkPicture(i)+`<span>${s.season}夜</span>`;
    get("h3").textContent=earned?s.title:s.name;
    get(".sw-tale").textContent=earned?s.story:"点亮这一夜的星星，收下一幅星笺。";
    get(".sw-learn").textContent=earned?s.learn:"先在镜中找一找"+s.names[0]+"。";
    again.textContent=earned?"再看"+s.season+"夜":"去看"+s.season+"夜";
    single.hidden=!earned;
    feedback.textContent="";
  };
  const print=async(j:Scroll|"all")=>{
    if(printing)return;
    printing=true;single.disabled=all.disabled=true;
    feedback.textContent="正在铺开画纸…";
    try{
      const paper=await nightPaper(j);
      if(!book.open)return;
      saveInk(paper,(j==="all"?"四时星图":stories[j].season+"夜 · "+stories[j].name)+".png");
      feedback.textContent="画好了，已交给浏览器保存。";
    }catch{
      if(book.open)feedback.textContent="这次没铺好画纸，请再试一次。";
    }finally{single.disabled=all.disabled=printing=false}
  };
  for(const j of scrolls)tabs[j].onclick=()=>show(j);
  single.onclick=()=>void print(i);
  all.onclick=()=>void print("all");
  again.onclick=()=>{next=i;book.close()};
  query("leave").onclick=()=>book.close();
  query("save-chart").onclick=()=>saveInk(chartDownload(),"HYG 4.1 · CC BY-SA 4.0.csv");
  const notes=get("details") as HTMLDetailsElement;
  notes.ontoggle=()=>{if(notes.open)query("save-chart").scrollIntoView({block:"nearest"})};
  book.onclose=()=>{book.remove();read(next)};
  show(i);
  book.showModal();
  return book;
}
