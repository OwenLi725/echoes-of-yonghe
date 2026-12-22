import type {CatId} from "../types/sanctuary";

const voices={
  suyou:{rate:25.04,reed:421,seed:54894},
  yinxing:{rate:23.57,reed:358,seed:89616},
  xuanmo:{rate:21.82,reed:307,seed:74149},
};
const tau=2*Math.PI;
const turn=(a:number)=>Math.max(0,Math.min(1,a));
const hump=(t:number)=>Math.sin(turn(t)*Math.PI);

// A breath excites a low vibrating pulse and two quiet resonances. Keep a
// midrange component in the sound for speakers which drop the low octave.
export function purr(samples:Float32Array,rate:number,id:CatId){
  const voice=voices[id];
  let seed=voice.seed;
  let pulse=0,call=0,fur=0,chest=0,drift=0,age=.18,soft=0;
  let grain=0,cycle=0,throat=0,drone=0,primary=0,air=0;
  const next=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/2147483648-1};
  const lp=1-Math.exp(-tau*1328/rate),body=1-Math.exp(-tau*263/rate);
  const band=1-Math.exp(-tau*454/rate),flow=1-Math.exp(-tau*97/rate);
  const high=1-Math.exp(-tau*36/rate);
  let baseline=0;
  for(let i=0;i<samples.length;i++){
    const t=i/rate,u=i/Math.max(1,samples.length-1);
    // Airflow eases between breaths. Keep the two directions connected
    // but give the softer intake a different rate and a little head tone.
    const curve=Math.cos(t*tau*.718+.327*Math.sin(2.446*t)-.537);
    const intake=.5+.5*curve;
    const breath=.291+(.659+.05*curve)*Math.pow(Math.abs(curve),.727);
    pulse+=voice.rate*(.944+.106*intake+.017*Math.sin(t*tau*2.176)+.076*drift)/rate;
    age+=1/rate;
    if(pulse>=1){pulse-=1;age=0;drift=next();grain=.873+.323*next()}
    const noise=next();
    fur+=(noise-fur)*lp;
    chest+=(fur-chest)*body;
    const flutter=Math.exp(-age*74)*grain;
    cycle+=(flutter-cycle)*flow;
    const pressure=.138+.862*cycle;
    throat+=tau*(voice.rate*4.137+6.6*curve+2.96*drift+2.317*Math.sin(t*12.911))/rate;
    air+=tau*(voice.reed*.967+Math.sin(t*27)*13+4.77*curve)/rate;
    const click=flutter*(Math.sin(age*tau*(93+34*drift))+.187*Math.sin(age*tau*(231+16*drift)));
    const voiceBody=.182*Math.sin(throat)+.231*Math.sin(3*tau*pulse+.146)+
      .108*Math.sin(6*tau*pulse)+.052*Math.sin(air);
    soft+=(voiceBody-soft)*band;
    drone+=(chest-drone)*flow;
    primary+=((chest-drone+.166*fur)-primary)*band;
    const rasp=(.366+1.487*pressure)*(1.37*primary+.118*(fur-chest));
    const rumble=.0711*breath*(.191*click+(.293+.347*cycle)*soft+rasp+.972*drone);
    const rise=hump((t-.05)/.357);
    call+=tau*voice.reed*(.861+.238*rise+.037*Math.sin(32*t)+.014*fur)/rate;
    const trill=.0226*rise*(Math.sin(call)+.186*Math.sin(call*2)+.087*Math.sin(call*3)+.58*fur);
    baseline+=(rumble+trill-baseline)*high;
    const envelope=turn(t/.075)*Math.sin(turn((1-u)*4.723)*Math.PI/2);
    const v=rumble+trill-baseline;
    samples[i]=v*envelope/(1+v*v*32);
  }
}
