import type {
  ChantingState,
  CoPresenceMode,
  FocusState,
  JournalTab,
  TimeOfDay,
  WeatherType,
  WorldStationDef,
  ZoneId,
} from "../types/sanctuary";
import { SCENIC_ZONES } from "../world/worldLayout";

export interface HudCallbacks {
  onJourney: () => void;
  onTicket: () => void;
  onInspect: () => void;
  onPicture: () => void;
  onPairBook?: () => void;
  onSeasons: () => void;
  onView: () => boolean;
  onVisitPond: () => void;
  onOpenMap: () => void;
  onOpenJournal: (tab?: JournalTab) => void;
  onOpenSettings: () => void;
  onOpenFocus: () => void;
  onCycleCoPresence: () => void;
  onGreet: () => void;
  onBow: () => void;
  onOpenWoodfish: () => void;
  onOpenBeads: () => void;
  onSendBlessing: () => void;
  onActivateNearbyStation: () => void;
  onRecenterCamera: () => void;
  onExitPond: () => void;
  onPondToss: () => void;
  onPondFeed: () => void;
  onPondWish: () => void;
  onCancelFocus: () => void;
  onToggleMute?: () => void;
  onJoystickMove?: (dx: number, dz: number) => void;
}

export interface HudUpdateView {
  zone: ZoneId;
  coPresenceMode: CoPresenceMode;
  peerCount: number;
  realCount: number;
  score: number;
  merit: number;
  discoveryCount: number;
  timeOfDay: TimeOfDay;
  weather: WeatherType;
  muted: boolean;
  coins: number;
}

const CO_PRESENCE_MODE_SHORT: Record<CoPresenceMode, string> = {
  sparse: "闲游",
  festive: "灯会",
  solo: "独行",
};

