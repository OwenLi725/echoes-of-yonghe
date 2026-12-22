/**
 * Pure tactile physics & state machines for every hands-on ritual across the sanctuary.
 * Deterministic and unit-testable without DOM or WebGL.
 */

// 1. Seven Tibetan Gilt Prayer Wheels (Courtyard East Cloister)
export const PRAYER_WHEEL_COUNT = 7;
export const WHEEL_RESONANCE_SPEED = 2.6; // rad/s required simultaneously on all 7 wheels
export const WHEEL_MAX_SPEED = 14.0;
export const WHEEL_DRAG_DAMPING = 0.398;

export interface PrayerWheelBody {
  readonly index: number;
  readonly x: number;
  readonly y: number;
  angle: number;
  omega: number;
  glow: number;
  lastChimeAtMs: number;
}

export interface PrayerWheelBank {
  wheels: PrayerWheelBody[];
  resonanceActive: boolean;
  resonanceTriggeredCount: number;
  resonanceTimer: number;
}

export function createPrayerWheelBank(): PrayerWheelBank {
  const wheels: PrayerWheelBody[] = [];
  for (let i = 0; i < PRAYER_WHEEL_COUNT; i += 1) {
    const t = i / (PRAYER_WHEEL_COUNT - 1);
    wheels.push({
      index: i,
      x: 0.728 + t * 0.168,
      y: 0.625 + t * 0.038,
      angle: (PRAYER_WHEEL_COUNT-i)%PRAYER_WHEEL_COUNT*Math.PI*2/PRAYER_WHEEL_COUNT,
      omega: 0,
      glow: 0,
      lastChimeAtMs: 0,
    });
  }
  return {
    wheels,
    resonanceActive: false,
    resonanceTriggeredCount: 0,
    resonanceTimer: 0,
  };
}

export function spinPrayerWheel(
  bank: PrayerWheelBank,
  index: number,
  impulse: number,
  nowMs: number,
): { spun: boolean; chime: boolean; justResonated: boolean } {
  const wheel = bank.wheels[index];
  if (!wheel) return { spun: false, chime: false, justResonated: false };
  const safeImpulse = Number.isFinite(impulse) ? impulse : 1.8;
  const clampedImpulse = Math.max(1.8, Math.min(11.0, Math.abs(safeImpulse)));
  wheel.omega = Math.min(WHEEL_MAX_SPEED, wheel.omega + clampedImpulse);
  wheel.glow = 1.0;

  const safeNowMs = Number.isFinite(nowMs) ? nowMs : wheel.lastChimeAtMs;
  const chime = safeNowMs - wheel.lastChimeAtMs > 260;
  if (chime) wheel.lastChimeAtMs = safeNowMs;

  const allSpinning = bank.wheels.every((w) => w.omega >= WHEEL_RESONANCE_SPEED);
  let justResonated = false;
  if (allSpinning && !bank.resonanceActive) {
    bank.resonanceActive = true;
    bank.resonanceTriggeredCount += 1;
    bank.resonanceTimer = 4.5;
    justResonated = true;
  }
  return { spun: true, chime, justResonated };
}

export function stepPrayerWheelBank(bank: PrayerWheelBank, dtSec: number): void {
  const dt = Number.isFinite(dtSec)?Math.max(0, Math.min(0.1, dtSec)):0;
  const decay = Math.exp(-WHEEL_DRAG_DAMPING * dt);
  // Integrate exponential bearing drag exactly. A fixed input takes the
  // same number of turns on high-refresh desktops and slower phones.
  const change=-Math.expm1(-WHEEL_DRAG_DAMPING*dt)/WHEEL_DRAG_DAMPING;
  for (const w of bank.wheels) {
    w.angle = (w.angle + w.omega * change) % (Math.PI * 2);
    w.omega *= decay;
    if (w.omega < 0.03) w.omega = 0;
    const targetGlow = Math.min(1, w.omega / (WHEEL_RESONANCE_SPEED * 1.4));
    w.glow += (targetGlow - w.glow) * Math.min(1, dt * 6);
  }
  if (bank.resonanceTimer > 0) {
    bank.resonanceTimer = Math.max(0, bank.resonanceTimer - dt);
  }
  if (bank.resonanceActive && bank.wheels.some((w) => w.omega < WHEEL_RESONANCE_SPEED * 0.45)) {
    bank.resonanceActive = false;
  }
}

export function countSpinningWheels(bank: PrayerWheelBank): number {
  return bank.wheels.filter((w) => w.omega >= WHEEL_RESONANCE_SPEED).length;
}

// 2. Three-Step Physical Incense Offering (Central Bronze Lotus Censer)
export type IncenseStep = "take" | "ignite" | "wave" | "bow_plant" | "complete";

export interface IncenseCeremonyState {
  step: IncenseStep;
  igniteHeat: number;
  waveProgress: number;
  bowCount: number;
  completedCount: number;
}

