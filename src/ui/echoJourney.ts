import "./echoJourney.css";
import panels from "../assets/palace/soundFolio.webp?inline";
import {voices,type Sight} from "../rituals/fourSounds";
import type {SanctuaryStage} from "../scene/SanctuaryStage";
import {echoPhrase,songName,arrangeEcho,courtyard,renderWave,sound,powers,WATER,BELL} from "../audio/echoScore";
import {printSong} from "./songLeaf";
import {exit} from "./visitBar";
export {echoPhrase,arrangeEcho} from "../audio/echoScore";

import type {Season} from "../types/sanctuary";

interface JourneyOptions {
  season():Season;
  stage: Pick<SanctuaryStage,"presentSound"|"frameDetail"|"soundTargets"|"strikeSound"|"pullBell">;
  scoreBus(): GainNode|null;
  listen(active:boolean):void;
  walk(x: number, z: number, stop: number): boolean;
  cancel?(): void;
  load(): readonly number[];
  save(score: number[]): void;
  audio(): { muted: boolean; master: number; sfx: number; music: number };
}

import {EAST_BELL} from "../world/towerPlan";

/** Landmarks, in walking order. All targets stand on the walkable side of their prop. */
export const ECHO_STOPS = [
  { x: 0, z: 40, name: "银杏牌楼", sound: "风", title: "金叶引风", hint: "轻拂三枚风铃，顺序由你决定。", line: "风从檐角来，吹落一地金黄。" },
  { x: 0, z: 17, name: "金水桥", sound: "水", title: "莲池听雨", hint: "按水滴亮起的顺序，点三朵莲花。", line: "桥下的雨，落在同一片涟漪里。" },
  { ...EAST_BELL.doorstep, name: "钟楼", sound: "钟", title: "云外钟声", hint: "按住再松手，撞钟三次。按得越久，钟声越响。", line: "余音越过红墙，还在远处回响。" },
  { x: 0, z: -31.6, name: "雍和正殿", sound: "木", title: "一念一声", hint: "敲三下木鱼，快慢会改变曲子的节奏。", line: "停手之后，听一听自己的呼吸。" },
] as const;

// Each instrument stores one three-note phrase as a base-3 number, never raw user input.
export function readEchoScore(raw: unknown): number[] {
  const score: number[] = [];
  if (Array.isArray(raw)) {
    for (const n of raw.slice(0, ECHO_STOPS.length)) {
      if (!Number.isInteger(n) || n < 0 || n >= 27) break;
      score.push(n);
    }
  }
  return score;
}
const encode = (p: number[]): number => p[0] * 9 + p[1] * 3 + p[2];
const numbers = ["一", "二", "三", "四"];

export function seasonStop(stop:number,season:Season){
  const site=ECHO_STOPS[stop];
  if(stop===WATER&&season==="winter"){
    return {...site,title:"琉璃听雪",hint:"照着水滴落下的顺序，点三盏莲灯。",line:"一滴水碰上琉璃，整座桥都听见了。"};
  }
  if(stop===0){
    if(season==="spring")return {...site,title:"花下闻铃",line:"一瓣玉兰飘过去，檐下的铃也轻轻响了。"};
    if(season==="summer")return {...site,title:"树荫听风",line:"风钻进树荫，拂响三枚小铃。"};
    if(season==="winter")return {...site,title:"檐铃落雪",line:"檐角的铃响了，枝上一小捧雪落下来。"};
  }
  return site;
}
const clock=(t:number)=>"0:"+Math.floor(t).toString().padStart(2,"0");
export class EchoJourney {
  private readonly dialog = document.createElement("dialog");
  private readonly track = document.createElement("aside");
  private score: number[];
  private stop = 0;
  private get lamps(){return this.opts.season()==="winter"}
  private get measure(){return this.lamps?"盏":"朵"}
  private hits: number[] = [];
  private drops: number[] = [];
  private state: "route" | "play" | "finish" | "concert" = "route";
  private following = false;
  private walking = false;
  private distance = Infinity;
  private x = 0;
  private z = 47.5;
  private pond = false;
  private room?: GainNode;
  private observe?: ResizeObserver;
  private sight?: {field:HTMLElement;pads:HTMLButtonElement[];box:DOMRect;last:number;count:number};
  private shown=-1;
  private bus?: GainNode;
  private rendering = false;
  private playing = false;
  private firstHit = 0;
  private heldAt = -1;
  private frame = 0;
  private jobs: number[] = [];
  private readonly hide = () => {
    if (document.hidden) {
      this.release(true);
      this.stopAudio();
    }
  };

