import {openImpressions,type TurningPages} from "./album";
import {seasonTiles} from "./seasons";
import {gardenLight,adjustGarden} from "../calendar/garden";
import { TIME_OF_DAY_LABELS } from "../calendar/beijingCalendar";
import {jewelRoom} from "./jewelRoom";
import {openWishPages} from "./wishPages";
import { getOutfitPalette } from "../state/avatarStudio";
import { dressVisitor } from "./fittingRoom";
import type {
  AtmosphereMode,Season,
  AvatarPublicLook,
  CoPresenceMode,
  CoPresenceTraveler,
  FocusDurationMin,
  FocusState,
  JournalTab,OilPaper,
  KeepsakeCategory,
  QualitySetting,
  SanctuaryWishRecord,
  SanctuaryWorldState,
  TimeOfDay,
  UserSettings,
  VisitorStudioState,
  PortraitPose,
  WeatherType,
  ZoneId,
} from "../types/sanctuary";
import { SCENIC_ZONES, resolveZoneAt } from "../world/worldLayout";
import { createGardenMap } from "./gardenMap";

export interface MapDialogContext {
  playerX: number;
  playerZ: number;
  peers: readonly CoPresenceTraveler[];
  pathTo(x: number, z: number): {x:number; z:number}[];
  alias: string;
  meet(id: string): void;
}

export interface JournalDialogCallbacks {
  onDayVisit:()=>void;
  onDuet:()=>void;
  onRainMusic:()=>void;
  onRidge:()=>void;
  onSeasons:()=>void;
  onReunions:()=>void;
  onGroup:()=>void;
  onMountain:(walk:boolean)=>void;
  onLight:(walk:boolean)=>void;
  onFollowClue: (id: import("../types/sanctuary").DiscoveryId,walk:boolean)=>void;
  onWalkToZone: (zone: ZoneId) => void;
  onTeleportToZone: (zone: ZoneId) => void;
  onKeepObject:(studio:VisitorStudioState)=>Promise<boolean>;
  onStudioChange: (studio: VisitorStudioState) => void;
  onSettingsChange: (settings: UserSettings) => void;
  onCoPresenceModeChange: (mode: CoPresenceMode) => void;
  onPrintAvatar:(canvas:HTMLCanvasElement)=>void;
  onBindAvatarPreview: (
    canvas: HTMLCanvasElement | null,
    yawOffset?: number,
    previewLook?: AvatarPublicLook,
    pose?: PortraitPose,
  ) => void;
  onStartFocus: (durationMin: FocusDurationMin, kind: "incense" | "tea") => void;
  onCancelFocus: () => void;
  getFocusState?: () => FocusState;
  onFulfillWish: (wishId: string, note: string) => Promise<void>;
  onAscendWish: (wishId: string) => Promise<void>;
  onOpenWishComposer: () => void;
  onStudyKoi:(canvas:HTMLCanvasElement|null,index?:number)=>void;
  onRipple:(u:number,v:number)=>void;
  storageReady:()=>boolean;
  onVisitPond:()=>void;
  onRenameKoi:(index:number,newName:string)=>Promise<boolean>;
  onFeedKoiFromJournal:()=>Promise<boolean>;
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

export class JournalDialogs {
  private readonly root: HTMLElement;
  private readonly cb: JournalDialogCallbacks;
  private readonly dialog: HTMLDialogElement;
  private readonly titleEl: HTMLElement;
  private readonly tabsEl: HTMLElement;
  private readonly bodyEl: HTMLElement;

  private keepsakeLang: "zh" | "en" = "zh";
  private activeKeepsakeCat: KeepsakeCategory = "bracelet";
  private suggestedPiece?:string;
  private removeStudy?:()=>void;

  // Only these paper views cover the walk. The settings window still
  // shows changes to the actual sky and the focus view keeps real time.
  get reading(){
    return this.dialog.open&&(this.dialog.classList.contains("handbook")||this.dialog.classList.contains("ys-map-dialog"));
  }

  private releasePool(){
    this.removeStudy?.();this.removeStudy=undefined;
    this.cb.onStudyKoi(null);
  }

