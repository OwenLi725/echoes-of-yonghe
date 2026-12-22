import "./together.css";
import type {SanctuaryStage} from "../scene/SanctuaryStage";
import {getOutfitPalette} from "../state/avatarStudio";
import {groupScenes,groupLimit,groupPoses,invite,isCat,type Company,type Pose} from "../data/together";
import {mountGroup} from "./reunionPrint";

type Stage=Pick<SanctuaryStage,"groupPoint"|"pickCompanion"|"takeGroup"|"sceneryForPhoto"|"groupPhoto">;
interface Session{
  roster:()=>Company[];
  place:string;
  season:number;
  from?:string;
  visit:()=>void;
  purr:(id:"suyou"|"yinxing"|"xuanmo")=>void;
}

const icon=(d:string,size=20)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const exchange=icon("M4 8h16l-4-4M20 16H4l4 4");
const down=icon("M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5");
const cross=icon("M5 5l14 14M5 19 19 5",22);
const stillIcon=icon("M3 5h18v14H3zM6 16l4-5 3 3 3-4 3 6M8 9h.01");
const seasons=[
  "M12 8C7-1 1 5 8 11c-9 0-5 11 2 4-2 9 10 8 5-1 8 5 11-7 1-4 6-7-2-9-4-2M12 11h.1M7 21l4-6",
  "M6 22 17 2M8 17l-2-9q5 5 2 9M12 13q6-7 10-5l-10 5m2-6V2M9 17q8-1 9 4z",
  "M12 18 2 9Q6 1 12 6q6-5 10 3L12 18v4M7 7l5 11 5-11",
  "M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 10l4-1-1-4M18 19l-1-4 4-1M6 19l1-4-4-1M21 10l-4-1 1-4",
];
const pad=(n:number)=>String(n).padStart(2,"0");
const initial=(person:Company,i:number):Pose=>{
  if(person.kind==="resident"){
    if("coatKind" in person.subject)return 1;
    if(/monk|abbot/.test(person.subject.rigKind)||person.subject.role==="keeper")return 3;
  }
  return i%3===0?1:0;
};
const kindOf=(v:Company)=>v.kind==="broadcast"?"同游伙伴":v.kind==="sim"?"虚拟过客":"相逢册";

