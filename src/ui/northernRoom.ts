import type {SanctuaryStage} from "../scene/SanctuaryStage";
import {Reply,blankDisplay,twigs,wares,tones,positions,rotateDisplay,tours,labels,verse,
  type Display,type NorthStation,type NorthStudy,type NorthernSeal,type NoteIndex,type Twig} from "../rituals/northernArts";
import {DISCOVERY_BY_ID} from "../data/discoveries";
import "./northernRoom.css";

interface Visit {
  stage:SanctuaryStage;
  mountain:()=>void;
  play:(i:NoteIndex)=>void;
  phrase?:number;
  complete:(seal:NorthernSeal,flowers?:Display)=>Promise<boolean>;
  postcard:(name:string)=>void;
  muted:()=>boolean;
  saved:()=>Display|undefined;
  earned:(id:NorthernSeal)=>boolean;
}
const names={flower_offering:"永佑殿",roof_bells:"法轮殿",great_image:"万福阁"};
const flowers=["红梅","玉兰","牡丹","荷花","青竹","金菊"];
const colors=["#f45f76","#ffebdc","#ec6583","#f8a394","#8eba74","#ffc952"];
const china=["青花","青瓷","霁红"];
const potColors=["#91b2ec","#92d8c3","#da5143"];
const mark=(p:string)=>`<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6" aria-hidden="true">${p}</svg>`;
const camera=mark('<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>');
const revert=mark('<path d="M5 6v5h5m-5 0a7.7 7.7 0 1 1 2.3 6.3"/>');
const close=mark('<path d="M5 5l14 14M19 5L5 19"/>');

function bloom(i:number){
  const count=[5,5,9,7,3,13][i],w=[3.7,2.7,2.9,2.6,1.27,1.6][i];
  const petals=Array.from({length:count},(_,j)=>{
    const a=i===4?(j-1)*34:i===3?(j-3)*22:360*j/count;
    return `<ellipse cx="12" cy="${i===4?9:6.97}" rx="${w}" ry="${i===4?7:5.093}" transform="rotate(${a} 12 ${i===3||i===4?18:12})" stroke="#68281877" stroke-width=".66" />`
  }).join("");
  return `<svg width="21" height="21" fill="${colors[i]}" viewBox="0 0 24 24" aria-hidden="true">${petals}${i===4?"":`<circle cx="12" cy="${i===3?16:12}" r="2.77" fill="#ffd06d"/>`}</svg>`
}