  constructor(root: HTMLElement, cb: JournalDialogCallbacks) {
    this.root = root;
    this.cb = cb;

    this.dialog = document.createElement("dialog");
    this.dialog.className = "ys-dialog";
    this.dialog.setAttribute("closedby", "any");
    this.dialog.setAttribute("aria-labelledby", "ys-journal-dialog-title");
    this.dialog.innerHTML = `
      <header class="ys-dialog-head">
        <h1 class="ys-dialog-title" id="ys-journal-dialog-title">修行录</h1>
        <form method="dialog">
          <button type="submit" class="ys-dialog-close" aria-label="关闭">✕</button>
        </form>
      </header>
      <div class="ys-tabs" id="ys-journal-tabs" hidden></div>
      <div class="ys-dialog-body" id="ys-journal-dialog-body"></div>
    `;
    this.root.appendChild(this.dialog);

    this.titleEl = this.dialog.querySelector("#ys-journal-dialog-title")!;
    this.tabsEl = this.dialog.querySelector("#ys-journal-tabs")!;
    this.bodyEl = this.dialog.querySelector("#ys-journal-dialog-body")!;

    installLightDismissFallback(this.dialog);
    this.dialog.addEventListener("close", () => {
      if(this.dialog.open)return;
      this.dialog.returnValue = "";
      this.cb.onBindAvatarPreview(null);
      this.releasePool();
      if(this.bodyEl.querySelector(".wl"))this.bodyEl.replaceChildren();
    });
  }

  private openShell(title: string, showTabs = false): void {
    this.cb.onBindAvatarPreview(null);
    this.releasePool();
    this.dialog.querySelector(".ya-spread")?.remove();
    this.dialog.classList.remove("ys-map-dialog", "handbook");
    this.titleEl.textContent = title;
    this.tabsEl.hidden = !showTabs;
    if (!showTabs) this.tabsEl.innerHTML = "";
    this.bodyEl.innerHTML = "";
    this.bodyEl.scrollTop = 0;
    if (!this.dialog.open) {
      this.dialog.showModal();
    }
  }

  close(): void {
    this.cb.onBindAvatarPreview(null);
    this.releasePool();
    if(this.bodyEl.querySelector(".wl"))this.bodyEl.replaceChildren();
    if (this.dialog.open) {
      this.dialog.close();
    }
  }

