import type {
  BeijingClockSnapshot,
  Season,
  ShichenInfo,
  TimeOfDay,
} from "../types/sanctuary";

export const SEASON_LABELS: Record<Season, string> = {
  spring: "春",
  summer: "夏",
  autumn: "秋",
  winter: "冬",
};

export const TIME_OF_DAY_LABELS: Record<TimeOfDay, string> = {
  dawn: "清晨",
  noon: "正午",
  dusk: "黄昏",
  night: "夜晚",
};

export const SHICHEN_LIST: readonly ShichenInfo[] = [
  { index: 0, name: "子时", alias: "夜半", label: "子时·夜半" },
  { index: 1, name: "丑时", alias: "鸡鸣", label: "丑时·鸡鸣" },
  { index: 2, name: "寅时", alias: "平旦", label: "寅时·平旦" },
  { index: 3, name: "卯时", alias: "日出", label: "卯时·日出" },
  { index: 4, name: "辰时", alias: "食时", label: "辰时·食时" },
  { index: 5, name: "巳时", alias: "隅中", label: "巳时·隅中" },
  { index: 6, name: "午时", alias: "日中", label: "午时·日中" },
  { index: 7, name: "未时", alias: "日昳", label: "未时·日昳" },
  { index: 8, name: "申时", alias: "晡时", label: "申时·晡时" },
  { index: 9, name: "酉时", alias: "日入", label: "酉时·日入" },
  { index: 10, name: "戌时", alias: "黄昏", label: "戌时·黄昏" },
  { index: 11, name: "亥时", alias: "人定", label: "亥时·人定" },
] as const;

const SYNODIC_MONTH_DAYS = 29.530588;
const REF_NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14, 0);
const MS_PER_DAY = 86_400_000;

const partsFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Shanghai",
  calendar: "gregory",
  numberingSystem: "latn",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

const dateFormatterBeijing = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  calendar: "gregory",
  numberingSystem: "latn",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function toValidDate(input: Date | number = new Date()): Date {
  const d = typeof input === "number" ? new Date(input) : input;
  if (!(d instanceof Date) || Number.isNaN(d.getTime())) {
    throw new RangeError("Invalid Date passed to Beijing calendar");
  }
  return d;
}

export interface BeijingParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  dateKey: string;
}

export function getBeijingParts(now: Date | number = Date.now()): BeijingParts {
  const date = toValidDate(now);
  const parts = partsFormatter.formatToParts(date);
  const lookup: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== "literal") lookup[p.type] = p.value;
  }
  const year = Number(lookup.year ?? 2026);
  const month = Number(lookup.month ?? 1);
  const day = Number(lookup.day ?? 1);
  const rawHour = Number(lookup.hour ?? 0);
  const hour = ((rawHour % 24) + 24) % 24;
  const minute = Number(lookup.minute ?? 0);
  const second = Number(lookup.second ?? 0);
  const pad = (n: number): string => String(n).padStart(2, "0");
  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    dateKey: `${year}-${pad(month)}-${pad(day)}`,
  };
}

export function currentBeijingMonth(now: Date | number = new Date()): number {
  return getBeijingParts(now).month;
}

export function getSeasonForMonth(month: number): Season {
  if (month >= 3 && month <= 5) return "spring";
  if (month >= 6 && month <= 8) return "summer";
  if (month >= 9 && month <= 11) return "autumn";
  return "winter";
}

export function currentBeijingSeason(now: Date | number = new Date()): Season {
  return getSeasonForMonth(currentBeijingMonth(now));
}

export function currentBeijingHour(now: Date | number = new Date()): number {
  return getBeijingParts(now).hour;
}

export function getTimeOfDayForHour(hour: number): TimeOfDay {
  const h = ((Math.floor(hour) % 24) + 24) % 24;
  if (h >= 5 && h < 8) return "dawn";
  if (h >= 8 && h < 17) return "noon";
  if (h >= 17 && h < 20) return "dusk";
  return "night";
}