  constructor(private opts: JourneyOptions) {
    this.score = readEchoScore(opts.load());
    this.dialog.className = "ej-dialog in-scene";
    this.dialog.style.setProperty("--echo-panels",'url("'+panels+'")');
    this.dialog.setAttribute("aria-labelledby", "ej-title");
    this.track.className = "ej-track";
    this.track.hidden = true;
    this.track.setAttribute("aria-label", "拾音引路");
    this.track.innerHTML = `<button type="button" class="ej-track-go"><span class="ej-badge"></span><span><b></b><small></small></span></button>
      <button type="button" class="ej-close" aria-label="收起引路">×</button>`;
    this.track.querySelector(".ej-track-go")!.addEventListener("click", () => this.travel());
    this.track.querySelector(".ej-close")!.addEventListener("click", () => {
      this.endRoute();
      this.track.hidden = true;
    });
    this.dialog.addEventListener("keydown", e => this.key(e));
    this.dialog.addEventListener("cancel", e => { e.preventDefault(); this.close(); });
    this.dialog.addEventListener("click", e => {
      const b = (e.target as Element).closest<HTMLButtonElement>("button");
      if (!b) return;
      if (b.dataset.stop != null) {
        this.stop = Number(b.dataset.stop);
        this.travel();
      } else if (b.dataset.note != null) {
        this.hit(Number(b.dataset.note));
      } else switch (b.dataset.do) {
        case "close": this.close(); break;
        case "route": this.overview(); break;
        case "travel": this.travel(); break;
        case "again": this.game(); break;
        case "show": this.demonstrate(); break;
        case "next":
          if (this.score.length === ECHO_STOPS.length) this.concert(true);
          else { this.stop = this.score.length; this.travel(); }
          break;
        case "concert": this.concert(true); break;
        case "listen": this.playing ? this.stopAudio() : this.listen(); break;
        case "wave": void this.download(); break;
        case "leaf": void this.leaf(b); break;
      }
    });
    document.body.append(this.track, this.dialog);
    document.addEventListener("visibilitychange", this.hide);
  }

  get isOpen(): boolean { return this.dialog.open; }

  open() {
    if (this.dialog.open) return;
    this.score = readEchoScore(this.opts.load());
    if (this.following && !this.pond && this.distance <= 3.2) this.game();
    else if (this.score.length === 4) this.concert(false);
    else this.overview();
  }

  update(x: number, z: number, inPond = false) {
    this.x = x;
    this.z = z;
    this.pond = inPond;
    if(this.sight&&this.isOpen)this.align();
    if (!this.following) return;
    const dest = ECHO_STOPS[this.stop];
    const d = Math.hypot(dest.x - x, dest.z - z);
    if (inPond) this.walking = false;
    if (this.walking && d <= 1.35 && !this.isOpen && !document.querySelector("dialog[open]")) {
      this.game();
      return;
    }
    const hidden = inPond || this.isOpen;
    if (this.track.hidden !== hidden) this.track.hidden = hidden;
    if (!hidden && (Math.ceil(this.distance) !== Math.ceil(d) || (this.distance <= 3.2) !== (d <= 3.2))) {
      this.track.querySelector(".ej-badge")!.textContent = dest.sound;
      this.track.querySelector("b")!.textContent = "拾音 · " + dest.name;
      this.track.querySelector("small")!.textContent = d <= 3.2 ? "已到达 · 轻点拾音" :
        `${this.walking ? "继续引路" : "重新引路"} · 约 ${Math.ceil(d)} 米`;
      this.track.classList.toggle("ej-near", d <= 3.2);
    }
    this.distance = d;
  }

  private endRoute() {
    if (this.walking) this.opts.cancel?.();
    this.following = this.walking = false;
  }

  private travel() {
    if (this.pond) return;
    const { x, z } = ECHO_STOPS[this.stop];
    if (Math.hypot(this.x - x, this.z - z) <= 3.2) {
      this.game();
      return;
    }
    this.close();
    this.walking = this.opts.walk(x, z, this.stop);
    this.following = true;
    this.distance = Infinity;
    this.update(this.x, this.z);
  }

  private close() {
    this.reset();
    this.clearStage();
    this.dialog.close();
    this.distance = Infinity;
    this.update(this.x, this.z, this.pond);
  }

