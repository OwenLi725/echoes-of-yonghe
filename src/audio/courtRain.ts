// A bed of drops on stone, and a slower scatter at the edge of a tiled
// roof. Circular addressing keeps the decays across the loop seam. The
// two layers use different lengths, positions and detunings.
export function rainTrack(ctx:BaseAudioContext,roof:boolean){
  const rate=24000;
  const n=roof?194089:135781;
  const buffer=ctx.createBuffer(2,n,rate);
  const left=buffer.getChannelData(0),right=buffer.getChannelData(1);
  let seed=roof?173:7013;
  const noise=()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
  if(!roof){
    let w=0,a=0,b=0,c=0,d=0;
    for(let i=0;i<n;i++){
      const gust=.78+.18*Math.sin(4*Math.PI*i/n)+.04*Math.cos(14*Math.PI*i/n);
      w+=.079*(noise()-.5-w);
      a+=.423*(noise()-.5-a);b+=.037*(a-b);
      c+=.407*(noise()-.5-c);d+=.041*(c-d);
      left[i]=gust*(w*.122+(a-b)*.076);
      right[i]=gust*(w*.122+(c-d)*.076);
    }
  }
  const count=roof?196:1619;
  for(let i=0;i<count;i++){
    const start=Math.floor(noise()*n),pitch=noise();
    const tone=(roof?524+pitch*1172:1274+pitch*3336)*Math.PI*2/rate;
    const water=roof&&i%8===0;
    const level=(roof?.059:.034)*(.33+noise()**3*1.3)*(water?1.42:1);
    const l=noise()*.83+.081,r=1-l;
    const width=Math.round(rate*(roof?.041:.009)*(water?2.3:1)*(.61+.661*noise()));
    let phase=0,env=1;
    const decay=Math.exp(-6.1/width);
    for(let j=0;j<width;j++){
      const t=j/width;
      phase+=tone*(water?.835+.87*t:1.042-.086*t);
      const tap=.49*(noise()-.5)+.24*Math.sin(phase*1.658)+.517*Math.sin(phase);
      const value=level*tap*env*Math.min(1,j/7);
      const k=(start+j)%n;
      left[k]+=value*l;right[k]+=value*r;
      if(water){
        const echo=(k+1227)%n;
        left[echo]+=value*.316*r;right[echo]+=value*.316*l;
      }
      env*=decay;
    }
  }
  return buffer;
}

// The thin skin of a paper umbrella has short, low resonances. One
// off-centre impact excites two modes, with a second softer patter as
// the drops reach the rim. Pan each strike to its own side overhead.
export function paperRain(ctx:BaseAudioContext){
  const rate=24000,n=171593;
  const buffer=ctx.createBuffer(2,n,rate);
  const left=buffer.getChannelData(0),right=buffer.getChannelData(1);
  let seed=773;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  for(let i=0;i<603;i++){
    const begin=Math.floor(random()*n);
    const edge=random()**.64;
    const pan=Math.cos(random()*Math.PI*2)*edge*.76;
    const l=Math.sqrt((1-pan)*.5),r=Math.sqrt((1+pan)*.5);
    const strength=.013+.076*random()**3;
    const pitch=(233+232*edge+47*random())*Math.PI*2/rate;
    const span=Math.round(rate*(.026+.039*random()));
    const decay=Math.exp(-6.9/span);
    let envelope=1,angle=0,air=0;
    for(let j=0;j<span;j++){
      angle+=pitch*(1+.181*envelope);
      air+=.441*(random()-.5-air);
      const q=.537*Math.sin(angle)+.272*Math.sin(angle*1.728)+.174*Math.sin(angle*2.438);
      const wave=(q+1.62*air*envelope)*strength*envelope*Math.min(1,j/14);
      const k=(begin+j)%n;
      left[k]+=l*wave;right[k]+=r*wave;
      if(i%9===0){
        const drop=(k+2553)%n;
        left[drop]+=l*.23*wave;right[drop]+=r*.23*wave;
      }
      envelope*=decay;
    }
  }
  return buffer;
}

// Three independent loops. Stepping under an eave or raising a paper
// canopy only changes their mix. No audio nodes are created per drop.
export class CourtRain{
  private previous=-2;
  private lastPaper=-1;
  private readonly layers:{voice:AudioBufferSourceNode;bus:GainNode}[];
  constructor(private ctx:BaseAudioContext,to:AudioNode){
    this.layers=[0,1,2].map(i=>{
      const voice=ctx.createBufferSource(),bus=ctx.createGain();
      voice.buffer=i===2?paperRain(ctx):rainTrack(ctx,i===1);
      voice.loop=true;bus.gain.value=0;
      voice.connect(bus);bus.connect(to);voice.start();
      return {voice,bus};
    });
  }
  frame(shelter:number,umbrella=0){
    const covered=shelter<0?-1:Math.round(shelter*48)/48;
    const paper=covered<0?0:Math.round(umbrella*(1-covered)*32)/32;
    if(covered===this.previous&&paper===this.lastPaper)return;
    this.previous=covered;this.lastPaper=paper;
    const rain=covered>=0;
    const t=this.ctx.currentTime;
    for(const [i,layer] of this.layers.entries()){
      const v=!rain?0:i===2?paper*.852:i===1?.298+.702*covered:
        (1.129-.801*covered)*(1-.598*paper);
      layer.bus.gain.setTargetAtTime(v,t,.143);
    }
  }
  stop(){
    for(const {voice,bus} of this.layers){
      voice.stop();voice.disconnect();bus.disconnect();
    }
  }
}
