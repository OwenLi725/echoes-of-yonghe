import {CourtAir,waterAndWind,type Listener} from "./gardenAir";
import {StringPath,silkSample} from "./silk";
import {courtyard,wall} from "./echoScore";
import {CourtyardSteps} from "./footsteps";
import {cueSound,type Cue,type DayMix} from "./dayScore";
import {leafRustle} from "./leafRustle";
import {CourtRain} from "./courtRain";
import {flightSound} from "./wingBeats";
import {lightStep,silkRefrain} from "./cloudChimes";
import type {Form as DragonForm} from "../rituals/cloudScroll";
import {hillNote,hillTune} from "./hillNotes";
import {teaSound} from "./teaSounds";
import {beadContact} from "./strandNotes";
import type {BeadMaterialId} from "../types/sanctuary";
import {bambooRattle,bambooTone} from "./bamboo";
import type {NoteIndex} from "../rituals/northernArts";
import {luteVoice} from "./pearLute";
import type {StringIndex} from "../rituals/lute";
import {morningBell,eveningDrum,wheelNote,strike} from "./towerNotes";
import {purr} from "./purr";
import type {CatId} from "../types/sanctuary";
import { SanctumChimes, type PlaceInHall } from "./SanctumChimes";
import type { AudioEngineState, AudioSettings, FootstepSurface, Footstep } from "../types/sanctuary";
import {
  ChantingSynth,
  playSingingBowlChime,
  playWoodenFishKnock,
} from "./ChantingSynth";

const PENTATONIC_HZ = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25] as const;

/**
 * Unified 100% offline Web Audio engine powering:
 * - Spatial sutra chanting assembly (ChantingSynth vowel formants + synced wooden fish/bowl)
 * - Soft pentatonic guqin plucks & courtyard wind chimes
 * - Filtered wind/leaf rustle ambience
 * - Tactile foley: footsteps, ginkgo leaf scatter, prayer wheel brass hum,
 *   morning bell harmonic resonance, drum center vs. rim, wishing coin splash,
 *   108 prayer bead clicks, silent blessing chime, tea pour, and cat purr.
 */