  private clearStage(){
    this.observe?.disconnect();
    this.sight=undefined;
    if(this.shown>=0)this.opts.stage.presentSound(null);
    this.shown=-1;
    this.opts.listen(false);
  }

  private reset() {
    this.demonstrating = false;
    this.release(true);
    this.stopAudio();
    this.jobs.forEach(id => window.clearTimeout(id));
    this.jobs.length = 0;
  }

  private later(ms: number, f: () => void) {
    this.jobs.push(window.setTimeout(f, ms));
  }

  private button(action: string, text: string, primary = false): string {
    return `<button data-do="${action}" class="${primary ? "ej-primary" : "ej-secondary"}">${text}</button>`;
  }

  private layout(kicker:string,title:string,content:string){
    this.track.hidden=true;
    this.endRoute();
    this.observe?.disconnect();
    this.sight=undefined;
    const live=this.state==="play"||this.state==="finish";
    const which=live?this.stop:-1;
    if(this.shown!==which)this.opts.stage.presentSound(live?voices[this.stop]:null);
    this.shown=which;
    this.opts.listen(live||this.state==="concert");
    this.dialog.dataset.scene=this.state;
    this.dialog.dataset.voice=live?voices[this.stop]:"";
    this.dialog.classList.toggle("ej-live",live);
    this.dialog.innerHTML=`<div class="ej-paper">
      <header class="ej-head">
        <div class="ej-inscription">
          <div class="ej-kicker">${kicker}</div>
          <h2 id="ej-title" tabindex="-1">${title}</h2>
        </div>
        <button type="button" class="ej-close" aria-label="关闭拾音" data-do="close">${exit}</button>
      </header>
      ${content}
      <div class="ej-notice" role="status"></div>
      </div>`;
    if(!this.isOpen)this.dialog.showModal();
    this.dialog.scrollTop=0;
    this.dialog.querySelector<HTMLElement>("h2")!.focus({preventScroll:true});
    if(live){
      const field=this.dialog.querySelector<HTMLElement>(".ej-play")!;
      const pads=Array.from(field.querySelectorAll<HTMLButtonElement>(".ej-pad"));
      const resize=()=>{
        if(!field.isConnected||!this.isOpen)return;
        const box=field.getBoundingClientRect();
        const labels=this.stop<2&&pads.length===3;
        const reserve=(labels||this.stop>=2)&&this.state==="play"?Math.min(box.height*.158,50):6;
        this.opts.stage.frameDetail(box.y+4,innerHeight-box.bottom+reserve,innerHeight,this.state==="finish");
        if(labels)this.sight={field,pads,box,last:0,count:0};
        this.align();
      };
      this.observe=new ResizeObserver(resize);
      this.observe.observe(field);this.observe.observe(this.dialog);
      resize();
    }
    const a=this.opts.audio();
    if(a.muted||a.master<=0||(this.state==="concert"?a.music:a.sfx)<=0){
      this.notice(live?"已静音，可看画面游玩":"现在是静音，可在庭院打开声音");
    }
  }

  private align(){
    const view=this.sight;
    if(!view||!view.field.isConnected||this.shown!==this.stop)return;
    const wind=this.stop===0;
    const marks:Sight[]=this.opts.stage.soundTargets(wind?"wind":"drops");
    if(!marks.every(t=>t.visible))return;
    const gap=(marks[2].x-marks[0].x)*.5;
    if(gap<=30)return;
    // Make the whole space above a label playable. Keep its lane stable while
    // a bell swings, so moving jewellery cannot steal the neighbouring note.
    const {width,height,top}=view.box;
    const centre=width*.5;
    const y=marks.reduce((t,q)=>t+q.y,0)/3-top;
    if(y<0||y>height)return;
    if(view.count++>4&&Math.abs(view.last-gap)<gap*.082)return;
    view.last=gap;
    const reach=Math.min(gap,width/3);
    const label=Math.min(height-43,y+gap*(wind?1.057:.709));
    view.field.style.setProperty("--stride",reach.toFixed(1)+"px");
    view.field.style.setProperty("--label",Math.max(2,label).toFixed(1)+"px");
    for(const [i,pad] of view.pads.entries()){
      pad.style.left=(centre+(i-1)*reach).toFixed(1)+"px";
      pad.style.setProperty("--peak",Math.round(marks[i].y-top)+"px");
    }
  }

