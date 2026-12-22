import "./reunions.css";
import {encounters,findGuest,gestures,guests,known,seasonNames,type Resident} from "../data/reunions";
import type {CatId,SanctuaryWorldState} from "../types/sanctuary";
import type {SanctuaryStage} from "../scene/SanctuaryStage";
import {printSitting} from "./reunionPrint";

const icon=(d:string)=>`<svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.65"
  fill="none" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg>`;
const next=icon("M9 5l7 7-7 7");
const prev=icon("M15 5l-7 7 7 7");
const mark=icon("M10 9h6M10 14h6M6 5h13v14H6M6 3v18H3V3Z");
const download=icon("M3 15v5h18v-5M12 3v13M7 11l5 5 5-5");
const lens=icon("M17 10a7 7 0 1 0-14 0 7 7 0 1 0 14 0M15 15l6 6M7 10h6M10 7v6");
const home=icon("M4 10a8 8 0 1 1 1 6M4 5v5h5");

const poses=[...gestures,"蹭手"] as const;
interface Calling{
  group:(from:string)=>void;
  purr:(id:CatId)=>void;
  album:()=>void;
  notes:(id:string,leave:()=>void)=>void;
  go:(subject:Resident,walk:boolean)=>void;
}
type World=Pick<SanctuaryWorldState,"talkedNpcs"|"pettedCats"|"settings">;
type Stage=Pick<SanctuaryStage,"arrangeSitting"|"takeSitting"|"strokeSitting">;

