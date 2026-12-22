import {restoreLanterns} from "../rituals/nineLanterns";
import {readCloud} from "../rituals/sunThread";
import { restoreTeaLeaves } from "../rituals/teaService";
import { restoreBook } from "../rituals/gardenPress";
import { restoreImpression } from "../rituals/tactileRituals";
import { generateEphemeralPresenceId } from "./presenceSync";
import { getBeijingParts } from "../calendar/beijingCalendar";
import { restoreDisplay } from "../rituals/northernArts";
import { DISCOVERY_BY_ID, type DiscoveryId } from "../data/discoveries";
import { KOI_DEFAULT_NAMES, KOI_HATCH_THRESHOLDS, KOI_VARIETY_ORDER } from "../data/koiNames";
import { getRankForMerit, getRankProgress, getNextRank } from "../data/ranks";
import { BEAD_ROUND_TOTAL, isValidBeadMaterial } from "../rituals/prayerBeads";
import type {
  AtmosphereMode,
  CoPresenceMode,
  FocusDurationMin,
  FocusTimerRecord,
  FortuneRecord,
  HallKey,
  KoiRecord,
  QualitySetting,
  RankDef,
  SanctuaryWishRecord,
  SanctuaryWorldState,
  Season,
  TimeOfDay,
  UserSettings,
  WeatherType,
  ZoneId,
} from "../types/sanctuary";
import { createInitialStudioState, sanitizeStudioState } from "./avatarStudio";

export const SANCTUARY_DB_NAME = "YongheEchoWorld";
export const SANCTUARY_DB_VERSION = 1;
export const WISH_DB_NAME = "YongheEchoWishBook";
export const WISH_DB_VERSION = 1;

export const STORE_WORLD = "worldState";
export const STORE_WISHES = "privateWishes";

export const COIN_START = 10;
export const COIN_CAP = 12;
export const COIN_REGEN_MS = 45_000;
export const WISH_FLOAT_MS = 3 * 86_400_000;
export const MAX_KOI = 9;
export const TOTAL_BUTTER_LAMPS = 7;

const VALID_ZONE_IDS: ReadonlySet<ZoneId> = new Set([
  "south_ginkgo_avenue",
  "southeast_pine_tea",
  "southwest_willow_lotus",
  "jade_river_bridge",
  "courtyard_cloister",
  "east_tianji_garden",
  "main_hall_sutra",
  "northwest_stele_bamboo",
  "yongyou_hall", "falun_hall", "wanfu_pavilion",
]);

const VALID_QUALITY_SETTINGS: ReadonlySet<QualitySetting> = new Set([
  "auto",
  "high",
  "balanced",
  "mobile",
]);

const VALID_TIME_OF_DAY: ReadonlySet<TimeOfDay> = new Set([
  "dawn",
  "noon",
  "dusk",
  "night",
]);

const VALID_WEATHER: ReadonlySet<WeatherType> = new Set([
  "sunny",
  "breeze",
  "rain",
  "snow",
  "mist",
]);

const VALID_SEASON: ReadonlySet<Season> = new Set([
  "spring",
  "summer",
  "autumn",
  "winter",
]);

const VALID_ATMOSPHERE: ReadonlySet<AtmosphereMode> = new Set([
  "sunlit",
  "live",
  "custom",
]);

const VALID_COPRESENCE: ReadonlySet<CoPresenceMode> = new Set([
  "sparse",
  "festive",
  "solo",
]);

export function isValidZoneId(v: unknown): v is ZoneId {
  return typeof v === "string" && VALID_ZONE_IDS.has(v as ZoneId);
}

export function createDefaultSettings(): UserSettings {
  return {
    atmosphereMode: "sunlit",
    season: "autumn",
    weather: "sunny",
    paper:"vermilion",umbrella:true,
    timeOfDay: "noon",
    quality: "auto",
    reduceMotion: typeof matchMedia==="function" && matchMedia("(prefers-reduced-motion: reduce)").matches,
    audio: {
      muted: false,
      master: 0.72,
      ambience: 0.62,
      music: 0.34,
      chanting: 0.74,
      sfx: 0.82,
    },
  };
}

export function createInitialKoi(dateKey: string, nowMs: number): KoiRecord[] {
  return [0, 1, 2].map((i) => ({
    id: `koi-${i + 1}`,
    variety: KOI_VARIETY_ORDER[i],
    name: KOI_DEFAULT_NAMES[i],
    size: Number((0.64 + i * 0.08).toFixed(3)),
    feedCount: 0,
    birthdayDateKey: dateKey,
    createdAtMs: nowMs,
  }));
}

