// Seven strings. Sound the whole length, stop it against the lacquer,
// or touch a node and let the high partials carry the phrase. The three
// attacks share a soundboard, but each has its own pitch and damping.
export type Touch="open"|"pressed"|"harmonic";
type Variety={base:number;pick:number;loss:number;split:number;tone:number;seed:number};
const voices:Record<Touch,Variety>={
  open:{base:146.83,pick:.133,loss:.839,split:.453,tone:1,seed:68937},
  pressed:{base:220,pick:.163,loss:.617,split:.691,tone:1.13,seed:31567},
  harmonic:{base:392,pick:.221,loss:.779,split:.509,tone:.754,seed:11897}
};
const tau=Math.PI*2;
const form=(x:number,mid:number,width:number)=>1/(1+((x-mid)/width)**2);

// Render each instrument once per audio context. In each mode the two
// transverse motions decay at different rates. The small separation is
// audible as a swell after the nail releases the string.
export function silkWave(kind:Touch,rate:number){
  const voice=voices[kind],overtone=kind==="harmonic";
  const hz=voice.base,dt=1/rate;
  const wave=new Float32Array(Math.ceil((overtone?3.16:3.458)*rate));
  let seed=voice.seed;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1};
  const ring=(f:number,level:number,fall:number,phase=0,offset=0)=>{
    if(f>rate*.438)return;
    const omega=dt*tau*f;
    const c=Math.cos(omega),s=Math.sin(omega),fade=Math.exp(-dt/fall);
    let x=Math.cos(phase)*level,y=Math.sin(phase)*level;
    const from=Math.floor(offset*rate),end=Math.min(wave.length,from+Math.ceil(7.5*fall*rate));
    for(let i=from;i<end;i++){
      wave[i]+=y;
      const nx=c*x-s*y;
      y=(s*x+c*y)*fade;x=nx*fade;
    }
  };
  for(let n=1;n<=(overtone?14:38);n++){
    const f=hz*n*Math.sqrt(1+(n*n-1)*(overtone?.000037:.0000114));
    const board=.319+.777*form(f,183,44)+.814*form(f,367,67)+.563*form(f,593,113)
      +.614*form(f,923,156)+.67*form(f,1831,394)+.39*form(f,3280,688);
    const pick=Math.sin(Math.PI*voice.pick*n);
    const gain=board*pick*voice.tone*(1+.147*random())/Math.pow(n,overtone?1.547:.967);
    const cycle=voice.loss*(1+.15*random())/(1+.066*n+.0129*n*n);
    const phase=.085*n+.115*random();
    ring(f,gain,cycle*.837,phase);
    ring(f+voice.split*(.78+.388*n),gain*.465,cycle*1.146,-.147-phase*.617);
    if(n<=8&&!overtone)ring(f*2.001,gain*.044,.26/(1+.312*n),.061*n,.00291);
  }
  // Body modes stay close to the impact. A long noisy tail sounds like
  // a pick held against a vibrating string.
  for(const [f,v,d]of [[102,.114,.071],[226,.188,.064],[448,.179,.047],[857,.106,.041],
    [1516,.084,.023],[2592,.087,.015],[3870,.059,.011],[4921,.041,.013]]){
    ring(f,v*(overtone?.35:1),d,0,.001+.00046*random());
  }
  let lo=0,hi=0,mean=0,peak=0;
  const fast=1-Math.exp(-tau*5371*dt),slow=1-Math.exp(-tau*1882*dt);
  const dc=1-Math.exp(-tau*37*dt),strike=kind==="harmonic"?.169:.287;
  let blow=1,touch=1,fade=1;
  const rasp=Math.exp(-dt/.009),touchFade=Math.exp(-dt/.048),attack=Math.exp(-dt/.00229);
  for(let i=0;i<wave.length;i++){
    hi+=(random()-hi)*fast;lo+=(hi-lo)*slow;
    const rub=(hi-lo)*(blow+touch*.188)*strike;
    const value=(wave[i]+rub)*(1-fade)*Math.min(1,(wave.length-i-1)*dt*6.96);
    mean+=dc*(value-mean);
    wave[i]=value-mean;peak=Math.max(peak,Math.abs(wave[i]));
    blow*=rasp;touch*=touchFade;fade*=attack;
  }
  const scale=(overtone?.249:kind==="pressed"?.345:.303)/peak;
  for(let j=0;j<wave.length;j++)wave[j]*=scale;
  return wave;
}

