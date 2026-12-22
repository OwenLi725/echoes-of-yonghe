import "./encounter.css";
import {portraitTouch} from "./portraitTouch";
import {strollFor,type Stroll} from "../data/promenades";
import {conversation,type Beat,type Foley} from "../data/courtVoices";
import {firstLine,type Rehearse} from "../rituals/bamboo";
import {tones} from "../rituals/northernArts";
import {rubbing,type PressView} from "./inkStone";
import {teaTable,type TeaTable} from "./teaTable";
import {writeLetter,readLetter} from "./waterLetter";
import type {
  SanctuaryWishRecord,
  SanctuaryWorldState,
  WorldCatPlacement,
  WorldNpcPlacement,
  WorldStationDef,
} from "../types/sanctuary";

export interface RitualDialogCallbacks extends PressView,TeaTable {
  onBlackStone:()=>void;
  onDetail?:(subject:import("../scene/ritualView").SceneDetail|null)=>void;
  onReunion:(id:string)=>void;
  onStroll?:(id:Stroll)=>void;
  underEaves?:()=>boolean;
  onListen?:(id:Stroll)=>void;
  onPortrait?:(canvas:HTMLCanvasElement|null,person?:WorldNpcPlacement|WorldCatPlacement)=>void;
  onAnswer:(line:string,beat?:Beat,sound?:Foley)=>void;
  onStroke?:(cat:WorldCatPlacement)=>void;
  onOffer?:(cat:WorldCatPlacement)=>void;
  onNotice?:(x:number,y:number,near:boolean)=>void;
  onTrail?:(cat:WorldCatPlacement)=>void;
  walkingWith?:(cat:WorldCatPlacement)=>boolean;
  onCompany?:(cat:WorldCatPlacement)=>void;
  onPart?:(person:WorldNpcPlacement)=>void;
  onDuet?:()=>void;
  onPhrase:(variation:number,cue:Rehearse)=>void;
  onLetterPreview?:(view:import("../scene/atelier/paperLights").PaperPreview|null)=>void;
  onReadBook:()=>void;
  onSubmitWish: (text: string, style: SanctuaryWishRecord["style"]) => Promise<void>;
  onNpcAction: (npc: WorldNpcPlacement,phrase?:number) => void;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function installLightDismissFallback(dialog: HTMLDialogElement): void {
  if ("closedBy" in HTMLDialogElement.prototype) return;
  const isOutside = (e: PointerEvent): boolean => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  let pressedOutside = false;
  dialog.addEventListener("pointerdown", (e) => {
    pressedOutside = isOutside(e);
  });
  dialog.addEventListener("pointerup", (e) => {
    if (pressedOutside && isOutside(e)) {
      dialog.close();
    }
    pressedOutside = false;
  });
}

export class RitualDialogs {
  private readonly root: HTMLElement;
  private readonly cb: RitualDialogCallbacks;
  private readonly dialog: HTMLDialogElement;
  private readonly titleEl: HTMLElement;
  private readonly bodyEl: HTMLElement;

  private dialogAbort: AbortController | null = null;

  constructor(root: HTMLElement, cb: RitualDialogCallbacks) {
    this.root = root;
    this.cb = cb;

    this.dialog = document.createElement("dialog");
    this.dialog.className = "ys-dialog";
    this.dialog.setAttribute("closedby", "any");
    this.dialog.setAttribute("aria-labelledby", "ys-ritual-dialog-title");
    this.dialog.innerHTML = `
      <header class="ys-dialog-head">
        <h1 class="ys-dialog-title" id="ys-ritual-dialog-title">雅集仪轨</h1>
        <form method="dialog">
          <button type="submit" class="ys-dialog-close" aria-label="关闭">✕</button>
        </form>
      </header>
      <div class="ys-dialog-body" id="ys-ritual-dialog-body"></div>
    `;
    this.root.appendChild(this.dialog);

    this.titleEl = this.dialog.querySelector("#ys-ritual-dialog-title")!;
    this.bodyEl = this.dialog.querySelector("#ys-ritual-dialog-body")!;

    installLightDismissFallback(this.dialog);
    this.dialog.addEventListener("close", () => {
      if(this.dialog.open)return;
      this.dialog.returnValue = "";
      this.cleanupTimers();
    });
  }