export function createDefaultWorldState(
  dateKey: string = getBeijingParts().dateKey,
  nowMs: number = Date.now(),
): SanctuaryWorldState {
  return {
    schemaVersion: 3,
    createdAtMs: nowMs,
    lastActiveAtMs: nowMs,
    lastVisitDateKey: dateKey,
    streak: 1,
    merit: 0,
    coins: COIN_START,
    visibleRegenMs: 0,
    combo: 0,
    bestCombo: 0,
    currentZone: "south_ginkgo_avenue",
    visitedZones: ["south_ginkgo_avenue"],
    discoveries: { realm_archway: nowMs },
    talkedNpcs: [],
    pettedCats: [],
    litLamps: [true, false, false, true, false, false, false],
    incenseLitCount: 0,
    incenseActiveUntilMs: 0,
    sevenWheelsCount: 0,
    bellRings: 0,
    drumBeats: 0,
    chantOnBeatTotal: 0,
    chantBestStreak: 0,
    steleRubProgress: 0,
    steleCompletedCount: 0,
    leavesScattered: 0,
    teaBrewCount: 0,
    lanternGame: restoreLanterns(null),
    teaLeaves: restoreTeaLeaves(null),
    beadCount: 0,
    beadRounds: 0,
    beadMaterial: "sandalwood",
    blessingsSent: 0,
    coPresenceMode: "sparse",
    studio: createInitialStudioState(),
    todayFortunes: {},
    fortuneHistory: [],
    koi: createInitialKoi(dateKey, nowMs),
    focus: null,
    settings: createDefaultSettings(),
    stats: {
      coinsThrown: 0,
      bowlHits: 0,
      wishesMade: 0,
      wishesFulfilled: 0,
      feedCount: 0,
      skyLanterns: 0,
      beadsTotal: 0,
      greetingsSent: 0,
      bowsSent: 0,
    },
  };
}

export function applyCoinRegen(
  state: SanctuaryWorldState,
  nowMs: number = Date.now(),
): number {
  const prevMs = Number.isFinite(state.lastActiveAtMs) ? state.lastActiveAtMs : nowMs;
  const elapsed = Math.max(0, nowMs - prevMs);
  state.lastActiveAtMs = nowMs;

  if (state.coins >= COIN_CAP) {
    state.visibleRegenMs = 0;
    return 0;
  }

  const totalRegenMs = Math.max(0, state.visibleRegenMs) + elapsed;
  const gained = Math.floor(totalRegenMs / COIN_REGEN_MS);
  if (gained > 0) {
    state.coins = Math.min(COIN_CAP, state.coins + gained);
    state.visibleRegenMs = state.coins >= COIN_CAP ? 0 : totalRegenMs % COIN_REGEN_MS;
  } else {
    state.visibleRegenMs = totalRegenMs;
  }
  return gained;
}

export function syncKoiPopulation(
  state: SanctuaryWorldState,
  dateKey: string,
  nowMs: number,
): number {
  let hatched = 0;
  while (state.koi.length < MAX_KOI) {
    const nextIdx = state.koi.length;
    const threshold = KOI_HATCH_THRESHOLDS[nextIdx];
    if (threshold === undefined || state.merit < threshold) break;
    state.koi.push({
      id: `koi-${nextIdx + 1}`,
      variety: KOI_VARIETY_ORDER[nextIdx % KOI_VARIETY_ORDER.length],
      name: KOI_DEFAULT_NAMES[nextIdx] ?? `福鲤${nextIdx + 1}`,
      size: 0.62,
      feedCount: 0,
      birthdayDateKey: dateKey,
      createdAtMs: nowMs,
    });
    hatched += 1;
  }
  return hatched;
}

export function scatterFeed(state:SanctuaryWorldState,now=Date.now()){
  state.stats.feedCount++;
  const before=state.koi.length;
  for(const k of state.koi){
    k.feedCount=Math.min(99999,k.feedCount+1);
    if(k.size<1.45)k.size=Math.min(1.45,Math.round((k.size+.015)*1000)/1000);
  }
  addWorldMerit(state,1,now);
  return state.koi.length-before;
}

