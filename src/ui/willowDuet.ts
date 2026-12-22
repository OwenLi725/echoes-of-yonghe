import type {SanctuaryAudioEngine} from "../audio/SanctuaryAudio";
import {collectDuet} from "../audio/qinAndBamboo";
import {scenes,syllables,closestHui} from "../rituals/qinTune";
import type {WillowVisit} from "../scene/atelier/willowVisit";
import {SilkPlay} from "./silkPlay";
import "./willowDuet.css";

type Hooks={
  audio:SanctuaryAudioEngine;
  unlockAudio:()=>void;
  toggleMute:()=>void;
  photo:(label:string)=>void;
  leave:()=>void;
};
type Finger={keys:boolean;last:number;x:number;y:number};
const icon=(d:string)=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
 stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const wide=icon('<circle cx="10" cy="10" r="6.8"/><path d="M16 16l5 5M7 10h6"/>');
const close=icon('<circle cx="10" cy="10" r="6.8"/><path d="M16 16l5 5M7 10h6M10 7v6"/>');
const camera=icon('<path d="M3 6h5l2-3h4l2 3h5v14H3z"/><circle cx="12" cy="13" r="4"/>');
const exit=icon('<path d="M6 6l12 12M6 18L18 6"/>');
const sound=icon('<path d="M4 10v4h4l5 4V6l-5 4zM16 8a6 6 0 010 8M19 5a10 10 0 010 14"/>');
const mute=icon('<path d="M4 10v4h4l5 4V6l-5 4zM17 10l5 5m0-5l-5 5"/>');
const sun=icon('<circle cx="12" cy="12" r="4.4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12l1 1M5 19l1-1M18 6l1-1"/>');
const dusk=icon('<path d="M2 14h20M6 18h12M9 21h6M6 14a6 6 0 1 1 12 0M12 3v2M4 6l1.5 2m13 0L20 6"/>');
const moon=icon('<path d="M15 3a9 9 0 1 0 6 11A8 8 0 0 1 15 3"/><path d="M18 6h4m-2-2v4"/>');
const save=icon('<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>');
const seal=icon('<path d="M4 10c6 0 6-5 8-7 2 2 2 7 8 7l-4 3H8zM7 13v5m10-5v5M4 20h16M11 15v2m2-2v2"/>');
const again=icon('<path d="M4 4v6h6M4 10a8 8 0 1 1 2 8"/>');
const note=icon('<path d="M9 16V5l11-2v11M9 9l11-2"/><ellipse cx="6" cy="17" rx="3" ry="2.4"/><ellipse cx="17" cy="15" rx="3" ry="2.4"/>');
const step=(id:string,label:string,content=label)=>`<button data-qin="${id}" type="button" aria-label="${label}" title="${label}">${content}</button>`;
function mark(el:HTMLButtonElement,label:string,html:string){
  if(el.getAttribute("aria-label")===label&&el.innerHTML===html)return;
  el.setAttribute("aria-label",label);el.title=label;el.innerHTML=html;
}
const names=["一","二","三","四","五","六","七","八","九","十","十一","十二","十三"];