  private notice(s: string) {
    const el = this.dialog.querySelector(".ej-notice");
    if (el) el.textContent = s;
  }

  private panels(concert=false){
    return ECHO_STOPS.map((s,i)=>{
      const done=i<this.score.length;
      const content=`<span aria-hidden="true" class="ej-illustration"><i></i></span>
        <span class="ej-stone">${s.sound}</span>
        <span class="ej-place">${s.name}</span>`;
      return concert?`<div class="ej-scene" data-panel="${i}">${content}</div>`:
        `<button data-stop="${i}" data-panel="${i}" class="ej-scene ${done?"ej-done":i===this.stop?"ej-visit":""}"
          ${i>this.score.length||this.pond?"disabled":""}
          aria-label="${done?"重拾":"去"}${s.name}">${content}</button>`;
    }).join("");
  }

  private overview(){
    this.reset();
    this.state="route";
    this.stop=Math.min(this.score.length,3);
    const full=this.score.length===4;
    const action=full?this.button("concert","听我的曲子",true):
      this.button("travel",(this.score.length?"继续 · ":"出发 · ")+ECHO_STOPS[this.stop].name,true);
    this.layout("雍和四景 · 拾音","把一路的声音带回家",`
      <div class="ej-panels">${this.panels()}</div>
      <p>${this.pond?"回到岸上，就可以去庭院拾音。":this.score.length?
        "再去点亮的地方走走，可以改写那一段旋律。":"走过四处风景，把听见的声音合成一支曲子。"}</p>
      <div class="ej-actions">${this.pond&&!full?this.button("close","知道了"):action}</div>
    `);
  }