export function unlockDiscovery(
  state: SanctuaryWorldState,
  id: DiscoveryId,
  nowMs: number = Date.now(),
): { unlocked: boolean; reward: number; title: string } {
  const def = DISCOVERY_BY_ID[id];
  if (!def) {
    return { unlocked: false, reward: 0, title: String(id) };
  }
  if (state.discoveries[id]) {
    return { unlocked: false, reward: 0, title: def.title };
  }
  state.discoveries[id] = nowMs;
  state.merit = Math.min(10_000_000, state.merit + def.meritReward);
  syncKoiPopulation(state, getBeijingParts(nowMs).dateKey, nowMs);
  return { unlocked: true, reward: def.meritReward, title: def.title };
}

export function addWorldMerit(
  state: SanctuaryWorldState,
  amount: number,
  nowMs: number = Date.now(),
): number {
  if (!Number.isFinite(amount)) return state.merit;
  const delta = Math.max(0, Math.round(amount));
  if (delta <= 0) return state.merit;
  state.merit = Math.min(10_000_000, state.merit + delta);
  syncKoiPopulation(state, getBeijingParts(nowMs).dateKey, nowMs);
  return state.merit;
}

// The sound walk, prayer beads and tea already grant their own rewards.
// Record the day these seals entered the album, including older saves.
// Do not issue points, repeat a sound, or change any original dates.
export function collectKeepsakes(state:SanctuaryWorldState,nowMs=Date.now()){
  const book=state.discoveries;
  if(state.beadRounds>0)book.strand||=nowMs;
  if(state.echoScore?.length===4)book.listening||=nowMs;
  if(state.teaLeaves?.length===3&&state.teaLeaves.every(Boolean))book.three_teas||=nowMs;
}

export function countDiscoveries(state: SanctuaryWorldState): number {
  return Object.keys(state.discoveries).filter((k) =>
    Boolean(state.discoveries[k as DiscoveryId]),
  ).length;
}

export function getWorldRank(merit: number): {
  current: RankDef;
  next: RankDef | null;
  progress: number;
} {
  return {
    current: getRankForMerit(merit),
    next: getNextRank(merit),
    progress: getRankProgress(merit),
  };
}

function clampNonNegInt(v: unknown, fallback = 0, max = 1_000_000): number {
  return typeof v === "number" && Number.isFinite(v)
    ? Math.max(0, Math.min(max, Math.round(v)))
    : fallback;
}

function clampUnit(v: unknown, fallback: number): number {
  return typeof v === "number" && Number.isFinite(v)
    ? Math.max(0, Math.min(1, v))
    : fallback;
}

function sanitizeFocus(raw: unknown): FocusTimerRecord | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const cand = raw as Record<string, unknown>;
  const dur = cand.durationMin;
  if (dur !== 10 && dur !== 25 && dur !== 45) return null;
  if (typeof cand.startedAtMs !== "number" || !Number.isFinite(cand.startedAtMs)) return null;
  if (typeof cand.endsAtMs !== "number" || !Number.isFinite(cand.endsAtMs)) return null;
  const kind = cand.kind === "tea" ? "tea" : "incense";
  const label =
    typeof cand.label === "string" && cand.label.trim().length > 0
      ? cand.label.slice(0, 32)
      : kind === "tea"
        ? "松风一盏茶"
        : "一炷香静坐";
  return {
    durationMin: dur as FocusDurationMin,
    startedAtMs: cand.startedAtMs,
    endsAtMs: cand.endsAtMs,
    label,
    kind,
  };
}

function normalizeLegacyFortuneText(raw: string): string {
  return raw
    .replace(/\u4e0a\u4e0a\u7b7e/g, "上上签")
    .replace(/\u4e0b\u7b7e/g, "下签")
    .replace(/\u7b7e/g, "签");
}

function sanitizeFortuneRecord(raw: unknown): FortuneRecord | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const c = raw as Record<string, unknown>;
  if (c.hallKey !== "career" && c.hallKey !== "love" && c.hallKey !== "luck") return null;
  if (typeof c.lotId !== "string" || typeof c.title !== "string") return null;
  return {
    id: typeof c.id === "string" ? c.id.slice(0, 48) : `${c.hallKey}-${Date.now()}`,
    hallKey: c.hallKey,
    lotId: c.lotId.slice(0, 32),
    lotNumber:
      typeof c.lotNumber === "string"
        ? normalizeLegacyFortuneText(c.lotNumber).slice(0, 24)
        : "第一签",
    grade:
      typeof c.grade === "string"
        ? normalizeLegacyFortuneText(c.grade).slice(0, 16)
        : "中吉",
    title: c.title.slice(0, 32),
    hexagramNumber:
      typeof c.hexagramNumber === "number" && Number.isFinite(c.hexagramNumber)
        ? Math.max(1, Math.min(64, Math.trunc(c.hexagramNumber)))
        : 1,
    drawnAtMs:
      typeof c.drawnAtMs === "number" && Number.isFinite(c.drawnAtMs)
        ? c.drawnAtMs
        : 0,
  };
}

