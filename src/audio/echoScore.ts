import {bambooTone} from "./bamboo";
import {stringAt} from "./silk";
import {luteSamples} from "./pearLute";
import {morningBell} from "./towerNotes";

export function echoPhrase(n: number): number[] {
  return [Math.floor(n / 9), Math.floor(n / 3) % 3, n % 3];
}
const names = ["银杏", "疏雨", "荷塘", "松间", "云台", "檐下"];
const endings = ["听钟", "晚照", "微澜", "清音", "归静"];
export function songName(score: number[]): string {
  return names[(score[0] + score[3]) % names.length] + endings[(score[1] + score[2]) % endings.length];
}

export type Note = { time:number; voice:number; pitch:number; gain:number; string?:boolean; breath?:number };
const scales = [[587.33, 739.99, 880], [440, 493.88, 659.26], [146.83, 146.83, 146.83], [340, 398, 460], [146.83, 220, 246.94, 293.66, 369.99]];
export const powers = [0.45, 0.72, 1];
export const WATER = 1, BELL = 2, WOOD = 3, DRONE = 4;

/** A 32-beat score. The later phrases vary and answer the player's first three notes. */
export function arrangeEcho(score: number[]): { notes: Note[]; length: number } {
  const [wind, water, bell, beat] = score.map(echoPhrase);
  const tempo = 0.56 + (4 - beat[1] - beat[2]) * 0.043;
  const notes: Note[] = [];
  const add = (t: number, voice: number, pitch: number, gain: number) =>
    notes.push({ time: t * tempo, voice, pitch, gain });
  [0, 1, 2, 1, 3, 1, 0, 0].forEach((p, bar) => {
    add(4 * bar+.217, DRONE, p, .289);
    if(bar===3||bar===5){
      // A brushed answer fills the pause between the visitor's phrases.
      add(4*bar+2.8,DRONE,3,.229);
      add(4*bar+3.22,DRONE,4,.171);
    }
    if (bar % 2 === 0) add(4 * bar+.277, DRONE, bar === 2 ? 4 : 1, 0.162);
  });
  // Muted plucked strings accompany the four voices. Ornamentation grows
  // out of the opening bells, and thins out again for the cadence.
  const brush=(at:number,root:number,weight:number)=>{
    notes.push({time:tempo*at,voice:DRONE,pitch:root,gain:weight,string:true});
  };
  const lines=[
    [0,1,3],[1,4,3,1],[2,4,3],[1,2,1],[0,1,3,4],[2,1,3],[1,3,4],[0,1,3]
  ];
  for(const [bar,line] of lines.entries()){
    for(const [i,p] of line.entries()){
      const at=bar*4+[.093,1.013,2.46,3.116][i];
      if(bar===0&&i===0)continue;
      brush(at,p,[.491,.397,.349,.23][i]*(bar===7?.83:1));
    }
  }
  for(const [i,key] of wind.entries()){
    const t=16+1.497*i;
    brush(t-.149,[1,3,4][key],.271);
    brush(t,[3,4,1][key],.43);
  }
  // A returning phrase on low bamboo answers the first three bells. It
  // pauses at the bell tower, then holds the final D through the last drop.
  const breathe=(at:number,pitch:number,duration:number,gain=.342)=>
    notes.push({time:at*tempo,voice:DRONE,pitch,gain,breath:duration*tempo});
  const air=wind.map(i=>[1,2,4][i]);
  breathe(5.008,2,.565,.254);
  breathe(5.59,1,1.871);
  for(const [j,key] of air.entries())breathe([8.44,9.72,10.269][j],key,[1.27,.563,1.534][j]);
  breathe(13.78,2,.451,.292);
  breathe(14.215,4,1.672,.369);
  breathe(18.34,4,1.71,.315);
  breathe(19.981,2,1.83);
  breathe(21.857,1,1.42,.291);
  breathe(24.631,air[1],1.47,.27);
  breathe(26.144,2,.908,.33);
  breathe(28.62,4,.591,.24);
  breathe(29.18,2,.817,.26);
  breathe(30,1,2.464,.268);
  brush(27.52,3,.213);
  brush(30.816,1,.249);
  brush(31.123,3,.391);
  [0, 12, 27.865].forEach((t, i) => add(t, BELL, bell[i], powers[bell[i]]));
  for (let motif = 0; motif < 4; motif++) {
    const t = motif * 8;
    for (let i = 0; i < 3; i++) {
      const reversed = motif === 2 ? 2 - i : i;
      add(t + [.84, 2.027, 2.965][i], 0, wind[reversed], [.569,.393,.52,.344][motif]);
      add(t + [3.59, 4.47, 6.096][i], WATER, water[(reversed + motif) % 3], [.493,.57,.461,.424][motif]);
      if (motif === 1 || motif === 2) {
        add(t + [0, 1.5, 3.0][i] + beat[i] * 0.25, WOOD, beat[i], .576);
        add(t + [4, 5.5, 7.0][i] + beat[i] * 0.25, WOOD, beat[i], .299);
      }
    }
  }
  add(31, WATER, 0, 0.45);
  return { notes: notes.sort((a, b) => a.time - b.time), length: 32 * tempo + 3.6 };
}


