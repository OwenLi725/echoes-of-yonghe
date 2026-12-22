import "./northernRoom.css";
import "./lotRoom.css";
import type {SanctuaryStage} from "../scene/SanctuaryStage";
import {frameVisit,visitBar} from "./visitBar";
import {drawLotCard,keepLotCard,warmPaper,poemPaper} from "./lotCard";
import {LotCasting,type Rattle} from "../rituals/lotMotion";
import {subjects,poemWalk,recallLot,type SavedLot} from "../rituals/lotWalk";
import {drawFortuneTicket,HALL_VERSES,WUXING_META,type FortuneTicket} from "../rituals/fortuneHalls";
import {recommendKeepsakesForVerse} from "../rituals/keepsakeCatalog";
import type {HallKey,SanctuaryWorldState} from "../types/sanctuary";

interface Visit {
  stage:SanctuaryStage;
  world:SanctuaryWorldState;
  rattle:Rattle;
  record(ticket:FortuneTicket,at:number):Promise<boolean>;
  capture(title:string):void;
  keepsakes(preview:string):void;
  walk(id:string,title:string):void;
}

const shortDate=new Intl.DateTimeFormat("zh-CN",{
  timeZone:"Asia/Shanghai",month:"long",day:"numeric",hour:"2-digit",minute:"2-digit",hourCycle:"h23"
});
const fixedDate=new Intl.DateTimeFormat("zh-CN",{
  timeZone:"Asia/Shanghai",year:"numeric",month:"long",day:"numeric"
});
const sites:Record<HallKey,string>={love:"西庭",career:"东庭",luck:"正殿"};
const trails=["签诗","故事","卦象"] as const;
const colors=["metal","wood","water","fire","earth"] as const;
const stamp=(lot:SavedLot)=>subjects[lot.hall]+"签 · "+lot.verse.number;