export function sanitizeWorldState(
  raw: unknown,
  nowMs: number = Date.now(),
): SanctuaryWorldState {
  const dateKey = getBeijingParts(nowMs).dateKey;
  const def = createDefaultWorldState(dateKey, nowMs);
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return def;

  const r = raw as Record<string, unknown>;

  const visitedZones = Array.isArray(r.visitedZones)
    ? Array.from(new Set(r.visitedZones.filter(isValidZoneId)))
    : def.visitedZones;
  if (!visitedZones.includes("south_ginkgo_avenue")) {
    visitedZones.unshift("south_ginkgo_avenue");
  }

  const litLamps =
    Array.isArray(r.litLamps) && r.litLamps.length === TOTAL_BUTTER_LAMPS
      ? r.litLamps.map(Boolean)
      : def.litLamps;

  const discoveries: Partial<Record<DiscoveryId, number>> = { realm_archway: nowMs };
  if (r.discoveries && typeof r.discoveries === "object" && !Array.isArray(r.discoveries)) {
    const rawDisc = r.discoveries as Record<string, unknown>;
    for (const key of Object.keys(DISCOVERY_BY_ID) as DiscoveryId[]) {
      const val = rawDisc[key];
      if (typeof val === "number" && Number.isFinite(val) && val > 0 && val <= 253402185599999) {
        discoveries[key] = val;
      }
    }
  }

  const rawSettings = (
    r.settings && typeof r.settings === "object" && !Array.isArray(r.settings)
      ? r.settings
      : {}
  ) as Record<string, unknown>;
  const rawAudio = (
    rawSettings.audio && typeof rawSettings.audio === "object" && !Array.isArray(rawSettings.audio)
      ? rawSettings.audio
      : {}
  ) as Record<string, unknown>;

  const settings: UserSettings = {
    atmosphereMode: VALID_ATMOSPHERE.has(rawSettings.atmosphereMode as AtmosphereMode)
      ? (rawSettings.atmosphereMode as AtmosphereMode)
      : def.settings.atmosphereMode,
    season: VALID_SEASON.has(rawSettings.season as Season)
      ? (rawSettings.season as Season)
      : def.settings.season,
    weather: VALID_WEATHER.has(rawSettings.weather as WeatherType)
      ? (rawSettings.weather as WeatherType)
      : def.settings.weather,
    paper:rawSettings.paper==="pine"||rawSettings.paper==="honey"?rawSettings.paper:"vermilion",
    umbrella:typeof rawSettings.umbrella==="boolean"?rawSettings.umbrella:true,
    timeOfDay: VALID_TIME_OF_DAY.has(rawSettings.timeOfDay as TimeOfDay)
      ? (rawSettings.timeOfDay as TimeOfDay)
      : def.settings.timeOfDay,
    quality: VALID_QUALITY_SETTINGS.has(rawSettings.quality as QualitySetting)
      ? (rawSettings.quality as QualitySetting)
      : def.settings.quality,
    reduceMotion: typeof rawSettings.reduceMotion==="boolean" ? rawSettings.reduceMotion : def.settings.reduceMotion,
    audio: {
      muted: Boolean(rawAudio.muted),
      master: clampUnit(rawAudio.master, def.settings.audio.master),
      ambience: clampUnit(rawAudio.ambience, def.settings.audio.ambience),
      music: clampUnit(rawAudio.music, def.settings.audio.music),
      chanting: clampUnit(rawAudio.chanting, def.settings.audio.chanting),
      sfx: clampUnit(rawAudio.sfx, def.settings.audio.sfx),
    },
  };

  const rawStats = (
    r.stats && typeof r.stats === "object" && !Array.isArray(r.stats) ? r.stats : {}
  ) as Record<string, unknown>;

  const rawToday = (
    r.todayFortunes && typeof r.todayFortunes === "object" && !Array.isArray(r.todayFortunes)
      ? r.todayFortunes
      : {}
  ) as Record<string, unknown>;
  const todayFortunes: Partial<Record<HallKey, FortuneRecord>> = {};
  for (const hk of ["career", "love", "luck"] as const) {
    const rec = sanitizeFortuneRecord(rawToday[hk]);
    if (rec) todayFortunes[hk] = rec;
  }

  const fortuneHistory = Array.isArray(r.fortuneHistory)
    ? r.fortuneHistory
        .map((item) => sanitizeFortuneRecord(item))
        .filter((item): item is FortuneRecord => item !== null)
        .slice(0, 60)
    : [];

  const koi: KoiRecord[] =
    Array.isArray(r.koi) && r.koi.length > 0
      ? r.koi
          .filter((k): k is Record<string, unknown> => Boolean(k && typeof k === "object"))
          .slice(0, MAX_KOI)
          .map((k, idx) => ({
            id: typeof k.id === "string" ? k.id.slice(0, 24) : `koi-${idx + 1}`,
            variety:
              k.variety === "kohaku" ||
              k.variety === "sanke" ||
              k.variety === "ogon" ||
              k.variety === "showa"
                ? k.variety
                : KOI_VARIETY_ORDER[idx % KOI_VARIETY_ORDER.length],
            name:
              typeof k.name === "string" && k.name.trim().length > 0
                ? sanitizeWishText(k.name).slice(0, 12) || KOI_DEFAULT_NAMES[idx % KOI_DEFAULT_NAMES.length]
                : KOI_DEFAULT_NAMES[idx % KOI_DEFAULT_NAMES.length],
            size:
              typeof k.size === "number" && Number.isFinite(k.size)
                ? Math.max(0.5, Math.min(1.5, k.size))
                : 0.68,
            feedCount: clampNonNegInt(k.feedCount, 0, 99_999),
            birthdayDateKey: typeof k.birthdayDateKey === "string" ? k.birthdayDateKey : dateKey,
            createdAtMs:
              typeof k.createdAtMs === "number" && Number.isFinite(k.createdAtMs)
                ? k.createdAtMs
                : nowMs,
          }))
      : def.koi;

  const state: SanctuaryWorldState = {
    schemaVersion: 3,
    createdAtMs:
      typeof r.createdAtMs === "number" && Number.isFinite(r.createdAtMs)
        ? r.createdAtMs
        : nowMs,
    lastActiveAtMs:
      typeof r.lastActiveAtMs === "number" && Number.isFinite(r.lastActiveAtMs)
        ? r.lastActiveAtMs
        : nowMs,
    lastVisitDateKey:
      typeof r.lastVisitDateKey === "string" && /^\d{4}-\d{2}-\d{2}$/.test(r.lastVisitDateKey)
        ? r.lastVisitDateKey
        : dateKey,
    streak: Math.max(1, clampNonNegInt(r.streak, 1, 9999)),
    merit: clampNonNegInt(r.merit, 0, 10_000_000),
    coins: Math.max(0, Math.min(COIN_CAP, clampNonNegInt(r.coins, COIN_START, COIN_CAP))),
    visibleRegenMs: clampNonNegInt(r.visibleRegenMs, 0, COIN_REGEN_MS),
    combo: clampNonNegInt(r.combo, 0, 999),
    bestCombo: clampNonNegInt(r.bestCombo, 0, 999),
    currentZone: isValidZoneId(r.currentZone) ? r.currentZone : "south_ginkgo_avenue",
    visitedZones,
    discoveries,
    talkedNpcs: Array.isArray(r.talkedNpcs)
      ? Array.from(new Set(r.talkedNpcs.filter((x): x is string => typeof x === "string"))).slice(0, 32)
      : [],
    pettedCats: Array.isArray(r.pettedCats)
      ? Array.from(new Set(r.pettedCats.filter((x): x is string => typeof x === "string"))).slice(0, 12)
      : [],
    litLamps,
    incenseLitCount: clampNonNegInt(r.incenseLitCount, 0, 99_999),
    incenseActiveUntilMs:
      typeof r.incenseActiveUntilMs === "number" && Number.isFinite(r.incenseActiveUntilMs)
        ? r.incenseActiveUntilMs
        : 0,
    sevenWheelsCount: clampNonNegInt(r.sevenWheelsCount, 0, 99_999),
    bellRings: clampNonNegInt(r.bellRings, 0, 99_999),
    drumBeats: clampNonNegInt(r.drumBeats, 0, 99_999),
    chantOnBeatTotal: clampNonNegInt(r.chantOnBeatTotal, 0, 999_999),
    chantBestStreak: clampNonNegInt(r.chantBestStreak, 0, 99_999),
    steleRubProgress: clampUnit(r.steleRubProgress, 0),
    steleImpression: restoreImpression(r.steleImpression),
    printBook: restoreBook(r.printBook,r.steleRubProgress,r.steleImpression),
    sharedWalks:Array.isArray(r.sharedWalks)?Array.from(new Set(r.sharedWalks.filter(
      (v):v is "home"|"willow"|"magnolia"=>v==="home"||v==="willow"||v==="magnolia"))):[],
    cloudLight:readCloud(r.cloudLight),
    hillLights: typeof r.hillLights==="number"&&Number.isInteger(r.hillLights)&&r.hillLights>=0&&r.hillLights<32?r.hillLights:0,
    vase: restoreDisplay(r.vase),
    steleCompletedCount: clampNonNegInt(r.steleCompletedCount, 0, 99_999),
    leavesScattered: clampNonNegInt(r.leavesScattered, 0, 999_999),
    teaBrewCount: clampNonNegInt(r.teaBrewCount, 0, 99_999),
    lanternGame: restoreLanterns(r.lanternGame),
    teaLeaves: restoreTeaLeaves(r.teaLeaves),
    echoScore: Array.isArray(r.echoScore) && r.echoScore.length <= 4 &&
      r.echoScore.every(n => Number.isInteger(n) && n >= 0 && n < 27) ? [...r.echoScore] : [],
    beadCount: Math.max(0, Math.min(BEAD_ROUND_TOTAL, clampNonNegInt(r.beadCount, 0, BEAD_ROUND_TOTAL))),
    beadRounds: clampNonNegInt(r.beadRounds, 0, 99_999),
    beadMaterial: isValidBeadMaterial(r.beadMaterial) ? r.beadMaterial : "sandalwood",
    blessingsSent: clampNonNegInt(r.blessingsSent, 0, 99_999),
    coPresenceMode: VALID_COPRESENCE.has(r.coPresenceMode as CoPresenceMode)
      ? (r.coPresenceMode as CoPresenceMode)
      : "sparse",
    studio: sanitizeStudioState(r.studio as Partial<SanctuaryWorldState["studio"]>),
    todayFortunes,
    fortuneHistory,
    koi: koi.length > 0 ? koi : def.koi,
    focus: sanitizeFocus(r.focus),
    settings,
    stats: {
      coinsThrown: clampNonNegInt(rawStats.coinsThrown, 0),
      bowlHits: clampNonNegInt(rawStats.bowlHits, 0),
      wishesMade: clampNonNegInt(rawStats.wishesMade, 0),
      wishesFulfilled: clampNonNegInt(rawStats.wishesFulfilled, 0),
      feedCount: clampNonNegInt(rawStats.feedCount, 0),
      skyLanterns: clampNonNegInt(rawStats.skyLanterns, 0),
      beadsTotal: clampNonNegInt(rawStats.beadsTotal, 0),
      greetingsSent: clampNonNegInt(rawStats.greetingsSent, 0),
      bowsSent: clampNonNegInt(rawStats.bowsSent, 0),
    },
  };

  collectKeepsakes(state, nowMs);
  syncKoiPopulation(state,dateKey,nowMs);
  applyCoinRegen(state, nowMs);

  if (state.lastVisitDateKey !== dateKey) {
    state.todayFortunes = {};
    const prevDate = Date.parse(`${state.lastVisitDateKey}T00:00:00Z`);
    const curDate = Date.parse(`${dateKey}T00:00:00Z`);
    if (Number.isFinite(prevDate) && Number.isFinite(curDate)) {
      const diffDays = Math.round((curDate - prevDate) / 86_400_000);
      state.streak = diffDays === 1 ? state.streak + 1 : 1;
    }
    state.lastVisitDateKey = dateKey;
    state.coins = Math.max(state.coins, COIN_START);
  }

  return state;
}