  private windSwipe() {
    const pads = this.dialog.querySelector<HTMLElement>(".ej-pads")!;
    let from: number | null = null;
    let last = -1;
    pads.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return;
      from = e.pointerId;
      last = -1;
      pads.setPointerCapture(from);
      hitAt(e);
    };
    const hitAt = (e: PointerEvent) => {
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-note]");
      if (el && pads.contains(el)) {
        const note = Number(el.dataset.note);
        // A fast sweep can cross two lanes between pointer samples.
        if(last>=0&&Math.abs(last-note)===2)this.hit(1);
        if(note!==last)this.hit(note);
        last = note;
      }
    };
    pads.onpointermove = e => { if (from === e.pointerId) hitAt(e); };
    pads.onlostpointercapture = () => { from = null; };
    // Pointer gestures play on contact. Keyboard/screen-reader clicks still activate a single note.
    pads.onclick = e => { if (e.detail > 0) e.stopPropagation(); };
  }

  private game() {
    this.reset();
    this.state = "play";
    this.hits = [];
    this.firstHit = 0;
    const stop = seasonStop(this.stop,this.opts.season());
    const tags=[["宫铃","角铃","徵铃"],this.lamps?["左灯","中灯","右灯"]:["左莲","中莲","右莲"],["轻","和","重"],["缓","平","急"]];
    const pads=tags[this.stop].map((key,i)=>`
      <button type="button" class="ej-pad" data-note="${i}" aria-label="${key}，数字键 ${i+1}">
        <span><kbd>${i+1}</kbd>${key}</span>
      </button>`).join("");
    const field=this.stop<2?`<div class="ej-pads">${pads}</div>`:
      `<button type="button" class="ej-solo" aria-label="${this.stop===BELL?"按住再松开撞钟":"敲木鱼"}">
        <span>${this.stop===BELL?"按住 · 松开撞钟":"轻叩木鱼"}</span>
      </button>`;
    this.layout(`第${numbers[this.stop]}景 · ${stop.name}`,stop.title,`
      <div class="ej-play ej-play-${this.stop}">${field}</div>
      <div class="ej-dock">
        <div class="ej-count"><span></span><div class="ej-meter" aria-hidden="true"><i></i><i></i><i></i></div><span></span></div>
        <p>${stop.hint}</p>
        <div class="ej-tip" aria-live="polite">${this.stop>=BELL?"也可直接选音，或按数字键 1、2、3":
          this.stop===0?"试着从左滑到右，或按数字键 1、2、3":this.lamps?"看一看，哪一盏先亮？":"看一看，哪一朵先亮？"}</div>
        <div class="ej-actions">
          ${this.button("route","查看路线")}
          ${this.stop===WATER?this.button("show","再示范一次"):""}
          ${this.stop>=BELL?`<div class="ej-pads">${pads}</div>`:""}
        </div>
      </div>
    `);
    if (this.stop === 0) {
      this.windSwipe();
    } else if (this.stop === WATER) {
      const wind = echoPhrase(this.score[0]);
      const source = this.score.length > WATER ? echoPhrase(this.score[WATER]) : wind;
      this.drops = [source[2], source[0], source[1]];
      this.demonstrate();
    } else if (this.stop >= BELL) {
      const soloPad = this.dialog.querySelector<HTMLButtonElement>(".ej-solo")!;
      if (this.stop === BELL) {
        soloPad.onpointerdown = e => {
          if (e.button !== 0 || !e.isPrimary) return;
          soloPad.setPointerCapture(e.pointerId);
          this.charge();
        };
        soloPad.onpointerup = e => { if (e.isPrimary) this.release(); };
        soloPad.onpointercancel = () => this.release(true);
        soloPad.onlostpointercapture = () => this.release(true);
        soloPad.onclick = e => { if (!e.detail && this.heldAt < 0) this.hit(1); };
        soloPad.onkeydown = e => {
          if (e.key === " ") { e.preventDefault(); this.charge(); }
        };
        soloPad.onkeyup = e => { if (e.key === " ") { e.preventDefault(); this.release(); } };
        soloPad.onblur = () => this.release(true);
      } else {
        soloPad.onclick = () => {
          const now = performance.now();
          const dt = this.firstHit ? now - this.firstHit : 625;
          this.firstHit = now;
          this.hit(dt < 420 ? 2 : dt < 830 ? 1 : 0);
        };
      }
    }
  }

  private key(e: KeyboardEvent) {
    if (this.state !== "play" || e.altKey || e.metaKey || e.ctrlKey) return;
    if (/^[123]$/.test(e.key)) {
      e.preventDefault();
      if (!e.repeat) this.hit(Number(e.key)-1);
    }
  }

  private charge() {
    if (this.heldAt >= 0 || this.hits.length >= 3) return;
    this.output(false);
    this.heldAt = performance.now();
    const solo=this.dialog.querySelector<HTMLElement>(".ej-solo")!;
    const draw = () => {
      if (this.heldAt < 0) return;
      const v = Math.min(1, (performance.now()-this.heldAt) / 1050);
      solo.style.setProperty("--pull",(v*100).toFixed(1)+"%");
      this.opts.stage.pullBell(v);
      this.dialog.querySelector(".ej-solo span")!.textContent = ["轻", "和", "重"][Math.min(2, Math.floor(3*v))] + " · 松开撞钟";
      if (v < 1) this.frame = requestAnimationFrame(draw);
    };
    draw();
  }

  private release(cancel = false) {
    if (this.heldAt < 0) return;
    const n = Math.min(2, Math.floor((performance.now()-this.heldAt) / 350));
    this.heldAt = -1;
    cancelAnimationFrame(this.frame);
    this.dialog.querySelector<HTMLElement>(".ej-solo")?.style.removeProperty("--pull");
    if(cancel)this.opts.stage.pullBell(0);
    this.dialog.querySelector(".ej-solo span")!.textContent = "按住 · 松开撞钟";
    if (!cancel) this.hit(n);
  }

  private flash(n: number) {
    const el = this.dialog.querySelector<HTMLElement>(`[data-note="${n}"]`)!;
    const pad = this.dialog.querySelector<HTMLElement>(".ej-solo");
    for (const p of [el, pad]) if (p) {
      p.classList.remove("ej-ringing");
      void p.offsetWidth;
      p.classList.add("ej-ringing");
    }
    this.tone(this.stop,n,this.opts.stage.strikeSound(voices[this.stop],n));
  }

  private demonstrating = false;
  private demonstrate() {
    if (this.demonstrating || this.hits.length >= 3) return;
    this.demonstrating = true;
    const tip = this.dialog.querySelector(".ej-tip")!;
    const show = this.dialog.querySelector<HTMLButtonElement>('[data-do="show"]')!;
    show.disabled = true;
    const sequence = this.drops.map(i=>i+1).join("　·　");
    this.drops.forEach((n, i) => this.later(250 + i*710, () => {
      this.flash(n);
      tip.textContent = "水滴落在第" + numbers[n] + this.measure;
    }));
    this.later(2320, () => {
      this.demonstrating = false;
      show.disabled = false;
      tip.textContent = "轮到你了　" + sequence;
    });
  }

  private hit(n: number) {
    if (this.state !== "play" || this.hits.length >= 3 || this.heldAt >= 0 || this.demonstrating) return;
    const tip = this.dialog.querySelector(".ej-tip")!;
    this.flash(n);
    if (this.stop === 0 && this.hits.includes(n)) {
      tip.textContent = "这一枚已经响过，试试别的风铃。";
      return;
    }
    if (this.stop === WATER && this.drops[this.hits.length] !== n) {
      tip.textContent = `再听一听，下一${this.measure}是第${numbers[this.drops[this.hits.length]]}${this.measure}。`;
      return;
    }
    this.dialog.querySelector(`[data-note="${n}"]`)!.classList.add("ej-chosen");
    this.dialog.querySelectorAll(".ej-meter i")[this.hits.length].classList.add("ej-lit");
    this.hits.push(n);
    tip.textContent = `已拾 ${this.hits.length} / 3` + (this.stop === WATER ? "　·　" + this.drops.map(i=>i+1).join("　") : "");
    if (this.hits.length === 3) {
      this.score[this.stop] = encode(this.hits);
      this.opts.save(this.score.slice());
      this.later(650, () => this.finished());
    }
  }

  private finished() {
    this.state = "finish";
    const stop = seasonStop(this.stop,this.opts.season());
    const last = this.score.length === 4;
    this.layout(`第${numbers[this.stop]}景 · ${stop.name}`, `${stop.sound}声入谱`, `
      <div class="ej-play" aria-hidden="true"></div>
      <div class="ej-dock">
      <p>${stop.line}</p>
      <div class="ej-score">${this.staff()}</div>
      <div class="ej-actions">${this.button("again", "换个弹法")}${this.button("next", last ? "听我的曲子" : "去" + ECHO_STOPS[this.score.length].name, true)}</div>
      </div>
    `);
  }

  private staff(): string {
    return ECHO_STOPS.map((s, i) => {
      const melody = i < this.score.length ? echoPhrase(this.score[i]) : [];
      return `<div class="ej-voice${melody.length ? "" : " ej-silent"}">
        <span>${s.sound}</span>
        <svg viewBox="0 0 76 36" aria-hidden="true">
          <path d="M1 8H75M1 18H75M1 28H75" fill="none" stroke="currentColor" stroke-opacity=".28"/>
          ${melody.length ? `<polyline points="${melody.map((n,j)=>`${13+j*25},${28-n*10}`).join(" ")}" stroke="currentColor" stroke-opacity=".7" fill="none"/>` : ""}
          ${melody.map((n,j)=>`<circle cx="${13+j*25}" cy="${28-n*10}" r="3.6" fill="currentColor"/>`).join("")}
        </svg>
      </div>`;
    }).join("");
  }

  private concert(play: boolean) {
    this.reset();
    this.state = "concert";
    this.layout("四景合奏", songName(this.score), `
      <div class="ej-panels">${this.panels(true)}</div>
      <div class="ej-score">${this.staff()}</div>
      <div class="ej-timing"><time>0:00</time><div class="ej-timeline"><div></div></div><time>${clock(arrangeEcho(this.score).length)}</time></div>
      <div class="ej-actions">${this.button("listen","听一遍",true)}${this.button("wave","保存乐曲")}${this.button("leaf","收藏曲谱")}</div>
      <button data-do="route" class="ej-remix">重访四景，改写曲子</button>
    `);
    if (play) this.listen();
  }

  private output(music:boolean):GainNode|undefined{
    const a=this.opts.audio();
    const level=music?Math.sqrt(a.music):a.sfx;
    if(a.muted||a.master<=0||level<=0)return;
    try{
      const dest=this.opts.scoreBus();
      if(dest){
        if(!this.room){
          this.bus=dest.context.createGain();
          this.bus.connect(dest);
          this.room=courtyard(this.bus);
        }
        this.bus!.gain.value=level;
        return this.room;
      }
    }catch{/* A denied device still leaves the visual score playable. */}
    this.notice("无法开启声音，可以跟随画面游玩。");
  }

  private tone(voice:number,pitch:number,delay:number){
    const out=this.output(false);
    if(out)sound(out,{voice,pitch,time:delay,gain:voice===BELL?powers[pitch]:.87},out.context.currentTime,this.lamps);
  }

  private listen() {
    this.stopAudio();
    const { notes, length } = arrangeEcho(this.score);
    const out = this.output(true);
    const listen = this.dialog.querySelector('[data-do="listen"]')!;
    const timeline = this.dialog.querySelector<HTMLElement>(".ej-timeline div")!;
    const voices = this.dialog.querySelectorAll(".ej-voice");
    const panels=this.dialog.querySelectorAll(".ej-scene");
    const counter=this.dialog.querySelector("time")!;
    const start=(out?out.context.currentTime:performance.now()/1000)+.042;
    let queued=0;
    const began=performance.now();
    this.playing = true;
    listen.textContent = "停止";
    this.dialog.classList.add("ej-playing");
    let idx = 0;
    const draw = () => {
      if(out&&(out.context.state==="closed"||out.context.state!=="running"&&performance.now()-began>2700)){
        this.stopAudio();this.notice("声音已暂停，点一下再听。");return;
      }
      const t=Math.max(0,(out?out.context.currentTime:performance.now()/1000)-start);
      // The sample clock, not the frame rate, determines note times. A short
      // queue avoids retaining an entire orchestra after stopping or remixing.
      while(out&&queued<notes.length&&notes[queued].time<t+.744){
        const note=notes[queued++];
        if(note.time>=t-.172)sound(out,note,Math.max(start,out.context.currentTime-note.time),this.lamps);
      }
      if(counter.textContent!==clock(t))counter.textContent=clock(t);
      if (t >= length) {
        this.stopAudio();
        return;
      }
      timeline.style.transform = `scaleX(${t / length})`;
      while (idx < notes.length && notes[idx].time <= t) {
        const n=notes[idx++];
        const stripe=voices[n.voice];
        if(!stripe)continue;
        for(const p of [stripe,panels[n.voice]])if(p){
          p.classList.remove("ej-ringing");
          void p.getBoundingClientRect();
          p.classList.add("ej-ringing");
        }
      }
      this.frame = requestAnimationFrame(draw);
    };
    draw();
  }

  private stopAudio() {
    const bus=this.bus;
    if(bus){
      const at=bus.context.currentTime;
      bus.gain.cancelScheduledValues(at);
      bus.gain.setTargetAtTime(0,at,.013);
      window.setTimeout(()=>bus.disconnect(),127);
    }
    this.bus=this.room=undefined;
    if (this.playing) {
      cancelAnimationFrame(this.frame);
      this.playing = false;
      this.dialog.classList.remove("ej-playing");
      this.dialog.querySelector("time")!.textContent="0:00";
      this.dialog.querySelector('[data-do="listen"]')!.textContent = "再听一遍";
      this.dialog.querySelector<HTMLElement>(".ej-timeline div")!.style.transform = "scaleX(0)";
    }
  }

  private async leaf(b:HTMLButtonElement){
    b.disabled=true;
    try{
      const score=this.score.slice();
      const blob=await printSong(score,ECHO_STOPS);
      if(!b.isConnected||!this.isOpen)return;
      this.export(blob,songName(score)+" · 四景曲谱.png");
      this.notice("曲谱已绘好，可在下载记录中查看。");
    }catch{
      if(b.isConnected)this.notice("暂时无法绘制曲谱，请再试一次。");
    }finally{b.disabled=false}
  }

  private export(blob:Blob,name:string){
    const link=document.createElement("a");
    link.href=URL.createObjectURL(blob);
    link.download="雍和拾音 · "+name;
    link.click();
    window.setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }

  private async download() {
    if(this.rendering){this.notice("上一支曲子还在生成，请稍后再试。");return}
    const save = this.dialog.querySelector<HTMLButtonElement>('[data-do="wave"]')!;
    save.disabled = this.rendering = true;
    save.textContent = "正在合奏…";
    const score = this.score.slice();
    try {
      const blob = await renderWave(score,this.lamps);
      if (!save.isConnected || !this.dialog.open) return;
      this.export(blob,songName(score)+".wav");
      this.notice("乐曲已生成，请在浏览器的下载记录中查看。");
    } catch {
      if (save.isConnected) this.notice("未能生成文件。可以重试，或回到这里再听。");
    } finally {
      save.disabled = this.rendering = false;
      save.textContent = "保存乐曲";
    }
  }

  dispose() {
    this.reset();
    this.endRoute();
    this.clearStage();
    this.dialog.remove();
    this.track.remove();
    document.removeEventListener("visibilitychange", this.hide);
  }
}