export class SanctuaryAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private chantingBus: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private chanting: ChantingSynth | null = null;
  private chimes?: SanctumChimes;
  private strings=new StringPath();
  private soundboard?:GainNode;
  private stringsOut?:GainNode;
  private playingStrings=false;
  private rain?:CourtRain;
  private air?:CourtAir;
  private settings: AudioSettings;
  private unlocked = false;
  private targetChantingProximity = 0.14;
  private focusSoftened = false;
  private onBeatTick?: (beatIndex: number, nowMs: number) => void;

  constructor(settings: AudioSettings, onBeatTick?: (beatIndex: number, nowMs: number) => void) {
    this.settings = { ...settings };
    this.onBeatTick = onBeatTick;
  }

  // Open the output device under the arrival screen. No sources or audible
  // output are created until the first trusted gesture, including on iOS.
  prepare(): void {
    if (this.ctx || typeof window === "undefined") return;
    const Ctor = window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    try { if (Ctor) this.ctx = new Ctor(); } catch { /* retry on interaction */ }
  }

  get ready(){return this.unlocked&&this.ctx?.state==="running"}
  private resumeOutput(){
    const ctx=this.ctx;
    if(ctx&&ctx.state!=="running"&&ctx.state!=="closed"){
      void ctx.resume().catch(()=>{/* A later gesture may reacquire the output device. */});
    }
  }

  unlock(): void {
    if (this.unlocked) {
      this.resumeOutput();
      return;
    }
    if (typeof window === "undefined") return;
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    try {
      const ctx = this.ctx ?? new Ctor();
      this.ctx = ctx;

      this.masterGain = ctx.createGain();
      this.masterGain.gain.value=0;
      this.masterGain.connect(ctx.destination);

      this.ambienceGain = ctx.createGain();
      this.ambienceGain.connect(this.masterGain);

      this.musicGain = ctx.createGain();
      this.musicGain.connect(this.masterGain);

      this.chantingBus = ctx.createGain();
      this.chantingBus.connect(this.masterGain);

      this.sfxGain = ctx.createGain();
      this.sfxGain.connect(this.masterGain);

      this.chanting = new ChantingSynth(ctx, this.chantingBus, (beat, nowMs) => {
        this.onBeatTick?.(beat, nowMs);
      });
      this.chanting.start();
      this.chanting.setSpatialGain(this.targetChantingProximity);

      try{this.air=new CourtAir(this.ambienceGain)}catch{/* Keep the other buses available. */}
      this.applySettings(this.settings);
      this.unlocked = true;
      this.resumeOutput();
    } catch {
      // Headless or blocked audio context — fail silently without console errors
    }
  }

  private restStrings(until:number){
    this.strings.rest(until);
    // Mute the return of the courtyard too. A note that ended just before
    // entering the guided visit otherwise rings over its opening chord.
    if(this.stringsOut&&this.playingStrings){
      this.playingStrings=false;
      this.stringsOut.gain.setTargetAtTime(0,this.stringsOut.context.currentTime,.041);
    }
  }

  hearGarden(view:Listener,still:boolean){
    const c=this.ctx;
    if(!this.unlocked||!c||c.state!=="running"||!this.musicGain)return;
    const {master,music,ambience,muted}=this.settings;
    const enabled=master>0&&!muted;
    this.air?.frame(view,enabled&&ambience>0&&!this.touring,!this.listening);
    if(!enabled||music<=0||this.listening||this.touring||this.inRecital){
      this.restStrings(c.currentTime+1.926);
      return;
    }
    if(!this.soundboard||!this.stringsOut){
      this.stringsOut=c.createGain();
      this.stringsOut.gain.value=0;
      this.stringsOut.connect(this.musicGain);
      try{this.soundboard=courtyard(this.stringsOut)}catch{this.soundboard=this.stringsOut}
    }
    const play=this.strings.next(this.soundboard,view.season,this.targetChantingProximity,still,this.focusSoftened);
    if(play&&!this.playingStrings){
      this.playingStrings=true;
      this.stringsOut.gain.setTargetAtTime(1,c.currentTime,.009);
    }
  }

  // A guided visit uses the existing mixer and its three independent
  // sliders. Rapid scrubbing retires the previous notes before the new
  // scene. The shared ambience, room and audio device stay alive.
  private touring=false;
  private phrase?:DayMix;
  guidedVisit(active:boolean){
    this.touring=active;
    if(active&&this.ctx)this.restStrings(this.ctx.currentTime+1.926);
    if(!active)this.clearPhrase();
  }
  clearPhrase(){
    if(!this.phrase)return;
    const channels=Object.values(this.phrase);
    for(const bus of channels)bus.gain.setTargetAtTime(0,bus.context.currentTime,.024);
    this.phrase=undefined;
    window.setTimeout(()=>channels.forEach(bus=>bus.disconnect()),187);
  }
  perform(cue:Cue){
    if(!this.touring||!this.ctx||this.ctx.state!=="running"||!this.unlocked||this.settings.muted||
       !this.musicGain||!this.ambienceGain||!this.sfxGain)return;
    const send=(dest:GainNode)=>{
      const bus=dest.context.createGain();
      bus.connect(dest);
      return bus;
    };
    this.phrase??={music:send(this.musicGain),effects:send(this.sfxGain),air:send(this.ambienceGain)};
    cueSound(this.phrase,cue);
  }


  private inRecital=false;
  private instrument?:GainNode;
  soloInstrument(active:boolean){
    this.inRecital=active;
    if(active&&this.ctx)this.restStrings(this.ctx.currentTime+1.926);
    if(!active&&this.instrument){
      const tail=this.instrument;
      this.instrument=undefined;
      tail.gain.setTargetAtTime(0,tail.context.currentTime,.017);
      setTimeout(()=>tail.disconnect(),128);
    }
  }
  instrumentOutput(){
    if(!this.inRecital||!this.unlocked||!this.sfxGain)return null;
    if(!this.instrument){
      this.instrument=this.sfxGain.context.createGain();
      this.instrument.connect(this.sfxGain);
    }
    return this.instrument;
  }

  private listening=false;
  listenToScore(active:boolean){
    if(this.listening===active)return;
    this.listening=active;
    this.applySettings(this.settings);
  }
  openScore(){
    this.unlock();
    return this.masterGain;
  }

  applySettings(settings: AudioSettings): void {
    this.settings = { ...settings };
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const softScale = this.focusSoftened ? 0.65 : 1.0;
    const master = settings.muted ? 0 : settings.master * softScale;
    this.masterGain.gain.setTargetAtTime(master, now, 0.08);
    this.ambienceGain?.gain.setTargetAtTime(settings.ambience*(this.listening?.085:1), now, 0.12);
    this.musicGain?.gain.setTargetAtTime(this.listening?0:settings.music, now, 0.12);
    this.chantingBus?.gain.setTargetAtTime(this.listening?0:settings.chanting, now, 0.12);
    this.sfxGain?.gain.setTargetAtTime(settings.sfx, now, 0.06);
  }

  hearRain(shelter:number,paper=0){
    if(!this.unlocked||!this.ctx||!this.ambienceGain)return;
    if(shelter>=0&&!this.settings.muted&&this.settings.ambience>0){
      this.rain??=new CourtRain(this.ctx,this.ambienceGain);
    }
    this.rain?.frame(shelter,paper);
  }

  setChantingProximity(gain01: number): void {
    this.targetChantingProximity = Math.max(0.02, Math.min(1, gain01));
    this.chanting?.setSpatialGain(this.targetChantingProximity);
  }

  setFocusSoftened(active: boolean): void {
    this.focusSoftened = active;
    this.applySettings(this.settings);
  }

  getChantingAnchorMs(): number {
    return this.chanting?.getAnchorMs() ?? Date.now();
  }


  private readonly steps=new CourtyardSteps();
  private lastFootfall=-Infinity;
  playFootstep(interior:boolean,surface:FootstepSurface,contact:Footstep):void {
    if(!this.ctx||!this.sfxGain||this.settings.muted||!this.settings.sfx)return;
    // A long frame can carry both heel contacts of a brisk turn.
    // Keep the attacks distinct on the audio clock with at most one
    // pending beat. A resumed tab must never replay a queue of steps.
    const now=this.ctx.currentTime;
    const delay=Math.max(0,Math.min(.152,this.lastFootfall+.152-now));
    this.lastFootfall=now+delay;
    this.steps.play(this.ctx,this.sfxGain,surface,interior,contact,delay);
  }

  playWings(from:number,to:number,power:number){
    if(this.ctx&&this.ambienceGain&&!this.settings.muted&&this.settings.ambience)
      flightSound(this.ctx,this.ambienceGain,from,to,power);
  }

  playLeafRustle(power=1,pan=0,sweeping=false): void {
    const ctx=this.ctx,out=sweeping?this.ambienceGain:this.sfxGain;
    if(!ctx||!out||this.settings.muted||power<=.001||!(sweeping?this.settings.ambience:this.settings.sfx))return;
    leafRustle(ctx,out,power,pan,sweeping);
  }

  private lowerFlute?:()=>void;
  flute(index:NoteIndex|null,length:number,level:number,pan:number,lesson:boolean){
    this.lowerFlute?.();
    this.lowerFlute=undefined;
    const bus=lesson?this.sfxGain:this.musicGain;
    const volume=lesson?this.settings.sfx:this.settings.music;
    if(index===null||!this.ctx||!bus||this.settings.muted||!volume||level<.001)return;
    this.restStrings(this.ctx.currentTime+length+1.316);
    this.lowerFlute=bambooTone(this.ctx,bus,index,length,level,pan);
  }

  singStar(i:number){
    if(!this.ctx||!this.sfxGain||this.settings.muted||!this.settings.sfx)return;
    const frequency=[293.665,369.994,440,493.883,659.26,587.33,880][i];
    if(!frequency)return;
    const p=(3-i)/6;
    const f=frequency;
    strike(this.ctx,this.sfxGain,this.ctx.currentTime,.27,[
      [f,.356,2.916,2.61],[f*1.004,.187,2.44,.68],
      [f*2.013,.154,1.047],[f*2.711,.073,1.428],
      [f*3.055,.036,.927],[f*4.11,.086,.412],[f*5.081,.041,.148]
    ],p);
  }

  playWire(index:StringIndex,force:number){
    if(!this.ctx||!this.sfxGain||this.settings.muted||this.settings.sfx===0)return;
    luteVoice(this.ctx,this.sfxGain,index,force);
  }

  playCloud(form:DragonForm,step:number,pan:number){
    if(!this.ctx||!this.sfxGain||this.settings.muted||!this.settings.sfx)return;
    lightStep(this.ctx,this.sfxGain,form,step,pan);
  }
  playScroll(){
    if(!this.ctx||!this.sfxGain||this.settings.muted||!this.settings.sfx)return;
    const ctx=this.ctx,bus=ctx.createGain();
    bus.connect(this.sfxGain);
    silkRefrain(ctx,bus);
    return ()=>{
      bus.gain.setTargetAtTime(.0001,ctx.currentTime,.029);
      window.setTimeout(()=>bus.disconnect(),223);
    };
  }
  playMountain(index:number){
    if(!this.ctx||!this.sfxGain||this.settings.muted||!this.settings.sfx)return;
    hillNote(this.ctx,this.sfxGain,index);
  }
  playOnMountain(){
    if(!this.ctx||!this.sfxGain||this.settings.muted||!this.settings.sfx)return;
    const ctx=this.ctx,bus=ctx.createGain();
    bus.connect(this.sfxGain);
    for(const [t,i,p,octave] of hillTune)hillNote(ctx,bus,i,p,t,octave);
    return ()=>{
      bus.gain.setTargetAtTime(.0001,ctx.currentTime,.029);
      window.setTimeout(()=>bus.disconnect(),219);
    };
  }
  playEaveTone(index: import("../rituals/northernArts").NoteIndex):void {
    if(!this.ctx||!this.sfxGain||this.settings.muted)return;
    const ctx=this.ctx,t=ctx.currentTime,hz=PENTATONIC_HZ[index]*2;
    const pan=ctx.createStereoPanner?.();
    if(pan){pan.pan.value=(index-2)*.218;pan.connect(this.sfxGain)}
    const partials=[
      [1,.139,1.87],[1.003,.043,1.41],[2.063,.035,.89],[2.717,.029,1.28],[4.36,.013,.243],[5.207,.008,.117]
    ];
    for(const [ratio,amplitude,duration] of partials){
      const osc=ctx.createOscillator(),g=ctx.createGain();
      osc.frequency.setValueAtTime(hz*ratio,t);
      g.gain.setValueAtTime(0,t);
      g.gain.linearRampToValueAtTime(amplitude,t+(ratio>2?.003:.009));
      g.gain.exponentialRampToValueAtTime(.00001,t+duration);
      osc.connect(g).connect(pan??this.sfxGain);
      osc.onended=()=>{
        osc.disconnect();g.disconnect();
        if(ratio===1)pan?.disconnect();
      };
      osc.start(t);
      osc.stop(t+duration+.014);
    }
  }

  playPrayerWheelChime(index:number,resonated:boolean,force=10):void{
    if(this.ctx&&this.sfxGain&&!this.settings.muted)wheelNote(this.ctx,this.sfxGain,index,resonated,force);
  }

  playLampIgnite(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(523.25, now);
    osc.frequency.exponentialRampToValueAtTime(1046.5, now + 0.22);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  playDiscoveryChime(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const chord = [523.25, 659.25, 783.99, 1046.5];
    const now = this.ctx.currentTime;
    chord.forEach((hz, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + i * 0.09;
      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(hz, t);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 1.6);
    });
  }

  playWoodenFish(onBeat: boolean): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    playWoodenFishKnock(this.ctx, this.sfxGain, onBeat ? 0.34 : 0.22, onBeat);
  }

  playAltarChime(place: PlaceInHall): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    this.chimes ??= new SanctumChimes(this.ctx, this.sfxGain);
    this.chimes.play(place);
  }

  playSingingBowl(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    playSingingBowlChime(this.ctx, this.sfxGain, 0.22);
  }

  playBellStrike(power:number,delay=0){
    if(this.ctx&&this.sfxGain&&!this.settings.muted)morningBell(this.ctx,this.sfxGain,power,delay);
  }

  playDrumStrike(hitRim:boolean,x=0,delay=0){
    if(this.ctx&&this.sfxGain&&!this.settings.muted)eveningDrum(this.ctx,this.sfxGain,hitRim,x,delay);
  }

  playCoinSplash(hitBowl: boolean, combo: number): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    if (hitBowl) {
      const baseHz = 980 + Math.min(6, combo) * 75;
      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(baseHz, now);
      osc.frequency.exponentialRampToValueAtTime(baseHz * 1.48, now + 0.08);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.18, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 1.15);
    } else {
      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.16);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.12, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.28);
    }
  }

  playBeadClick(kind:BeadMaterialId,count:number,quarter:boolean):void{
    if(!this.ctx||!this.sfxGain||this.settings.muted)return;
    beadContact(this.ctx,this.sfxGain,kind,count,quarter,0,this.contact++);
  }

  playBlessingChime(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const notes = [659.25, 880.0, 1046.5];
    notes.forEach((hz, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + i * 0.075;
      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(hz, t);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.1, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 1.25);
    });
  }

  playTea(tone:import("../rituals/teaService").TeaTone,strength:number){
    if (!this.ctx || !this.sfxGain || this.settings.muted || !this.settings.sfx) return;
    teaSound(this.ctx,this.sfxGain,tone,strength);
  }

  private lastPurr?:{gain:GainNode;src:AudioBufferSourceNode};
  private samples=new Map<CatId,AudioBuffer>();
  private catVoice(c:AudioContext,id:CatId){
    let sound=this.samples.get(id);
    if(!sound){
      sound=c.createBuffer(1,Math.round(c.sampleRate*1.871),c.sampleRate);
      purr(sound.getChannelData(0),c.sampleRate,id);
      this.samples.set(id,sound);
    }
    return sound;
  }
  // Fill the small sample banks while the arrival painting is visible.
  // Playback still waits for the visitor. A deferred audio context can
  // fill a missing buffer on the first note.
  async prepareSounds(step:()=>Promise<void>){
    const c=this.ctx;
    if(!c||this.settings.muted)return;
    if(this.settings.ambience){
      try{waterAndWind(c)}catch{/* Retry at the first gesture. */}
      await step();
    }
    if(this.settings.music){
      try{wall(c)}catch{/* The dry instrument remains available. */}
      await step();
      for(const touch of ["open","pressed","harmonic"] as const){
        try{silkSample(c,touch)}catch{break}
        await step();
      }
    }
    if(!this.settings.sfx)return;
    try{this.steps.prime(c)}catch{/* Try the first actual footstep on demand. */}
    for(const id of ["suyou","yinxing","xuanmo"] as const){
      try{this.catVoice(c,id)}catch{return}
      await step();
    }
  }
  playCatPurr(id:CatId="suyou"): void {
    const c=this.ctx;
    if(!c||!this.sfxGain||this.settings.muted)return;
    const t=c.currentTime;
    if(this.lastPurr){
      this.lastPurr.gain.gain.setTargetAtTime(0,t,.017);
      this.lastPurr.src.stop(t+.086);
    }
    const sound=this.catVoice(c,id);
    const src=c.createBufferSource(),gain=c.createGain();
    this.lastPurr={gain,src};
    src.buffer=sound;
    src.connect(gain).connect(this.sfxGain);
    src.onended=()=>{
      if(this.lastPurr?.src===src)this.lastPurr=undefined;
      src.disconnect();gain.disconnect();
    };
    src.start(t);
  }

  private contact=0;
  playBambooRattle(energy=.8,pan=.142): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted || !this.settings.sfx) return;
    bambooRattle(this.ctx,this.sfxGain,energy,pan,0,this.contact++);
  }

  playInkDab(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(140 + Math.random() * 40, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.05);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.07, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  playDoorTransition(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(196, now);
    osc.frequency.exponentialRampToValueAtTime(130.8, now + 0.25);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.07, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  getState(): AudioEngineState {
    return {
      unlocked: this.unlocked,
      contextState: this.ctx ? this.ctx.state : "uninitialized",
      muted: this.settings.muted,
      chantingActive: this.unlocked && !this.settings.muted && this.targetChantingProximity > 0.05,
      chantingGain: this.targetChantingProximity,
      focusSoftened: this.focusSoftened,
      settings: { ...this.settings },
    };
  }

  dispose(): void {
    this.guidedVisit(false);
    this.soloInstrument(false);
    this.air?.stop();this.air=undefined;
    this.restStrings(0);
    this.stringsOut?.disconnect();this.stringsOut=undefined;
    this.soundboard=undefined;this.strings=new StringPath();
    this.lowerFlute?.();
    this.lowerFlute=undefined;
    this.rain?.stop();this.rain=undefined;
    this.chanting?.dispose();
    this.chimes=undefined;
    this.samples.clear();this.lastPurr=undefined;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.unlocked = false;
  }
}