export function sanitizeWishText(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u001F\u007F<>]/g, "")
    .trim()
    .slice(0, 60);
}

export function createPrivateWish(
  text: string,
  style: SanctuaryWishRecord["style"],
  zoneOrigin: ZoneId,
  nowMs: number = Date.now(),
): SanctuaryWishRecord {
  const clean = sanitizeWishText(text) || "岁岁平安，心灯常明";
  return {
    id: `wish-${nowMs}-${Math.random().toString(36).slice(2, 7)}`,
    text: clean,
    style,
    createdAtMs: nowMs,
    expiresAtMs: nowMs + WISH_FLOAT_MS,
    fulfilledAtMs: null,
    ascendedAtMs: null,
    fulfilledNote: "",
    zoneOrigin,
  };
}

export function sanitizeWishRecord(raw: unknown, nowMs: number = Date.now()): SanctuaryWishRecord | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.text !== "string") return null;
  const cleanText = sanitizeWishText(r.text);
  if (!cleanText) return null;
  const style =
    r.style === "pink" || r.style === "gold" || r.style === "ivory" || r.style === "jade"
      ? r.style
      : "gold";
  const createdAtMs =
    typeof r.createdAtMs === "number" && Number.isFinite(r.createdAtMs)
      ? r.createdAtMs
      : nowMs;
  const expiresAtMs =
    typeof r.expiresAtMs === "number" && Number.isFinite(r.expiresAtMs)
      ? r.expiresAtMs
      : createdAtMs + WISH_FLOAT_MS;

  return {
    id: typeof r.id === "string" && r.id.length > 0 ? r.id.slice(0, 48) : `wish-${createdAtMs}`,
    text: cleanText,
    style,
    createdAtMs,
    expiresAtMs,
    fulfilledAtMs:
      typeof r.fulfilledAtMs === "number" && Number.isFinite(r.fulfilledAtMs)
        ? r.fulfilledAtMs
        : null,
    ascendedAtMs:
      typeof r.ascendedAtMs === "number" && Number.isFinite(r.ascendedAtMs)
        ? r.ascendedAtMs
        : null,
    fulfilledNote: typeof r.fulfilledNote === "string" ? sanitizeWishText(r.fulfilledNote) : "",
    zoneOrigin: isValidZoneId(r.zoneOrigin) ? r.zoneOrigin : "jade_river_bridge",
  };
}