function arrange(area:HTMLElement,visit:Visit,say:(s:string)=>void){
  const prev=visit.saved()??blankDisplay();
  let work={...prev,stems:[...prev.stems]},saving=false;
  area.innerHTML=`
    <div class="nv-boughs">${flowers.map((label,i)=>`<button data-cut="${twigs[i]}">${bloom(i)}${label}</button>`).join("")}</div>
    <div class="nv-base"><div class="nv-wares" aria-label="选择花瓶">${china.map((label,i)=>
      `<button data-vessel="${wares[i]}" aria-label="${label}瓶" title="${label}瓶"><svg aria-hidden="true" width="19" height="23" viewBox="0 0 24 32">
        <path fill="${potColors[i]}" stroke="#ebd7ad" d="M8 3h8q-4 7 2 11q6 6-2 14H8Q0 20 6 14Q12 10 8 3Z"/>
        <path fill="none" stroke="${i?"#ffe4ae":"#2c5094"}" d="M5 18q7 3 14 0M5 21q7 3 14 0"/></svg>
        <span>${label}</span></button>`).join("")}</div>
      <button data-turn="1">转瓶</button>
      <button data-undo>取下</button>
      <button data-present class="nv-primary">摆好</button>
    </div>`;
  const undo=area.querySelector<HTMLButtonElement>("[data-undo]")!;
  const submit=area.querySelector<HTMLButtonElement>("[data-present]")!;
  const pots=area.querySelectorAll<HTMLButtonElement>("[data-vessel]");
  const preview=()=>{
    visit.stage.displayFlowers(work);
    pots.forEach((btn,i)=>btn.setAttribute("aria-pressed",String(work.ware===wares[i])));
    undo.disabled=!work.stems.length;submit.disabled=!work.stems.length;
    submit.textContent="摆好";
    say(work.stems.length?`已插 ${work.stems.length} 枝，摆好后会留在供案上。`:verse.flower);
  };
  preview();
  function add(s:Twig){
    if(work.stems.length===positions){say("瓶中已有五枝。取下一枝，就有地方添花了。");return}
    work.stems.push(s);preview();
  }
  area.querySelectorAll<HTMLButtonElement>("[data-cut]").forEach((el,i)=>el.onclick=()=>add(twigs[i]));
  pots.forEach((el,i)=>el.onclick=()=>{work.ware=wares[i];preview()});
  area.querySelector<HTMLButtonElement>("[data-turn]")!.onclick=()=>{work=rotateDisplay(work,1);preview()};
  undo.onclick=()=>{work.stems.pop();preview()};
  submit.onclick=async()=>{
    if(saving||!work.stems.length)return;
    const display={...work,stems:[...work.stems]};
    saving=true;
    submit.textContent="摆好了";
    const ok=await visit.complete("vase_arranged",display);
    saving=false;
    if(submit.isConnected&&submit.textContent==="摆好了")
      say(ok?"供案上添了一瓶花。下次来时，还能在这里看见它。":"这瓶花只能在当前页面保留。");
  };
  return ()=>{
    visit.stage.displayFlowers(visit.saved()??blankDisplay(),true);
  }
}

