import "./northernRoom.css";
import "./gateRoom.css";
import {frameVisit,visitBar} from "./visitBar";
import {HANGINGS} from "../world/gatePlan";
import {LuteBook,phrase,song,Sweep,STRING_IDS,NAMES,type Pluck,type GateDetail,type StringIndex} from "../rituals/lute";
import type {SanctuaryStage} from "../scene/SanctuaryStage";

interface Encounter{
  stage:SanctuaryStage;
  photo(name:string):void;
  pluck(i:StringIndex,power:number):void;
  muted():boolean;
  earned():boolean;
  award():Promise<boolean>;
}
const info:Record<GateDetail,[string,string]>={
  smile:["弥勒坐像","一串念珠从指间垂下，两瓶花迎着门口的光。"],
  robe:["眉眼","眼角微微弯起，笑意一直藏到两颊。"],
  eastKing:["东方持国","怀抱琵琶，指尖将落未落。画前也有一把琴。"],
  southKing:["南方增长","青色面庞旁，一缕红绸随风翻卷。"],
  westKing:["西方广目","顺着他的目光，找一找绕在臂上的小龙。"],
  northKing:["北方多闻","宝幢下垂着几重彩带，风从哪边来？"],
  pegs:["四弦琵琶","四根弦从琴头一路落到面板上。找到了飞鹤吗？"],
  strings:["归雁","划过琴弦，或依照谱子按下 1 到 4。"]
};