// Voices share a D pentatonic register. Different decay constants let the
// bell's beating partials outlive its attack and the hollow block die away
// before the next beat. Times are seconds to an inaudible level.
const partials=[
  [[.502,.027,2.05],[1,.132,4.586],[1.0052,.058,3.981],[1.992,.026,.89],[2.018,.027,1.825],
    [2.709,.043,2.243],[3.176,.021,1.371],[4.139,.029,1.163],[5.462,.009,.618],[6.52,.011,.562],[7.751,.009,.121]],
  [[1,.14,1.763],[1.005,.026,1.556],[2.011,.047,.892],[3.059,.014,.562],[4.001,.019,.246]],
  [], // Same tuned bronze and pendulum transient as the east bell tower.
  [[.528,.048,.36],[1,.253,.357],[1.66,.085,.198],[2.12,.051,.174],[3.418,.05,.129],[6.421,.018,.067]],
  [[1,.151,5.911],[1.003,.074,5.184],[2,.053,3.786],[3.001,.009,3.44],[.5,.061,4.742]]
];
// The glass cups sustain two slightly different pitches. Their bright,
// inharmonic rim dies away sooner than the body of the cup.
const glass=[[1,.118,2.973],[1.0037,.047,2.586],[2.617,.042,1.094],[4.148,.019,.483],[5.41,.008,.214]];
const attacks=[.007,.004,.014,.0019,.228];

// A short tail after the first reflection. The two channels use independent
// noise. Absorption increases with every pass back through the courtyard.
const echoes=new WeakMap<BaseAudioContext,AudioBuffer>();
export function wall(c:BaseAudioContext){
  let impulse=echoes.get(c);
  if(impulse)return impulse;
  const sr=c.sampleRate;
  impulse=c.createBuffer(2,Math.ceil(1.866*sr),sr);
  let seed=375255;
  for(let j=0;j<2;j++){
    const tail=impulse.getChannelData(j);
    let previous=0,low=0;
    for(let i=Math.ceil(sr*(.054+.007*j));i<tail.length;i++){
      const t=i/sr-.053;
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const noise=seed/2147483648-1;
      previous+=(noise-previous)*(.48-.157*t);
      low+=(previous-low)*.015;
      tail[i]=(previous-low)*Math.min(1,t*14)*Math.exp(-3.244*t)*.034;
    }
  }
  echoes.set(c,impulse);
  return impulse;
}