export function pruneExpiredWishes(
  wishes: readonly SanctuaryWishRecord[],
  nowMs: number = Date.now(),
): SanctuaryWishRecord[] {
  return wishes.filter((w) => w.fulfilledAtMs !== null || w.ascendedAtMs !== null || w.expiresAtMs > nowMs);
}

function openDb(name: string, version: number, storeName: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(name, version);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(storeName)) {
        db.createObjectStore(storeName);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error(`Failed to open IndexedDB ${name}`));
  });
}

function idbGet<T>(db: IDBDatabase, storeName: string, key: string): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const req = tx.objectStore(storeName).get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error ?? new Error("IDB get failed"));
  });
}

function idbPut<T>(db: IDBDatabase, storeName: string, key: string, value: T): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    tx.objectStore(storeName).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("IDB put failed"));
  });
}

function clearOwner(db: IDBDatabase, storeName: string, key:string): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    tx.objectStore(storeName).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("IDB clear failed"));
  });
}

// One random local owner per browser profile. A read-write transaction serializes
// first visits in two tabs. Neither this key nor the journal enters the pose channel.
function resolveLocalOwner(db: IDBDatabase): Promise<string> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_WORLD, "readwrite");
    const store = tx.objectStore(STORE_WORLD);
    const req = store.get("active-owner");
    let id: string;
    req.onsuccess = () => {
      id = typeof req.result === "string" ? req.result : generateEphemeralPresenceId();
      if (id !== req.result) store.put(id, "active-owner");
    };
    tx.oncomplete = () => resolve(id);
    tx.onabort = () => reject(tx.error);
  });
}

