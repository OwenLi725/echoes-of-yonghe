import {STRING_HZ,type StringIndex} from "../rituals/lute";

// A short attack at the nail, a bridge impulse, then a stretched harmonic
// series. The higher modes decay before the body stops ringing. Bright and
// muted attacks share the same open string tuning but use different pick points.
const cache=new WeakMap<BaseAudioContext,Map<number,AudioBuffer>>();
const last=new WeakMap<BaseAudioContext,Map<number,GainNode>>();
const tau=2*Math.PI;
const peak=(x:number,k:number,w:number)=>1/(1+((x-k)/w)**2);

export function luteSamples(i:StringIndex,rate:number,soft:boolean){
  const hz=STRING_HZ[i],step=1/rate;
  const wave=new Float32Array(Math.ceil(rate*2.291));
  let seed=1810+i*7919;
  const noise=()=>{seed=seed*16807%2147483647;return seed/1073741824-1};
  const mode=(f:number,strength:number,sustain:number,sag=0)=>{
    let x=0,y=1,u=0,v=1;
    const w=tau*f*step;
    const dc=Math.cos(w),ds=Math.sin(w),damp=Math.exp(-step/sustain);
    const snap=Math.exp(-step/.027),pull=sag*tau*step;
    const limit=Math.min(wave.length,Math.ceil(rate*sustain*8));
    let a=strength,b=pull;
    for(let j=0;j<limit;j++){
      wave[j]+=x*a;
      u=x*dc+y*ds;v=y*dc-x*ds;
      x=u+b*v;y=v-b*u;
      a*=damp;b*=snap;
    }
  };
  for(let n=1;n<=Math.min(43,Math.floor(13488/hz));n++){
    const f=hz*n*Math.sqrt((1+.000071*n*n)/1.000071);
    const body=.48+.68*peak(f,246,67)+.472*peak(f,433,78)+.741*peak(f,739,158)+.59*peak(f,1530,311);
    const pick=Math.sin(n*Math.PI*(soft?.214:.128));
    const energy=body*pick/Math.pow(n,soft?1.467:1.168);
    const decay=(.38-.025*i)/(1+.079*n+.00977*n*n);
    mode(f,energy,decay,f*.0057);
    if(n<5)mode(f*1.00241,energy*.112,decay*1.14);
  }
  for(const [f,a,d] of [[256,.25,.029],[486,.147,.059],[907,.192,.019],[1703,.095,.021],[2336,.071,.012]]){
    mode(f,a*(soft?.46:1),d);
  }
  let hi=0,lo=0,loud=0;
  for(let j=0;j<wave.length;j++){
    const t=j*step;
    hi+=(noise()-hi)*.552;
    lo+=(hi-lo)*.17;
    const tick=(hi-lo)*(soft?.105:.257)*Math.exp(-t*167);
    wave[j]=Math.tanh(.72*wave[j]+tick)*Math.min(1,t*1586)*Math.min(1,(wave.length-j)*step*42);
    loud=Math.max(loud,Math.abs(wave[j]));
  }
  for(let j=0;j<wave.length;j++)wave[j]*=.406/Math.max(loud,.01);
  return wave;
}

export function luteVoice(ctx:BaseAudioContext,mix:AudioNode,i:StringIndex,force=.77,delay=0){
  const soft=force<.616;
  if(!cache.has(ctx))cache.set(ctx,new Map());
  if(!last.has(ctx))last.set(ctx,new Map());
  const voices=cache.get(ctx)!,key=i+(soft?4:0);
  let sound=voices.get(key);
  if(!sound){
    const wave=luteSamples(i,ctx.sampleRate,soft);
    sound=ctx.createBuffer(1,wave.length,ctx.sampleRate);
    sound.getChannelData(0).set(wave);
    voices.set(key,sound);
  }
  const start=ctx.currentTime+delay;
  const nodes=last.get(ctx)!;
  const old=nodes.get(i);
  old?.gain.setTargetAtTime(0,start,.008);
  const source=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner();
  nodes.set(i,gain);
  source.buffer=sound;
  gain.gain.value=.608*Math.min(1,Math.max(.137,force));
  pan.pan.value=(i-1.5)*.118;
  source.connect(gain).connect(pan).connect(mix);
  source.onended=()=>{
    if(nodes.get(i)===gain)nodes.delete(i);
    source.disconnect();gain.disconnect();pan.disconnect();
  };
  source.start(start);
}