// Early reflections from the two stone walls and the timber gate. Short,
// finite paths keep even rapid repeat taps and interrupted concerts bounded.
export function courtyard(out:GainNode){
  const c=out.context;
  const send=c.createGain();
  const level=c.createDynamicsCompressor();
  level.threshold.value=-10;
  level.knee.value=7;level.ratio.value=5;level.attack.value=.003;level.release.value=.179;
  const floor=c.createBiquadFilter();
  floor.type="highpass";floor.frequency.value=37;floor.Q.value=-2.67;
  level.connect(floor).connect(out);
  if(c.createConvolver){
    try{
      const space=c.createConvolver(),reflection=c.createGain();
      space.normalize=false;
      space.buffer=wall(c);
      reflection.gain.value=.311;
      send.connect(space).connect(reflection).connect(level);
    }catch{/* Early reflections and the dry signal also work without an impulse buffer. */}
  }
  send.connect(level);
  for(const [lag,amount,pan,cutoff] of [[.041,.149,-.79,4600],[.072,.122,.9,3870],
      [.134,.088,-.38,2970],[.231,.073,.62,2470],[.357,.051,-.72,1720],[.502,.029,.37,1330]]){
    const damp=c.createBiquadFilter(),delay=c.createDelay(.581),gain=c.createGain();
    damp.type="lowpass";
    damp.frequency.value=cutoff;
    delay.delayTime.value=lag;
    gain.gain.value=amount;
    send.connect(damp).connect(delay).connect(gain);
    if(c.createStereoPanner){
      const ear=c.createStereoPanner();ear.pan.value=pan;
      gain.connect(ear).connect(level);
    }else gain.connect(level);
  }
  return send;
}

function grain(c:BaseAudioContext,out:AudioNode,n:Note,t:number){
  // Deterministic short contact transients. No microphone or network.
  const {voice:v,pitch:p}=n;
  const len=[.021,.046,.142,.054][v],count=Math.ceil(len*c.sampleRate);
  const noise=c.createBuffer(1,count,c.sampleRate);
  const a=noise.getChannelData(0);
  let k=17321+p*13091+v*52711;
  for(let j=0;j<count;j++){
    k=(1664525*k+1013904223)>>>0;
    const x=j/count;
    a[j]=(k/2147483648-1)*Math.min(1,71*x)*(1-x)**4;
  }
  const strike=c.createBufferSource(),band=c.createBiquadFilter(),g=c.createGain();
  strike.buffer=noise;
  band.type="bandpass";band.Q.value=.781;
  band.frequency.value=[4317,2771,556,2604][v]*(.93+.08*p);
  g.gain.value=[.039,.052,.173,.363][v]*n.gain;
  strike.connect(band).connect(g).connect(out);strike.start(t);
}

const samples=new WeakMap<BaseAudioContext,AudioBuffer>();
function string(to:AudioNode,at:number,hz:number,gain:number){
  const ctx=to.context;
  let sample=samples.get(ctx);
  if(!sample){
    const signal=luteSamples(3,ctx.sampleRate,true);
    sample=ctx.createBuffer(1,signal.length,ctx.sampleRate);
    sample.getChannelData(0).set(signal);
    samples.set(ctx,sample);
  }
  const source=ctx.createBufferSource(),env=ctx.createGain();
  source.buffer=sample;
  source.playbackRate.value=hz/220;
  env.gain.value=gain*.697;
  source.connect(env).connect(to);
  source.start(at);
}