function listen(area:HTMLElement,visit:Visit,say:(s:string)=>void,signal:AbortSignal){
  let variation=visit.phrase??Math.floor(Math.random()*3),level=0;
  let reply=new Reply(level,variation),hints=visit.muted();
  const tasks=new Set<number>();
  const after=(delay:number,fn:()=>void)=>{
    const id=window.setTimeout(()=>{tasks.delete(id);if(!signal.aborted)fn()},delay);
    tasks.add(id)
  };
  const unschedule=()=>{for(const id of tasks)clearTimeout(id);tasks.clear()};
  signal.addEventListener("abort",unschedule);
  area.innerHTML=`
    <div class="nv-score">
      <span class="nv-line"></span>
      <div class="nv-phrase" aria-label="示范铃音"></div>
      <button data-help>提示</button>
    </div>
    <div class="nv-keyboard">${tones.map((tone,i)=>`<button data-tone="${i}">${tone}<small>${i+1}</small></button>`).join("")}
      <button data-hear class="nv-primary">听一句</button>
    </div>`;
  const keys=Array.from(area.querySelectorAll<HTMLButtonElement>("[data-tone]"));
  const hearing=area.querySelector<HTMLButtonElement>("[data-hear]")!;
  const help=area.querySelector<HTMLButtonElement>("[data-help]")!;
  const score=area.querySelector<HTMLElement>(".nv-phrase")!;
  const line=area.querySelector<HTMLElement>(".nv-line")!;
  const light=(i:NoteIndex)=>{
    const button=keys[i];
    visit.play(i);
    button.classList.add("nv-lit");
    const time=performance.now();
    button.dataset.ring=String(time);
    after(371,()=>{if(button.dataset.ring===String(time))button.classList.remove("nv-lit")});
  };
  const refresh=(heard?:number)=>{
    help.setAttribute("aria-pressed",String(hints));
    line.textContent=`第 ${level+1} / 3 句`;
    hearing.disabled=reply.phase==="hearing";
    hearing.textContent=reply.phase==="ready"?"听一句":reply.phase==="hearing"?"听铃中":
      reply.phase==="reply"?"再听":level===2?"再来":"下一句";
    keys.forEach(btn=>btn.disabled=hearing.disabled);
    score.innerHTML=reply.melody.map((note,i)=>{
      const answered=i<reply.index;
      const shown=!(reply.phase==="ready")&&(hints||answered||heard!==undefined&&i<=heard);
      return `<b class="${answered?"nv-solved":i===heard?"nv-glow":""}">${shown?tones[note]:"·"}</b>`;
    }).join("");
  };
  const hear=()=>{
    unschedule();
    keys.forEach(b=>b.classList.remove("nv-lit"));
    if(reply.phase==="complete"){
      if(++level>2){level=0;variation=(variation+1)%3}
      reply=new Reply(level,variation);
    }
    reply.begin();
    say("先听这一句。每响一声，对应的铃也会亮。");refresh();
    reply.melody.forEach((note,i)=>after(183+682*i,()=>{
      light(note);refresh(i);
      say("听铃  "+reply.melody.slice(0,i+1).map(n=>tones[n]).join("　"));
    }));
    after(201+682*reply.melody.length,()=>{
      reply.finish();refresh();
      // Disabling the playback button can move web focus to the document.
      // Restore it only if the player has not already chosen another control.
      const modal=area.closest("dialog");
      if(modal?.open&&(document.activeElement===document.body||document.activeElement===modal)){
        keys[0].focus({preventScroll:true});
      }
      say("轮到你了，按刚才的顺序敲铃。");
    });
  };
  const ring=(note:NoteIndex)=>{
    if(reply.phase==="hearing")return;
    light(note);
    const result=reply.play(note);
    if(result==="miss"){
      say(hints?`下一声试试「${tones[reply.melody[reply.index]]}」。`:"这一声不同。前面的音已经记下，可以再试。")
    }else if(result==="complete"){
      say(level<2?"对上了。静一静，再听下一句。":"三句都对上了。接下来可以随意敲一会儿。");
      if(level===2)void visit.complete("five_tones");
    }else if(result==="step"){
      say(`已接上 ${reply.index} 声，还有 ${reply.melody.length-reply.index} 声。`)
    }else if(reply.phase==="ready")say("可以自由敲铃。选「听一句」，试试与铃声应答。");
    refresh();
  };
  keys.forEach((el,i)=>el.onclick=()=>ring(i as NoteIndex));
  hearing.onclick=hear;
  help.onclick=()=>{hints=!hints;refresh();if(reply.phase==="ready")say(hints?"示范后会保留音名，跟着字敲就好。":verse.bells)};
  document.addEventListener("keydown",e=>{
    if(!area.closest("dialog[open]")||document.querySelector("dialog.ys-postcard[open]"))return;
    if(!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&/^[1-5]$/.test(e.key)){e.preventDefault();ring((Number(e.key)-1) as NoteIndex)}
  },{signal});
  if(visit.phrase!==undefined){
    reply.begin();reply.finish();hints=true;
    say("接着小满的笛声，按刚才的顺序敲三下铃。");
  }else say(hints?"可看亮起的音名来敲铃，也可以先试敲。":verse.bells);
  refresh();
  return ring;
}

