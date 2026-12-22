import { getSutraVerseForBeat } from "../data/sutras";
import type { ChantBeatInfo, ChantingState } from "../types/sanctuary";

export const BEAT_PERIOD_MS = 900;
export const ON_BEAT_TOLERANCE_MS = 180;
export const ON_BEAT_MERIT = 2;
export const OFF_BEAT_MERIT = 1;

export interface ChantingSessionRuntime {
  active: boolean;
  joined: boolean;
  startedAtMs: number;
  lastTappedBeatIndex: number;
  lastAnsweredBeat: number;
  resonanceStreak: number;
  bestStreak: number;
  totalBeatsTapped: number;
  onBeatCount: number;
  bowlStrikes: number;
  cushionIndex: number | null;
}

export function createChantingRuntime(): ChantingSessionRuntime {
  return {
    active: false,
    joined: false,
    startedAtMs: 0,
    lastTappedBeatIndex: -1,
    lastAnsweredBeat:-1,
    resonanceStreak: 0,
    bestStreak: 0,
    totalBeatsTapped: 0,
    onBeatCount: 0,
    bowlStrikes: 0,
    cushionIndex: null,
  };
}

export function getBeatTiming(
  startedAtMs: number,
  nowMs: number,
): { beatIndex: number; beatPhase: number; deltaMs: number; nearestBeatIndex: number } {
  const elapsed = Math.max(0, nowMs - startedAtMs);
  const beatIndex = Math.floor(elapsed / BEAT_PERIOD_MS);
  const phaseMs = elapsed % BEAT_PERIOD_MS;
  const beatPhase = phaseMs / BEAT_PERIOD_MS;
  const distToPrev = phaseMs;
  const distToNext = BEAT_PERIOD_MS - phaseMs;
  const deltaMs = Math.min(distToPrev, distToNext);
  const nearestBeatIndex = distToPrev <= distToNext ? beatIndex : beatIndex + 1;
  return { beatIndex, beatPhase, deltaMs, nearestBeatIndex };
}

// A late timer must never shift subsequent beats. When a tab comes back
// after a pause, keep only the current attack (if still close enough).
export function cueAfterWake(startedAtMs:number,nowMs:number,dueIndex:number) {
  const {beatIndex}=getBeatTiming(startedAtMs,nowMs);
  const lag=nowMs-startedAtMs-beatIndex*BEAT_PERIOD_MS;
  const next=Math.max(dueIndex,beatIndex+1);
  return {
    play:beatIndex>=dueIndex&&lag>=0&&lag<140?beatIndex:null,
    next,
    wait:Math.max(1,startedAtMs+BEAT_PERIOD_MS*next-nowMs)
  };
}

export function startChantingSession(
  runtime: ChantingSessionRuntime,
  nowMs: number = Date.now(),
  cushionIndex: number | null = 0,
): ChantingSessionRuntime {
  return {
    ...runtime,
    active: true,
    joined: true,
    resonanceStreak:runtime.joined?runtime.resonanceStreak:0,
    startedAtMs: runtime.startedAtMs > 0 ? runtime.startedAtMs : nowMs,
    cushionIndex,
  };
}

export function leaveChantingSession(
  runtime: ChantingSessionRuntime,
): ChantingSessionRuntime {
  return {
    ...runtime,
    active: false,
    joined: false,
    resonanceStreak:0,
    cushionIndex: null,
  };
}

export function getChantingSnapshot(
  runtime: ChantingSessionRuntime,
  nowMs: number = Date.now(),
): ChantingState {
  const anchor = runtime.startedAtMs > 0 ? runtime.startedAtMs : nowMs;
  const { beatIndex, beatPhase } = getBeatTiming(anchor, nowMs);
  const expired=nowMs>anchor+(runtime.lastAnsweredBeat+1)*BEAT_PERIOD_MS+ON_BEAT_TOLERANCE_MS;
  return {
    active: runtime.active,
    joined: runtime.joined,
    beatIndex,
    beatPhase,
    beatPeriodMs: BEAT_PERIOD_MS,
    toleranceMs: ON_BEAT_TOLERANCE_MS,
    resonanceStreak: expired?0:runtime.resonanceStreak,
    bestStreak: runtime.bestStreak,
    totalBeatsTapped: runtime.totalBeatsTapped,
    onBeatCount: runtime.onBeatCount,
    bowlStrikes: runtime.bowlStrikes,
    currentVerse: getSutraVerseForBeat(beatIndex),
    cushionIndex: runtime.cushionIndex,
  };
}

export function tapChantingInstrument(
  runtime: ChantingSessionRuntime,
  instrument: "woodfish" | "bowl",
  nowMs: number = Date.now(),
): { runtime: ChantingSessionRuntime; beatInfo: ChantBeatInfo; fresh:boolean } {
  const anchor = runtime.startedAtMs > 0 ? runtime.startedAtMs : nowMs;
  const { beatIndex, deltaMs, nearestBeatIndex } = getBeatTiming(anchor, nowMs);
  const onBeat = deltaMs <= ON_BEAT_TOLERANCE_MS;
  // A valid retry can land after an early miss. Repeated taps in the same
  // window remain audible, but credit is given once for that beat.
  const isFreshBeat=onBeat?nearestBeatIndex!==runtime.lastAnsweredBeat:nearestBeatIndex!==runtime.lastTappedBeatIndex;

  const nextStreak = onBeat
    ? isFreshBeat
      ? (nearestBeatIndex===runtime.lastAnsweredBeat+1?runtime.resonanceStreak+1:1)
      : runtime.resonanceStreak
    : 0;
  const paidEarly=nearestBeatIndex===runtime.lastTappedBeatIndex;
  const meritEarned = !isFreshBeat ? 0 : onBeat ?
    ON_BEAT_MERIT-(paidEarly?OFF_BEAT_MERIT:0) : OFF_BEAT_MERIT;

  const nextRuntime: ChantingSessionRuntime = {
    ...runtime,
    startedAtMs: anchor,
    lastTappedBeatIndex: nearestBeatIndex,
    lastAnsweredBeat: onBeat?nearestBeatIndex:runtime.lastAnsweredBeat,
    resonanceStreak: nextStreak,
    bestStreak: Math.max(runtime.bestStreak, nextStreak),
    totalBeatsTapped: runtime.totalBeatsTapped + 1,
    onBeatCount: runtime.onBeatCount + (onBeat && isFreshBeat ? 1 : 0),
    bowlStrikes: runtime.bowlStrikes + (instrument === "bowl" ? 1 : 0),
  };

  return {
    runtime: nextRuntime,
    fresh:isFreshBeat,
    beatInfo: {
      beatIndex,
      onBeat,
      deltaMs: Math.round(deltaMs),
      meritEarned,
      streak: nextStreak,
      instrument,
      verse: getSutraVerseForBeat(beatIndex),
    },
  };
}
