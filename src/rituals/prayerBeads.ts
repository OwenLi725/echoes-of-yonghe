import type { BeadMaterialId } from "../types/sanctuary";

export const BEAD_ROUND_TOTAL = 108;
export const BREATH_INHALE_MS = 4000;
export const BREATH_HOLD_MS = 2000;
export const BREATH_EXHALE_MS = 6000;
export const BREATH_CYCLE_MS = BREATH_INHALE_MS + BREATH_HOLD_MS + BREATH_EXHALE_MS; // 12_000 ms

export type BreathPhase = "inhale" | "hold" | "exhale";

export interface BeadMaterialMeta {
  id: BeadMaterialId;
  labelZh: string;
  labelEn: string;
  primaryHex: string;
  accentHex: string;
  requiresUnlock?: string;
}

export const BEAD_MATERIALS: readonly BeadMaterialMeta[] = [
  {
    id: "sandalwood",
    labelZh: "檀香原木",
    labelEn: "Aged Sandalwood",
    primaryHex: "#8A5332",
    accentHex: "#E4B45C",
  },
  {
    id: "incenseAsh",
    labelZh: "香灰白瓷",
    labelEn: "Incense-Ash Porcelain",
    primaryHex: "#EDE6D4",
    accentHex: "#E3B84F",
  },
  {
    id: "jade",
    labelZh: "碧玉沉香",
    labelEn: "Celadon Jade & Agarwood",
    primaryHex: "#367D5D",
    accentHex: "#F0CB63",
  },
  {
    id: "obsidianGold",
    labelZh: "黑曜金砂",
    labelEn: "Golden-Sheen Obsidian",
    primaryHex: "#1E1B24",
    accentHex: "#DF3B2E",
    requiresUnlock: "xiexiu",
  },
] as const;

export interface PrayerBeadsRuntime {
  count: number;
  rounds: number;
  material: BeadMaterialId;
  breathEnabled: boolean;
  breathElapsedMs: number;
  lastAdvanceAtMs: number;
}

const VALID_MATERIALS = new Set<BeadMaterialId>([
  "sandalwood",
  "incenseAsh",
  "jade",
  "obsidianGold",
]);

export function isValidBeadMaterial(v: unknown): v is BeadMaterialId {
  return typeof v === "string" && VALID_MATERIALS.has(v as BeadMaterialId);
}

export function getBeadMaterialMeta(id: BeadMaterialId): BeadMaterialMeta {
  return BEAD_MATERIALS.find((m) => m.id === id) ?? BEAD_MATERIALS[0];
}

export function createPrayerBeadsRuntime(
  count = 0,
  rounds = 0,
  material: BeadMaterialId = "sandalwood",
): PrayerBeadsRuntime {
  const safeCount = Number.isFinite(count)
    ? Math.max(0, Math.min(BEAD_ROUND_TOTAL, Math.floor(count)))
    : 0;
  const safeRounds = Number.isFinite(rounds) ? Math.max(0, Math.floor(rounds)) : 0;
  return {
    count: safeCount,
    rounds: safeRounds,
    material: isValidBeadMaterial(material) ? material : "sandalwood",
    breathEnabled: true,
    breathElapsedMs: 0,
    lastAdvanceAtMs: 0,
  };
}

export function advancePrayerBead(
  rt: PrayerBeadsRuntime,
  nowMs: number = Date.now(),
): {
  runtime: PrayerBeadsRuntime;
  meritDelta: number;
  completedRound: boolean;
  quarterMilestone: boolean;
} {
  const safeCount = Number.isFinite(rt.count) ? Math.max(0, Math.floor(rt.count)) : 0;
  const safeRounds = Number.isFinite(rt.rounds) ? Math.max(0, Math.floor(rt.rounds)) : 0;
  const safeNowMs = Number.isFinite(nowMs) ? nowMs : Date.now();
  const baseCount = safeCount >= BEAD_ROUND_TOTAL ? 0 : safeCount;
  const nextRaw = baseCount + 1;
  const completedRound = nextRaw >= BEAD_ROUND_TOTAL;
  const quarterMilestone =
    nextRaw === 27 || nextRaw === 54 || nextRaw === 81 || nextRaw === BEAD_ROUND_TOTAL;
  const nextCount = completedRound ? 0 : nextRaw;
  const nextRounds = completedRound ? safeRounds + 1 : safeRounds;
  const meritDelta = completedRound ? 12 : quarterMilestone ? 3 : 1;

  return {
    runtime: {
      ...rt,
      count: nextCount,
      rounds: nextRounds,
      lastAdvanceAtMs: safeNowMs,
    },
    meritDelta,
    completedRound,
    quarterMilestone,
  };
}

function resolveBreathPhase(elapsedInCycleMs: number): {
  phase: BreathPhase;
  phaseProgress: number;
} {
  const safeElapsed = Number.isFinite(elapsedInCycleMs) ? elapsedInCycleMs : 0;
  const t = ((safeElapsed % BREATH_CYCLE_MS) + BREATH_CYCLE_MS) % BREATH_CYCLE_MS;
  if (t < BREATH_INHALE_MS) {
    return { phase: "inhale", phaseProgress: t / BREATH_INHALE_MS };
  }
  if (t < BREATH_INHALE_MS + BREATH_HOLD_MS) {
    return { phase: "hold", phaseProgress: (t - BREATH_INHALE_MS) / BREATH_HOLD_MS };
  }
  return {
    phase: "exhale",
    phaseProgress: (t - BREATH_INHALE_MS - BREATH_HOLD_MS) / BREATH_EXHALE_MS,
  };
}

export function stepBreathCycle(
  rt: PrayerBeadsRuntime,
  dtMs: number,
): {
  runtime: PrayerBeadsRuntime;
  phase: BreathPhase;
  phaseProgress: number;
  cycleChanged: boolean;
} {
  const safeElapsed = Number.isFinite(rt.breathElapsedMs) ? Math.max(0, rt.breathElapsedMs) : 0;
  const safeDt = Number.isFinite(dtMs) ? Math.max(0, dtMs) : 0;
  if (!rt.breathEnabled || safeDt === 0) {
    const { phase, phaseProgress } = resolveBreathPhase(safeElapsed);
    return {
      runtime: safeElapsed === rt.breathElapsedMs ? rt : { ...rt, breathElapsedMs: safeElapsed },
      phase,
      phaseProgress,
      cycleChanged: false,
    };
  }
  const prevCycle = Math.floor(safeElapsed / BREATH_CYCLE_MS);
  const nextTotal = safeElapsed + safeDt;
  const nextCycle = Math.floor(nextTotal / BREATH_CYCLE_MS);
  const cycleChanged = nextCycle > prevCycle;
  const wrapped = nextTotal % BREATH_CYCLE_MS;
  const { phase, phaseProgress } = resolveBreathPhase(wrapped);

  return {
    runtime: {
      ...rt,
      breathElapsedMs: wrapped,
    },
    phase,
    phaseProgress,
    cycleChanged,
  };
}

export function setBeadMaterial(
  rt: PrayerBeadsRuntime,
  material: BeadMaterialId,
): PrayerBeadsRuntime {
  if (!isValidBeadMaterial(material)) return rt;
  return { ...rt, material };
}