export function visitCourt(visit:Visit,kind:NorthStation,preferred?:NorthStudy){
  if(document.querySelector("dialog[open]"))return;
  const dialog=document.createElement("dialog"),stage=visit.stage;
  let turnBack=false;
  const views:readonly NorthStudy[]=tours[kind];
  dialog.className="in-scene nv";
  dialog.dataset.mode=kind;
  dialog.setAttribute("aria-labelledby","nv-title");
  dialog.innerHTML=`
    <div class="nv-image" aria-hidden="true"></div>
    <header class="nv-head">
      <h2 id="nv-title">${names[kind]}<span class="nv-award" role="status"></span></h2>
      <div class="nv-nav" aria-label="观察视角">
        ${views.map(id=>`<button data-view="${id}">${labels[id]}</button>`).join("")}
        ${kind==="roof_bells"?'<button data-aisle aria-label="绕到像后，借灯看山" title="绕到像后，借灯看山">像后看山</button>':""}
      </div>
      <div class="nv-actions">
        <button data-pic aria-label="留影" title="留影">${camera}<span>留影</span></button>
        <button data-exit aria-label="退出近看" title="返回原处">${close}</button>
      </div>
    </header>
    <div class="nv-dock"><p role="status" aria-live="polite"></p><div class="nv-tools"></div></div>
  `;
  document.body.append(dialog);
  const head=dialog.querySelector<HTMLElement>(".nv-head")!;
  const grip=dialog.querySelector<HTMLElement>(".nv-image")!;
  const dock=dialog.querySelector<HTMLElement>(".nv-dock")!;
  const area=dock.querySelector<HTMLElement>(".nv-tools")!;
  const message=dock.querySelector<HTMLElement>("p")!;
  const say=(s:string)=>{message.textContent=s};
  const tabs=Array.from(dialog.querySelectorAll<HTMLButtonElement>("[data-view]"));
  const frame=()=>{
    if(dialog.open)stage.frameDetail(head.getBoundingClientRect().bottom+4,innerHeight-dock.getBoundingClientRect().top+3,innerHeight)
  };
  const measure=new ResizeObserver(frame);
  measure.observe(head);measure.observe(dock);
  const award=dialog.querySelector<HTMLElement>(".nv-award")!;
  const first=visit.complete;
  const completion=async(id:NorthernSeal,d?:Display)=>{
    const fresh=!visit.earned(id);
    const committed=await first(id,d);
    if(fresh&&dialog.open){
      const seal=DISCOVERY_BY_ID[id];
      award.setAttribute("aria-label","新见闻　"+seal.title);
      award.textContent=seal.sealText;
    }
    return committed;
  };
  const activities={...visit,complete:completion};
  const looked=new Set<NorthStudy>();
  let tour=0;
  const stop=()=>{
    if(!tour)return;
    clearTimeout(tour);
    tour=0;
    const control=dialog.querySelector<HTMLButtonElement>("[data-watch]");
    if(control){control.textContent="自动仰观";control.setAttribute("aria-pressed","false")}
  };
  let current=views[0],step=new AbortController(),timer=0;
  let tap:((note:NoteIndex)=>void)|undefined;
  const select=(id:NorthStudy,watch=false)=>{
    stop();
    clearTimeout(timer);
    step.abort();
    step=new AbortController();
    const {signal}=step;
    current=id;
    dialog.dataset.study=id;
    stage.viewDetail(id,watch);
    area.replaceChildren();
    tap=undefined;
    tabs.forEach((btn,i)=>btn.setAttribute("aria-pressed",String(views[i]===id)));
    if(id==="flower"){
      signal.addEventListener("abort",arrange(area,activities,say))
    }else if(id==="bells"){
      tap=listen(area,activities,say,signal);
    }else{
      say(verse[id]);
      area.innerHTML=`<div class="nv-look">
        <button data-less aria-label="缩小">−</button><button data-reset>${revert}回正</button>
        <button data-more aria-label="放大">＋</button>
        ${kind==="great_image"?'<button data-watch>自动仰观</button>':'<span class="nv-drag">拖动转看</span>'}
        <button class="nv-primary" data-advance></button></div>`;
      area.querySelector<HTMLButtonElement>("[data-less]")!.onclick=()=>stage.detailGesture(0,0,.803);
      area.querySelector<HTMLButtonElement>("[data-more]")!.onclick=()=>stage.detailGesture(0,0,1.245);
      area.querySelector<HTMLButtonElement>("[data-reset]")!.onclick=()=>stage.viewDetail(id);
      const more=area.querySelector<HTMLButtonElement>("[data-advance]")!;
      const next=views[(views.indexOf(id)+1)%views.length];
      more.textContent=labels[next]+"　›";
      more.onclick=()=>{select(next);tabs[views.indexOf(next)].focus({preventScroll:true})};
      if(kind==="great_image"){
        const control=area.querySelector<HTMLButtonElement>("[data-watch]")!;
        if(watch&&id!=="standing"){
          control.textContent="停在这里";
          control.setAttribute("aria-pressed","true");
          tour=window.setTimeout(()=>{if(dialog.open)select(next,true)},3560);
        }
        control.onclick=()=>{
          if(tour)stop();
          else select("lotus",true);
        };
        timer=window.setTimeout(()=>{
          looked.add(id);
          if(looked.size===views.length)void completion("sandalwood");
        },588);
      }
    }
    frame();
  };
  const advance=(d:number)=>{
    const i=(views.indexOf(current)+d+views.length)%views.length;
    tabs[i].focus({preventScroll:true});
    select(views[i]);
  };
  tabs.forEach((btn,i)=>btn.onclick=()=>{if(views[i]!==current)select(views[i])});
  dialog.addEventListener("click",e=>{if(!(e.target as Element).closest("[data-watch]"))stop()},true);
  dialog.querySelector<HTMLButtonElement>("[data-exit]")!.onclick=()=>dialog.close();
  const stageCard=()=>visit.postcard(names[kind]+" · "+labels[current]);
  dialog.querySelector<HTMLButtonElement>("[data-pic]")!.onclick=stageCard;
  dialog.onkeydown=e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    if(["w","s","a","d","-","=","+"].includes(e.key.toLowerCase()))stop();
    switch(e.key.toLowerCase()){
      case "arrowright":advance(1);break;
      case "arrowleft":advance(-1);break;
      case "p":if(!e.repeat)stageCard();break;
      case "+":case "=":stage.detailGesture(0,0,1.21);break;
      case "-":stage.detailGesture(0,0,.818);break;
      case "a":stage.detailGesture(-.32,0);break;
      case "d":stage.detailGesture(.32,0);break;
      case "w":stage.detailGesture(0,.33);break;
      case "s":stage.detailGesture(0,-.33);break;
      default:return
    }
    e.preventDefault()
  };
  const points=new Map<number,[number,number]>();
  const length=()=>{
    const [a,b]=Array.from(points.values());
    return a&&b?Math.hypot(b[0]-a[0],b[1]-a[1]):0
  };
  let moved=0;
  grip.onpointerdown=e=>{
    stop();
    grip.setPointerCapture(e.pointerId);
    points.set(e.pointerId,[e.clientX,e.clientY]);
    moved=points.size>1?20:0;
  };
  grip.onpointermove=e=>{
    const p=points.get(e.pointerId);
    if(!p)return;
    const dx=e.clientX-p[0],dy=e.clientY-p[1];
    moved+=Math.abs(dx)+Math.abs(dy);
    const last=length();
    points.set(e.pointerId,[e.clientX,e.clientY]);
    if(last>7&&length()>7)stage.detailGesture(0,0,length()/last);
    else if(points.size===1)stage.detailGesture(-dx*.008,dy*.009);
  };
  grip.onpointerup=e=>{
    points.delete(e.pointerId);
    if(tap&&moved<11){
      const note=stage.nearestBell(e.clientX,e.clientY);
      if(note!==undefined)tap(note);
    }
  };
  grip.onpointercancel=grip.onlostpointercapture=e=>points.delete(e.pointerId);
  grip.addEventListener("wheel",e=>{
    e.preventDefault();stop();
    stage.detailGesture(0,0,Math.exp(-Math.max(-116,Math.min(116,e.deltaY))*.0021))
  },{passive:false});
  const turn=dialog.querySelector<HTMLButtonElement>("[data-aisle]");
  if(turn)turn.onclick=()=>{turnBack=true;dialog.close()};
  dialog.onclose=()=>{
    stop();step.abort();clearTimeout(timer);stage.viewDetail(null);measure.disconnect();dialog.remove();
    if(turnBack)visit.mountain();
  };
  dialog.showModal();
  select(preferred&&views.includes(preferred)?preferred:kind==="great_image"?"standing":current);
}