interface Rect2D {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/**
 * Exact 2D rectangle-union area via vertical coordinate sweep.
 */
function computeRectUnionArea(rects: readonly Rect2D[]): number {
  if (rects.length === 0) return 0;
  const xs = new Set<number>();
  for (const r of rects) {
    xs.add(r.left);
    xs.add(r.right);
  }
  const sortedX = [...xs].sort((a, b) => a - b);
  let total = 0;

  for (let i = 0; i < sortedX.length - 1; i += 1) {
    const x0 = sortedX[i];
    const x1 = sortedX[i + 1];
    const dx = x1 - x0;
    if (dx <= 0) continue;

    const yIntervals: [number, number][] = [];
    for (const r of rects) {
      if (r.left <= x0 && r.right >= x1) {
        yIntervals.push([r.top, r.bottom]);
      }
    }
    if (yIntervals.length === 0) continue;

    yIntervals.sort((a, b) => a[0] - b[0]);
    let coveredY = 0;
    let curStart = yIntervals[0][0];
    let curEnd = yIntervals[0][1];
    for (let k = 1; k < yIntervals.length; k += 1) {
      const [s, e] = yIntervals[k];
      if (s <= curEnd) {
        if (e > curEnd) curEnd = e;
      } else {
        coveredY += curEnd - curStart;
        curStart = s;
        curEnd = e;
      }
    }
    coveredY += curEnd - curStart;
    total += dx * coveredY;
  }

  return total;
}

function hudSvg(paths: string): string {
  return `<svg class="ys-hud-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

const ICON_CHIME = hudSvg('<path d="M5 14q2-1.5 2-5a5 5 0 0 1 10 0q0 3.5 2 5Q12 17 5 14ZM7 10q5 2 10 0M12 4V2M12 16v2l-2 3 4 1-2-4M4 7 2 9m18-2 2 2"/>');
const ICON_LOTUS = hudSvg('<path d="M12 18Q4 12 12 4q8 8 0 14Z M12 18Q2 18 2 9q4 0 6 2m4 7q10 0 10-9-4 0-6 2M5 21h14"/>');
const ICON_GAZE = hudSvg('<path d="M1.5 12S5.6 5.6 12 5.6 22.5 12 22.5 12 18.4 18.4 12 18.4 1.5 12 1.5 12Z"/><circle cx="12" cy="12" r="3.5"/><path d="M12 3V1M12 23v-2"/>');
const ICON_CAMERA = hudSvg('<path d="M3 7h4l2-3h6l2 3h4q1 0 1 1v11H2V8q0-1 1-1Z"/><circle cx="12" cy="12.5" r="4"/>');
const ICON_SOUND_ON = hudSvg('<path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 6a8.5 8.5 0 0 1 0 12"/>');
const ICON_SOUND_OFF = hudSvg('<path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M21 9l-6 6"/><path d="M15 9l6 6"/>');
const ICON_MAP = hudSvg('<path d="M3 6.5L9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20V6.5z"/><path d="M9 4v13.5"/><path d="M15 6.5V20"/>');
const ICON_JOURNAL = hudSvg('<path d="M5 4.5A2.5 2.5 0 0 1 7.5 2H19v18H7.5A2.5 2.5 0 0 0 5 22V4.5z"/><path d="M5 18.5A2.5 2.5 0 0 1 7.5 16H19"/><path d="M9 7h6"/><path d="M9 11h5"/>');
const ICON_SHRINE = hudSvg('<path d="M2 8q5 1 10-5 5 6 10 5l-3 3H5Z"/><path d="M4.5 20h15M2 22h20M6 11v9m12-9v9"/><circle cx="12" cy="14" r="1.4"/><path d="M9 18q3-5.2 6 0Z"/>');
const ICON_FOCUS = hudSvg('<path d="M12 3c1.6 2 2.2 3.3 1.4 4.8-.6 1-2.2 1-2.8 0C9.8 6.3 10.4 5 12 3z"/><rect x="10" y="9" width="4" height="9" rx="1"/><path d="M7 21h10"/>');
const ICON_SETTINGS = hudSvg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h.1a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v.1a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>');
const ICON_GREET = hudSvg('<path d="M12 4l-3.2 7.5 3.2 3 3.2-3L12 4z"/><path d="M8.8 11.5L6.5 16v4"/><path d="M15.2 11.5L17.5 16v4"/><path d="M12 14.5V21"/>');
const ICON_BOW = hudSvg('<path d="M12 4.5c2.1 2.5 3 4.8 3 7.2 0 2-1.3 3.6-3 3.6s-3-1.6-3-3.6c0-2.4.9-4.7 3-7.2z"/><path d="M9 12.2c-2.8.5-5 2.5-5 4.8 2.4.9 5.3.6 8-1.5"/><path d="M15 12.2c2.8.5 5 2.5 5 4.8-2.4.9-5.3.6-8-1.5"/><path d="M6 20h12"/>');
const ICON_WOODFISH = hudSvg('<path d="M4.5 13.5c0-4.2 3.6-7.5 8.2-7.5 4.2 0 7.3 2.8 7.3 6.8 0 3.7-3.1 6.2-7.3 6.2-4.6 0-8.2-1.9-8.2-5.5z"/><path d="M8.5 13h5.5"/><circle cx="14.5" cy="13" r="1"/><path d="M15 6l5-2.5"/>');
const ICON_BEADS = hudSvg('<circle cx="12" cy="5.5" r="1.8"/><circle cx="17" cy="8" r="1.4"/><circle cx="18.5" cy="13" r="1.4"/><circle cx="15.5" cy="17.5" r="1.4"/><circle cx="12" cy="19" r="1.8"/><circle cx="8.5" cy="17.5" r="1.4"/><circle cx="5.5" cy="13" r="1.4"/><circle cx="7" cy="8" r="1.4"/><path d="M12 20.8V23"/>');
const ICON_BLESSING = hudSvg('<path d="M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9L12 3z"/><path d="M18.5 16.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z"/>');

function formatRemainingMs(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

export class HudController {
  private readonly root: HTMLElement;
  private readonly cb: HudCallbacks;
  private readonly hudEl: HTMLElement;

  private readonly zoneLabelEl: HTMLElement;
  private readonly meritLabelEl: HTMLElement;
  private readonly catBook: HTMLButtonElement;
  private catLabel="";
  private waiting=false;
  private readonly copresenceBtn: HTMLButtonElement;
  private readonly muteBtn: HTMLButtonElement;
  private readonly mapBtn: HTMLButtonElement;
  private readonly journalBtn: HTMLButtonElement;
  private readonly focusBtn: HTMLButtonElement;
  private readonly settingsBtn: HTMLButtonElement;

  private readonly focusPillEl: HTMLElement;
  private readonly focusTextEl: HTMLElement;
  private readonly focusCancelBtn: HTMLButtonElement;
  private readonly recenterBtn: HTMLButtonElement;

  private readonly pondBackBtn: HTMLButtonElement;
  private readonly pondBarEl: HTMLElement;
  private readonly pondTossBtn: HTMLButtonElement;
  private readonly pondFeedBtn: HTMLButtonElement;
  private readonly pondWishBtn: HTMLButtonElement;

  private readonly chantBannerEl: HTMLElement;
  private readonly chantVerseEl: HTMLElement;
  private readonly chantMetaEl: HTMLElement;
  private readonly beatDotEl: HTMLElement;

  private readonly stationCtaBtn: HTMLButtonElement;
  private readonly dockEl: HTMLElement;
  private readonly joystickEl: HTMLElement;
  private readonly joystickKnobEl: HTMLElement;
  private readonly hintEl: HTMLElement;
  private readonly toastEl: HTMLElement;

  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private hintTimer: ReturnType<typeof setTimeout> | null = null;
  private activePondMode = false;
  private hasNearbyStation = false;
  private joystickHandler: ((dx: number, dz: number) => void) | undefined;
  private activePointerId: number | null = null;
  private readonly resetStick=()=>{
    if(this.activePointerId===null)return;
    this.activePointerId=null;
    this.joystickEl.removeAttribute("data-held");
    this.joystickKnobEl.style.transform="translate(0px, 0px)";
    this.joystickHandler?.(0,0);
  };

  private readonly onFirstInteract = (): void => {
    this.fadeHint();
  };

  constructor(root: HTMLElement, cb: HudCallbacks) {
    this.root = root;
    this.cb = cb;
    this.joystickHandler = cb.onJoystickMove;

    this.hudEl = document.createElement("div");
    this.hudEl.className = "ys-hud";
    this.hudEl.dataset.pondMode = "false";
    this.hudEl.innerHTML = `
      <header class="ys-top-bar">
        <div class="ys-top-left ys-glass-pill" data-hud-item>
          <button type="button" class="ys-seal" data-testid="hud-seasons-btn" aria-label="雍和拾音 · 四时同景" title="四时同景（T）" aria-keyshortcuts="T">雍和<br>拾音</button>
          <span class="ys-zone-block">
            <span class="ys-zone-name" id="ys-zone-name">银杏御道</span>
            <button type="button" class="ys-pair" data-testid="cat-book" aria-keyshortcuts="H" hidden>
              <span class="ys-paw-line">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M5 18C4 15 9 10 12 10S20 15 19 18C18 22 15 20 12 20S6 22 5 18"/>
                <ellipse cx="4.3" cy="10" rx="2.1" ry="3"/><ellipse cx="19.7" cy="10" rx="2.1" ry="3"/>
                <ellipse cx="9.15" cy="5.3" rx="2.35" ry="3.1"/><ellipse cx="14.85" cy="5.3" rx="2.35" ry="3.1"/>
              </svg>
              <span data-cat-name></span></span>
            </button>
          </span>
          <span class="ys-merit-chip" id="ys-merit-chip">福慧 0</span>
          <button type="button" class="ys-copresence-btn" data-testid="hud-copresence-btn" aria-label="切换虚拟访客人数或独行">
            闲游
          </button>
        </div>

        <nav class="ys-top-right ys-glass-pill" data-hud-item aria-label="主导览">
          <button type="button" class="ys-top-btn" id="ys-top-mute-btn" aria-label="静音切换" title="静音切换">
            <span class="ys-btn-icon" aria-hidden="true">${ICON_SOUND_ON}</span>
          </button>
          <button type="button" class="ys-top-btn" data-testid="hud-map-btn" aria-label="宫苑导览图">
            <span class="ys-btn-icon" aria-hidden="true">${ICON_MAP}</span>
            <span class="ys-btn-label">地图</span>
          </button>
          <button type="button" class="ys-top-btn" data-testid="hud-journal-btn" aria-label="游记与行者仪容">
            <span class="ys-btn-icon" aria-hidden="true">${ICON_JOURNAL}</span>
            <span class="ys-btn-label">游记</span>
          </button>
          <button type="button" class="ys-top-btn" id="ys-top-focus-btn" data-testid="hud-focus-btn" aria-label="一炷香">
            <span class="ys-btn-icon" aria-hidden="true">${ICON_FOCUS}</span>
            <span class="ys-btn-label">一炷香</span>
          </button>
          <button type="button" class="ys-top-btn" data-testid="hud-settings-btn" aria-label="天时与设置">
            <span class="ys-btn-icon" aria-hidden="true">${ICON_SETTINGS}</span>
            <span class="ys-btn-label">设置</span>
          </button>
        </nav>
      </header>

      <div class="ys-route" data-hud-item>
        <button type="button" id="echo-open" data-testid="echo-start" aria-label="拾音 · 沿路收集四种声音">
          ${ICON_CHIME}<span>拾音</span><span class="ys-notes" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
        </button>
        <button type="button" id="echo-pond" aria-label="去许愿池">${ICON_LOTUS}<span>许愿池</span></button>
        <button type="button" id="ys-ticket" data-testid="garden-ticket" aria-label="九宫游帖 · 集印与花窗点灯" title="九宫游帖（L）" aria-keyshortcuts="L">
          <svg class="ys-hud-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true">
            <rect x="2.5" y="2.5" width="19" height="19" rx="3"/><path d="M8.8 3v6H3m12.2-6v6H21M3 15h5.8v6m6.4 0v-6H21M12 6l6 6-6 6-6-6z"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/></svg>
          <span>游帖</span>
        </button>
      </div>
      <button type="button" id="inspect-bronzes" data-hud-item aria-label="正殿观像 · 近观三世佛" title="正殿观像 · V">${ICON_SHRINE}<span><i>正殿</i>观像</span></button>
      <button type="button" class="ys-photo" data-hud-item id="echo-photo" title="拍下此景 · P" aria-label="拍下此景">${ICON_CAMERA}</button>
      <button type="button" class="ys-pond-back" data-testid="pond-back-btn" data-hud-item hidden>
        ← 离池漫步
      </button>

      <div class="ys-signals">
        <div class="ys-timers">
          <div class="ys-focus-pill ys-glass-pill" id="ys-focus-pill" data-hud-item hidden>
            <span id="ys-focus-text">一炷香 · 25:00</span>
            <button type="button" class="ys-focus-cancel" id="ys-focus-cancel-btn" aria-label="结束专注">结束</button>
          </div>

          <button type="button" class="ys-recenter-btn" aria-label="回到身边" data-testid="recenter-btn" data-hud-item hidden>
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="1.6" fill="none"><path d="M3 9V4H8M16 4H21V9M21 15V20H16M8 20H3V15"/><circle cx="12" cy="12" r="4.3"/></svg><span>回到身边</span>
          </button>
        </div>
      <div class="ys-toast ys-glass-pill" id="ys-toast" role="status" aria-live="polite"></div>
      <aside class="ys-chant-banner ys-glass-pill" id="ys-chant-banner" data-hud-item hidden>
        <div class="ys-chant-verse" id="ys-chant-verse">观自在菩萨，行深般若波罗蜜多时</div>
        <div class="ys-chant-meta">
          <span id="ys-chant-meta-text">正殿课诵 · 连击 0</span>
          <span class="ys-beat-dot" id="ys-beat-dot" aria-hidden="true"></span>
        </div>
      </aside>
      </div>

      <button type="button" class="ys-station-cta" id="ys-station-cta" data-hud-item hidden></button>

      <div class="ys-joystick" data-testid="mobile-joystick" data-hud-item role="group" aria-label="漫步方向摇杆">
        <svg class="ys-delimiters" viewBox="0 0 88 88" fill="none" aria-hidden="true">
          <circle cx="44" cy="44" r="34" stroke="currentColor" stroke-opacity=".37" stroke-dasharray="1 3.45" stroke-width="3"/>
          <circle cx="44" cy="44" r="25.5" stroke="currentColor" stroke-opacity=".27" stroke-width="1"/>
          <path fill="currentColor" d="M44 4l4 6-4 6-4-6ZM44 72l4 6-4 6-4-6ZM4 44l6-4 6 4-6 4ZM72 44l6-4 6 4-6 4Z"/>
        </svg>
        <div class="ys-joystick-knob" id="ys-joystick-knob"></div>
      </div>

      <nav class="ys-dock ys-glass-pill" id="ys-dock" data-hud-item aria-label="随行动作与视角">
        <button type="button" class="ys-dock-btn" data-testid="dock-greet-btn" aria-label="合十问候" title="合十问候">
          <span class="ys-btn-icon" aria-hidden="true">${ICON_GREET}</span>
          <span class="ys-btn-label">合十</span>
        </button>
        <button type="button" class="ys-dock-btn" data-testid="dock-bow-btn" aria-label="虔诚礼拜" title="虔诚礼拜">
          <span class="ys-btn-icon" aria-hidden="true">${ICON_BOW}</span>
          <span class="ys-btn-label">礼拜</span>
        </button>
        <button type="button" class="ys-dock-btn" data-testid="dock-woodfish-btn" aria-label="随行木鱼与颂钵" title="随行木鱼">
          <span class="ys-btn-icon" aria-hidden="true">${ICON_WOODFISH}</span>
          <span class="ys-btn-label">木鱼</span>
        </button>
        <button type="button" class="ys-dock-btn" data-testid="dock-beads-btn" aria-label="百八念珠拨珠" title="百八念珠">
          <span class="ys-btn-icon" aria-hidden="true">${ICON_BEADS}</span>
          <span class="ys-btn-label">念珠</span>
        </button>
        <button type="button" class="ys-dock-btn is-accent" data-testid="dock-blessing-btn" aria-label="遥祝一点微光" title="遥祝微光">
          <span class="ys-btn-icon" aria-hidden="true">${ICON_BLESSING}</span>
          <span class="ys-btn-label">遥祝</span>
        </button>
        <button type="button" class="ys-dock-btn" id="ys-view" data-testid="dock-view-btn" aria-label="第一人称漫步"
          aria-pressed="false" aria-keyshortcuts="F" title="切换到第一人称 · F">
          <span class="ys-btn-icon" aria-hidden="true">${ICON_GAZE}</span>
          <span class="ys-btn-label">视角</span>
        </button>
      </nav>

      <div class="ys-pond-bar ys-glass-pill" id="ys-pond-bar" data-hud-item hidden>
        <button type="button" class="ys-pond-btn ys-btn-gold" data-testid="pond-toss-btn">
          投币 (10)
        </button>
        <button type="button" class="ys-pond-btn" data-testid="pond-feed-btn">
          喂鱼
        </button>
        <button type="button" class="ys-pond-btn ys-btn-primary" data-testid="pond-wish-btn">
          放灯
        </button>
      </div>

      <div class="ys-control-hint ys-glass-pill" id="ys-control-hint">
        点击地面或用 WASD 漫步　·　拖动转向　·　F 切换视角　·　L 打开游帖
      </div>

    `;

    this.root.appendChild(this.hudEl);
    this.hudEl.querySelector("#inspect-bronzes")!.addEventListener("click", cb.onInspect);
    this.hudEl.querySelector("#echo-open")!.addEventListener("click", cb.onJourney);
    this.hudEl.querySelector("#echo-photo")!.addEventListener("click", cb.onPicture);
    this.hudEl.querySelector(".ys-seal")!.addEventListener("click",cb.onSeasons);
    const view=this.hudEl.querySelector<HTMLButtonElement>("#ys-view")!;
    view.addEventListener("click",()=>{
      const first=cb.onView();
      view.setAttribute("aria-pressed",String(first));
      view.title=first?"返回跟随视角 · F":"切换到第一人称 · F";
      view.querySelector(".ys-btn-label")!.textContent=first?"跟随":"视角";
    });
    this.hudEl.querySelector("#ys-ticket")!.addEventListener("click", cb.onTicket);
    this.hudEl.querySelector("#echo-pond")!.addEventListener("click", cb.onVisitPond);

    this.zoneLabelEl = this.hudEl.querySelector("#ys-zone-name")!;
    this.catBook=this.hudEl.querySelector(".ys-pair")!;
    this.catBook.onclick=()=>cb.onPairBook?.();
    this.meritLabelEl = this.hudEl.querySelector("#ys-merit-chip")!;
    this.copresenceBtn = this.hudEl.querySelector('[data-testid="hud-copresence-btn"]')!;
    this.muteBtn = this.hudEl.querySelector("#ys-top-mute-btn")!;
    this.mapBtn = this.hudEl.querySelector('[data-testid="hud-map-btn"]')!;
    this.journalBtn = this.hudEl.querySelector('[data-testid="hud-journal-btn"]')!;
    this.focusBtn = this.hudEl.querySelector('[data-testid="hud-focus-btn"]')!;
    this.settingsBtn = this.hudEl.querySelector('[data-testid="hud-settings-btn"]')!;

    this.focusPillEl = this.hudEl.querySelector("#ys-focus-pill")!;
    this.focusTextEl = this.hudEl.querySelector("#ys-focus-text")!;
    this.focusCancelBtn = this.hudEl.querySelector("#ys-focus-cancel-btn")!;
    this.recenterBtn = this.hudEl.querySelector('[data-testid="recenter-btn"]')!;

    this.pondBackBtn = this.hudEl.querySelector('[data-testid="pond-back-btn"]')!;
    this.pondBarEl = this.hudEl.querySelector("#ys-pond-bar")!;
    this.pondTossBtn = this.hudEl.querySelector('[data-testid="pond-toss-btn"]')!;
    this.pondFeedBtn = this.hudEl.querySelector('[data-testid="pond-feed-btn"]')!;
    this.pondWishBtn = this.hudEl.querySelector('[data-testid="pond-wish-btn"]')!;

    this.chantBannerEl = this.hudEl.querySelector("#ys-chant-banner")!;
    this.chantVerseEl = this.hudEl.querySelector("#ys-chant-verse")!;
    this.chantMetaEl = this.hudEl.querySelector("#ys-chant-meta-text")!;
    this.beatDotEl = this.hudEl.querySelector("#ys-beat-dot")!;

    this.stationCtaBtn = this.hudEl.querySelector("#ys-station-cta")!;
    this.dockEl = this.hudEl.querySelector("#ys-dock")!;
    this.joystickEl = this.hudEl.querySelector('[data-testid="mobile-joystick"]')!;
    this.joystickKnobEl = this.hudEl.querySelector("#ys-joystick-knob")!;
    this.hintEl = this.hudEl.querySelector("#ys-control-hint")!;
    this.toastEl = this.hudEl.querySelector("#ys-toast")!;

    this.bindEvents();
    this.hintTimer = setTimeout(() => this.fadeHint(), 6500);
    window.addEventListener("keydown", this.onFirstInteract, { once: true });
    window.addEventListener("pointerdown", this.onFirstInteract, { once: true });
  }

  private fadeHint(): void {
    this.hintEl.classList.add("is-faded");
  }

  setJoystickHandler(handler: (dx: number, dz: number) => void): void {
    this.joystickHandler = handler;
  }

  private bindEvents(): void {
    this.copresenceBtn.addEventListener("click", () => this.cb.onCycleCoPresence());
    this.muteBtn.addEventListener("click", () => this.cb.onToggleMute?.());
    this.mapBtn.addEventListener("click", () => this.cb.onOpenMap());
    this.journalBtn.addEventListener("click", () => this.cb.onOpenJournal("discoveries"));
    this.focusBtn.addEventListener("click", () => this.cb.onOpenFocus());
    this.settingsBtn.addEventListener("click", () => this.cb.onOpenSettings());

    this.focusCancelBtn.addEventListener("click", () => this.cb.onCancelFocus());
    this.recenterBtn.addEventListener("click", () => this.cb.onRecenterCamera());

    this.pondBackBtn.addEventListener("click", () => this.cb.onExitPond());
    this.pondTossBtn.addEventListener("click", () => this.cb.onPondToss());
    this.pondFeedBtn.addEventListener("click", () => this.cb.onPondFeed());
    this.pondWishBtn.addEventListener("click", () => this.cb.onPondWish());

    this.stationCtaBtn.addEventListener("click", () => this.cb.onActivateNearbyStation());

    this.hudEl.querySelector('[data-testid="dock-greet-btn"]')?.addEventListener("click", () => {
      this.cb.onGreet();
    });
    this.hudEl.querySelector('[data-testid="dock-bow-btn"]')?.addEventListener("click", () => {
      this.cb.onBow();
    });
    this.hudEl.querySelector('[data-testid="dock-woodfish-btn"]')?.addEventListener("click", () => {
      this.cb.onOpenWoodfish();
    });
    this.hudEl.querySelector('[data-testid="dock-beads-btn"]')?.addEventListener("click", () => {
      this.cb.onOpenBeads();
    });
    this.hudEl.querySelector('[data-testid="dock-blessing-btn"]')?.addEventListener("click", () => {
      this.cb.onSendBlessing();
    });

    const updateStick = (clientX: number, clientY: number): void => {
      const rect = this.joystickEl.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxR = Math.max(20, rect.width * 0.34);
      const rawDx = clientX - cx;
      const rawDy = clientY - cy;
      const dist = Math.hypot(rawDx, rawDy);
      const clampedDist = Math.min(maxR, dist);
      const angle = dist > 0.001 ? Math.atan2(rawDy, rawDx) : 0;
      const kx = Math.cos(angle) * clampedDist;
      const ky = Math.sin(angle) * clampedDist;
      this.joystickKnobEl.style.transform = `translate(${kx.toFixed(1)}px, ${ky.toFixed(1)}px)`;

      const nx = dist > 2 ? kx / maxR : 0;
      const nz = dist > 2 ? ky / maxR : 0;
      this.joystickHandler?.(nx, nz);
    };

    this.joystickEl.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if(this.activePointerId!==null)return;
      this.activePointerId = e.pointerId;
      this.joystickEl.dataset.held="";
      try {
        this.joystickEl.setPointerCapture(e.pointerId);
      } catch {
        // ignore synthetic events without active pointer capture
      }
      updateStick(e.clientX, e.clientY);
    });

    this.joystickEl.addEventListener("pointermove", (e) => {
      if (this.activePointerId !== e.pointerId) return;
      e.preventDefault();
      updateStick(e.clientX, e.clientY);
    });

    this.joystickEl.addEventListener("pointerup", (e) => {
      if (this.activePointerId !== e.pointerId) return;
      this.resetStick();
    });

    const release=(e:PointerEvent)=>{
      if(e.pointerId===this.activePointerId)this.resetStick();
    };
    this.joystickEl.addEventListener("pointercancel",release);
    this.joystickEl.addEventListener("lostpointercapture",release);
    window.addEventListener("blur",this.resetStick);
    window.addEventListener("resize",this.resetStick);
  }

  update(view: HudUpdateView): void {
    this.root.dataset.hall=String(view.zone==="main_hall_sutra");
    const zoneDef = SCENIC_ZONES[view.zone];
    this.zoneLabelEl.textContent = zoneDef ? zoneDef.shortName : "雍和静境";
    this.meritLabelEl.textContent = `福慧 ${view.merit}`;


    this.showTravelers(view.coPresenceMode, view.realCount);
    this.hudEl.querySelectorAll(".ys-notes i").forEach((n,i)=>n.classList.toggle("heard",i<view.score));
    this.hudEl.querySelector("#echo-open span")!.textContent = view.score === 4 ? "听曲" : "拾音";

    const iconEl = this.muteBtn.querySelector(".ys-btn-icon");
    if (iconEl) iconEl.innerHTML = view.muted ? ICON_SOUND_OFF : ICON_SOUND_ON;

    this.pondTossBtn.textContent = `投币 (${view.coins})`;

    const isNightTheme = view.timeOfDay === "dusk" || view.timeOfDay === "night";
    document.documentElement.dataset.theme = isNightTheme ? "night" : "day";
    document.documentElement.dataset.tod = view.timeOfDay;
  }

  guestAlias = "";

  showTravelers(mode:CoPresenceMode, realCount:number):void {
    this.copresenceBtn.textContent = mode === "solo" || !realCount
      ? CO_PRESENCE_MODE_SHORT[mode] : `同游 ${realCount}`;
    this.copresenceBtn.title = mode === "solo" ? "独行 · 暂停同游" : `虚拟访客 ${mode==="sparse"?12:24} · 其他玩家 ${realCount}` +
      (this.guestAlias && realCount ? ` · 本次游名 ${this.guestAlias}` : "");
  }

  clearDiscovery(){
    if(this.toastEl.classList.contains("is-discovery")){
      if(this.toastTimer)clearTimeout(this.toastTimer);
      this.toastEl.classList.remove("is-visible");
    }
  }

  showDiscovery(title:string,reward:number,seal:string,note?:string){
    this.showToast(`新见闻「${title}」 · +${reward} 福慧${note ? `（${note}）` : ""}`,true);
    if(note)return;
    // Keep one live announcement across rotation. At phone width the
    // reverse of the same label carries a two-character seal.
    const content=document.createElement("span");
    content.textContent=this.toastEl.textContent;
    const tag=document.createElement("span");
    tag.className="ys-bookmark";
    tag.setAttribute("aria-hidden","true");
    for(const label of [seal,title,"福慧","+"+reward]){
      const piece=document.createElement("b");
      piece.textContent=label;
      tag.append(piece);
    }
    this.toastEl.replaceChildren(content,tag);
  }

  markTicket(value:boolean){
    const button=this.hudEl.querySelector<HTMLButtonElement>("#ys-ticket")!;
    button.dataset.prize=String(value);
    button.title=value?"游帖里有新印记（L）":"九宫游帖（L）";
  }

  showToast(message: string, isDiscovery = false): void {
    this.toastEl.textContent = message;
    this.toastEl.classList.toggle("is-discovery", isDiscovery);
    this.toastEl.classList.add("is-visible");
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.toastEl.classList.remove("is-visible");
    }, isDiscovery ? 3600 : 2500);
  }

  setPondMode(active: boolean, coins: number): void {
    if(!active&&this.activePondMode)this.clearDiscovery();
    this.activePondMode = active;
    this.hudEl.dataset.pondMode = active ? "true" : "false";
    this.pondBackBtn.hidden = !active;
    this.pondBarEl.hidden = !active;
    this.dockEl.hidden = active;
    this.joystickEl.hidden = active;
    if (active) {
      this.resetStick();
      this.stationCtaBtn.hidden = true;
    } else if (this.hasNearbyStation) {
      this.stationCtaBtn.hidden = false;
    }
    this.pondTossBtn.textContent = `投币 (${coins})`;
  }

  setChantingState(chanting: ChantingState, insideMainHall: boolean): void {
    const show = insideMainHall && !this.activePondMode;
    if(this.chantBannerEl.hidden===show)this.chantBannerEl.hidden=!show;
    if (!show) return;
    if(this.chantVerseEl.textContent!==chanting.currentVerse.line)this.chantVerseEl.textContent=chanting.currentVerse.line;
    const mark=`正殿课诵 · 连击 ${chanting.resonanceStreak}`;
    if(this.chantMetaEl.textContent!==mark)this.chantMetaEl.textContent=mark;
    const pulse = chanting.beatPhase < 0.22;
    this.beatDotEl.classList.toggle("is-pulse", pulse);
  }

  company(name:string,waiting:boolean){
    if(name===this.catLabel&&this.waiting===waiting)return;
    this.catLabel=name;this.waiting=waiting;
    this.root.toggleAttribute("data-cat-walk",!!name);
    const wasHidden=this.catBook.hidden;
    this.catBook.hidden=!name;
    if(!name){this.catBook.before(this.zoneLabelEl);return}
    if(wasHidden)this.catBook.prepend(this.zoneLabelEl);
    const label=name+(waiting?"等候":"同行");
    this.catBook.querySelector("[data-cat-name]")!.textContent=label;
    const title=name+(waiting?"在门外等你":"在你身边")+" · 查看同行足迹";
    this.catBook.title=title+"（H）";
    this.catBook.setAttribute("aria-label",title);
  }

  setNearbyStation(station: WorldStationDef | null): void {
    this.hasNearbyStation = Boolean(station);
    this.stationCtaBtn.textContent=station?.label??"";
    this.stationCtaBtn.hidden=!station||this.activePondMode;
  }

  setCameraDetached(detached: boolean): void {
    this.recenterBtn.hidden = !detached;
  }

  setFocusState(focus: FocusState): void {
    this.focusPillEl.hidden = !focus.active;
    if (focus.active) {
      this.focusTextEl.textContent = `${focus.label} · ${formatRemainingMs(focus.remainingMs)}`;
    }
  }

  computeUnobstructedRatio(): number {
    const vw = Math.max(1, window.innerWidth);
    const vh = Math.max(1, window.innerHeight);
    const viewportArea = vw * vh;

    const candidates = this.hudEl.querySelectorAll<HTMLElement>("[data-hud-item]");
    const rects: Rect2D[] = [];
    for (const el of candidates) {
      if (el.hidden) continue;
      const style = window.getComputedStyle(el);
      if (
        style.display === "none" ||
        style.visibility === "hidden" ||
        Number.parseFloat(style.opacity || "1") <= 0.01
      ) {
        continue;
      }
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      const left = Math.max(0, Math.min(vw, r.left));
      const right = Math.max(0, Math.min(vw, r.right));
      const top = Math.max(0, Math.min(vh, r.top));
      const bottom = Math.max(0, Math.min(vh, r.bottom));
      if (right > left && bottom > top) {
        rects.push({ left, top, right, bottom });
      }
    }

    const unionArea = computeRectUnionArea(rects);
    return Number(Math.max(0, Math.min(1, 1 - unionArea / viewportArea)).toFixed(4));
  }

  dispose(): void {
    window.removeEventListener("blur",this.resetStick);
    window.removeEventListener("resize",this.resetStick);
    if (this.toastTimer) clearTimeout(this.toastTimer);
    if (this.hintTimer) clearTimeout(this.hintTimer);
    window.removeEventListener("keydown", this.onFirstInteract);
    window.removeEventListener("pointerdown", this.onFirstInteract);
    this.hudEl.remove();
  }
}