export function createIncenseCeremony(): IncenseCeremonyState {
  return {
    step: "take",
    igniteHeat: 0,
    waveProgress: 0,
    bowCount: 0,
    completedCount: 0,
  };
}

export function advanceIncenseTake(state: IncenseCeremonyState): IncenseCeremonyState {
  if (state.step !== "take") return state;
  return { ...state, step: "ignite", igniteHeat: 0, waveProgress: 0, bowCount: 0 };
}

export function advanceIncenseIgnite(state: IncenseCeremonyState, delta: number): IncenseCeremonyState {
  if (state.step !== "ignite") return state;
  const heat = Math.min(1, state.igniteHeat + Math.max(0, delta));
  return {
    ...state,
    igniteHeat: heat,
    step: heat >= 1 ? "wave" : "ignite",
  };
}

export function advanceIncenseWave(state: IncenseCeremonyState, swayAmount: number): IncenseCeremonyState {
  if (state.step !== "wave") return state;
  const prog = Math.min(1, state.waveProgress + Math.max(0, swayAmount));
  return {
    ...state,
    waveProgress: prog,
    step: prog >= 1 ? "bow_plant" : "wave",
  };
}

export function advanceIncenseBow(state: IncenseCeremonyState): {
  next: IncenseCeremonyState;
  justCompleted: boolean;
} {
  if (state.step !== "bow_plant") return { next: state, justCompleted: false };
  const bows = Math.min(3, state.bowCount + 1);
  if (bows >= 3) {
    return {
      next: {
        ...state,
        bowCount: 3,
        step: "complete",
        completedCount: state.completedCount + 1,
      },
      justCompleted: true,
    };
  }
  return { next: { ...state, bowCount: bows }, justCompleted: false };
}

// 3. Butter Lamps Altar (Main Hall 七星长明)
export function lightButterLampAt(
  lamps: boolean[],
  index: number,
): { next: boolean[]; justLit: boolean; allLit: boolean } {
  if (index < 0 || index >= lamps.length) {
    return { next: lamps, justLit: false, allLit: lamps.every(Boolean) };
  }
  if (lamps[index]) {
    return { next: lamps, justLit: false, allLit: lamps.every(Boolean) };
  }
  const next = lamps.slice();
  next[index] = true;
  return { next, justLit: true, allLit: next.every(Boolean) };
}

// 4. Ink transfer for the blocks by the imperial stele pavilion
export const STELE_GRID_COLS = 8;
export const STELE_GRID_ROWS = 10;
export const STELE_COMPLETE_RATIO = 0.78;

export interface SteleRubbingGrid {
  readonly cols: number;
  readonly rows: number;
  cells: Float32Array;
  completed: boolean;
}

export function createSteleRubbingGrid(initialProgress = 0): SteleRubbingGrid {
  const total = STELE_GRID_COLS * STELE_GRID_ROWS;
  const cells = new Float32Array(total);
  if (initialProgress >= STELE_COMPLETE_RATIO) {
    cells.fill(1);
  } else if (initialProgress > 0) {
    const fillCount = Math.floor(total * initialProgress);
    for (let i = 0; i < fillCount; i += 1) cells[i] = 1;
    cells[fillCount]=total*initialProgress-fillCount;
  }
  return {
    cols: STELE_GRID_COLS,
    rows: STELE_GRID_ROWS,
    cells,
    completed: initialProgress >= STELE_COMPLETE_RATIO,
  };
}

export function dabSteleGrid(
  grid: SteleRubbingGrid,
  nx: number,
  ny: number,
  brushRadius = 0.16,
  strength = 0.45,
): { ratio: number; justCompleted: boolean } {
  if (!Number.isFinite(nx) || !Number.isFinite(ny)) {
    let sum = 0;
    for (let i = 0; i < grid.cells.length; i += 1) sum += grid.cells[i];
    return { ratio: sum / grid.cells.length, justCompleted: false };
  }
  const safeRadius = Number.isFinite(brushRadius) ? Math.max(0.01, brushRadius) : 0.16;
  const safeStrength = Number.isFinite(strength) ? Math.max(0, strength) : 0.45;
  const cx = Math.max(0, Math.min(1, nx));
  const cy = Math.max(0, Math.min(1, ny));
  for (let r = 0; r < grid.rows; r += 1) {
    const ry = (r + 0.5) / grid.rows;
    for (let c = 0; c < grid.cols; c += 1) {
      const rx = (c + 0.5) / grid.cols;
      const dist = Math.hypot(rx - cx, ry - cy);
      if (dist <= safeRadius) {
        const falloff = 1 - dist / safeRadius;
        const idx = r * grid.cols + c;
        grid.cells[idx] = Math.min(1, grid.cells[idx] + safeStrength * (0.45 + 0.55 * falloff));
      }
    }
  }
  let sum = 0;
  for (let i = 0; i < grid.cells.length; i += 1) sum += grid.cells[i];
  const ratio = sum / grid.cells.length;
  let justCompleted = false;
  if (!grid.completed && ratio >= STELE_COMPLETE_RATIO) {
    grid.completed = true;
    justCompleted = true;
  }
  return { ratio, justCompleted };
}