const cache=new WeakMap<BaseAudioContext,Map<Touch,AudioBuffer>>();
export function silkSample(c:BaseAudioContext,kind:Touch){
  let bank=cache.get(c);
  if(!bank){bank=new Map();cache.set(c,bank)}
  let sample=bank.get(kind);
  if(!sample){
    const data=silkWave(kind,c.sampleRate);
    sample=c.createBuffer(1,data.length,c.sampleRate);
    sample.getChannelData(0).set(data);
    bank.set(kind,sample);
  }
  return sample;
}

export function stringAt(out:AudioNode,at:number,hz:number,gain:number,kind:Touch,slide=0,pan=0){
  const c=out.context;
  const sample=silkSample(c,kind),src=c.createBufferSource(),g=c.createGain();
  src.buffer=sample;
  const motion=src.playbackRate,v=hz/voices[kind].base;
  const head=kind==="harmonic"?1.00066:1.00439;
  motion.setValueAtTime(v*head,at);
  motion.exponentialRampToValueAtTime(v,at+.049);
  if(kind==="pressed"||slide){
    for(let i=1;i<=88;i++){
      const t=.051+i*.017;
      const rise=Math.min(1,Math.max(0,(t-.218)/.392));
      const bend=slide*rise*rise*(3-2*rise);
      const curl=(.00096+.00423*rise)*Math.sin(t*25.833)*Math.min(1,t/.35);
      motion.linearRampToValueAtTime(v*(1+curl)*2**(bend/12),at+t);
    }
  }
  g.gain.value=gain;
  src.connect(g);
  if(pan&&c.createStereoPanner){
    const face=c.createStereoPanner();face.pan.value=pan;g.connect(face).connect(out);
  }else g.connect(out);
  src.start(at);
  return {gain:g,src};
}

const tuning=[110,130.81,146.83,196,220,261.63,293.66,329.63,392,440];
const themes={
  spring:[3,6,8,7,6,4,3,2,4,7,6,3],
  summer:[4,7,8,9,7,4,3,4,6,2,4,3],
  autumn:[2,4,6,4,3,2,0,2,4,3,2,0],
  winter:[1,3,5,6,8,5,3,6,5,3,2,1]
};

// Leave space for the bell, visitors and ambient conversations. A late
// frame cannot cause a burst of old notes: a new phrase always starts now.
export class StringPath{
  private due=-1;
  private bar=0;
  private readonly notes=new Set<GainNode>();
  rest(time:number){
    this.due=Math.max(this.due,time);
    for(const g of this.notes)g.gain.setTargetAtTime(0,g.context.currentTime,.044);
    this.notes.clear();
  }
  next(out:AudioNode,season:keyof typeof themes,near:number,still:boolean,soft:boolean){
    const t=out.context.currentTime;
    if(this.due<0)this.due=t+2.874;
    if(t<this.due)return;
    const notes=themes[season],i=this.bar++%notes.length;
    const index=notes[i],hz=tuning[index];
    const pause=[2.618,3.717,2.067,5.617,2.927,6.418][i%6];
    this.due=t+pause*(still?1.183:1)*(1+.481*near);
    if(near>.75&&i%2)return;
    const pan=.26*Math.sin(i*1.638);
    const power=(soft?.154:.245)*(1-.416*near);
    const bright=index>=5&&(season==="winter"||i%4===2);
    const kind=bright?"harmonic":index>=3?"pressed":"open";
    const bend=index>2&&i%6===4?(index===3?2:-2):0;
    const sound=(time:number,note:number,level:number,touch:Touch,glide:number,side:number)=>{
      const {gain,src}=stringAt(out,time,note,level,touch,glide,side);
      this.notes.add(gain);
      src.onended=()=>{this.notes.delete(gain);src.disconnect();gain.disconnect()};
    };
    sound(t+.044,hz,power,kind,bend,pan);
    if(near<.61&&i%3===1){
      sound(t+.861,hz*1.5,power*.553,"harmonic",0,-.335);
    }else if(still&&near<.75&&i%6===5){
      sound(t+.245,hz*2,power*.416,"harmonic",0,.224);
      sound(t+.727,tuning[notes[(i+1)%notes.length]],power*.533,"open",0,-.138);
    }
    return true;
  }
}