export function willowDuet(view:WillowVisit,cb:Hooks){
  const before=document.activeElement as HTMLElement|null;
  const dialog=document.createElement("dialog");
  dialog.className="yw-willow";dialog.lang="zh-CN";
  dialog.setAttribute("aria-label","柳下和鸣");
  dialog.innerHTML=`
    <div class="yw-field" aria-hidden="true"></div>
    <header>
      <section>
        <div class="yw-name"><i>${seal}</i><strong>柳下和鸣</strong><small>听荷</small></div>
        <p role="status"></p>
        <div class="yw-tip" role="status" hidden></div>
        <div class="yw-cue" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      </section>
      <nav aria-label="灯光、琴面与留影">
        ${step("sky","换曲")}${step("zoom","近看琴",close)}
        ${step("sound","开启声音",mute)}${step("photo","留影",camera)}${step("leave","离开",exit)}
      </nav>
    </header>
    <footer>
      <div class="yw-tools">
        ${step("mode","随心弹",note+"<span>随心弹</span>")}
        ${step("touch","泛音")}
      </div>
      <div class="yw-strings" role="group" aria-label="按 1 到 7，或在琴弦上轻划">
        ${syllables.map((s,i)=>`<button type="button" data-silk="${i}" aria-label="${names[i]}弦 · ${s}" aria-keyshortcuts="${i+1}"><b>${s}</b><small>${i+1}</small></button>`).join("")}
      </div>
      <div class="yw-actions">
        ${step("play","听示范")}${step("save","收下合奏",save)}
      </div>
    </footer>`;
  const field=dialog.querySelector<HTMLElement>(".yw-field")!,keys=dialog.querySelector<HTMLElement>(".yw-strings")!;
  const buttons=Array.from(keys.querySelectorAll("button"));
  const actions=new Map(Array.from(dialog.querySelectorAll<HTMLButtonElement>("[data-qin]"),e=>[e.dataset.qin,e]));
  const button=(k:string)=>actions.get(k)!;
  const footer=dialog.querySelector("footer")!,nav=dialog.querySelector("nav")!;
  function measure(){
    const h=dialog.clientHeight;if(!h)return;
    const gutter=Math.min(15,Math.max(7,h*.015));
    view.top=(nav.getBoundingClientRect().bottom+gutter)/h;
    view.bottom=1-(footer.getBoundingClientRect().top-gutter)/h;
  }
  const sizes=new ResizeObserver(measure);
  const phrase=dialog.querySelector("p")!,label=dialog.querySelector(".yw-name small")!;
  const dots=Array.from(dialog.querySelectorAll(".yw-cue i"));
  const tip=dialog.querySelector<HTMLElement>(".yw-tip")!;
  const fingers=new Map<number,Finger>();
  const {audio}=cb;
  const session=new SilkPlay(view,gesture=>{
    if(gesture)cb.unlockAudio();
    return audio.instrumentOutput();
  });
  let photograph=false,done=false,request=0,until=0,pending=false,lastSound="",lastState="",intent:boolean|undefined;
  const say=(text:string,ms=2200)=>{
    tip.textContent=text;tip.hidden=false;
    until=performance.now()+ms;
  };
  function quiet(){
    photograph=false;
    fingers.clear();session.stop();buttons.forEach(b=>b.classList.remove("yw-rings"));
  }
  function status(){
    const a=audio.getState();
    const next=!a.settings.sfx||!a.settings.master?"音量为零":a.muted?"恢复声音":audio.ready?"静音":"开启声音";
    if(lastSound===next)return;
    lastSound=next;
    mark(button("sound"),next,next==="静音"?sound:mute);
  }
  function display(){
    const stage=session.state,count=session.displayed,playing=session.sounding;
    const k=view.index,s=scenes[k],piece=session.piece;
    const state=[stage,count,k,view.studying,session.harmonic,pending,session.added.length>0].join("/");
    if(lastState===state)return;
    lastState=state;
    dialog.dataset.phase=stage;
    const description={
      listen:count?"再弹"+names[3-count]+"声，小满在听。":"弹四声，我用笛子答你。",
      show:"先听这一句。",ready:"小满抬起了笛子。",answer:"听，笛子在学你的节奏。",
      join:session.added.length?"琴笛合奏 · 记下了你的伴奏":"琴笛合奏 · 可以跟着弹",
      close:"再听一听琴的余音。",finish:"曲终 · 收下这首《"+s.name+"》",
      solo:"慢慢弹，试试在弦上轻划。"
    };
    phrase.textContent=description[stage];
    label.textContent=s.name;
    dots.forEach((dot,i)=>{
      const pick=session.call[i],heard=i<count&&!!pick;
      dot.classList.toggle("yw-lit",heard);
      dot.textContent=heard?syllables[pick.index]:"";
    });
    const mode=session.solo?"和小满合奏":piece?"再起一句":"随心弹";
    mark(button("mode"),mode,(piece?again:note)+"<span>"+(session.solo?"合奏":mode)+"</span>");
    button("mode").title=mode+"（R）";
    const action=playing?"停一停":piece?"再听一遍":count?"重新弹":"听示范";
    button("play").hidden=session.solo;
    mark(button("play"),action,action);
    button("save").hidden=!piece;
    button("save").disabled=pending;
    button("save").title=pending?"正在生成…":"收下合奏（WAV）";
    const harmonic=button("touch");
    harmonic.setAttribute("aria-pressed",String(session.harmonic));
    harmonic.title=session.harmonic?"回到散音（H）":"试试泛音（H）";
    mark(button("zoom"),view.studying?"回到柳岸":"近看琴",view.studying?wide:close);
    button("zoom").title=(view.studying?"回到柳岸":"近看琴")+"（Z）";
    mark(button("sky"),"换曲，当前《"+s.name+"》",[sun,dusk,moon][k]+"<span>"+s.sky+"</span>");
    button("sky").title="换一个时辰，听另一段合奏";
  }
  function frame(){
    if(done)return;
    if(!tip.hidden&&performance.now()>until)tip.hidden=true;
    if(photograph&&view.composed){
      quiet();cb.photo("柳下和鸣 · "+scenes[view.index].name);
    }
    status();display();
    for(let i=0;i<7;i++)buttons[i].classList.toggle("yw-rings",session.key===i);
    request=requestAnimationFrame(frame);
  }
  function strike(index:number,u?:number,light=false){
    if(done)return;
    session.hit(index,u,light?.421:.558);
    if(lastSound==="音量为零")say("请先在庭院设置里调高音量。");
    else if(lastSound==="恢复声音")say("点右上角的喇叭，听这句琴声。");
    else if(session.harmonic)say(names[closestHui(u??.5)]+"徽 · "+syllables[index],785);
    else tip.hidden=true;
    display();
  }
  function locate(e:PointerEvent,pads:boolean){
    if(!pads)return view.locate(e.clientX,e.clientY,dialog.clientWidth,dialog.clientHeight,e.pointerType!=="mouse");
    const b=keys.getBoundingClientRect();
    if(e.clientY<b.top-7||e.clientY>b.bottom+7||e.clientX<b.left||e.clientX>=b.right)return;
    return {index:Math.floor(7*(e.clientX-b.left)/b.width),u:undefined};
  }
  for(const area of [keys,field]){
    area.onpointerdown=e=>{
      if(e.button!==0||fingers.size>=5)return;
      const pads=area===keys,target=locate(e,pads);
      if(!target)return;
      e.preventDefault();area.setPointerCapture(e.pointerId);
      fingers.set(e.pointerId,{keys:pads,last:target.index,x:e.clientX,y:e.clientY});
      strike(target.index,target.u);
    };
    area.onpointermove=e=>{
      const f=fingers.get(e.pointerId);if(!f)return;
      const target=locate(e,f.keys);
      if(!target||target.index===f.last)return;
      if(Math.hypot(e.clientX-f.x,e.clientY-f.y)<(e.pointerType==="mouse"?1.5:3.5))return;
      // A quick brush can cross several strings between consecutive
      // pointer events. Sound each of them once, in playing order.
      for(let j=f.last;j!==target.index;){
        j+=Math.sign(target.index-j);
        strike(j,target.u,true);
      }
      f.last=target.index;f.x=e.clientX;f.y=e.clientY;
    };
    area.onlostpointercapture=area.onpointercancel=area.onpointerup=e=>{fingers.delete(e.pointerId)};
  }
  buttons.forEach((b,i)=>b.onclick=e=>{if(!e.detail)strike(i)});
  // Keep the first render of each arrangement in this visit. A fresh
  // offline mix can round a few PCM values differently. A replay must
  // hand back the identical file until another note has been captured.
  const recordings=new Map<number,{phrase:string;data:Blob}>();
  async function download(){
    const piece=session.piece;
    if(!piece||pending)return;
    pending=true;display();say("正在收好这一曲…",15000);
    try{
      const added=session.added.slice();
      const phrase=JSON.stringify([piece.call,added]);
      const old=recordings.get(piece.scene);
      const data=old?.phrase===phrase?old.data:await collectDuet(piece,added);
      if(done)return;
      recordings.set(piece.scene,{phrase,data});
      const url=URL.createObjectURL(data),link=document.createElement("a");
      link.hidden=true;
      link.download="雍和拾音·柳下和鸣·"+scenes[piece.scene].name+".wav";
      link.href=url;dialog.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),20000);
      say("已生成立体声 WAV。");
    }catch{say("这次没存下，可再试一次。")}
    finally{pending=false}
  }
  const hidden=()=>{if(document.hidden)quiet()};
  function leave(){
    if(done)return;
    done=true;cancelAnimationFrame(request);
    fingers.clear();recordings.clear();session.leave();audio.soloInstrument(false);
    sizes.disconnect();
    window.removeEventListener("blur",quiet);
    document.removeEventListener("visibilitychange",hidden);
    if(dialog.open)dialog.close();
    dialog.remove();cb.leave();
    if(before?.isConnected)before.focus({preventScroll:true});
  }
  const speaker=button("sound");
  speaker.onpointerdown=e=>{if(!e.button)intent=lastSound==="静音"};
  speaker.onpointercancel=()=>{intent=undefined};
  speaker.onkeydown=e=>{if(!e.repeat&&(e.key===" "||e.key==="Enter"))intent=lastSound==="静音"};
  speaker.onclick=()=>{
    const muted=intent??lastSound==="静音";
    intent=undefined;
    const a=audio.getState();
    if(!a.settings.sfx||!a.settings.master){say("请先在庭院设置里调高音量。");return}
    if(muted!==a.muted)cb.toggleMute();
    cb.unlockAudio();status();
    if(!muted)tip.hidden=true;
  };
  button("leave").onclick=leave;
  // A press during the descent waits for the full instrument or the
  // complete portrait, never the passing half of a face at the edge.
  button("photo").onclick=()=>{photograph=true};
  button("mode").onclick=()=>{
    fingers.clear();tip.hidden=true;
    recordings.clear();session.reset(!session.piece&&!session.solo);display();
  };
  button("touch").onclick=()=>{
    session.harmonic=!session.harmonic;display();
    say(session.harmonic?"轻拨琴徽旁的弦，试试泛音。":"散音 · 拨响整根弦。");
  };
  button("zoom").onclick=()=>{fingers.clear();view.studying=!view.studying;display()};
  button("sky").onclick=()=>{fingers.clear();session.switchScene();display()};
  button("play").onclick=()=>{session.play();display()};
  button("save").onclick=download;
  dialog.onkeydown=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
    const key=e.key.toLowerCase(),shortcut:Record<string,string>={p:"photo",z:"zoom",h:"touch",r:"mode"};
    if(key==="escape")leave();
    else if(/^[1-7]$/.test(key)){if(!e.repeat)strike(Number(key)-1)}
    else if(Object.hasOwn(shortcut,key)){if(!e.repeat)button(shortcut[key]).click()}
    else if(key===" "&&!e.repeat&&!(e.target instanceof HTMLButtonElement)&&!session.solo)button("play").click();
    else return;
    e.preventDefault();e.stopPropagation();
  };
  dialog.oncancel=e=>{e.preventDefault();leave()};dialog.onclose=leave;
  audio.soloInstrument(true);
  window.addEventListener("blur",quiet);
  document.addEventListener("visibilitychange",hidden);
  document.body.append(dialog);dialog.showModal();
  dialog.focus({preventScroll:true});frame();measure();
  sizes.observe(dialog);sizes.observe(footer);sizes.observe(nav);
  session.prime(false);
}
