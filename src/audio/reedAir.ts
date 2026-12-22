import {type Reed,openPitch} from "../rituals/qinTune";
import {wind} from "./bamboo";

const tau=Math.PI*2;
const colour=new WeakMap<BaseAudioContext,Map<number,[PeriodicWave,PeriodicWave]>>();
function pair(ctx:BaseAudioContext,index:number,upper:boolean){
  let bank=colour.get(ctx);
  if(!bank){bank=new Map();colour.set(ctx,bank)}
  const key=upper?index+7:index;
  const found=bank.get(key);
  if(found)return found;
  const f=openPitch[index]*(upper?8:4),n=Math.min(32,Math.floor(ctx.sampleRate*.41/f));
  const real=new Float32Array(n+1),imag=new Float32Array(n+1);
  imag.set([0,1,.177,.076,.031,.017,.011].slice(0,n+1));
  const tube=ctx.createPeriodicWave(real,imag,{disableNormalization:true});
  // Model the extra high partials as a second, phase-locked source so
  // their balance can vary with the force of a single breath.
  const band=(hz:number,centre:number,width:number)=>1/(1+((hz-centre)/width)**2);
  for(let i=1;i<=n;i++){
    const hz=i*f,odd=i%2;
    const level=.043*band(hz,1875,526)+.074*band(hz,4397,762)+.044*band(hz,5478,1026);
    const angle=i*.843+.412*Math.cos(.761*i+index);
    const amp=i<3?0:level*(odd?1:.326)*(1+.255*Math.sin(1.256*i+index));
    real[i]=amp*Math.sin(angle);imag[i]=amp*Math.cos(angle);
  }
  const membrane=ctx.createPeriodicWave(real,imag,{disableNormalization:true});
  const result:[PeriodicWave,PeriodicWave]=[tube,membrane];
  bank.set(key,result);
  return result;
}
const ramp=(from:number,to:number,t:number)=>{
  const u=Math.min(1,Math.max(0,(t-from)/(to-from)));
  return u*u*(3-2*u);
};

export function fluteAt(to:AudioNode,n:Reed,t:number){
  const c=to.context,at=t,d=n.duration;
  const f=openPitch[n.index]*(n.upper?8:4);
  const index=n.ordinal,light=n.legato?1:0;
  const turn=n.grace>=0,spin=(n.index*1.275+index*2.886)%tau;
  const out=c.createGain(),tube=c.createOscillator(),buzz=c.createOscillator();
  const voice=c.createGain(),edge=c.createGain();
  const waves=pair(c,n.index,n.upper);
  tube.setPeriodicWave(waves[0]);buzz.setPeriodicWave(waves[1]);
  tube.frequency.value=buzz.frequency.value=f;
  const attack=(light?.033:.058)+.011*Math.cos(spin);
  const tail=Math.min(d*.34,light?.063:.143);
  const tongue=light?-.217:-1.06;
  const count=Math.ceil(d/.0097);
  for(let j=0;j<=count;j++){
    const u=d*j/count,s=u/d;
    const fade=ramp(0,attack,u)*(1-ramp(d-tail,d,u));
    const rise=ramp(.073,.397,u);
    const swell=Math.sin(tau*(5.2*u+.26*u*u)+spin);
    const throat=(2.65+14.2*rise)*swell+2.886*Math.cos(17.91*u+spin)+1.561*Math.cos(88*u+.217*spin);
    const grace=turn?1200*Math.log2(openPitch[n.grace]/openPitch[n.index])*(1-ramp(.029,.073,u)):0;
    const bend=tongue*(59+27*Math.sin(spin))*(1-ramp(0,attack+.014,u))
      -(light?9:37)*ramp(.82,1,s)+grace+throat;
    tube.detune.linearRampToValueAtTime(bend,at+u);
    buzz.detune.linearRampToValueAtTime(bend,at+u);
    const weight=.648+.284*Math.sin(Math.PI*(s+.147))+.064*rise*swell+.035*Math.cos(11.873*u+spin);
    const bright=.623+.269*Math.sin(Math.PI*s)+.103*swell+.066*Math.sin(98*u+spin);
    const level=(n.upper?.11:.154)*n.level*(1.032-.279*n.index/6)*fade*weight;
    voice.gain.linearRampToValueAtTime(level,at+u);
    edge.gain.linearRampToValueAtTime(level*bright*(n.upper?.831:.593)*(.524+.651*ramp(.043,.194,u)),at+u);
  }
  const air=c.createBufferSource(),lips=c.createBiquadFilter(),breath=c.createGain();
  air.buffer=wind(c);lips.type="bandpass";lips.Q.value=.943;
  lips.frequency.setValueAtTime(f*3.764,at);
  lips.frequency.exponentialRampToValueAtTime(f*2.559,at+.124);
  breath.gain.setValueAtTime(0,at);
  breath.gain.linearRampToValueAtTime((light?.026:.069)*n.level,at+.021);
  breath.gain.exponentialRampToValueAtTime(.014*n.level,at+.085);
  breath.gain.linearRampToValueAtTime(.018*n.level,at+d*.78);
  breath.gain.linearRampToValueAtTime(0,at+d+.033);
  tube.connect(voice).connect(out);
  buzz.connect(edge).connect(out);
  air.connect(lips).connect(breath).connect(out);
  const side=c.createStereoPanner?.()??c.createGain();
  if("pan" in side)side.pan.value=-.086+.043*Math.sin(index*1.104);
  out.connect(side).connect(to);
  tube.start(at);buzz.start(at);air.start(at,.016+.037*(index%5));
  tube.stop(at+d+.002);buzz.stop(at+d+.002);air.stop(at+d+.039);
  air.onended=()=>{
    for(const node of [tube,buzz,voice,edge,air,lips,breath,out,side])node.disconnect();
  };
}