export function visitLots(v:Visit,hall:HallKey){
  const {stage,world}=v,quiet=world.settings.reduceMotion;
  const dlg=document.createElement("dialog");
  const title=subjects[hall]+"签";
  dlg.className="nv in-scene lot-room";
  dlg.dataset.mode="fortune";
  dlg.setAttribute("aria-label",title);
  dlg.innerHTML=`
    <div class="nv-image"></div>
    <header class="nv-head">
      <h2><small>${sites[hall]}</small>${title}</h2>
      <nav class="nv-nav" aria-label="竹签">
        <button data-desk aria-pressed="true">签筒</button>
        <button data-list aria-pressed="false">签册</button>
      </nav>
      ${visitBar}
    </header>
    <section class="nv-dock">
      <div class="lc-turn">
        <div><p role="status"></p><div class="lc-track" aria-hidden="true"><i></i></div></div>
        <button class="nv-primary" data-testid="fortune-shake-btn" autofocus>摇一签</button>
      </div>
    </section>
    <section class="lc-layer" hidden></section>
  `;
  document.body.append(dlg);
  const find=(s:string)=>dlg.querySelector<HTMLElement>(s)!;
  const control=(s:string)=>dlg.querySelector<HTMLButtonElement>(s)!;
  const dock=find(".nv-dock"),room=find(".lc-layer"),screen=find(".nv-image"),status=find("[role=status]");
  const archive=control("[data-list]"),desk=control("[data-desk]"),shake=control("[data-testid]"),track=find(".lc-track i");
  const picture=control("[data-photo]");
  const resize=frameVisit(dlg,stage,()=>v.capture(sites[hall]+title));
  let motion=new LotCasting(),ticket:FortuneTicket|null=null,view:SavedLot|null=null;
  let scene:"archive"|"desk"|"reading"="desk",tab=0,enlarged=false;
  let finger=-1,x=0,y=0,pressed=false;
  let frame=0,prior=performance.now(),reveal=0,last=0;
  let action:(()=>void)|undefined;
  const failed=new Set<number>();
  void warmPaper();
  const count=()=>{
    const n=world.fortuneHistory.length;
    archive.textContent=n?"签册 "+n:"签册";
  };
  const setScene=(to:typeof scene)=>{
    scene=to;
    const open=scene==="desk";
    room.hidden=open;dock.hidden=screen.hidden=picture.hidden=!open;
    desk.setAttribute("aria-pressed",String(open));
    archive.setAttribute("aria-pressed",String(scene==="archive"));
    dlg.dataset.page=to;
    room.replaceChildren();
    room.scrollTop=0;
    enlarged=false;
    count();
  };
  const end=()=>{
    const which=finger;finger=-1;
    if(which>=0&&screen.hasPointerCapture(which))screen.releasePointerCapture(which);
    pressed=false;
  };
  const begin=()=>{
    end();ticket=null;view=null;reveal=last=0;
    motion=new LotCasting();
    stage.castLot(hall);
    archive.disabled=desk.disabled=shake.disabled=false;
    shake.textContent="摇一签";
    setScene("desk");
    status.textContent="左右摇动签筒，或点「摇一签」";
    track.style.transform="scaleX(0)";
    shake.focus({preventScroll:true});resize();
  };
  const afterClose=(next:()=>void)=>{action=next;dlg.close()};
  const failedWrite=()=>{
    const alert=room.querySelector<HTMLElement>("[data-caution]");
    if(alert&&view)alert.hidden=!failed.has(view.date.getTime());
  };
  const read=(lot:SavedLot)=>{
    view=lot;tab=0;
    const {verse,date}=lot,walk=poemWalk(verse);
    const name=stamp(lot),hx=verse.hexagram,wx=verse.wuxing;
    const work=recommendKeepsakesForVerse(verse).primary;
    const pages=[
      `<div class="lc-poem">${verse.poem.map(p=>"<div>"+p+"</div>").join("")}</div>
       <p class="lc-invite">${walk.line}</p>
       <button class="lc-follow" data-walk>去${walk.place}<span aria-hidden="true"> →</span></button>`,
      `<h4>${verse.allusion}</h4><p>${verse.allusionStory}</p>
       <h4>解意</h4><p>${verse.reading}</p>`,
      `<div class="lc-symbol"><div role="img" aria-label="${hx.name}">${[...hx.lines].reverse().map(yang=>yang?"<i></i>":'<i class="lc-yin"></i>').join("")}</div>
       <h4>第${hx.number}卦 · ${hx.name}</h4></div>
       <p>${hx.judgment}</p><p>${hx.imageText}</p>
       <h4>五行配色</h4><div class="lc-pigments">${colors.map(key=>`<span><i style="background:${WUXING_META[key].colorHex}"></i>${WUXING_META[key].label} ${wx.scores[key]}</span>`).join("")}</div>
       <button id="ys-fortune-keepsake-btn" class="lc-follow">看看${work[0].nameZh}<span aria-hidden="true"> →</span></button>`
    ];
    setScene("reading");
    dlg.dataset.subject=lot.hall;
    room.innerHTML=`
      <section class="lc-book" aria-labelledby="lc-title">
        <button class="lc-illustration" data-enlarge aria-label="放大签笺" aria-pressed="false"><canvas role="img" width="1024" height="2048"></canvas></button>
        <div class="lc-reading">
          <div class="lc-landscape" aria-hidden="true"><img alt=""/></div>
          <div class="lc-heading">
            <div><small>${name}</small><h3 id="lc-title" tabindex="-1">${verse.name}</h3></div>
            <b>${verse.grade}</b>
          </div>
          <nav class="lc-pages" aria-label="读签">${trails.map((t,i)=>`<button data-tab="${i}">${t}</button>`).join("")}</nav>
          <article tabindex="0"></article>
          <footer>
            <p role="alert" data-caution hidden>只在本页保留，请先保存签笺。</p>
            <p class="lc-byline">${fixedDate.format(date)}　·　园中原创签诗</p>
            <div>
              <button id="ys-fortune-redraw-btn">回签筒</button>
              <button class="nv-primary" data-print disabled>保存签笺</button>
            </div>
          </footer>
        </div>
      </section>`;
    failedWrite();
    room.querySelector("img")!.src=poemPaper;
    const page=room.querySelector("canvas")!,art=control("[data-enlarge]"),print=control("[data-print]");
    const article=find(".lc-reading article");
    const flip=(i:number)=>{
      tab=i;
      for(const button of dlg.querySelectorAll<HTMLButtonElement>("[data-tab]")){
        button.setAttribute("aria-pressed",String(Number(button.dataset.tab)===i));
        button.onclick=()=>flip(Number(button.dataset.tab));
      }
      dlg.dataset.tab=String(tab);
      article.innerHTML=pages[tab];article.scrollTop=0;
      article.setAttribute("aria-label",trails[tab]);
      if(tab===0)control("[data-walk]").onclick=()=>afterClose(()=>v.walk(walk.station,walk.place));
      if(tab===2)control("#ys-fortune-keepsake-btn").onclick=()=>afterClose(()=>v.keepsakes(work[0].id));
    };
    flip(0);
    control("#ys-fortune-redraw-btn").onclick=begin;
    art.onclick=()=>{
      enlarged=!enlarged;
      art.setAttribute("aria-pressed",String(enlarged));
      art.setAttribute("aria-label",enlarged?"收起签笺":"放大签笺");
      find(".lc-book").classList.toggle("lc-zoom",enlarged);
      find(".lc-reading").inert=enlarged;
      room.scrollTop=art.scrollTop=0;
    };
    void drawLotCard(page,lot).then(filename=>{
      if(!page.isConnected)return;
      print.disabled=false;
      print.onclick=()=>keepLotCard(page,filename);
    });
    find("#lc-title").focus({preventScroll:true});
  };
  const list=()=>{
    if(ticket||scene==="archive")return;
    end();
    const results=world.fortuneHistory.map(recallLot).filter((r):r is SavedLot=>!!r);
    setScene("archive");
    const unique=new Set(results.map(r=>r.verse.id)).size;
    room.innerHTML=`
      <section class="lc-index">
        <header><h3>签册</h3><span>已读 ${unique} / 36</span></header>
        ${results.length?
          '<p>翻看最近六十次抽到的签</p><div class="lc-entries">'+results.map((r,i)=>`
          <button data-read="${i}">
            <span class="lc-tag lc-${r.hall}">${subjects[r.hall]}</span>
            <span>${r.verse.name}<small>${r.verse.number} · ${r.verse.grade}</small></span>
            <time>${shortDate.format(r.date)}</time>
          </button>`).join("")+'</div>':
          '<p class="lc-empty">签册里还没有诗。轻摇签筒，收下第一首。</p>'}
        <footer><button data-return>${view?"回到签诗":"回到签筒"}</button></footer>
      </section>`;
    for(const b of room.querySelectorAll<HTMLButtonElement>("[data-read]"))
      b.onclick=()=>read(results[Number(b.dataset.read)]);
    const back=control("[data-return]");
    back.onclick=()=>view?read(view):begin();
    (room.querySelector<HTMLButtonElement>("[data-read]")??back).focus({preventScroll:true});
  };
  const save=(drawn:FortuneTicket)=>{
    const now=Date.now();
    const lot={hall,verse:drawn.verse,date:new Date(now)};
    view=lot;
    void v.record(drawn,now).then(ok=>{
      if(!ok){failed.add(now);failedWrite()}
      if(dlg.open)count();
    });
    read(lot);
  };
  const animate=(now:number)=>{
    frame=0;
    if(!dlg.open||scene!=="desk")return;
    const dt=Math.min(.079,Math.max(0,(now-prior)*.001));prior=now;
    motion.step(dt,v.rattle,quiet);
    if(!quiet||motion.ready)stage.castLot(hall,motion);
    const energy=motion.idle?motion.state.energy:1;
    const level=Math.round(energy*100);
    if(last!==level){track.style.transform="scaleX("+energy+")";last=level}
    if(motion.ready&&ticket){
      if(!reveal)reveal=now;
      if(now-reveal>286||quiet){
        const finished=ticket;ticket=null;
        archive.disabled=desk.disabled=false;
        save(finished);return;
      }
    }
    if(ticket||energy>0||finger>=0||Math.abs(motion.sway)>.0002||motion.rustle>.0003)
      frame=requestAnimationFrame(animate);
    else stage.castLot(hall);
  };
  const wake=()=>{
    if(frame)return;
    prior=performance.now();frame=requestAnimationFrame(animate);
  };
  const toss=()=>{
    if(ticket||scene!=="desk"||!motion.idle)return;
    end();
    const drawn=drawFortuneTicket({ticket:null},hall).ticket;
    const index=HALL_VERSES[hall].indexOf(drawn.verse);
    if(!motion.draw(index,quiet))return;
    ticket=drawn;
    shake.disabled=desk.disabled=archive.disabled=true;
    status.textContent="竹签轻响，稍候片刻";
    shake.textContent="出签中";
    wake();
  };
  shake.onclick=toss;desk.onclick=begin;archive.onclick=list;
  screen.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||ticket||scene!=="desk"||finger!==-1)return;
    x=e.clientX;y=e.clientY;finger=e.pointerId;pressed=true;
    screen.setPointerCapture(finger);
  };
  const move=(e:PointerEvent)=>{
    if(e.pointerId!==finger||!pressed)return;
    const dx=e.clientX-x,dy=e.clientY-y;
    x=e.clientX;y=e.clientY;
    const k=Math.min(1.5,Math.max(.756,537/Math.min(innerHeight,innerWidth)));
    if(motion.drag(k*dx,k*dy,v.rattle))toss();
    else wake();
  };
  screen.onpointermove=move;
  screen.onpointerup=e=>{if(e.pointerId===finger){move(e);end()}};
  screen.onpointercancel=screen.onlostpointercapture=e=>{if(e.pointerId===finger)end()};
  dlg.onkeydown=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
    if(e.key==="Escape"&&(enlarged||scene==="archive")){
      e.preventDefault();control(enlarged?"[data-enlarge]":"[data-return]").click();
    }else if((e.key==="ArrowRight"||e.key==="ArrowLeft")&&!enlarged&&scene==="reading"){
      e.preventDefault();
      const to=control('[data-tab="'+(tab+(e.key==="ArrowRight"?1:2))%3+'"]');
      to.click();to.focus({preventScroll:true});
    }else if(e.key.toLowerCase()==="r"&&scene==="desk"&&!e.repeat){
      e.preventDefault();toss();
    }else if(e.repeat&&(e.key==="Enter"||e.key===" "))e.preventDefault();
  };
  dlg.onclose=()=>{
    end();cancelAnimationFrame(frame);
    stage.castLot(hall);stage.viewDetail(null);
    dlg.remove();action?.();
  };
  dlg.showModal();
  stage.viewDetail(hall);begin();
}