// Preserve the ink position, including an older save's pre-existing coverage.
// Each mark is two normalized 8-bit coordinates. A mark that adds no ink
// never enters the journal, so repeated dabs cannot bloat the save.
export type SteleImpression = {base:number;marks:number[]};
export const MAX_IMPRESSIONS=400;
export function restoreImpression(raw:unknown):SteleImpression|undefined{
  if(!raw||typeof raw!=="object")return;
  const {base,marks}=raw as SteleImpression;
  if(!Number.isFinite(base)||base<0||base>=STELE_COMPLETE_RATIO||
    !Array.isArray(marks)||marks.length>MAX_IMPRESSIONS||
    !marks.every(k=>Number.isInteger(k)&&k>=0&&k<=65535))return;
  return {base,marks:marks.slice()};
}
export const pressInk=(grid:SteleRubbingGrid,k:number)=>
  dabSteleGrid(grid,(k&255)/255,(k>>8)/255,.213,.877);
export function recoverPrint(progress:number,pending?:SteleImpression){
  if(progress<STELE_COMPLETE_RATIO&&pending){
    const grid=createSteleRubbingGrid(pending.base);
    let ratio=pending.base;
    for(const mark of pending.marks)ratio=pressInk(grid,mark).ratio;
    if(Math.abs(progress-ratio)<.0012&&!grid.completed){
      return {grid,impression:{base:pending.base,marks:pending.marks.slice()},ratio};
    }
  }
  const grid=createSteleRubbingGrid(progress);
  return {grid,impression:{base:progress,marks:[] as number[]},ratio:progress};
}

// 5. Bamboo Fortune Cylinder Shake Physics
export interface CylinderShakeState {
  energy: number;
  stickEjected: boolean;
  tilt: number;
  angularVel: number;
}

export function createCylinderShakeState(): CylinderShakeState {
  return { energy: 0, stickEjected: false, tilt: 0, angularVel: 0 };
}

export function applyCylinderShake(
  state: CylinderShakeState,
  deltaX: number,
  deltaY: number,
): { rattled: boolean; ejected: boolean } {
  if (state.stickEjected) return { rattled: false, ejected: false };
  if (!Number.isFinite(deltaX) || !Number.isFinite(deltaY)) {
    return { rattled: false, ejected: false };
  }
  const mag = Math.hypot(deltaX, deltaY);
  if (mag < 6) return { rattled: false, ejected: false };
  const gain = Math.min(0.26, mag / 240);
  state.energy = Math.min(1, state.energy + gain);
  state.angularVel = Math.max(-12, Math.min(12, state.angularVel + deltaX * 0.08));
  // Twenty-four 10-pixel samples can sum to 0.9999999999999996.
  if (state.energy >= 1 - 1e-12) {
    state.energy = 1;
    state.stickEjected = true;
    return { rattled: true, ejected: true };
  }
  return { rattled: mag > 16, ejected: false };
}

// 6. Morning Bell Battering Beam Velocity Curve
export function computeBellStrikePower(pullFraction: number): number {
  const safePull = Number.isFinite(pullFraction) ? pullFraction : 0.15;
  const f = Math.max(0.15, Math.min(1, safePull));
  return Number((0.28 + 0.72 * Math.pow(f, 1.35)).toFixed(3));
}

// 7. Pine-Wind Tea Pavilion Brewing & 3-Breath Cycle (松风茶亭 · 品茗调息)
export type TeaStep = "warm" | "steep" | "sip" | "complete";

export interface TeaRitualState {
  step: TeaStep;
  steepProgress: number; // 0..1
  breathsCompleted: number; // 0..3
  completedCount: number;
}

export function createTeaRitualState(completedCount = 0): TeaRitualState {
  return {
    step: "warm",
    steepProgress: 0,
    breathsCompleted: 0,
    completedCount,
  };
}

export function advanceTeaWarm(state: TeaRitualState): TeaRitualState {
  if (state.step !== "warm") return state;
  return { ...state, step: "steep", steepProgress: 0 };
}

export function advanceTeaSteep(state: TeaRitualState, delta: number): TeaRitualState {
  if (state.step !== "steep") return state;
  const prog = Math.min(1, state.steepProgress + Math.max(0, delta));
  return {
    ...state,
    steepProgress: prog,
    step: prog >= 1 ? "sip" : "steep",
  };
}

export function advanceTeaSipBreath(state: TeaRitualState): {
  next: TeaRitualState;
  justCompleted: boolean;
} {
  if (state.step !== "sip") return { next: state, justCompleted: false };
  const breaths = Math.min(3, state.breathsCompleted + 1);
  if (breaths >= 3) {
    return {
      next: {
        ...state,
        breathsCompleted: 3,
        step: "complete",
        completedCount: state.completedCount + 1,
      },
      justCompleted: true,
    };
  }
  return { next: { ...state, breathsCompleted: breaths }, justCompleted: false };
}
