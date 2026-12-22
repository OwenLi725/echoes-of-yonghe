// A rolling burst of downstrokes followed by a softer upstroke. The
// noise belongs to this audio context, and can be shared by later flights.
const feather=new WeakMap<BaseAudioContext,AudioBuffer>();
function flutter(ctx:BaseAudioContext){
  const previous=feather.get(ctx);
  if(previous)return previous;
  const sound=ctx.createBuffer(1,Math.ceil(.953*ctx.sampleRate),ctx.sampleRate);
  const samples=sound.getChannelData(0);
  let seed=5215;
  for(let i=0;i<samples.length;i++){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    samples[i]=seed/2147483648-1;
  }
  feather.set(ctx,sound);
  return sound;
}

export function flightSound(ctx:BaseAudioContext,bus:AudioNode,from:number,to:number,level:number){
  if(level<=.001)return;
  const out=ctx.createStereoPanner?.()??ctx.createGain(),now=ctx.currentTime;
  if("pan" in out){
    out.pan.setValueAtTime(from,now);
    out.pan.linearRampToValueAtTime(to,now+.923);
  }
  out.connect(bus);
  const source=ctx.createBufferSource();
  source.buffer=flutter(ctx);
  const filter=ctx.createBiquadFilter(),pressure=ctx.createGain();
  source.connect(filter).connect(pressure).connect(out);
  filter.type="bandpass";
  filter.Q.value=.846;
  const envelope=pressure.gain;
  envelope.setValueAtTime(0,now);
  for(const [j,t] of [.003,.166,.343,.551,.776].entries()){
    const a=now+t;
    const power=level*(.12-.022*j);
    filter.frequency.setValueAtTime(1940-111*j,a);
    filter.frequency.exponentialRampToValueAtTime(577-39*j,a+.057);
    filter.frequency.linearRampToValueAtTime(2780-242*j,a+.087);
    envelope.linearRampToValueAtTime(power,a+.016);
    envelope.exponentialRampToValueAtTime(power*.114,a+.069);
    envelope.linearRampToValueAtTime(power*.397,a+.097);
    envelope.exponentialRampToValueAtTime(.00001,a+.147);
    envelope.linearRampToValueAtTime(0,a+.153);
  }
  source.onended=()=>{source.disconnect();filter.disconnect();pressure.disconnect();out.disconnect()};
  source.start(now);
}
