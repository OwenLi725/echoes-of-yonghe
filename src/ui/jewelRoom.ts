import "./jewelRoom.css";
import {
  CATEGORY_LABELS,KEEPSAKE_ITEMS,BESPOKE_MATERIALS,BESPOKE_SPACERS,
  BESPOKE_THEMES,SHICHEN_OPTIONS,analyzeBirthChart,sanitizeEngraving,getKeepsakeById,
  pairedPiece,putAway,createBespokeKeepsake,keepDesign,formatUnlockReason,
} from "../rituals/keepsakeCatalog";
import type {
  AvatarPublicLook,VisitorStudioState as Studio,PortraitPose,KeepsakeCategory as Section,
  CabinetPiece,BespokeKeepsakeInput,BespokeCreation,
} from "../types/sanctuary";
import {privateDesignLimit} from "../state/avatarStudio";
import {postcard} from "./postcard";
import specimens from "../assets/palace/jewelStudy.webp?inline";

interface Controls {
  preview:(canvas:HTMLCanvasElement,yaw:number,look:AvatarPublicLook|undefined,pose:PortraitPose)=>void;
  change:(studio:Studio)=>Promise<boolean>;
  print:(canvas:HTMLCanvasElement)=>void;
  remember:(tab:Section,en:boolean,id:string)=>void;
}