// Merge within the transaction so a stale spectator tab cannot erase a new
// wish or undo a completed follow-up. Floating life and archive life differ.
function persistJournal(db: IDBDatabase, key: string, entries: SanctuaryWishRecord[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_WISHES,"readwrite");
    const store = tx.objectStore(STORE_WISHES);
    const read = store.get(key);
    read.onsuccess = () => {
      const book = new Map<string,SanctuaryWishRecord>();
      for (const raw of [...(Array.isArray(read.result) ? read.result : []), ...entries]) {
        const wish = sanitizeWishRecord(raw,Date.now());
        if (!wish) continue;
        const prior = book.get(wish.id);
        if (prior) {
          wish.ascendedAtMs ??= prior.ascendedAtMs;
          if (prior.fulfilledAtMs && !wish.fulfilledAtMs) {
            wish.fulfilledAtMs = prior.fulfilledAtMs;
            wish.fulfilledNote = prior.fulfilledNote;
          }
        }
        book.set(wish.id, wish);
      }
      store.put([...book.values()].sort((a,b)=>b.createdAtMs-a.createdAtMs),key);
    };
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
}

export class TempleSanctuaryStore {
  private owner = "";
  get persistent() { return Boolean(this.worldDb && this.wishDb && this.owner); }
  onFailure?: () => void;
  constructor(private readonly profile?: string) {}
  private worldDb: IDBDatabase | null = null;
  private wishDb: IDBDatabase | null = null;
  private memWorld: SanctuaryWorldState | null = null;
  private memWishes: SanctuaryWishRecord[] = [];
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private pendingWorld: SanctuaryWorldState | null = null;
  private pendingWishes: SanctuaryWishRecord[] | null = null;