export function sound(out:GainNode,note:Note,base:number,lamps=false){
  const {voice:v,pitch, gain}=note;
  const ctx=out.context;
  const t=base+note.time;
  const freq=scales[v][pitch];
  if(v===BELL){
    const hit=ctx.createGain();
    hit.gain.value=.877;
    hit.connect(out);
    morningBell(ctx,hit,gain,Math.max(0,t-ctx.currentTime));
    return;
  }
  const pan=[(pitch-1)*.61,(pitch-1)*.454,.124,-.163,(pitch-2)*.21][v];
  const bus=ctx.createStereoPanner?.();
  if(bus){bus.pan.value=pan;bus.connect(out)}
  const to=bus??out;
  if(note.breath){
    bambooTone(ctx,out,pitch as 1|2|4,note.breath,gain,-.177,Math.max(0,t-ctx.currentTime),true);
    return;
  }
  if(note.string){
    const light=pitch===4||pitch===3&&gain<.417;
    const touch=light?"harmonic":pitch>0?"pressed":"open";
    stringAt(to,t,freq,gain*.914,touch,pitch===2&&gain>.393?-2:0);
    return;
  }
  if(v!==DRONE)grain(ctx,to,note,t);
  if(v===WATER){
    // Short bubble resonance before the ringing reflection of the drop.
    const o=ctx.createOscillator(),e=ctx.createGain();
    o.frequency.setValueAtTime(freq*1.791,t);
    o.frequency.exponentialRampToValueAtTime(freq*2.83,t+.028);
    e.gain.setValueAtTime(0,t);
    e.gain.linearRampToValueAtTime((lamps?.053:.097)*gain,t+.003);
    e.gain.exponentialRampToValueAtTime(.0001,t+.072);
    o.connect(e).connect(to);o.start(t);o.stop(t+.073);
    string(to,t+.009,freq*.5,gain*.495);
  }
  const chime=v===WATER&&lamps;
  const snap=chime?1:[1.001,.976,1,1.116,.996][v];
  for(const [ratio,amp,length] of chime?glass:partials[v]){
    const osc=ctx.createOscillator(),env=ctx.createGain();
    const hz=freq*ratio;
    const peak=amp*gain;
    const attack=attacks[v];
    osc.frequency.setValueAtTime(hz*snap,t);
    if(snap!==1)osc.frequency.exponentialRampToValueAtTime(hz,t+[0,.065,0,.026,.248][v]);
    env.gain.setValueAtTime(0,t);
    env.gain.linearRampToValueAtTime(peak,t+attack);
    // Leave the resonance in the lower modes after the first bright impact.
    env.gain.exponentialRampToValueAtTime(peak*(v===DRONE?.62:.286),t+length*.211);
    env.gain.exponentialRampToValueAtTime(.000007,t+length);
    osc.connect(env).connect(to);
    osc.start(t);osc.stop(t+length+.012);
  }
}

export async function renderWave(score:number[],lamps=false):Promise<Blob>{
  const {notes,length}=arrangeEcho(score);
  const rate=44100;
  const ctx=new OfflineAudioContext(2,Math.ceil(length*rate),rate);
  const out=ctx.createGain(),room=courtyard(out);
  out.connect(ctx.destination);
  notes.forEach(n=>sound(room,n,.022,lamps));
  return encodeStereo(await ctx.startRendering());
}

// The two instruments share a local, uncompressed stereo file format.
// No microphone or decoded file from the visitor is involved.
export function encodeStereo(mix:AudioBuffer){
  const rate=mix.sampleRate;
  const left=mix.getChannelData(0),right=mix.getChannelData(1);
  const size=left.length*4;
  const bytes=new ArrayBuffer(44+size);
  const view=new DataView(bytes);
  const tag=(offset:number,word:string)=>[...word].forEach((c,i)=>view.setUint8(offset+i,c.charCodeAt(0)));
  const u32=(at:number,n:number)=>view.setUint32(at,n,true);
  const u16=(at:number,n:number)=>view.setUint16(at,n,true);
  tag(0,"RIFF");u32(4,36+size);tag(8,"WAVEfmt ");
  u32(16,16);u16(20,1);u16(22,2);u32(24,rate);u32(28,rate*4);
  u16(32,4);u16(34,16);tag(36,"data");u32(40,size);
  let peak=.001;
  for(let i=0;i<left.length;i++)peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
  const full=28360/peak;
  for(let i=0;i<left.length;i++){
    const gain=full*Math.min(1,(left.length-1-i)/(rate*.19));
    view.setInt16(44+i*4,Math.round(gain*left[i]),true);
    view.setInt16(46+i*4,Math.round(gain*right[i]),true);
  }
  return new Blob([bytes],{type:"audio/wav"});
}