  private cleanupTimers(): void {
    if (this.dialogAbort) {
      this.dialogAbort.abort();
      this.dialogAbort = null;
    }
  }

  private openWith(mode: string, title: string): void {
    this.cleanupTimers();
    this.dialogAbort = new AbortController();
    this.dialog.dataset.mode=mode;
    this.dialog.classList.toggle("in-scene",mode==="tea");
    if(mode==="tea"){
      this.cb.onDetail?.("tea");
      this.dialogAbort.signal.addEventListener("abort",()=>this.cb.onDetail?.(null),{once:true});
    }
    this.titleEl.textContent = title;
    this.bodyEl.innerHTML = "";
    if (!this.dialog.open) {
      this.dialog.showModal();
    }
  }

  close(): void {
    this.cleanupTimers();
    if (this.dialog.open) {
      this.dialog.close();
    }
  }

  // --------------------------------------------------------------------------
  // 7. 乌金拓 Stele Rubbing (Canvas2D + stele-dab-btn)
  // --------------------------------------------------------------------------
  openSteleRubbingDialog(state:SanctuaryWorldState):void{
    this.openWith("stele","御碑亭 · 四时拓印");
    rubbing(this.bodyEl,state,this.cb,this.dialogAbort!.signal);
  }

  // --------------------------------------------------------------------------
  // 8. 松风茶亭 · 品茗调息 (Tea Brewing & 3-Breath Cycle)
  // --------------------------------------------------------------------------
  openTeaRitualDialog(state: SanctuaryWorldState): void {
    this.openWith("tea", "松风茶亭");
    teaTable(this.bodyEl,this.dialogAbort!.signal,this.cb,()=>this.close(),state.teaBrewCount,state.settings.reduceMotion);
  }

  // --------------------------------------------------------------------------
  // 9. River Lotus Lantern / Sky Lantern Wish Composer (Zero Monetization)
  // --------------------------------------------------------------------------
  openWishComposer(landing=false): void {
    this.openWith("wish", "放一盏莲灯");
    writeLetter(this.bodyEl,this.dialogAbort!.signal,()=>this.close(),this.cb.onSubmitWish,this.cb.onLetterPreview);
    if(landing&&this.cb.onDuet){
      const duet=document.createElement("button"),signal=this.dialogAbort!.signal;
      duet.type="button";duet.className="yw-invite";duet.textContent="柳下和鸣";
      duet.title="与小满合奏（Q）";
      this.titleEl.after(duet);
      // An invitation must never discard a half-written private letter.
      const field=this.bodyEl.querySelector<HTMLTextAreaElement>("#ys-wish-input");
      const check=()=>{duet.hidden=!field||field.value.length>0};
      field?.addEventListener("input",check,{signal});
      check();
      duet.onclick=()=>{
        check();if(duet.hidden)return;
        this.close();this.cb.onDuet?.();
      };
      signal.addEventListener("abort",()=>duet.remove(),{once:true});
    }
  }

  openLetter(record:SanctuaryWishRecord){
    this.openWith("letter","灯下心愿");
    readLetter(this.bodyEl,this.dialogAbort!.signal,record,()=>this.close(),this.cb.onReadBook,this.cb.onLetterPreview);
  }