  // --------------------------------------------------------------------------
  // 1. Illustrated garden map and optional company
  // --------------------------------------------------------------------------
  openMapDialog(state: SanctuaryWorldState, mapCtx: MapDialogContext): void {
    this.openShell("雍和游园图", false);
    this.dialog.classList.add("ys-map-dialog");
    const map = createGardenMap(state, mapCtx, (zone, walk,side) => {
      this.close();
      if(side==="mountain")return this.cb.onMountain(walk);
      if(side==="light")return this.cb.onLight(walk);
      if (walk) this.cb.onWalkToZone(zone);
      else this.cb.onTeleportToZone(zone);
    });
    const spread=map.querySelector<HTMLElement>(".ya-spread")!;
    const tour=document.createElement("button");
    tour.type="button";tour.dataset.testid="map-day";
    tour.innerHTML="云游<span>一日</span>";tour.setAttribute("aria-label","云游一日");
    tour.title="跟着晨光逛到夜里（Y）";
    tour.onclick=()=>{this.close();this.cb.onDayVisit()};
    const rain=document.createElement("button");
    rain.type="button";rain.dataset.testid="map-rain";
    rain.innerHTML="接雨<span>成曲</span>";rain.setAttribute("aria-label","接雨成曲");
    rain.title="在石龙口下接雨调音（I）";
    rain.onclick=()=>{this.close();this.cb.onRainMusic()};
    const roof=document.createElement("button");
    roof.type="button";roof.dataset.testid="map-roof";
    roof.innerHTML="<span>檐上</span>寻兽";roof.setAttribute("aria-label","檐上寻兽");
    roof.title="上正殿屋脊找七只小兽（B）";
    roof.onclick=()=>{this.close();this.cb.onRidge()};
    const qin=document.createElement("button");
    qin.type="button";qin.dataset.testid="map-duet";
    qin.innerHTML="<span>柳下</span>和鸣";qin.setAttribute("aria-label","柳下和鸣");
    qin.title="和小满弹琴吹笛（Q）";
    qin.onclick=()=>{this.close();this.cb.onDuet()};
    spread.append(tour,rain,roof,qin);
    this.titleEl.after(spread);
    this.bodyEl.appendChild(map);

    const companions = mapCtx.peers.filter(p => p.source === "broadcast");
    if (companions.length) {
      const party = document.createElement("section");
      party.className = "ys-meet";
      party.setAttribute("aria-label", "此刻同行");
      const heading = document.createElement("div");
      heading.className = "ys-row";
      const self = document.createElement("strong");
      self.textContent = "本次游名 · " + mapCtx.alias;
      const hint = document.createElement("small");
      hint.textContent = "点选游名，走到同伴身边";
      heading.append(self, hint);
      const list = document.createElement("div");
      for (const peer of companions) {
        const meet = document.createElement("button");
        meet.type = "button";
        const zone = SCENIC_ZONES[resolveZoneAt(peer.x, peer.z)].shortName;
        meet.setAttribute("aria-label", "去找" + peer.label + "，" + zone);
        meet.style.setProperty("--coat", getOutfitPalette(peer.look.outfitColor).primary);
        const name = document.createElement("b");
        name.textContent = peer.label;
        const area = document.createElement("small");
        area.textContent = zone;
        meet.append(name, area);
        meet.onclick = () => {
          this.close();
          mapCtx.meet(peer.id);
        };
        list.append(meet);
      }
      party.append(heading, list);
      this.bodyEl.appendChild(party);
      const photo=document.createElement("button");
      photo.type="button";photo.dataset.testid="map-group";
      photo.textContent="与同行伙伴合影";photo.className="gp-map";
      photo.onclick=()=>{this.close();this.cb.onGroup()};
      this.bodyEl.appendChild(photo);
    }

  }

  // --------------------------------------------------------------------------
  // 2. 4-Tab Journal (Discoveries / Wishes / Keepsakes / Avatar Studio)
  // --------------------------------------------------------------------------
  openJournal(
    initialTab: JournalTab,
    state: SanctuaryWorldState,
    wishes: readonly SanctuaryWishRecord[],
    initialCat?: KeepsakeCategory,
    preview?: string,
  ): void {
    this.suggestedPiece=preview;
    let activeTab: JournalTab = initialTab;
    if (initialCat) this.activeKeepsakeCat = initialCat;

    this.openShell("雍和拾音 · 游记", true);
    let last:TurningPages["last"];
    this.dialog.classList.add("handbook");

    const tabDefs = [
      ["discoveries","见闻录","见闻"],
      ["wishes","心愿与锦鲤","心愿"],
      ["keepsakes","天机法物","法物"],
      ["avatar","行者仪容","仪容"],
    ] as const;
    const renderTabs = (): void => {
      this.tabsEl.replaceChildren();
      for (const [id,label,short] of tabDefs) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `ys-tab-btn${activeTab === id ? " is-active" : ""}`;
        btn.textContent = label;
        btn.dataset.short = short;
        btn.setAttribute("aria-label",label);
        btn.setAttribute("aria-pressed",String(activeTab===id));
        btn.dataset.foil = id;
        btn.addEventListener("click", () => {
          if(activeTab === id)return;
          activeTab = id;
          this.bodyEl.scrollTop=0;
          this.cb.onBindAvatarPreview(null);
          this.releasePool();
          renderTabs();
          renderBody();
          this.tabsEl.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus({preventScroll:true});
        });
        this.tabsEl.append(btn);
      }
    };

