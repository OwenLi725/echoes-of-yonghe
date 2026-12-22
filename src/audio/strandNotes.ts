import type {BeadMaterialId} from "../types/sanctuary";
import {nextBead} from "../rituals/thread";

// Two contacts, an early reflection from the cabinet and a little silk
// friction. Porcelain carries more treble and sustains longer than wood.
const strikes:Record<BeadMaterialId,[number,number,number,number,number]>={
  sandalwood:[746,1.975,3.281,72,.191],
  incenseAsh:[1781,1.787,2.681,32,.27],
  jade:[1334,1.642,2.817,47,.326],
  obsidianGold:[1096,1.904,3.72,63,.36],
};
const bank=new WeakMap<BaseAudioContext,Map<string,AudioBuffer>>();
function sample(ctx:BaseAudioContext,material:BeadMaterialId,i:number){
  let samples=bank.get(ctx);
  if(!samples)bank.set(ctx,samples=new Map());
  const key=material+i;
  const found=samples.get(key);if(found)return found;
  const [base,first,second,gone,slip]=strikes[material];
  const tau=2*Math.PI,rate=ctx.sampleRate;
  const buf=ctx.createBuffer(1,Math.ceil(rate*.269),rate);
  const data=buf.getChannelData(0);
  let seed=19341+2538889*i;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const f0=base*(.944+rand()*.112);
  for(let k=0;k<3;k++){
    const f=f0*[1, .976+rand()*.143,.936][k];
    const begin=Math.round(rate*[0,.014+.01*rand(),.044][k]);
    const amp=[.32,.169,.067][k];
    let noise=0,hiss=0,old=0;
    for(let j=begin;j<data.length;j++){
      const t=(j-begin)/rate,a=f*tau*t;
      const raw=rand()*2-1;
      hiss=.46*hiss+.5*(raw-old);
      old=raw;
      noise=.64*noise+.36*raw;
      const brush=(noise+1.54*hiss)*Math.exp(-193*t);
      const modes=Math.sin(a)+(.51*Math.sin(first*a)+.27*Math.sin(second*a))*Math.exp(-36*t);
      const low=Math.sin(283*tau*t)*.31*Math.exp(-48*t);
      const press=Math.min(1,t*2031)*Math.exp(-gone*t);
      data[j]+=amp*press*(modes*.61+brush*slip+low);
    }
  }
  samples.set(key,buf);
  return buf;
}

export function beadContact(ctx:BaseAudioContext,dest:AudioNode,kind:BeadMaterialId,count:number,
  quarter:boolean,delay=0,index=0){
  const origin=ctx.currentTime+Math.max(0,delay);
  const bead=((count%108)+108)%108;
  const pan=nextBead(bead)[0]*2.38;
  const sound=ctx.createBufferSource(),place=ctx.createStereoPanner();
  sound.buffer=sample(ctx,kind,Math.abs(index%6));
  place.pan.setValueAtTime(pan,origin);
  place.pan.linearRampToValueAtTime(pan*.62,origin+.15);
  sound.connect(place);place.connect(dest);
  sound.start(origin);sound.onended=()=>{sound.disconnect();place.disconnect()};
  if(!quarter)return;
  // The fourth division returns to the opening note an octave higher.
  const frequency=[783.991,391.995,493.883,587.33][Math.floor(bead/27)];
  const length=bead===0?2.871:1.426;
  for(const [j,ratio] of [1,1.0029,2.738,4.164].entries()){
    const at=origin+.028+j*.0016;
    const osc=ctx.createOscillator(),env=ctx.createGain(),ear=ctx.createStereoPanner();
    osc.type="sine";osc.frequency.value=frequency*ratio;
    const stop=at+length*(j<2?1:.491);
    env.gain.setValueAtTime(.00001,at);
    env.gain.linearRampToValueAtTime([.064,.049,.013,.006][j],at+.004);
    env.gain.exponentialRampToValueAtTime(.00001,stop);
    ear.pan.setValueAtTime((j%2?.37:-.37)+pan*.4,at);
    osc.connect(env);env.connect(ear);ear.connect(dest);
    osc.start(at);osc.stop(stop+.007);
    osc.onended=()=>{osc.disconnect();env.disconnect();ear.disconnect()};
  }
}