  async load(): Promise<{ world: SanctuaryWorldState; wishes: SanctuaryWishRecord[]; firstVisit: boolean }> {
    const nowMs = Date.now();
    if (typeof indexedDB === "undefined") {
      const firstVisit = !this.memWorld;
      const world = this.memWorld
        ? sanitizeWorldState(this.memWorld, nowMs)
        : createDefaultWorldState(getBeijingParts(nowMs).dateKey, nowMs);
      this.memWorld = world;
      return { world, wishes: [...this.memWishes], firstVisit };
    }
    try {
      this.worldDb = await openDb(SANCTUARY_DB_NAME, SANCTUARY_DB_VERSION, STORE_WORLD);
      this.wishDb = await openDb(WISH_DB_NAME, WISH_DB_VERSION, STORE_WISHES);

      this.owner = "owner:" + (this.profile || await resolveLocalOwner(this.worldDb));
      const rawWorld = await idbGet<unknown>(this.worldDb, STORE_WORLD, this.owner);
      const rawWishes = await idbGet<unknown[]>(this.wishDb, STORE_WISHES, this.owner);
      const world = sanitizeWorldState(rawWorld, nowMs);
      const wishes = Array.isArray(rawWishes)
        ? rawWishes.map(w => sanitizeWishRecord(w, nowMs)).filter((w): w is SanctuaryWishRecord => w !== null)
        : [];
      this.memWorld = world;
      this.memWishes = wishes;
      return { world, wishes, firstVisit: rawWorld === undefined && wishes.length === 0 };
    } catch {
      this.close();
      const world = createDefaultWorldState(getBeijingParts(nowMs).dateKey, nowMs);
      this.memWorld = world;
      return { world, wishes: [], firstVisit: true };
    }
  }

  scheduleSave(world: SanctuaryWorldState, wishes?: readonly SanctuaryWishRecord[]): void {
    this.pendingWorld = structuredClone(world);
    this.memWorld = this.pendingWorld;
    if (wishes !== undefined) {
      this.pendingWishes = structuredClone([...wishes]);
      this.memWishes = this.pendingWishes;
    }
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      void this.flush();
    }, 180);
  }

  async flush(): Promise<boolean> {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    const world = this.pendingWorld;
    const wishes = this.pendingWishes;
    this.pendingWorld = null;
    this.pendingWishes = null;

    if (!this.persistent) return false;
    try {
      await Promise.all([
        world && this.worldDb ? idbPut(this.worldDb, STORE_WORLD, this.owner, world) : null,
        wishes && this.wishDb ? persistJournal(this.wishDb, this.owner, wishes) : null,
      ]);
      return true;
    } catch {
      this.onFailure?.();
      return false;
    }
  }

  async clearPrivateWishes(): Promise<void> {
    this.pendingWishes = null;
    this.memWishes = [];
    if (this.wishDb) {
      await clearOwner(this.wishDb, STORE_WISHES, this.owner);
    }
  }

  async clearAll(): Promise<void> {
    this.pendingWorld = null;
    this.pendingWishes = null;
    this.memWorld = null;
    this.memWishes = [];
    if (this.worldDb) await clearOwner(this.worldDb, STORE_WORLD, this.owner);
    if (this.wishDb) await clearOwner(this.wishDb, STORE_WISHES, this.owner);
  }

  close(): void {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    this.worldDb?.close();
    this.wishDb?.close();
    this.worldDb = null;
    this.wishDb = null;
  }
}