export function openReunions(stage:Stage,world:World,id:string|undefined,cb:Calling){
  const d=document.createElement("dialog");
  const total=guests.filter(g=>known(world,g.subject)).length;
  let visit=guests[findGuest(world,id)];
  let group=encounters.findIndex(e=>e.visits.includes(visit));
  let season=visit.season,gesture=0,turn=0,close=false;
  let paired=known(world,visit.subject);
  let ready=false,waiting=false,epoch=0,done=false;
  d.className="reunions";
  d.classList.toggle("quiet",world.settings.reduceMotion);
  d.setAttribute("aria-label","相逢册");
  d.setAttribute("closedby","any");
  const groups=encounters.map((e,i)=>{
    const complete=e.visits.every(v=>known(world,v.subject));
    return `<button type="button" data-circle="${i}" class="${complete?"complete":""}" aria-label="${e.group}${complete?"，都已见过":""}">${e.group}</button>`;
  }).join("");
  d.innerHTML=`
    <header>
      <button type="button" data-album>${mark}游记</button>
      <h1>相逢册</h1>
      <span>已遇 ${total} / ${guests.length}</span>
      <button type="button" data-notes>同行笺</button>
      <button type="button" data-group hidden>多人合影</button>
      <button type="button" aria-label="关闭相逢册" data-close>${icon("M5 5l14 14M5 19 19 5")}</button>
    </header>
    <section>
      <article>
        <div class="ry-mount">
          <div class="ry-window">
            <canvas width="720" height="600" tabindex="0"></canvas>
            <button type="button" data-again hidden>重新入画</button>
          </div>
          <div class="ry-verse" aria-live="polite"></div>
        </div>
        <div class="ry-turn">
          <button type="button" data-left aria-label="向左转" title="向左转">${prev}</button>
          <button type="button" data-lens>${lens}<span>近看</span></button>
          <button type="button" data-center>${home}回正</button>
          <button type="button" data-right aria-label="向右转" title="向右转">${next}</button>
        </div>
      </article>
      <aside>
        <nav aria-label="分册">${groups}</nav>
        <div class="ry-names" role="group" aria-label="访友"></div>
        <div class="ry-card" aria-live="polite">
          <div><h2></h2><b></b></div>
          <p></p>
        </div>
        <div class="ry-choice">
          <div class="ry-seasons" role="group" aria-label="选择季节">
            ${seasonNames.map((name,i)=>`<button type="button" data-season="${i}"><i></i>${name}</button>`).join("")}
          </div>
          <div class="ry-pose" role="group" aria-label="选择动作">
            ${poses.map((name,i)=>`<button type="button" data-gesture="${i}">${name}</button>`).join("")}
          </div>
        </div>
        <footer>
          <button type="button" data-foot>走过去</button>
          <button type="button" data-jump></button>
          <button type="button" data-snap disabled>${download}<span>存合影</span></button>
        </footer>
      </aside>
    </section>`;
  const el=<T extends HTMLElement=HTMLElement>(s:string)=>d.querySelector<T>(s)!;
  const buttons=(s:string)=>Array.from(d.querySelectorAll<HTMLButtonElement>(s));
  const press=(s:string,i:number)=>buttons(s).forEach((b,n)=>b.setAttribute("aria-pressed",String(i===n)));
  const canvas=el("canvas") as HTMLCanvasElement;
  const retry=el("[data-again]");
  const save=el<HTMLButtonElement>("[data-snap]");
  const label=el("[data-snap] span");
  const snapState=()=>{
    save.hidden=!paired;
    el("[data-group]").hidden=!paired;
    save.disabled=!ready||waiting||!paired;
    label.textContent=waiting?"冲印中":"存合影";
  };
  const leave=()=>{
    if(done)return;
    done=true;
    epoch++;
    stage.arrangeSitting(null);
    if(d.open)d.close();
    d.remove();
  };
  const fail=()=>{
    retry.hidden=false;
    ready=waiting=false;
    snapState();
  };
  const spin=(x:number)=>{
    const delta=Math.min(.27,Math.max(-.27,x));
    if(delta===turn)return;
    turn=delta;
    if(waiting){epoch++;waiting=false;snapState()}
    stage.arrangeSitting({canvas,subject:visit.subject,together:paired,season,gesture,turn,close});
  };
  canvas.addEventListener("sitting-ready",()=>{
    if(!d.open)return;
    d.classList.remove("ry-busy");
    ready=true;retry.hidden=true;snapState();
  });
  canvas.addEventListener("sitting-error",fail);
  canvas.addEventListener("sitting-purr",()=>{
    if(paired&&gesture===4&&d.open&&"coatKind" in visit.subject)cb.purr(visit.subject.id);
  });
  const compose=(fresh=false)=>{
    epoch++;
    ready=false;waiting=false;retry.hidden=true;
    if(fresh)d.classList.add("ry-busy");
    d.classList.toggle("ry-crop",close&&paired);
    press("[data-season]",season);press("[data-gesture]",gesture);
    const a=el("[data-lens]");
    a.setAttribute("aria-pressed",String(close));
    a.querySelector("span")!.textContent=close?"全身":"近看";
    const pet=paired&&"coatKind" in visit.subject;
    const touch=el('[data-gesture="4"]');
    touch.textContent=gesture===4?"再摸":"蹭手";
    touch.title=gesture===4?"再摸摸"+visit.subject.name:"让"+visit.subject.name+"蹭蹭手";
    canvas.title=pet?"点一下猫咪，摸摸它":"拖动转身，双击切换远近";
    canvas.setAttribute("aria-label",(paired?"与"+visit.subject.name+"同游，"+poses[gesture]:visit.subject.name)+"，"+seasonNames[season]+"。拖动转身，或用左右方向键调整。"+(pet?"点一下猫咪，或按空格摸摸它。":""));
    snapState();
    stage.arrangeSitting({canvas,subject:visit.subject,together:paired,season,gesture,turn,close});
  };
  const choose=(fromPortrait=false)=>{
    paired=known(world,visit.subject);
    season=visit.season;turn=0;gesture=0;close=false;
    const {subject,place,about,words}=visit;
    const cat="coatKind" in subject;
    if(fromPortrait&&cat&&paired&&id===subject.id)gesture=4;
    el(".ry-pose").classList.toggle("with-cat",cat);
    el('[data-gesture="4"]').hidden=!cat;
    d.classList.toggle("ry-pair",paired);
    el(".ry-card h2").textContent=subject.name;
    el(".ry-card b").textContent=place;
    el(".ry-card p").textContent=about;
    el(".ry-verse").textContent=paired?words.join("，"):(cat?"摸摸它，就能一起留影":"打过招呼，就能一起留影");
    el(".ry-pose").hidden=!paired;
    el("[data-jump]").textContent=cat?"去找它":paired?"再聊聊":"去聊聊";
    press("[data-circle]",group);
    const choices=el(".ry-names");
    choices.style.setProperty("--n",String(encounters[group].visits.length));
    choices.replaceChildren(...encounters[group].visits.map(p=>{
      const b=document.createElement("button"),name=p.subject.name;
      const seen=known(world,p.subject);
      b.type="button";
      b.dataset.guest=p.subject.id;
      b.textContent=name;
      b.classList.toggle("seen",seen);
      b.setAttribute("aria-pressed",String(visit===p));
      b.setAttribute("aria-label",name+(seen?"，已见过":"，初见"));
      b.onclick=()=>{
        if(visit===p)return;
        visit=p;choose();
        el('[data-guest][aria-pressed="true"]').focus({preventScroll:true});
      };
      return b;
    }));
    compose(true);
  };
  const hook=(s:string,change:(i:number)=>void)=>{
    const options=buttons(s);
    options.forEach((b,i)=>b.onclick=()=>change(i));
  };
  hook("[data-circle]",i=>{
    if(group===i)return;
    group=i;
    const {visits}=encounters[i];
    visit=visits.find(p=>!known(world,p.subject))??visits[0];
    choose();
  });
  hook("[data-season]",i=>{if(i!==season){season=i;compose()}});
  const stroke=(x?:number,y?:number)=>{
    if(!paired||!("coatKind" in visit.subject)||!stage.strokeSitting(x,y))return false;
    if(gesture!==4){gesture=4;compose()}
    return true;
  };
  hook("[data-gesture]",i=>{
    if(!paired||(i===4&&!("coatKind" in visit.subject)))return;
    if(i!==gesture){gesture=i;compose()}
    else if(i===4)stroke();
  });
  d.addEventListener("keydown",e=>{
    if(!(e.target instanceof HTMLButtonElement)||!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;
    const row=e.target.parentElement;
    if(!row?.matches("nav,.ry-seasons,.ry-pose,.ry-names"))return;
    const group=Array.from(row.querySelectorAll<HTMLButtonElement>("button:not([hidden])"));
    const step=e.key==="ArrowLeft"?-1:1;
    const index=e.key==="Home"?0:e.key==="End"?group.length-1:(group.indexOf(e.target)+step+group.length)%group.length;
    e.preventDefault();group[index].focus();group[index].click();
  });
  let drag=0,startY=0,origin=0,moved=false,petted=false;
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);drag=e.clientX;startY=e.clientY;origin=turn;moved=petted=false;
  };
  canvas.onpointermove=e=>{
    if(!e.isPrimary||!canvas.hasPointerCapture(e.pointerId))return;
    if(Math.hypot(e.clientX-drag,e.clientY-startY)>5)moved=true;
    if(moved)spin(origin+(e.clientX-drag)*1.19/canvas.clientWidth);
  };
  canvas.onpointerup=e=>{
    if(!e.isPrimary||!canvas.hasPointerCapture(e.pointerId)||moved)return;
    const rect=canvas.getBoundingClientRect();
    petted=stroke((e.clientX-rect.x)/rect.width,(e.clientY-rect.y)/rect.height);
  };
  canvas.onkeydown=e=>{
    if((e.key==="Enter"||e.key===" ")&&paired&&"coatKind" in visit.subject){
      e.preventDefault();if(!e.repeat)stroke();return;
    }
    if(!["Home","ArrowRight","ArrowLeft"].includes(e.key))return;
    e.preventDefault();spin(e.key==="Home"?0:turn+(e.key==="ArrowRight"?.09:-.09));
  };
  canvas.ondblclick=()=>{if(!moved&&!petted)el("[data-lens]").click()};
  el("[data-left]").onclick=()=>spin(turn-.135);
  el("[data-right]").onclick=()=>spin(turn+.135);
  el("[data-center]").onclick=()=>spin(0);
  el("[data-lens]").onclick=()=>{close=!close;compose()};
  retry.onclick=()=>{stage.arrangeSitting(null);compose(true)};
  save.onclick=()=>{
    if(waiting||!paired||!ready)return;
    waiting=true;snapState();
    const number=++epoch,started=performance.now();
    const picture=document.createElement("canvas");
    picture.width=1800;picture.height=1500;
    const shoot=()=>{
      if(number!==epoch||!d.open)return;
      try{
        if(!stage.takeSitting(picture)){
          if(performance.now()-started<2650){requestAnimationFrame(shoot);return}
          throw Error("Lens is moving");
        }
        printSitting(picture,visit,season,close);
        waiting=false;snapState();
      }catch{waiting=false;snapState();label.textContent="再试一次"}
    };
    shoot();
  };
  el("[data-notes]").onclick=()=>cb.notes(visit.subject.id,leave);
  el("[data-album]").onclick=()=>{leave();cb.album()};
  el("[data-close]").onclick=leave;
  el("[data-group]").onclick=()=>{if(paired){leave();cb.group(visit.subject.id)}};
  el("[data-foot]").onclick=()=>{leave();cb.go(visit.subject,true)};
  el("[data-jump]").onclick=()=>{leave();cb.go(visit.subject,false)};
  d.addEventListener("close",leave,{once:true});
  document.body.appendChild(d);
  d.showModal();
  choose(true);
}