    const renderBody = (): void => {
      this.bodyEl.innerHTML = "";
      if (activeTab === "discoveries") {
        openImpressions(this.bodyEl,state,{
          meet:()=>{this.close();this.cb.onReunions()},
          mountain:()=>{this.close();this.cb.onMountain(false)},
          light:()=>{this.close();this.cb.onLight(false)},
          remember:value=>{last=value},last,follow:(id,walk)=>{
            this.close();this.cb.onFollowClue(id,walk);
          }
        });
      } else if (activeTab === "wishes") {
        this.removeStudy=openWishPages(this.bodyEl,state,wishes,this.cb,()=>this.close());
      } else if (activeTab === "keepsakes") {
        this.renderKeepsakesTab(state);
      } else {
        dressVisitor(this.bodyEl, state.studio, {
          change: look=>this.cb.onStudioChange({
            ...state.studio, studioCompleted:true, look,
            equipped:{...state.studio.equipped,aura:look.aura},
          }),
          preview:(...args)=>this.cb.onBindAvatarPreview(...args),
          print:canvas=>this.cb.onPrintAvatar(canvas),
        });
      }
    };

    renderTabs();
    renderBody();
  }

  private renderKeepsakesTab(state:SanctuaryWorldState){
    jewelRoom(this.bodyEl,state.studio,this.activeKeepsakeCat,this.keepsakeLang==="en",this.suggestedPiece,{
      preview:(...args)=>this.cb.onBindAvatarPreview(...args),
      change:studio=>this.cb.onKeepObject(studio),
      print:canvas=>this.cb.onPrintAvatar(canvas),
      remember:(category,en,id)=>{
        this.suggestedPiece=id;
        this.keepsakeLang=en?"en":"zh";
        this.activeKeepsakeCat=category;
      },
    });
  }

  // --------------------------------------------------------------------------
  // 3. Atmosphere, Co-Presence & Audio Settings
  // --------------------------------------------------------------------------
  // Midnight can arrive while somebody is changing a slider. Update the
  // pressed tiles in place, preserving scroll position and keyboard focus.
  showBeijingTime(season:Season,day:TimeOfDay){
    if(!this.dialog.open)return;
    const panel=this.bodyEl.querySelector(".season-panel");
    if(!panel?.querySelector('[data-atmo=live][aria-pressed=true]'))return;
    panel.querySelectorAll<HTMLButtonElement>("[data-season],[data-tod]").forEach(b=>{
      const active=b.dataset.season===season||b.dataset.tod===day;
      b.setAttribute("aria-pressed",String(active));
      if(b.dataset.tod)b.classList.toggle("is-active",active);
    });
  }