export function currentBeijingTimeOfDay(now: Date | number = new Date()): TimeOfDay {
  return getTimeOfDayForHour(currentBeijingHour(now));
}

export function getShichenForHour(hour: number): ShichenInfo {
  const h = ((Math.floor(hour) % 24) + 24) % 24;
  const index = Math.floor(((h + 1) % 24) / 2);
  return SHICHEN_LIST[index];
}

export function formatBeijingDate(input: string | Date | number): string {
  const date = typeof input === "string" ? new Date(input) : toValidDate(input);
  if (Number.isNaN(date.getTime())) {
    throw new RangeError("Invalid Date passed to formatBeijingDate");
  }
  return dateFormatterBeijing.format(date);
}

export function diffDateKeys(a: string, b: string): number {
  const pa = a.split("-").map(Number);
  const pb = b.split("-").map(Number);
  if (pa.length !== 3 || pb.length !== 3) return 0;
  const ta = Date.UTC(pa[0], pa[1] - 1, pa[2]);
  const tb = Date.UTC(pb[0], pb[1] - 1, pb[2]);
  return Math.round((tb - ta) / MS_PER_DAY);
}

export function computeLunarPhase(nowMs: number): {
  phase: number;
  lunarDay: number;
  isFullMoonWindow: boolean;
  isChuyiOrShiwu: boolean;
} {
  const days = (nowMs - REF_NEW_MOON_MS) / MS_PER_DAY;
  const cycle = ((days % SYNODIC_MONTH_DAYS) + SYNODIC_MONTH_DAYS) % SYNODIC_MONTH_DAYS;
  const phase = cycle / SYNODIC_MONTH_DAYS;
  const lunarDay = Math.min(30, Math.max(1, Math.floor(cycle) + 1));
  const isFullMoonWindow = lunarDay >= 14 && lunarDay <= 16;
  const isChuyiOrShiwu = lunarDay === 1 || lunarDay === 15;
  return { phase, lunarDay, isFullMoonWindow, isChuyiOrShiwu };
}

export function getBeijingClockSnapshot(
  now: Date | number = Date.now(),
): BeijingClockSnapshot {
  const date = toValidDate(now);
  const nowMs = date.getTime();
  const parts = getBeijingParts(date);
  const fractionalHour = parts.hour + parts.minute / 60 + parts.second / 3600;
  const shichen = getShichenForHour(parts.hour);
  const season = getSeasonForMonth(parts.month);
  const timeOfDay = getTimeOfDayForHour(parts.hour);
  const lunar = computeLunarPhase(nowMs);
  const quarter = Math.floor(parts.minute / 15);
  const quarterHourKey = `${parts.dateKey}-${String(parts.hour).padStart(2, "0")}-q${quarter}`;

  return {
    nowMs,
    dateKey: parts.dateKey,
    year: parts.year,
    month: parts.month,
    day: parts.day,
    hour: parts.hour,
    minute: parts.minute,
    second: parts.second,
    fractionalHour,
    shichen,
    season,
    timeOfDay,
    lunarPhase: lunar.phase,
    lunarDay: lunar.lunarDay,
    isFullMoonWindow: lunar.isFullMoonWindow,
    isChuyiOrShiwu: lunar.isChuyiOrShiwu,
    quarterHourKey,
    formattedDate: formatBeijingDate(date),
  };
}

export interface BeijingEnvironmentSnapshot {
  season: Season;
  timeOfDay: TimeOfDay;
  month: number;
  hour: number;
  shichen: ShichenInfo;
  formattedDate: string;
}

export function getBeijingEnvironmentSnapshot(
  now: Date = new Date(),
): BeijingEnvironmentSnapshot {
  const snap = getBeijingClockSnapshot(now);
  return {
    season: snap.season,
    timeOfDay: snap.timeOfDay,
    month: snap.month,
    hour: snap.hour,
    shichen: snap.shichen,
    formattedDate: snap.formattedDate,
  };
}
