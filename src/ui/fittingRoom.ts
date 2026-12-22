import "./fittingRoom.css";
import type {AvatarPublicLook as Look,VisitorStudioState as Studio,PortraitPose,WearableAuraId} from "../types/sanctuary";
import {BODY_OPTIONS,EXPRESSION_OPTIONS,HAIR_COLOR_OPTIONS,HAIR_STYLE_OPTIONS,
  OUTFIT_COLOR_OPTIONS,OUTFIT_STYLE_OPTIONS,SKIN_TONE_OPTIONS,randomizeAvatarLook,publicLooksEqual,type OptionMeta} from "../state/avatarStudio";
import {postcard} from "./postcard";

interface Controls {
  preview:(canvas:HTMLCanvasElement|null,yaw:number,look:Look,pose:PortraitPose)=>void;
  change:(look:Look)=>void;
  print:(canvas:HTMLCanvasElement)=>void;
}

const icon=(d:string)=>`<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.53" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const arrow=icon('<path d="M7 16c-3.2-.9-5-2.4-5-4.2C2 8.9 6.4 7 12.1 7s9.9 1.9 9.9 4.8c0 2.5-4 4.8-9.8 4.8M16 13l-4 3.6 4 3.4"/>');
const camera=icon('<path d="M3 7h5l1-3h6l1 3h5v13H3Z"/><circle cx="12" cy="13" r="4.3"/>');
const shuffle=icon('<path d="M3 6h2c6 0 7 12 13 12h3m-4-3 4 3-4 3M3 18h2c2.3 0 3.7-1.9 5-4m4-5c1.1-1.7 2.1-3 4-3h3m-4-3 4 3-4 3"/>');
const zoom=icon('<circle cx="10" cy="10" r="6.4"/><path d="m15 15 6 6M7 10h6"/><path class="closer" d="M10 7v6"/>');
const undo=icon('<path d="M8 3 3 8l5 5M4 8h10c4.5 0 7 2.5 7 6s-2.8 6-7 6H7"/>');
const actions=[["still","站立"],["walking","走动"],["greeting","招手"],["chanting","合十"]] as const;
const compass=Math.PI*2;

export function dressVisitor(parent:HTMLElement,studio:Studio,control:Controls){
  const root=document.createElement("section");
  root.className="dressing";
  root.setAttribute("aria-label","行者仪容");
  const names=actions.map(([id,label])=>`<button type="button" data-stance="${id}" aria-pressed="${id==="still"}">${label}</button>`).join("");
  root.innerHTML=`
    <div class="mirror">
      <div class="mirror-stage">
        <div class="mirror-paper">
          <canvas id="ys-avatar-preview-canvas" aria-label="拖动旋转人物，方向键左右转身" tabindex="0" width="720" height="900"></canvas>
        </div>
        <div class="mirror-tools" role="group" aria-label="转身与留影">
          <button type="button" id="ys-av-rot-l" title="向左旋转" aria-label="向左旋转">${arrow}</button>
          <button type="button" data-magnify aria-label="近看" aria-pressed="false" title="近看或全身">${zoom}<span>近看</span></button>
          <button type="button" data-save disabled aria-label="留影" title="留影">${camera}<span>留影</span></button>
          <button type="button" id="ys-av-rot-r" title="向右旋转" aria-label="向右旋转">${arrow}</button>
        </div>
      </div>
      <div class="fitting-poses" role="group" aria-label="动作">${names}</div>
    </div>
    <div class="dresser">
      <header>
        <div class="fitting-label" role="status" aria-live="polite"></div>
        <div class="dress-buttons">
          <button type="button" data-undo disabled title="撤销上一次搭配" aria-label="撤销">${undo}<span>撤销</span></button>
          <button type="button" id="ys-av-rand">${shuffle}<span>灵感搭配</span></button>
        </div>
      </header>
      <div class="fitting-fabrics"></div>
    </div>
  `;
  parent.append(root);
  const canvas=root.querySelector("canvas")!;
  const item=(css:string)=>root.querySelector<HTMLButtonElement>(css)!;
  const fabrics=root.querySelector<HTMLElement>(".fitting-fabrics")!;
  const heading=root.querySelector<HTMLElement>(".fitting-label")!;
  const previous=item("[data-undo]");
  const detail=item("[data-magnify]");
  const zoomLabel=detail.querySelector("span")!;
  const poses=Array.from(root.querySelectorAll<HTMLButtonElement>("[data-stance]"));
  const controls:((next:Look)=>void)[]=[];
  const history:Look[]=[];
  let look={...studio.look};
  let pose:PortraitPose={action:"still",close:false};
  let yaw=.167;
  const preview=()=>control.preview(canvas,yaw,look,pose);

  function display(){
    for(const button of poses)button.setAttribute("aria-pressed",String(pose.action===button.dataset.stance));
    detail.setAttribute("aria-pressed",String(pose.close));
    detail.setAttribute("aria-label",pose.close?"看全身":"近看");
    zoomLabel.textContent=pose.close?"全身":"近看";
    previous.disabled=!history.length;
    for(const f of controls)f(look);
    const color=OUTFIT_COLOR_OPTIONS.find(q=>q.id===look.outfitColor);
    const costume=OUTFIT_STYLE_OPTIONS.find(q=>q.id===look.outfit);
    heading.replaceChildren();
    const title=document.createElement("b");
    title.textContent=color?.label??"衣色";
    const text=document.createElement("span");
    text.textContent=costume?.label??"衣裳";
    heading.append(title,text);
    root.style.setProperty("--fabric",color?.hex??"#204F45");
    preview();
  }
  function wear(next:Look,remember=true){
    if(publicLooksEqual(look,next))return;
    if(remember){
      if(history.length===32)history.shift();
      history.push(look);
    }
    look=next;
    control.change(look);
    display();
  }
  const turn=(by:number)=>{
    yaw=(yaw+by)%compass;
    preview();
  };
  item("#ys-av-rot-l").onclick=()=>turn(-Math.PI/4);
  item("#ys-av-rot-r").onclick=()=>turn(Math.PI/4);
  item("#ys-av-rand").onclick=()=>wear(randomizeAvatarLook(look));
  previous.onclick=()=>{const next=history.pop();if(next)wear(next,false)};
  canvas.addEventListener("portrait-ready",()=>{item("[data-save]").disabled=false},{once:true});
  item("[data-save]").onclick=()=>postcard(canvas,"行者留影",()=>control.print(canvas));
  detail.onclick=()=>{pose={...pose,close:!pose.close};display()};
  for(const b of poses)b.onclick=()=>{
    pose={...pose,action:b.dataset.stance as PortraitPose["action"]};
    display();
  };
  let pointer:number|undefined;
  let startX=0;
  canvas.onpointerdown=e=>{
    if(e.button||pointer!==undefined)return;
    pointer=e.pointerId;
    startX=e.clientX;
    canvas.setPointerCapture(pointer);
  };
  canvas.onpointermove=e=>{
    if(e.pointerId!==pointer)return;
    turn((e.clientX-startX)*4.8/Math.max(1,canvas.clientWidth));
    startX=e.clientX;
  };
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    if(e.pointerId===pointer)pointer=undefined;
  };
  canvas.onkeydown=e=>{
    if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
      turn(Math.PI*(e.key==="ArrowLeft"?-1:1)/6);e.preventDefault();
    }else if(e.key==="Home"){
      yaw=0;preview();e.preventDefault();
    }
  };

  function group<V extends keyof Look>(field:V,title:string,options:readonly OptionMeta<Look[V]>[]){
    const row=document.createElement("fieldset");
    row.dataset.style=field;
    const legend=document.createElement("legend");
    legend.textContent=title;
    const list=document.createElement("div");
    list.className="fitting-options";
    for(const option of options){
      const button=document.createElement("button");
      button.type="button";
      button.className="ys-swatch-btn";
      button.dataset.choice=option.id;
      if(option.hex){
        const dot=document.createElement("i");
        dot.setAttribute("aria-hidden","true");
        dot.style.backgroundColor=option.hex;
        if(option.accent)dot.style.setProperty("--stitch",option.accent);
        button.append(dot);
      }
      const label=document.createElement("span");
      label.textContent=option.label;
      button.append(label);
      if(option.desc)button.title=option.desc;
      button.onclick=()=>wear({...look,[field]:option.id});
      controls.push(next=>{
        button.setAttribute("aria-pressed",String(next[field]===option.id));
      });
      list.append(button);
    }
    row.append(legend,list);
    fabrics.append(row);
  }
  group("outfit","衣裳",OUTFIT_STYLE_OPTIONS);
  group("outfitColor","配色",OUTFIT_COLOR_OPTIONS);
  group("hairStyle","发式",HAIR_STYLE_OPTIONS);
  group("hairColor","发色",HAIR_COLOR_OPTIONS);
  group("body","身形",BODY_OPTIONS);
  group("expression","神情",EXPRESSION_OPTIONS);
  group("skinTone","肤色",SKIN_TONE_OPTIONS);
  const auras:OptionMeta<WearableAuraId>[]=[{id:"",label:"清净无环"}];
  if(studio.hiddenUnlocked)auras.push(
    {id:"hidden-gold",label:"八卦金光",hex:"#efc555"},
    {id:"hidden-cat",label:"灵猫暖莲",hex:"#e8a23c"},
    {id:"hidden-dragon",label:"乾元青金",hex:"#3f9b7c"});
  if(studio.xiexiuUnlocked)auras.push({id:"xiexiu-crimson",label:"黑金破局",hex:"#df3b2e"});
  if(look.aura==="xiexiu-void")auras.push({id:"xiexiu-void",label:"紫气",hex:"#ac84fd"});
  if(auras.length>1)group("aura","光轮",auras);
  display();
}