  // --------------------------------------------------------------------------
  // One portrait studio serves live figures, including wardrobe changes.
  private encounter(person:WorldNpcPlacement|WorldCatPlacement,evening=false,completed=false){
    const cat="coatKind" in person;
    const description=cat?person.coat:person.title;
    const carrying=!cat&&["neighbour","beadMaker","joiner","guide","flute","keeper","lotusArtist","printer",
      "florist","sweeping_monk","gardener"].includes(person.role??person.rigKind);
    this.openWith(cat?"cat":"npc",person.name);
    const lines=cat?person.lines:person.loreLines;
    const hint=cat?person.secretHint:person.rumorLine;
    this.bodyEl.innerHTML=`
      <div class="yc-figure"${carrying?" data-carry":""}><canvas width="804" height="804" aria-label="${escapeHtml(person.name)}"></canvas></div>
      <div class="yc-story">
        <p class="yc-role">${escapeHtml(description)}</p>
        ${cat?"":`<p class="yc-first">${escapeHtml(person.greeting)}</p>`}
        ${lines.map((line,i)=>`<p class="${cat&&!i?"yc-first":""}">${escapeHtml(line)}</p>`).join("")}
        ${hint?`<p class="yc-aside">${escapeHtml(hint)}</p>`:""}
      </div>
      <div class="yc-responses"></div>`;
    if(!cat){
      const extra=conversation(person.id,evening,completed);
      if(extra){
        const story=this.bodyEl.querySelector<HTMLElement>(".yc-story")!;
        const identity=story.querySelector<HTMLElement>(".yc-role")!;
        const ask=document.createElement("button");
        ask.type="button";
        ask.className="yc-ask";
        identity.appendChild(ask);
        const turns=document.createElement("div");
        turns.className="yc-turns";
        turns.setAttribute("aria-live","polite");
        turns.setAttribute("aria-atomic","true");
        const first=document.createElement("div");
        for(const node of [...story.children])if(node!==identity)first.append(node);
        turns.append(first);
        for(const [question,answer] of extra){
          const part=document.createElement("div");
          const said=document.createElement("p"),reply=document.createElement("p");
          said.textContent="你问　"+question;
          said.className="yc-echo";
          reply.className="yc-first";
          reply.textContent=answer;
          part.append(said,reply);turns.append(part);
        }
        story.append(turns);
        let page=0;
        const reveal=()=>{
          ask.textContent=extra[page]?.[0]??"回到开头";
          for(const [i,part] of [...turns.children].entries()){
            const hidden=i!==page;
            (part as HTMLElement).inert=hidden;
            part.setAttribute("aria-hidden",String(hidden));
          }
          story.scrollTop=0;
          turns.scrollTop=0;
        };
        ask.onclick=()=>{
          page=(page+1)%3;
          reveal();
          if(page){
            const [,line,beat,sound]=extra[page-1];
            this.cb.onAnswer(line,beat,sound);
          }else this.cb.onAnswer(person.greeting);
        };
        reveal();
      }
    }
    const canvas=this.bodyEl.querySelector("canvas")!;
    const figure=canvas.parentElement!;
    this.dialog.prepend(figure);
    this.dialogAbort!.signal.addEventListener("abort",()=>figure.remove(),{once:true});
    const join=document.createElement("button");
    join.type="button";
    join.className="yc-sitting";
    join.setAttribute("aria-label","一起留影");
    join.innerHTML=`<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.62" aria-hidden="true">
      <path d="M5 7h2l2-3h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z"/>
      <circle cx="12" cy="13" r="4.2"/></svg>留影`;
    join.onclick=()=>{this.close();this.cb.onReunion(person.id)};
    this.titleEl.after(join);
    this.dialogAbort!.signal.addEventListener("abort",()=>join.remove(),{once:true});
    this.cb.onPortrait?.(canvas,person);
    portraitTouch(this.dialog,canvas,cat,this.dialogAbort!.signal,
      ()=>{if(cat)this.cb.onStroke?.(person)},
      (x,y,near)=>this.cb.onNotice?.(x,y,near),()=>this.close());
    this.dialogAbort!.signal.addEventListener("abort",()=>this.cb.onPortrait?.(null),{once:true});
    const options=this.bodyEl.querySelector(".yc-responses")!;
    const choice=(name:string,go:()=>void,primary=false)=>{
      const button=document.createElement("button");
      button.textContent=name;
      button.type="button";
      if(primary)button.className="ys-btn-primary";
      button.addEventListener("click",go);
      options.append(button);
      return button;
    };
    if(cat){
      choice("再摸摸",()=>this.cb.onStroke?.(person));
      if(this.cb.onOffer)choice("蹲下陪它",()=>{this.close();this.cb.onOffer?.(person)}).dataset.crouch=person.id;
      if(this.cb.onCompany){
        const withMe=this.cb.walkingWith?.(person);
        choice(withMe?"去歇会儿":"陪我慢走",()=>{this.close();this.cb.onCompany?.(person)}).dataset.company=person.id;
      }
      choice("跟它走",()=>{this.close();this.cb.onTrail?.(person)},true);
    }else{
      choice(evening?"辞别":"合十辞别",()=>{this.close();this.cb.onPart?.(person)},!person.actionLabel);
      const pair=strollFor(person.id);
      if(pair&&this.cb.onStroll){
        options.classList.add("yc-company");
        if(this.cb.onListen&&this.cb.underEaves?.()){
          choice("檐下听雨",()=>{this.close();this.cb.onListen?.(pair.key)}).dataset.showers=pair.key;
        }
        choice(pair.invite,()=>{this.close();this.cb.onStroll?.(pair.key)}).dataset.stroll=pair.key;
      }
      if(evening&&person.role==="printer"){
        choice("拓花笺",()=>{this.close();this.cb.onNpcAction(person)});
        choice("试拨黑曜",()=>{this.close();this.cb.onBlackStone()},true);
        options.classList.add("yc-stone");
      }else if(person.role==="flute"){
        const verse=Math.floor(Math.random()*3);
        const phrase=firstLine(verse);
        const story=this.bodyEl.querySelector(".yc-story")!;
        const hear=()=>{
          play.disabled=true;
          play.textContent="听笛中";
          answer.hidden=true;
          story.innerHTML=`<p class="yc-role">小满的笛声</p><p class="yc-first" role="status">听一听，记住这三个音。</p>
            <div class="yc-notes" aria-live="polite"><span>·</span><span>·</span><span>·</span></div>`;
          const notes=story.querySelectorAll("span");
          this.cb.onPhrase(verse,(i,done)=>{
            notes.forEach((n,k)=>n.classList.toggle("sounding",i===k));
            if(done){
              story.querySelector(".yc-first")!.textContent="轮到你啦，到廊下敲铃答我吧。";
              play.disabled=false;
              play.textContent="再听";
              answer.hidden=false;
            }else notes[i].textContent=tones[phrase[i]];
          });
        };
        const play=choice(person.actionLabel!,hear,true);
        if(this.cb.onDuet)choice("一起合奏",()=>{this.close();this.cb.onDuet?.()}).dataset.duet="true";
        const answer=choice("去敲铃",()=>{this.close();this.cb.onNpcAction(person,verse)},true);
        answer.hidden=true;
        options.classList.add("yc-lesson");
      }else if(person.actionLabel)choice(person.actionLabel,()=>{this.close();this.cb.onNpcAction(person)},true);
    }
    this.bodyEl.scrollTop=0;
  }

  openNpcDialog(npc:WorldNpcPlacement,night=false,completed=false) {
    if(npc.id==="hermit_qimen"&&night){
      this.encounter({...npc,
        greeting:"来，借着灯光看。瞧见黑石里那一点金了吗？",
        loreLines:["我收了拓包，常留在这儿拨几颗珠子。院里静下来，连珠子碰在一起都听得清。"],
        rumorLine:"这串黑曜金砂留给你了。"
      },true);
    }else this.encounter(npc,false,completed);
  }

  openCatDialog(cat:WorldCatPlacement) {
    this.encounter(cat);
  }

  openPlaqueDialog(station: WorldStationDef): void {
    this.openWith("plaque", station.plaqueTitle ?? station.label);
    const card = document.createElement("div");
    card.className = "ys-card";
    card.innerHTML = `
      <p style="margin:0; font-size:14.5px; line-height:1.75;">${escapeHtml(
        station.plaqueText ?? "琉璃黄瓦映碧空，循中轴北行，自见雍和气象。",
      )}</p>
    `;
    this.bodyEl.appendChild(card);
  }
}