export function openTogether(stage:Stage,session:Session){
  let roster=session.roster(),people=invite(roster,session.from);
  let poses=people.map(initial),assignment=people.map((_,i)=>i);
  let view=session.season,local:ReturnType<Stage["sceneryForPhoto"]>;
  let done=false,ready=false,printing=false,serial=0;
  let swapping=false,first=-1,pointed=-1;
  let drag:{id:number;index:number;x:number;y:number}|undefined;
  const dialog=document.createElement("dialog");
  dialog.className="gp-photo";
  dialog.setAttribute("aria-label","庭前合影");
  dialog.setAttribute("closedby","any");
  dialog.innerHTML=`
    <header>
      <span class="gp-seal" aria-hidden="true">雍和<br>拾音</span>
      <h1>庭前合影</h1>
      <button type="button" class="gp-shift" aria-pressed="false">${exchange}换位</button>
      <button type="button" class="gp-save" disabled>${down}<span>存合影</span></button>
      <button type="button" aria-label="返回庭院" class="gp-close">${cross}</button>
    </header>
    <div class="gp-spread">
      <section class="gp-mat" aria-label="取景">
        <figure>
          <div class="gp-frame">
            <canvas tabindex="0" width="1152" height="720" aria-describedby="gp-help"></canvas>
            <b class="gp-pin" hidden></b>
            <button type="button" class="gp-retry" hidden>重新入画</button>
          </div>
        </figure>
        <p id="gp-help" role="status"></p>
      </section>
      <aside>
        <nav class="gp-scene" aria-label="选景">${groupScenes.map((name,i)=>`<button type="button" data-place="${i}">${seasons[i]?icon(seasons[i],17):stillIcon}${name}</button>`).join("")}</nav>
        <nav class="gp-poses" aria-label="大家的动作">${groupPoses.map((name,i)=>`<button type="button" data-pose="${i}">${name}</button>`).join("")}</nav>
        <div class="gp-line">
          <h2>入画 <span></span></h2>
          <button type="button" class="gp-self">只留我</button>
          <button type="button" class="gp-invite" title="按当前同行名单重新排位">更新名单</button>
          <button type="button" class="gp-quick">访友</button>
        </div>
        <div class="gp-company" role="group" aria-label="选择入画的同伴"></div>
        <footer><button type="button" class="gp-visit">去访友</button><small>仅在此页排位，照片不署名</small></footer>
      </aside>
    </div>`;
  const el=<T extends HTMLElement=HTMLElement>(s:string)=>dialog.querySelector<T>(s)!;
  const all=(selector:string)=>Array.from(dialog.querySelectorAll<HTMLButtonElement>(selector));
  const canvas=el<HTMLCanvasElement>("canvas"),save=el<HTMLButtonElement>(".gp-save");
  const shift=el<HTMLButtonElement>(".gp-shift"),status=el("#gp-help"),pin=el(".gp-pin");
  const list=el(".gp-company"),retry=el(".gp-retry"),saveLabel=el(".gp-save span");
  const photos=all("[data-place]"),actions=all("[data-pose]");
  const press=(b:HTMLElement,on:boolean)=>b.setAttribute("aria-pressed",String(on));
  const help=()=>swapping?first<0?"点两位同伴，让他们交换位置":"已选"+people[first].label+"，再点一位换位":
    people.length<2?"点一下自己，换个动作":"点人物换动作，拖到同伴身上换位";
  const locate=(i:number)=>{
    const spot=i<0?undefined:stage.groupPoint(i);
    pin.hidden=!spot;
    if(spot){
      pin.style.left="clamp(35px,"+(spot.x*100)+"%,100% - 35px)";
      pin.style.top="max(28px,"+(spot.y*100)+"%)";
      pin.textContent=people[i].label;
    }
  };
  const cancelShift=()=>{
    drag=undefined;swapping=false;first=pointed=-1;locate(-1);
    press(shift,false);status.textContent=help();
  };
  const fail=()=>{
    retry.hidden=false;save.disabled=true;ready=printing=false;
    if(document.activeElement===document.body)retry.focus({preventScroll:true});
    saveLabel.textContent=people.length===1?"存留影":"存合影";
    status.textContent="没有拍好，换个景或重新入画。";
  };
  function compose(){
    if(done)return;
    ++serial;
    ready=printing=false;retry.hidden=true;save.disabled=true;
    saveLabel.textContent=people.length===1?"存留影":"存合影";
    cancelShift();
    shift.disabled=people.length<2;
    photos.forEach((b,i)=>press(b,view===i));
    actions.forEach((b,i)=>press(b,poses.every(v=>v===i)));
    actions[2].textContent=people.length>1?"相望":"回眸";
    el(".gp-line h2 span").textContent=pad(people.length)+" / 08";
    all("[data-seat]").forEach(b=>press(b,people.includes(roster[Number(b.dataset.seat)])));
    canvas.setAttribute("aria-label",groupScenes[view]+"，"+people.map((v,i)=>v.label+groupPoses[poses[i]]).join("、")+
      "。左右方向键选人，回车换动作，空格选两位换位。");
    try{
      if(view===4&&!local)local=stage.sceneryForPhoto();
      stage.groupPhoto({people,canvas,poses,assignment,season:view,
        scenery:view===4?local?.image:undefined,lighting:view===4?local?.lighting:undefined});
    }catch{fail()}
  }
  function change(person:Company){
    const i=people.indexOf(person);
    if(i>0){people.splice(i,1);poses.splice(i,1)}
    else if(people.length>=groupLimit){
      status.textContent="八个位置都满了，先取消一位。";return;
    }else if(i<0){poses.push(initial(person,people.length));people.push(person)}
    assignment=people.map((_,j)=>j);compose();
  }
  function buildList(){
    list.replaceChildren();
    for(const kind of ["broadcast","resident","sim"] as const){
      const section=roster.filter(p=>p.kind===kind);
      if(!section.length)continue;
      const title=document.createElement("h3");title.textContent=kindOf(section[0])+" · "+section.length+" 位";list.append(title);
      for(const person of section){
        const index=roster.indexOf(person),b=document.createElement("button"),dot=document.createElement("i");
        b.type="button";b.dataset.seat=String(index);b.setAttribute("aria-label",kindOf(person)+" · "+person.label);
        const colour=person.kind!=="resident"?getOutfitPalette(person.look.outfitColor).primary:
          "coatKind" in person.subject?({ginger:"#d88129",obsidian:"#412e28",calico:"#e9be68"})[person.subject.coatKind]:
          person.subject.tint;
        if(colour!==undefined)dot.style.background=typeof colour==="number"?"#"+colour.toString(16).padStart(6,"0"):colour;
        b.append(dot,person.label);
        b.onclick=()=>change(person);list.appendChild(b);
      }
    }
    if(!list.children.length){
      const note=document.createElement("p");
      note.textContent="先去院里认识一位朋友，回来就能一起拍照。";
      list.append(note);
    }
    list.scrollTop=0;
  }
  function exchangeAt(a:number,b:number){
    if(a<0||b<0||a===b)return;
    [assignment[a],assignment[b]]=[assignment[b],assignment[a]];
    compose();status.textContent=people[a].label+"与"+people[b].label+"换了位置";
  }
  function touch(i:number){
    if(i<0)return;
    if(swapping){
      if(first===i)cancelShift();
      else if(first<0){first=i;locate(i);status.textContent=help()}
      else exchangeAt(first,i);
      return;
    }
    const person=people[i];
    poses[i]=((poses[i]+1)%4) as Pose;
    if(person.kind==="resident"&&"coatKind" in person.subject)session.purr(person.subject.id);
    compose();
    status.textContent=person.label+" · "+actions[poses[i]].textContent;
  }
  const pick=(e:PointerEvent)=>{
    const box=canvas.getBoundingClientRect();
    const x=(e.clientX-box.left)/box.width,y=(e.clientY-box.top)/box.height;
    if(x<0||x>1||y<0||y>1)return -1;
    return stage.pickCompanion(x,y);
  };
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    const i=pick(e);if(i<0)return;
    canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,index:i};
  };
  canvas.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId||swapping||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<9)return;
    locate(drag.index);status.textContent="松手，与另一位同伴交换位置";
  };
  canvas.onpointerup=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const {index,x,y}=drag;drag=undefined;
    const target=pick(e);
    if(Math.hypot(e.clientX-x,e.clientY-y)<10||swapping)touch(index);
    else if(target<0||target===index)cancelShift();
    else exchangeAt(index,target);
  };
  canvas.onpointercancel=()=>{cancelShift()};
  canvas.onkeydown=e=>{
    if(e.isComposing||e.altKey||e.ctrlKey||e.metaKey)return;
    if(!["ArrowRight","ArrowLeft","Enter"," "].includes(e.key))return;
    e.preventDefault();e.stopPropagation();
    if(e.key.startsWith("Arrow")){
      pointed=(pointed<0?0:pointed+(e.key==="ArrowLeft"?-1:1)+people.length)%people.length;
      locate(pointed);
      status.textContent=people[pointed].label+" · "+actions[poses[pointed]].textContent;
    }else{
      if(e.key===" "&&!swapping&&people.length>1){swapping=true;press(shift,true)}
      const focus=Math.max(0,pointed);
      touch(focus);pointed=focus;
    }
  };
  canvas.onblur=()=>{pointed=-1;if(first<0)locate(-1)};
  canvas.addEventListener("sitting-ready",()=>{
    if(done)return;
    ready=true;save.disabled=printing;
    if(pointed>=0)locate(pointed);
  });
  canvas.addEventListener("sitting-error",fail);
  photos.forEach((b,i)=>b.onclick=()=>{view=i;compose()});
  actions.forEach((b,i)=>b.onclick=()=>{poses.fill(i as Pose);compose()});
  shift.onclick=()=>{
    if(swapping)cancelShift();
    else{swapping=true;press(shift,true);status.textContent=help()}
  };
  el(".gp-self").onclick=()=>{people=[roster[0]];poses=[0];assignment=[0];compose()};
  el(".gp-invite").onclick=()=>{
    roster=session.roster();people=invite(roster);
    poses=people.map(initial);assignment=people.map((_,i)=>i);
    buildList();compose();
  };
  retry.onclick=()=>{
    canvas.focus({preventScroll:true});stage.groupPhoto(null);local=undefined;compose();
  };
  const leave=()=>{
    if(done)return;
    done=true;++serial;window.removeEventListener("keydown",shortcut);stage.groupPhoto(null);
    if(dialog.open)dialog.close();
    dialog.remove();
  };
  el(".gp-visit").onclick=el(".gp-quick").onclick=()=>{leave();session.visit()};
  el(".gp-close").onclick=leave;
  save.onclick=()=>{
    if(!ready||printing)return;
    if(document.activeElement===save)canvas.focus({preventScroll:true});
    printing=true;save.disabled=true;saveLabel.textContent="冲印中";
    const version=++serial,start=performance.now(),photo=document.createElement("canvas");
    photo.width=2400;photo.height=1500;
    const valid=()=>dialog.open&&!done&&serial===version;
    const shoot=()=>{
      if(!valid())return;
      try{
        if(!stage.takeGroup(photo)){
          if(performance.now()-start<2751){requestAnimationFrame(shoot);return}
          throw Error("The sitting changed");
        }
        const {card,label}=mountGroup(photo,view,session.place,people.length,people.filter(isCat).length);
        card.toBlob(blob=>{
          if(!valid())return;
          if(!blob){fail();return}
          const link=document.createElement("a");
          const path=URL.createObjectURL(blob);
          link.download=label;link.href=path;
          document.body.append(link);link.click();link.remove();
          setTimeout(()=>URL.revokeObjectURL(path),60000);
          printing=false;save.disabled=false;saveLabel.textContent=people.length===1?"存留影":"存合影";
          status.textContent="已生成照片，请在浏览器下载中查看";
        },"image/png");
      }catch{fail()}
    };
    requestAnimationFrame(shoot);
  };
  // A disabled or hidden button can leave focus on the document body.
  // Handle shortcuts for the lifetime of this dialog, including retries.
  const shortcut=(e:KeyboardEvent)=>{
    if(done||!dialog.open||e.altKey||e.metaKey||e.ctrlKey||e.isComposing||e.repeat)return;
    if(e.key==="Escape"&&swapping){e.preventDefault();cancelShift();return}
    if(e.key.toLowerCase()==="p"){e.preventDefault();save.click()}
    if(/^[1-5]$/.test(e.key)){e.preventDefault();photos[Number(e.key)-1].click()}
  };
  window.addEventListener("keydown",shortcut);
  dialog.addEventListener("close",leave,{once:true});
  document.body.append(dialog);dialog.showModal();
  buildList();compose();
}