const tabs:Section[]=["bracelet","pouch","talisman","hidden","xiexiu","bespoke"];
const icon=(paths:string)=>`<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor"
 stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
const photo=icon('<path d="M2 7h6l1-3h6l1 3h6v13H2Z"/><circle cx="12" cy="13" r="4.2"/>');
const turn=icon('<path d="M7 15C4 14.4 2 13.2 2 11c0-3 4.5-5 10-5s10 2 10 5-4.2 5-10 5m3-3-3 3 3 3"/>');
const zoom=icon('<circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6M7 10h6m-3-3v6"/>');
const lock=icon('<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>');
const back=icon('<path d="m14 5-7 7 7 7"/>');
const still=icon('<path d="M5 4h14v16H5Z M9 8h6m-6 4h6m-6 4h3"/>');
const change=icon('<path d="m8 4-6 4 3 5 2-1v8h10v-8l2 1 3-5-6-4s-1 3-4 3-4-3-4-3Z"/>');

function thumb(i:number){
  return `<i aria-hidden="true" style="background-position:${i%5*25}% ${Math.floor(i/5)*20}%"></i>`;
}
const hint=(b:HTMLElement,text:string)=>{
  b.setAttribute("aria-label",text);b.title=text;
};
const button=(p:Element,sel:string)=>p.querySelector<HTMLButtonElement>(sel)!;
const text=(p:Element,sel:string,value:string)=>{p.querySelector(sel)!.textContent=value};
const themeSeal=(theme:string)=>Array.from(theme).slice(0,2).join("");
const short=(id:string,en:boolean)=>CATEGORY_LABELS[id as Section][en?"en":"zh"];

export function jewelRoom(
  parent:HTMLElement,studio:Studio,category:Section,en:boolean,id:string|undefined,controls:Controls
){
  const root=document.createElement("section");
  root.className="jw";
  root.style.setProperty("--specimens",'url("'+specimens+'")');
  const local=new Date();
  const pattern:BespokeKeepsakeInput={
    year:local.getFullYear(),month:local.getMonth()+1,shichenIndex:Math.floor((local.getHours()+1)%24/2),
    materialId:BESPOKE_MATERIALS[0].id,spacerId:BESPOKE_SPACERS[0].id,themeId:"calm",engraving:""
  };
  const say=(zh:string,english:string)=>en?english:zh;
  let choice=id??"",wearing=false,walking=false,near=false,showLabel=false;
  let yaw=0,pitch=0,rev=0;
  let removed=false;
  const view=(piece:CabinetPiece,look:AvatarPublicLook)=>{
    const pose:PortraitPose={action:walking?"walking":"still",close:near,tilt:pitch};
    if(wearing)pose.wearing=piece.slot;
    else pose.jewel=piece;
    controls.preview(canvas,yaw,wearing?look:undefined,pose);
  };
  root.innerHTML=`
    <div class="jw-left">
      <div class="jw-case">
        <canvas width="850" height="952" tabindex="0"></canvas>
        <button type="button" data-closeup aria-pressed="false">${zoom}</button>
        <button type="button" data-picture disabled>${photo}</button>
        <button type="button" data-twist="-1">${turn}</button>
        <button type="button" data-twist="1">${turn}</button>
      </div>
      <div class="jw-poses" role="group">
        <button type="button" data-mode="inspect">${still}<span></span></button>
        <button type="button" data-mode="try">${change}<span></span></button>
        <button type="button" data-reveal></button>
      </div>
    </div>
    <div class="jw-right">
      <div class="jw-drawers"></div>
      <section class="jw-page" tabindex="0"></section>
      <footer>
        <button type="button" data-testid="keepsake-lang-toggle"></button>
        <span role="status" aria-live="polite" data-note></span>
        <button type="button" class="jw-take"></button>
      </footer>
    </div>`;
  parent.append(root);
  const page=root.querySelector<HTMLElement>(".jw-page")!;
  const canvas=root.querySelector("canvas")!;
  const pose=button(root,"[data-mode='try']"),detail=button(root,"[data-closeup]");
  const snap=button(root,"[data-picture]"),flip=button(root,"[data-reveal]");
  const inspect=button(root,"[data-mode='inspect']");
  const take=button(root,".jw-take");
  const lang=button(root,"[data-testid]");
  const note=root.querySelector<HTMLElement>("[data-note]")!;
  const items=()=>KEEPSAKE_ITEMS.filter(x=>x.category===category);
  const rolling=()=>category==="bespoke"?["",...studio.bespokeItems.map(x=>x.id)]:items().map(x=>x.id);
  const existing=()=>category==="bespoke"?studio.bespokeItems.find(s=>s.id===choice):undefined;
  const custom=()=>category==="bespoke"&&!existing();
  const closed=()=>category==="hidden"?!studio.hiddenUnlocked:category==="xiexiu"&&!studio.xiexiuUnlocked;
  const on=()=>!custom()&&pairedPiece(studio,choice).on;
  const publicMaterial=()=>BESPOKE_MATERIALS.find(x=>x.id===pattern.materialId)??BESPOKE_MATERIALS[0];
  const object=():CabinetPiece=>{
    const piece=getKeepsakeById(choice);
    if(piece&&category!=="bespoke")return {slot:piece.slot,color:piece.primaryHex,legend:piece.blessingSeal};
    const saved=existing();
    const accent=saved?.accentHex??BESPOKE_SPACERS.find(x=>x.id===pattern.spacerId)?.hex;
    const letters=saved?.engraving??pattern.engraving;
    const title=saved?.themeLabel??BESPOKE_THEMES.find(x=>x.id===pattern.themeId)!.labelZh;
    return {slot:"bracelet",color:saved?.primaryHex??publicMaterial().hex,accent,
      legend:letters||themeSeal(title),engraved:true};
  };
  const turnTo=(delta:number)=>{
    yaw=(yaw+delta)%(Math.PI*2);showLabel=false;
    render();
  };
  const resetAngle=()=>{
    const slot=object().slot;
    yaw=wearing?(slot==="bracelet"?-.568:slot==="pouch"?.229:.127):.092;
    pitch=0;showLabel=false;
  };
  function render(){
    const model=object(),locked=closed();
    const drafting=custom();
    const look=!wearing||removed?studio.look:drafting?{...studio.look,braceletColor:model.color}:
      pairedPiece(studio,choice).preview.look;
    pose.disabled=locked;
    text(pose,"span",removed?say("再试","Retry"):say("试戴","Try on"));
    pose.setAttribute("aria-pressed",String(wearing&&!removed));
    inspect.setAttribute("aria-pressed",String(!wearing));
    detail.setAttribute("aria-pressed",String(near));
    hint(detail,near?say("看全貌","Zoom out"):say("放大细节","Zoom in"));
    flip.textContent=wearing?(walking?say("站好","Stand"):say("走走","Walk")):
      (showLabel?say("正面","Front"):say("翻面","Reverse"));
    snap.disabled=true;
    delete canvas.dataset.ready;
    view(model,look);
  }
  function position(){
    if(closed()){wearing=false;walking=false}
    if(wearing&&object().slot==="bracelet")walking=false;
    resetAngle();near=false;
  }

  function actions(){
    const locked=closed(),equipped=on(),full=custom()&&studio.bespokeItems.length>=privateDesignLimit;
    take.disabled=locked||full;
    take.dataset.worn=String(equipped);
    take.textContent=locked?say("未开启","Locked"):full?say("已满","Full"):
      custom()?say("制成并戴上","Make & wear"):equipped?say("取下","Remove"):say("戴上","Wear");
    note.textContent=full?say("本机已收满 108 串","108 saved strands"):locked?
      say("可先赏看","Preview only"):say("免费结缘","Free to wear");
    note.className="";
  }

  function open(what:string,focus=false,afterRemoval=false){
    removed=afterRemoval;
    choice=rolling().includes(what)?what:rolling()[0];
    position();
    controls.remember(category,en,choice);
    page.replaceChildren();
    if(category==="bespoke")design();
    else product();
    actions();render();
    page.scrollTop=0;
    if(focus)page.querySelector<HTMLButtonElement>('[data-piece][aria-pressed="true"]')?.focus({preventScroll:true});
  }
  function move(step:number){
    const list=rolling();
    open(list[(list.indexOf(choice)+step+list.length)%list.length],true);
  }

  function setup(){
    root.lang=en?"en":"zh-CN";
    root.setAttribute("aria-label",say("天机阁随身小物","Yonghe keepsakes"));
    lang.textContent=en?"中文":"EN";
    hint(lang,en?"切换中文":"English");
    canvas.setAttribute("aria-label",say("拖动转动，双击放大，方向键调整角度","Drag to rotate, double-click to zoom, or use the arrow keys"));
    hint(snap,say("拍张明信片","Take a postcard"));
    hint(button(root,'[data-twist="-1"]'),say("向左转","Turn left"));
    hint(button(root,'[data-twist="1"]'),say("向右转","Turn right"));
    text(inspect,"span",say("赏看","View"));text(pose,"span",say("试戴","Try on"));
    const drawer=root.querySelector<HTMLElement>(".jw-drawers")!;
    drawer.innerHTML=tabs.map(c=>`<button type="button" data-drawer="${c}" aria-pressed="${category===c}">${short(c,en)}</button>`).join("");
    for(const b of drawer.querySelectorAll<HTMLButtonElement>("button")){
      b.onclick=()=>{
        if(b.dataset.drawer===category)return;
        category=b.dataset.drawer as Section;
        for(const other of drawer.querySelectorAll("button"))other.setAttribute("aria-pressed",String(b===other));
        open("");
      };
    }
  }

  function explain(zh:string,english:string,className="jw-text"){
    const p=document.createElement("p");p.className=className;
    p.textContent=say(zh,english);
    page.append(p);
    return p;
  }
  function product(){
    const current=getKeepsakeById(choice)!;
    const list=items();
    const locked=closed();
    const stamp=current.blessingSeal;
    const held=on();
    const number=(i:number)=>String(i).padStart(2,"0");
    const index=list.indexOf(current);
    page.innerHTML=`
      <div class="jw-list" style="--count:${list.length}">
        ${list.map(x=>`<button type="button" data-piece="${x.id}" title="${say(x.nameZh,x.nameEn)}"
              aria-label="${say(x.nameZh,x.nameEn)}" aria-pressed="${x.id===choice}"
              data-worn="${pairedPiece(studio,x.id).on}">${thumb(KEEPSAKE_ITEMS.indexOf(x))}</button>`).join("")}
      </div>
      <header class="jw-title">
        <i class="jw-chop" aria-hidden="true">${stamp}</i>
        <h2 data-piece-name>${say(current.nameZh,current.nameEn)}</h2>
        <div class="jw-arrows">
          <button data-nav="-1" type="button" aria-label="${say("上一件","Previous")}">${back}</button>
          <small>${number(index+1)} / ${number(list.length)}</small>
          <button data-nav="1" type="button" aria-label="${say("下一件","Next")}">${back}</button>
        </div>
      </header>`;
    for(const b of page.querySelectorAll<HTMLButtonElement>("[data-piece]")){
      b.onclick=()=>open(b.dataset.piece!,true);
      b.onkeydown=e=>{
        if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
          e.preventDefault();move(e.key==="ArrowLeft"?-1:1);
        }
      };
    }
    for(const b of page.querySelectorAll<HTMLButtonElement>("[data-nav]")){
      b.onclick=()=>{move(Number(b.dataset.nav));button(page,`[data-nav="${b.dataset.nav}"]`).focus({preventScroll:true})};
    }
    if(locked){
      const info=explain(category==="hidden"?
        "点亮正殿七盏灯、摸过院中三只猫，或抽到上上签，都能打开这一匣。":"在东院拼出北斗，掌灯后到御碑亭见奇门居士，或抽到下签，都能打开这一匣。",
        category==="hidden"?"Light all seven lamps, pet all three cats or draw a Supreme Lot to open this drawer.":
          "Align the Dipper in the east court, find the west keeper after dusk, or draw a Low Lot.","jw-note");
      info.insertAdjacentHTML("afterbegin",lock);
    }
    explain(current.craftZh,current.craftEn,"jw-matter");
    explain(current.storyZh,current.storyEn);
    if(!locked&&(category==="hidden"||category==="xiexiu")){
      const reason=category==="hidden"?studio.hiddenUnlockReason:studio.xiexiuUnlockReason;
      const how=formatUnlockReason(category,reason||"",en);
      explain("结缘记 · "+how,"Found · "+how,"jw-memory");
    }
    if(held)explain("已戴在身上","Now wearing","jw-wearing");
  }

  function control(f:HTMLSelectElement,list:readonly {id:string;labelZh:string;labelEn:string}[],value:string){
    for(const x of list)f.add(new Option(say(x.labelZh,x.labelEn),x.id,false,value===x.id));
  }

  function design(){
    if(studio.bespokeItems.length){
      const field=document.createElement("label");
      field.className="jw-saved";
      field.textContent=say("我的手串","My strands");
      const select=document.createElement("select");
      select.setAttribute("data-saved","");
      select.add(new Option(say("另做一串","New design"),""));
      for(const made of studio.bespokeItems){
        const title=say(made.titleZh,made.titleEn);
        const worn=made.id===studio.equipped.bracelet;
        select.add(new Option(title+(worn?say(" · 已戴"," · Worn"):""),made.id,false,choice===made.id));
      }
      select.onchange=()=>{open(select.value);button(page,"[data-saved]").focus({preventScroll:true})};
      field.append(select);
      page.append(field);
    }
    const record=existing();
    if(record){savedPage(record);return}

    const loom=document.createElement("div");
    loom.className="jw-loom";page.append(loom);
    const picks=(which:"mat"|"spacer",label:string,list:typeof BESPOKE_SPACERS,offset:number)=>{
      const bloc=document.createElement("div");
      bloc.className="jw-samples";
      bloc.innerHTML=`<header><b>${label}</b><span></span></header>
        <div class="jw-list" style="--count:${list.length}">
          ${list.map((x,i)=>`<button type="button" data-${which}="${x.id}"
            title="${say(x.labelZh,x.labelEn)}" aria-label="${say(x.labelZh,x.labelEn)}">${thumb(i+offset)}</button>`).join("")}
        </div>`;
      const update=()=>{
        const id=which==="mat"?pattern.materialId:pattern.spacerId;
        const x=list.find(v=>v.id===id)!;
        text(bloc,"span",say(x.labelZh,x.labelEn));
        for(const b of bloc.querySelectorAll<HTMLButtonElement>("button")){
          b.setAttribute("aria-pressed",String(b.dataset[which]===x.id));
          b.onclick=()=>{
            if(which==="mat")pattern.materialId=b.dataset[which]!;
            else pattern.spacerId=b.dataset[which]!;
            update();render();
          };
        }
      };
      update();
      loom.append(bloc);
      return update;
    };
    const dye=picks("mat",say("主珠","Beads"),BESPOKE_MATERIALS,20);
    picks("spacer",say("花扣","Clasp"),BESPOKE_SPACERS,26);
    const fields=document.createElement("section");
    fields.innerHTML=`
      <label>${say("心意","Intention")}<select id="ys-bs-theme"></select></label>
      <label>${say("刻字 · 最多四字","Seal · 4 letters")}<input id="ys-bs-engrave" type="text" maxlength="8"
        placeholder="${say("留空随心意","Optional")}" autocomplete="off" spellcheck="false"></label>
      <small>${say("刻字只在自己的匣中。点放大，看看花扣上的小字。","Only your cabinet shows the seal. Zoom in to read the clasp.")}</small>
      <details>
        <summary>${say("选一天，试试五行配色","Pick a date to find a colour")}</summary>
        <div class="jw-dates">
          <label>${say("年份","Year")}<input id="ys-bs-year" type="number" min="1920" max="2030"></label>
          <label>${say("月份","Month")}<input id="ys-bs-month" type="number" min="1" max="12"></label>
          <label>${say("时辰","Hour")}<select id="ys-bs-hour"></select></label>
        </div>
        <div class="jw-palette"><p></p><button type="button" data-harmony></button></div>
        <small>${say("可用出游或纪念的年月。只在本机配色，供游玩时参考。","Try the month of a trip or a day to remember. This is a local colour game.")}</small>
      </details>`;
    loom.append(fields);
    const theme=fields.querySelector<HTMLSelectElement>("#ys-bs-theme")!;
    const engraving=fields.querySelector<HTMLInputElement>("#ys-bs-engrave")!;
    control(theme,BESPOKE_THEMES,pattern.themeId);
    theme.onchange=()=>{pattern.themeId=theme.value;render()};
    engraving.value=pattern.engraving;
    const engrave=()=>{
      pattern.engraving=sanitizeEngraving(engraving.value);
      engraving.value=pattern.engraving;
      if(!wearing){showLabel=false;yaw=.03;pitch=0}
      render();
    };
    engraving.oninput=e=>{if(!(e as InputEvent).isComposing)engrave()};
    engraving.addEventListener("compositionend",engrave);
    const year=fields.querySelector<HTMLInputElement>("#ys-bs-year")!;
    const month=fields.querySelector<HTMLInputElement>("#ys-bs-month")!;
    const hour=fields.querySelector<HTMLSelectElement>("#ys-bs-hour")!;
    year.value=String(pattern.year);month.value=String(pattern.month);
    for(const s of SHICHEN_OPTIONS){
      hour.add(new Option(say(s.label,s.labelEn)+" "+s.range,String(s.index),false,s.index===pattern.shichenIndex));
    }
    const palette=()=>{
      const clamp=(el:HTMLInputElement,value:number)=>{
        const v=Number.isFinite(el.valueAsNumber)?Math.max(+el.min,Math.min(+el.max,Math.floor(el.valueAsNumber))):value;
        el.value=String(v);return v;
      };
      pattern.year=clamp(year,pattern.year);pattern.month=clamp(month,pattern.month);
      pattern.shichenIndex=Number(hour.value);
      const match=analyzeBirthChart(pattern.year,pattern.month,pattern.shichenIndex);
      const mat=BESPOKE_MATERIALS.find(m=>m.element===match.lacking)!;
      text(fields,"p",say(match.adviceZh,match.adviceEn));
      const use=button(fields,"[data-harmony]");
      use.textContent=say("试试"+mat.labelZh,"Try "+mat.labelEn);
      use.onclick=()=>{pattern.materialId=mat.id;dye();render()};
    };
    year.onchange=month.onchange=hour.onchange=palette;palette();
    const more=fields.querySelector("details")!;
    more.ontoggle=()=>{if(more.open)page.scrollTop=page.scrollHeight};
  }

  function savedPage(record:BespokeCreation){
    const h=document.createElement("h2");
    h.dataset.pieceName="";
    h.textContent=say(record.titleZh,record.titleEn);
    page.append(h);
    const material=BESPOKE_MATERIALS.find(x=>x.hex===record.primaryHex.toUpperCase());
    const clasp=BESPOKE_SPACERS.find(x=>x.hex===record.accentHex.toUpperCase());
    const theme=BESPOKE_THEMES.find(x=>x.labelZh===record.themeLabel);
    explain([record.beadMaterialLabel,record.spacerLabel,record.themeLabel].join(" · "),
      [material?.labelEn,clasp?.labelEn,theme?.labelEn].filter(Boolean).join(" · ")||"Custom strand","jw-matter");
    if(record.engraving)explain("刻字 · "+record.engraving,"Your seal · "+record.engraving);
    explain("配色 · "+record.ganzhiLabel,"Local colour study","jw-memory");
    const again=document.createElement("button");
    again.type="button";again.className="jw-repeat";
    again.textContent=say("照此改一串","Use as a pattern");
    again.onclick=()=>{
      if(material)pattern.materialId=material.id;
      if(clasp)pattern.spacerId=clasp.id;
      if(theme)pattern.themeId=theme.id;
      pattern.engraving=sanitizeEngraving(record.engraving);
      open("");
    };
    page.append(again);
  }

  pose.onclick=()=>{
    if(!wearing||removed){removed=false;wearing=true;position();render()}
  };
  inspect.onclick=()=>{wearing=false;removed=false;walking=false;position();render()};
  flip.onclick=()=>{
    if(wearing)walking=!walking;
    else{
      showLabel=!showLabel;
      yaw=showLabel?Math.PI+.044:.028;pitch=0;
      near=false;
    }
    render();
  };
  detail.onclick=()=>{near=!near;render()};
  canvas.ondblclick=()=>detail.click();
  for(const b of root.querySelectorAll<HTMLButtonElement>("[data-twist]")){
    b.onclick=()=>turnTo(Number(b.dataset.twist)*Math.PI/4);
  }
  canvas.addEventListener("portrait-ready",()=>{
    if(canvas.isConnected){snap.disabled=false;canvas.dataset.ready="1"}
  });
  snap.onclick=()=>postcard(canvas,wearing?"行者留影":category==="bespoke"?"我的手串":
    getKeepsakeById(choice)?.nameZh||"天机阁",()=>controls.print(canvas));
  let down:number|undefined,x=0,y=0;
  canvas.onpointerdown=e=>{
    if(down!==undefined||e.button)return;
    x=e.clientX;y=e.clientY;down=e.pointerId;canvas.setPointerCapture(down);
  };
  canvas.onpointermove=e=>{
    if(e.pointerId!==down)return;
    const w=Math.max(canvas.clientWidth,164);
    if(!wearing)pitch=Math.max(-1.37,Math.min(1.37,pitch+(e.clientY-y)*3.9/w));
    turnTo((e.clientX-x)*5.9/w);
    x=e.clientX;y=e.clientY;
  };
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    if(e.pointerId===down)down=undefined;
  };
  canvas.onkeydown=e=>{
    if(e.key==="ArrowLeft"||e.key==="ArrowRight")turnTo((e.key==="ArrowLeft"?-1:1)*Math.PI/8);
    else if(e.key==="ArrowUp"||e.key==="ArrowDown"){
      pitch=Math.min(1.37,Math.max(-1.37,pitch+(e.key==="ArrowUp"?-.18:.18)));render();
    }else if(e.key==="Home"){position();render()}
    else if(e.key==="Enter"||e.key===" ")detail.click();
    else return;
    e.preventDefault();
  };
  lang.onclick=()=>{
    en=!en;setup();open(choice);lang.focus({preventScroll:true});
  };
  take.onclick=async()=>{
    if(closed())return;
    let next:Studio;
    if(custom()){
      if(studio.bespokeItems.length>=privateDesignLimit)return;
      const made=createBespokeKeepsake(pattern);
      next=keepDesign(studio,made);
      choice=made.id;
    }else{
      const result=pairedPiece(studio,choice);
      next=result.on?putAway(studio,result.slot):result.preview;
    }
    studio=next;wearing=true;walking=false;
    const saving=controls.change(studio);
    const seq=++rev;
    open(choice,false,!on());
    const selected=choice;
    const ok=await saving;
    if(!root.isConnected||seq!==rev||selected!==choice)return;
    if(!ok){
      note.textContent=say("仅本页有效","This visit only");
      note.className="jw-temporary";
    }else note.textContent=on()?say("已戴上","Wearing"):say("已收好","Put away");
  };
  setup();open(choice);
}
