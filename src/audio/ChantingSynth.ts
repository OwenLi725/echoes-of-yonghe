import {strike} from "./towerNotes";
import { cueAfterWake } from "../rituals/chantingRitual";
import { WORLD_MAIN_HALL_CENTER } from "../world/worldLayout";

const VOWEL_FORMANTS: ReadonlyArray<{ f1: number; f2: number }> = [
  { f1: 450, f2: 820 },  // om
  { f1: 700, f2: 1180 }, // ma
  { f1: 310, f2: 2150 }, // ni
  { f1: 360, f2: 740 },  // hu
  { f1: 680, f2: 1250 }, // na
  { f1: 480, f2: 900 },  // mo
];

const CHOIR_FREQS_HZ = [110.07, 109.62, 164.81, 220.32] as const;
const CHOIR_WEIGHTS = [.46, .33, .21, .113] as const;

export function playWoodenFishKnock(
  ctx: BaseAudioContext, dest: AudioNode, gain=.24, accent=false, delay=0
): void {
  // Hollow body, two short rim modes and a soft felt contact. A barely
  // higher attack on the downbeat, with the pitch of the body unchanged.
  strike(ctx,dest,ctx.currentTime+delay,gain,[
    [693.4,.526,.273,accent?44:28,.0029],[728.33,.188,.162,16,.0024],
    [407.7,.267,.296,41,.003],[1138.1,.182,.193,43,.002],
    [1761,.11,.124,13,.002],[2287,.056,.058,155,.0016],
    [226,.21,.121,46,.0023],[3794,accent?.06:.035,.047,-68,.0009],
  ],-.247);
}

export function playSingingBowlChime(
  ctx: BaseAudioContext,dest:AudioNode,gain=.16,delay=0
):void{
  // The pairs are deliberately a little apart. Their interference gives
  // the unforced swell of a singing bowl over its long decay.
  strike(ctx,dest,ctx.currentTime+delay,gain,[
    [293.66,.396,5.67,.584,.012],[294.52,.245,5.049,.812,.014],
    [587.33,.285,4.81,.31,.009],[588.45,.121,4.06,.16,.011],
    [821.5,.132,2.226,.73],[823,.088,2.04,.42],
    [1570,.061,1.39,1.12],[2482,.052,.918,3.84],
    [3532,.044,.382,14,.0023],[491,.182,.124,88,.0019],
  ],.247);
}