export function gateRoom(v:Encounter,first:GateDetail){
  const {stage}=v,book=new LuteBook();
  const dlg=document.createElement("dialog");
  dlg.className="nv in-scene gate-room";
  dlg.setAttribute("aria-label","雍和门");
  dlg.innerHTML=`
    <div class="nv-image"></div>
    <header class="nv-head">
      <h2>雍和门</h2>
      <nav class="nv-nav" aria-label="殿内">
        <button data-tab="smile">弥勒像</button>
        <button data-tab="eastKing">天王画</button>
        <button data-tab="strings">四弦琵琶</button>
      </nav>
      ${visitBar}
    </header>
    <section class="nv-dock">
      <div class="gate-art">
        <div class="gate-images" data-leaves="smile">
          <button data-study="smile">全像</button>
          <button data-study="robe">近看眉眼</button>
        </div>
        <div class="gate-images" data-leaves="eastKing">
          ${HANGINGS.map(p=>`<button data-study="${p.id}" aria-label="${p.name}天王"><small>${p.name.slice(0,2)}</small>${p.name.slice(2)}</button>`).join("")}
        </div>
        <div class="gate-images" data-leaves="strings">
          <button data-study="pegs">观琴</button>
          <button data-study="strings" class="nv-primary">试弹《归雁》</button>
        </div>
        <p data-silk aria-live="polite"></p>
      </div>
      <div class="gate-player">
        <div class="gp-score">
          <span data-seal>归雁</span>
          <ol aria-label="归雁弦序">${song.map(i=>`<li>${i+1}</li>`).join("")}</ol>
          <button data-listen>示范</button>
        </div>
        <div class="gp-console">
          <button data-study="pegs">观琴</button>
          <div class="gp-strings" role="group" aria-label="拨弦">
            ${STRING_IDS.map(i=>`<button data-string="${i}" aria-label="第 ${i+1} 根弦 · ${NAMES[i]}" aria-keyshortcuts="${i+1}">${i+1}<small>${NAMES[i]}</small></button>`).join("")}
          </div>
          <button data-repeat disabled>重听</button>
          <button data-clear disabled>清谱</button>
        </div>
        <p role="status"></p>
      </div>
    </section>`;
  document.body.appendChild(dlg);
  const get=<T extends HTMLElement=HTMLElement>(s:string)=>dlg.querySelector<T>(s)!;
  const many=(s:string)=>Array.from(dlg.querySelectorAll<HTMLButtonElement>(s));
  const screen=get(".nv-image"),status=get("[role=status]"),tabs=many("[data-tab]"),buttons=many("[data-study]");
  const strings=many("[data-string]"),demo=get<HTMLButtonElement>("[data-listen]");
  const reset=get<HTMLButtonElement>("[data-clear]"),replay=get<HTMLButtonElement>("[data-repeat]");
  const score=[...dlg.querySelectorAll("li")],seal=get("[data-seal]");
  let view:GateDetail=first,picture:GateDetail="eastKing",chapel:GateDetail="smile";
  const resize=frameVisit(dlg,stage,()=>v.photo("雍和门 · "+info[view][0]));
  const intro=()=>v.muted()?"已静音，仍可看着弦光跟弹。":"划过琴弦，或照谱按键。";
  let timer=0,playing:"guide"|"own"|null=null,mark=-1;
  let reported=v.earned(),lastStatus="",saved=true;
  const timers=[0,0,0,0];
  const draw=(hint="")=>{
    for(const [j,n] of score.entries()){
      n.classList.toggle("done",playing==="guide"?j<mark:j<book.matching);
      n.classList.toggle("now",playing==="guide"?j===mark:!playing&&j===book.matching);
    }
    reset.disabled=!book.notes.length;
    replay.disabled=!book.notes.length;
    demo.textContent=playing==="guide"?"停止":"示范";
    replay.textContent=playing==="own"?"停止":"重听";
    seal.classList.toggle("won",reported);
    if(hint!==lastStatus&&hint){status.textContent=lastStatus=hint}
  };
  const sound=(i:StringIndex,power:number)=>{
    v.pluck(i,power);
    const key=strings[i];
    key.classList.add("nv-lit");
    clearTimeout(timers[i]);
    timers[i]=window.setTimeout(()=>key.classList.remove("nv-lit"),204);
  };
  const stop=()=>{
    clearTimeout(timer);
    playing=null;mark=-1;
  };
  const strike=(i:StringIndex,power=.778)=>{
    stop();
    sound(i,power);
    const complete=book.strike(i,performance.now(),power);
    const message=complete?"一曲《归雁》弹完了。":
      (v.muted()?"静音 · ":"")+NAMES[i]+"　"+(book.matching?"下一弦 "+(song[book.matching]+1):"自由弹奏")+"　最近 "+book.notes.length+" 音";
    draw(message);
    if(complete&&(!reported||!saved)){
      reported=true;
      draw("归雁入册，按「重听」听听自己的节奏。");
      void v.award().then(ok=>{
        saved=ok;
        if(dlg.open&&!ok)draw("已弹完，浏览器暂时无法保存见闻。");
      });
    }
  };
  const playback=(which:"guide"|"own")=>{
    const was=playing;
    stop();
    if(was===which){draw("已停止");return}
    const sequence:Pluck[]=which==="guide"?phrase():book.notes.slice();
    if(!sequence.length)return;
    playing=which;
    const start=performance.now();
    let j=0;
    const note=()=>{
      if(!dlg.open||playing!==which)return;
      if(j===sequence.length){stop();draw(which==="guide"?"照着谱子试一遍，快慢由你。":"已经听完了。");return}
      const {string,power}=sequence[j];
      mark=j++;
      sound(string,power);
      draw((v.muted()?"静音 · ":"")+(which==="guide"?"示范":"重听")+"　"+NAMES[string]);
      const delay=j<sequence.length?start+sequence[j].at-performance.now():525;
      timer=window.setTimeout(note,Math.max(0,delay));
    };
    note();
  };
  const fingers=new Map<number,{x:number;y:number;sweep?:Sweep}>();
  const open=(key:GateDetail)=>{
    fingers.clear();stop();view=key;
    dlg.dataset.subject=key;
    const art=HANGINGS.some(p=>p.id===key),center=key==="smile"||key==="robe";
    if(art)picture=key;
    if(center)chapel=key;
    const group=art?"eastKing":center?"smile":"strings";
    for(const tab of tabs)tab.setAttribute("aria-pressed",String(tab.dataset.tab===group));
    for(const leaves of many("[data-leaves]"))leaves.hidden=leaves.dataset.leaves!==group;
    for(const b of buttons)b.setAttribute("aria-pressed",String(b.dataset.study===key));
    get(".gate-art").hidden=key==="strings";
    get(".gate-player").hidden=key!=="strings";
    get("[data-silk]").textContent=info[key][1];
    stage.gateStudy(key);
    if(key==="strings")draw(intro());
    resize();
  };
  tabs[0].onclick=()=>open(chapel);
  tabs[1].onclick=()=>open(picture);
  tabs[2].onclick=()=>open("strings");
  for(const btn of buttons)btn.onclick=()=>open(btn.dataset.study as GateDetail);
  for(const i of STRING_IDS)strings[i].onclick=()=>strike(i);
  demo.onclick=()=>playback("guide");
  replay.onclick=()=>playback("own");
  reset.onclick=()=>{stop();book.clear();draw(intro())};
  screen.onpointerdown=e=>{
    if(e.button!==0)return;
    e.preventDefault();
    const sweep=view==="strings"?new Sweep(strike):undefined;
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY,sweep});
    screen.setPointerCapture(e.pointerId);
    sweep?.pass(stage.wirePoint(e.clientX,e.clientY),e.timeStamp);
  };
  screen.onpointermove=e=>{
    const last=fingers.get(e.pointerId);
    if(!last)return;
    if(last.sweep){last.sweep.pass(stage.wirePoint(e.clientX,e.clientY),e.timeStamp);return}
    const others=[...fingers.values()];
    const second=others.find(p=>p!==last);
    const distance=(x:number,y:number)=>second?Math.max(11,Math.hypot(x-second.x,y-second.y)):1;
    if(second)stage.detailGesture(0,0,distance(e.clientX,e.clientY)/distance(last.x,last.y));
    else stage.detailGesture(3*(last.x-e.clientX)/innerWidth,3*(e.clientY-last.y)/innerHeight);
    last.x=e.clientX;last.y=e.clientY;
  };
  screen.onpointerup=e=>{
    fingers.get(e.pointerId)?.sweep?.pass(stage.wirePoint(e.clientX,e.clientY),e.timeStamp);
    fingers.delete(e.pointerId);
  };
  screen.onpointercancel=screen.onlostpointercapture=e=>{fingers.delete(e.pointerId)};
  screen.onwheel=e=>{
    e.preventDefault();
    if(view!=="strings")stage.detailGesture(0,0,Math.exp(-e.deltaY*.00097));
  };
  dlg.onkeydown=e=>{
    if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return;
    if(view==="strings"&&/^[1-4]$/.test(e.key)){
      e.preventDefault();
      if(!e.repeat)strike((Number(e.key)-1) as StringIndex);
    }
    if(e.key==="ArrowRight"||e.key==="ArrowLeft"){
      const side=e.key==="ArrowRight"?1:-1;
      if(view==="strings"){
        const start=strings.indexOf(document.activeElement as HTMLButtonElement);
        strings[(4+Math.max(0,start)+side)%4].focus();
      }else if(HANGINGS.some(h=>h.id===view)){
        open(HANGINGS[(4+HANGINGS.findIndex(h=>h.id===view)+side)%4].id);
      }else stage.detailGesture(side*.316,0);
      e.preventDefault();
    }
  };
  dlg.onclose=()=>{
    stop();
    for(const timer of timers)clearTimeout(timer);
    fingers.clear();
    stage.viewDetail(null);dlg.remove();
  };
  dlg.showModal();open(first);
}