  openSettingsDialog(state: SanctuaryWorldState): void {
    this.openShell("游园设置", false);
    let settings: UserSettings = structuredClone(state.settings);
    let coPresenceMode: CoPresenceMode = state.coPresenceMode;

    const container = document.createElement("div");
    container.style.display = "flex";
    container.style.flexDirection = "column";
    container.style.gap = "12px";
    this.bodyEl.appendChild(container);

    const render = (): void => {
      const visible=gardenLight(settings);
      const timeOpts: readonly TimeOfDay[] = ["dawn", "noon", "dusk", "night"];
      const weatherOpts: readonly { id: WeatherType; label: string }[] = [
        { id: "sunny", label: "晴天" },
        { id: "breeze", label: "微风" },
        { id: "mist", label: "薄雾" },
        { id: "rain", label: "细雨" },
        { id: "snow", label: "落雪" },
      ];
      const papers:readonly [OilPaper,string,string][]=[
        ["vermilion","朱砂","#b94431"],["pine","松青","#28756b"],["honey","杏黄","#e3a044"]
      ];
      const modeOpts: readonly { id: AtmosphereMode; label: string }[] = [
        { id: "sunlit", label: "晴天正午" },
        { id: "live", label: "北京实时" },
        { id: "custom", label: "自选" },
      ];
      const coOpts: readonly { id: CoPresenceMode; label: string }[] = [
        { id: "sparse", label: "闲游 (12)" },
        { id: "festive", label: "灯会 (24)" },
        { id: "solo", label: "独行 (0)" },
      ];
      const qualOpts: readonly { id: QualitySetting; label: string }[] = [
        { id: "auto", label: "自动适配" },
        { id: "high", label: "写意高画质" },
        { id: "balanced", label: "流畅均衡" },
        { id: "mobile", label: "轻快节能" },
      ];

      container.innerHTML = `
        <div class="ys-card season-panel">
          <div class="season-head">
            <strong>四时风物</strong>
            <button type="button" class="ys-btn-jade" data-four>四时同景 <kbd>T</kbd></button>
          </div>
          ${seasonTiles(visible.season)}
          <div class="ys-swatch-row" id="ys-set-atmo" role="group" aria-label="时间模式">
            ${modeOpts.map((o) => `<button type="button" class="ys-swatch-btn${settings.atmosphereMode === o.id ? " is-active" : ""}" data-atmo="${o.id}" aria-pressed="${settings.atmosphereMode===o.id}">${o.label}</button>`).join("")}
          </div>
          ${settings.atmosphereMode==="live"?`<span class="ys-muted">季节与时刻跟随北京，天气可自选。</span>`:""}
          <div class="ys-swatch-row" id="ys-set-tod" role="group" aria-label="时辰">
            ${timeOpts.map((t) => `<button type="button" class="ys-swatch-btn${visible.timeOfDay === t ? " is-active" : ""}" data-tod="${t}" aria-pressed="${visible.timeOfDay===t}">${TIME_OF_DAY_LABELS[t]}</button>`).join("")}
          </div>
          <div class="ys-swatch-row" id="ys-set-weather" role="group" aria-label="天气">
            ${weatherOpts.map((w) => `<button type="button" class="ys-swatch-btn${visible.weather === w.id ? " is-active" : ""}" data-weather="${w.id}" aria-pressed="${visible.weather===w.id}">${w.label}</button>`).join("")}
          </div>
          ${visible.weather==="rain"?`
          <div class="ys-swatch-row" role="group" aria-label="梅花油纸伞">
            <span>油纸伞</span>
            ${papers.map(([key,name,tone])=>{
              const picked=settings.umbrella&&settings.paper===key;
              return `<button type="button" data-paper="${key}" aria-pressed="${picked}" class="ys-swatch-btn${picked?" is-active":""}">
                <span aria-hidden="true" style="color:${tone};margin-right:3px;text-shadow:0 0 1px #fff">●</span>${name}</button>`;
            }).join("")}
            <button type="button" data-paper="none" aria-pressed="${!settings.umbrella}" class="ys-swatch-btn${settings.umbrella?"":" is-active"}">不撑伞</button>
          </div>
          <p class="ys-muted">走进雨中自动撑伞，到屋檐下收起。按 U 也能随时收放。</p>`:""}
        </div>

        <div class="ys-card">
          <strong style="font-size:13.5px;">虚拟访客人数 · 独行时暂停同游</strong>
          <p class="ys-muted">${document.querySelector('meta[name="yonghe-room"]')?"局域网同游 · 请只在可信网络使用。":"本机游览 · 同一浏览器的其他庭院标签页也能加入。"} 同游只分享位置、动作和装扮。左上角的同游人数只算其他玩家。</p>
          <div class="ys-swatch-row" id="ys-set-copresence">
            ${coOpts.map((c) => `<button type="button" class="ys-swatch-btn${coPresenceMode === c.id ? " is-active" : ""}" data-co="${c.id}">${c.label}</button>`).join("")}
          </div>
        </div>

        <div class="ys-card">
          <div class="ys-row">
            <strong style="font-size:13.5px;">声景音量与静修</strong>
            <button type="button" id="ys-set-mute">${settings.audio.muted ? "🔇 已静音（点击恢复）" : "🔊 声景开启中"}</button>
          </div>
          <div class="ys-grid-2">
            ${[
              ["master", "总音量"],
              ["ambience", "松风自然"],
              ["music", "古琴余韵"],
              ["chanting", "正殿课诵"],
              ["sfx", "仪轨清响"],
            ]
              .map(([k, lbl]) => {
                const v = Math.round(settings.audio[k as keyof typeof settings.audio] as number * 100);
                return `
                  <label style="display:flex; flex-direction:column; gap:3px; font-size:12px;">
                    <span>${lbl} (${v}%)</span>
                    <input type="range" class="ys-range" data-audio-key="${k}" min="0" max="100" value="${v}"/>
                  </label>
                `;
              })
              .join("")}
          </div>
        </div>

        <div class="ys-card">
          <div class="ys-row">
            <strong style="font-size:13.5px;">画质与舒适度</strong>
            <label style="display:inline-flex; align-items:center; gap:6px; font-size:12.5px;">
              <input type="checkbox" id="ys-set-reduce-motion" ${settings.reduceMotion ? "checked" : ""}/>
              <span>减少动态过渡</span>
            </label>
          </div>
          <div class="ys-swatch-row" id="ys-set-qual">
            ${qualOpts.map((q) => `<button type="button" class="ys-swatch-btn${settings.quality === q.id ? " is-active" : ""}" data-qual="${q.id}">${q.label}</button>`).join("")}
          </div>
        </div>

        <div class="ys-card">
          <div class="ys-row">
            <div>
              <strong style="font-size:13.5px;">一炷香伴随</strong>
              <div class="ys-muted">开启 10 / 25 / 45 分钟静坐或品茗计时</div>
            </div>
            <button type="button" class="ys-btn-primary" data-testid="settings-focus-btn">🕯️ 开启专注计时</button>
          </div>
        </div>
      `;

      container.querySelector<HTMLButtonElement>("[data-four]")!.onclick=()=>{
        this.close();
        this.cb.onSeasons();
      };
      for(const option of ["atmo","season","tod","weather"] as const){
        container.querySelectorAll<HTMLButtonElement>(`[data-${option}]`).forEach(b=>{
          b.addEventListener("click",()=>{
            const value=b.dataset[option]!;
            if(option==="atmo")settings.atmosphereMode=value as AtmosphereMode;
            else settings=adjustGarden(settings,option==="season"?{season:value as Season}:
              option==="tod"?{timeOfDay:value as TimeOfDay}:{weather:value as WeatherType});
            this.cb.onSettingsChange(structuredClone(settings));
            render();
            container.querySelector<HTMLButtonElement>(`[data-${option}="${value}"]`)?.focus({preventScroll:true});
          });
        });
      }

      container.querySelectorAll<HTMLButtonElement>("[data-paper]").forEach(b=>{
        b.addEventListener("click",()=>{
          const choice=b.dataset.paper!;
          settings.umbrella=choice!=="none";
          if(settings.umbrella)settings.paper=choice as OilPaper;
          this.cb.onSettingsChange(structuredClone(settings));
          render();
          container.querySelector<HTMLButtonElement>(`[data-paper="${choice}"]`)?.focus({preventScroll:true});
        });
      });

      container.querySelectorAll<HTMLButtonElement>("[data-co]").forEach((b) => {
        b.addEventListener("click", () => {
          coPresenceMode = b.dataset.co as CoPresenceMode;
          this.cb.onCoPresenceModeChange(coPresenceMode);
          render();
        });
      });

      container.querySelectorAll<HTMLButtonElement>("[data-qual]").forEach((b) => {
        b.addEventListener("click", () => {
          settings.quality = b.dataset.qual as QualitySetting;
          this.cb.onSettingsChange(structuredClone(settings));
          render();
        });
      });

      container.querySelector("#ys-set-mute")?.addEventListener("click", () => {
        settings.audio.muted = !settings.audio.muted;
        this.cb.onSettingsChange(structuredClone(settings));
        render();
      });

      container.querySelectorAll<HTMLInputElement>("[data-audio-key]").forEach((inp) => {
        inp.addEventListener("input", () => {
          const key = inp.dataset.audioKey as "master" | "ambience" | "music" | "chanting" | "sfx";
          settings.audio[key] = Math.max(0, Math.min(1, Number(inp.value) / 100));
          this.cb.onSettingsChange(structuredClone(settings));
        });
      });

      container.querySelector<HTMLInputElement>("#ys-set-reduce-motion")?.addEventListener("change", (e) => {
        settings.reduceMotion = (e.target as HTMLInputElement).checked;
        this.cb.onSettingsChange(structuredClone(settings));
      });

      container.querySelector('[data-testid="settings-focus-btn"]')?.addEventListener("click", () => {
        const liveFocus =
          this.cb.getFocusState?.() ??
          (state.focus && state.focus.endsAtMs > Date.now()
            ? {
                active: true,
                durationMin: state.focus.durationMin,
                startedAtMs: state.focus.startedAtMs,
                endAtMs: state.focus.endsAtMs,
                remainingMs: Math.max(0, state.focus.endsAtMs - Date.now()),
                progress: 0,
                kind: state.focus.kind,
                label: state.focus.label,
              }
            : undefined);
        this.close();
        this.openFocusDialog("incense", liveFocus);
      });
    };

    render();
  }