export function playCeremonialDrum(
  ctx: AudioContext,
  dest: AudioNode,
  gain = 0.28,
): void {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(92, now);
  osc.frequency.exponentialRampToValueAtTime(52, now + 0.24);

  const sub = ctx.createOscillator();
  sub.type = "triangle";
  sub.frequency.setValueAtTime(68, now);
  sub.frequency.exponentialRampToValueAtTime(46, now + 0.35);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(gain, now + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

  osc.connect(g);
  sub.connect(g);
  g.connect(dest);
  osc.start(now);
  sub.start(now);
  osc.stop(now + 0.7);
  sub.stop(now + 0.7);
}

export function computeChantingProximityGain(
  visitorX: number,
  visitorZ: number,
  joined: boolean,
): number {
  if (joined) return 1.0;
  if (!Number.isFinite(visitorX) || !Number.isFinite(visitorZ)) return 0.12;
  const dPalace = Math.hypot(
    visitorX - WORLD_MAIN_HALL_CENTER.x,
    visitorZ - WORLD_MAIN_HALL_CENTER.z,
  );
  const dGate = Math.hypot(visitorX, visitorZ - 7.4);
  const nearest = Math.min(dPalace, dGate * 1.45);
  const maxHear = 52;
  if (nearest >= maxHear) return 0.04;
  const atten = 1 / (1 + Math.pow(nearest / 11, 1.5));
  return Math.max(0.06, Math.min(0.92, atten));
}

export class ChantingSynth {
  private readonly ctx: AudioContext;
  private readonly dest: AudioNode;

  private masterGain: GainNode;
  private droneGain: GainNode;
  private f1Filter: BiquadFilterNode;
  private f2Filter: BiquadFilterNode;
  private droneOscs: OscillatorNode[] = [];

  private timerId: ReturnType<typeof setTimeout> | null = null;
  private started = false;
  private disposed = false;
  private dueIndex=1;
  private currentGain = 0;
  private anchorMs = Date.now();
  private onBeatTick?: (beatIndex: number, nowMs: number) => void;

  constructor(
    ctx: AudioContext,
    dest: AudioNode,
    onBeatTick?: (beatIndex: number, nowMs: number) => void,
  ) {
    this.ctx = ctx;
    this.dest = dest;
    this.onBeatTick = onBeatTick;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = 0.0001;
    this.masterGain.connect(this.dest);

    this.droneGain = ctx.createGain();
    this.droneGain.gain.value = 0.14;
    this.droneGain.connect(this.masterGain);

    this.f1Filter = ctx.createBiquadFilter();
    this.f1Filter.type = "bandpass";
    this.f1Filter.frequency.value = VOWEL_FORMANTS[0].f1;
    this.f1Filter.Q.value = 4.2;

    this.f2Filter = ctx.createBiquadFilter();
    this.f2Filter.type = "bandpass";
    this.f2Filter.frequency.value = VOWEL_FORMANTS[0].f2;
    this.f2Filter.Q.value = 5.0;

    this.f1Filter.connect(this.droneGain);
    this.f2Filter.connect(this.droneGain);
  }

  start(): void {
    if (this.started || this.disposed) return;
    this.started = true;
    this.anchorMs = Date.now();

    CHOIR_FREQS_HZ.forEach((hz, idx) => {
      const osc = this.ctx.createOscillator();
      // A softened harmonic spectrum avoids the constant buzz of a raw
      // saw. Two close basses breathe against a fifth and a light octave.
      const harmonics=new Float32Array(22);
      for(let i=1;i<harmonics.length;i++){
        harmonics[i]=(1-.016*i)*(i%2?.89:.68)/Math.pow(i,1.136+.058*idx);
      }
      osc.setPeriodicWave(this.ctx.createPeriodicWave(new Float32Array(harmonics.length),harmonics));
      osc.frequency.value = hz;
      const g = this.ctx.createGain();
      g.gain.value = CHOIR_WEIGHTS[idx];
      osc.connect(g);
      g.connect(this.f1Filter);
      g.connect(this.f2Filter);
      osc.start();
      this.droneOscs.push(osc);
    });

    this.wake();
  }

  setSpatialGain(gain: number): void {
    const clamped = Math.max(0.0001, Math.min(1, gain));
    if (this.disposed || Math.abs(gain-this.currentGain)<.0005) return;
    this.currentGain = gain;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(clamped, now, 0.18);
  }

  getSpatialGain(): number {
    return this.currentGain;
  }

  getAnchorMs(): number {
    return this.anchorMs;
  }

  private wake(){
    if(this.disposed)return;
    const cue=cueAfterWake(this.anchorMs,Date.now(),this.dueIndex);
    this.dueIndex=cue.next;
    this.timerId=setTimeout(()=>this.wake(),cue.wait);
    if(cue.play!==null&&this.ctx.state==="running"&&this.currentGain>.01&&
        (typeof document==="undefined"||!document.hidden))this.stepBeat(cue.play);
  }

  private stepBeat(beatIdx:number): void {
    const now = this.ctx.currentTime;
    const vowel = VOWEL_FORMANTS[Math.floor(beatIdx / 2) % VOWEL_FORMANTS.length];
    this.f1Filter.frequency.setTargetAtTime(vowel.f1, now, 0.14);
    this.f2Filter.frequency.setTargetAtTime(vowel.f2, now, 0.14);

    const phrase=beatIdx%8;
    this.droneGain.gain.setTargetAtTime(phrase===7?.078:phrase%4===0?.238:.177,now,.096);
    this.droneGain.gain.setTargetAtTime(phrase===7?.011:.082,now+.53,.163);
    this.droneOscs.forEach((osc,i)=>{
      const lift=phrase===0?5.2:phrase===7?-7.31:1.07;
      osc.detune.setTargetAtTime(lift+2.4*Math.sin(i*1.81+beatIdx*1.82),now,.122);
      osc.detune.setTargetAtTime(lift-3.74,now+.478,.178);
    });

    playWoodenFishKnock(this.ctx, this.masterGain, 0.123, beatIdx % 4 === 0);

    if (beatIdx % 4 === 0) {
      playSingingBowlChime(this.ctx, this.masterGain, 0.079);
    }

    if (beatIdx % 8 === 0) {
      playCeremonialDrum(this.ctx, this.masterGain, 0.16);
    }

    this.onBeatTick?.(beatIdx, Date.now());
  }

  dispose(): void {
    this.disposed = true;
    if (this.timerId !== null) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
    for (const osc of this.droneOscs) {
      try {
        osc.stop();
      } catch {
        // already stopped
      }
    }
    this.droneOscs = [];
  }
}