  // --------------------------------------------------------------------------
  // 4. Focus Sanctuary (一炷香 / 一盏清茶 10 / 25 / 45 min)
  // --------------------------------------------------------------------------
  openFocusDialog(defaultKind: "incense" | "tea" = "incense", currentFocus?: FocusState): void {
    this.openShell("专注静修 · 一炷香与清茶", false);
    let kind: "incense" | "tea" = defaultKind;
    let durationMin: FocusDurationMin = 25;

    const wrap = document.createElement("div");
    wrap.className = "ys-card";

    const render = (): void => {
      wrap.innerHTML = `
        <p class="ys-muted" style="margin:0;">开启专注伴随后，古琴与风声将柔化为静谧底噪，荧幕顶端悬浮极简倒数计时。</p>
        ${
          currentFocus?.active
            ? `<div class="ys-row ys-card" style="padding:10px 12px;">
                 <span>目前进行中：<strong>${escapeHtml(currentFocus.label)}</strong></span>
                 <button type="button" id="ys-focus-stop-now">结束专注</button>
               </div>`
            : ""
        }
        <div>
          <div style="font-size:13px; font-weight:600; margin-bottom:6px;">雅集意象</div>
          <div class="ys-swatch-row">
            <button type="button" class="ys-swatch-btn${kind === "incense" ? " is-active" : ""}" data-fkind="incense">🕯️ 一炷香静坐</button>
            <button type="button" class="ys-swatch-btn${kind === "tea" ? " is-active" : ""}" data-fkind="tea">🍵 松风一盏茶</button>
          </div>
        </div>
        <div>
          <div style="font-size:13px; font-weight:600; margin-bottom:6px;">静修时长</div>
          <div class="ys-swatch-row">
            ${([10, 25, 45] as const)
              .map((m) => `<button type="button" class="ys-swatch-btn${durationMin === m ? " is-active" : ""}" data-fdur="${m}">${m} 分钟</button>`)
              .join("")}
          </div>
        </div>
        <div class="ys-row" style="justify-content:flex-end; margin-top:6px;">
          <button type="button" id="ys-focus-dismiss">返回庭院</button>
          <button type="button" class="ys-btn-primary" id="ys-focus-begin" autofocus>开启专注计时</button>
        </div>
      `;

      wrap.querySelectorAll<HTMLButtonElement>("[data-fkind]").forEach((b) => {
        b.addEventListener("click", () => {
          kind = (b.dataset.fkind as "incense" | "tea") ?? "incense";
          render();
        });
      });
      wrap.querySelectorAll<HTMLButtonElement>("[data-fdur]").forEach((b) => {
        b.addEventListener("click", () => {
          durationMin = Number(b.dataset.fdur) as FocusDurationMin;
          render();
        });
      });
      wrap.querySelector("#ys-focus-stop-now")?.addEventListener("click", () => {
        this.cb.onCancelFocus();
        this.close();
      });
      wrap.querySelector("#ys-focus-dismiss")?.addEventListener("click", () => this.close());
      wrap.querySelector("#ys-focus-begin")?.addEventListener("click", () => {
        this.cb.onStartFocus(durationMin, kind);
        this.close();
      });
    };

    this.bodyEl.appendChild(wrap);
    render();
  }
}
