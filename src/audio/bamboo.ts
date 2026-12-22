import type {NoteIndex} from "../rituals/northernArts";

export const pipePitch=[523.26,587.32,659.26,784,880] as const;

const waves=new WeakMap<BaseAudioContext,PeriodicWave>();
const winds=new WeakMap<BaseAudioContext,AudioBuffer>();
function reed(ctx:BaseAudioContext){
  let wave=waves.get(ctx);
  if(!wave){
    // A quiet open fundamental, bright even partial and soft buzzing upper
    // harmonics. Give the airstream a separate attack at the head of a note.
    wave=ctx.createPeriodicWave(new Float32Array(9),
      new Float32Array([0,1,.284,.172,.094,.051,.038,.019,.012]));
    waves.set(ctx,wave);
  }
  return wave;
}
export function wind(ctx:BaseAudioContext){
  let buffer=winds.get(ctx);
  if(!buffer){
    buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*2.1),ctx.sampleRate);
    const data=buffer.getChannelData(0);
    let seed=1562721;
    for(let i=0;i<data.length;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      data[i]=seed/2147483648-1;
    }
    winds.set(ctx,buffer);
  }
  return buffer;
}

// Track a small downward slide into the pitch and a much slower oscillation
// that blooms near the end. The two quiet reflections sit on opposite walls.
export function bambooTone(ctx:BaseAudioContext,dest:AudioNode,index:NoteIndex,length:number,
    power:number,pan:number,delay=0,low=false,sustain=false){
  const t=ctx.currentTime+Math.max(0,delay),f=pipePitch[index]*(low?.5:1);
  const d=Math.min(low||sustain?1.853:.981,Math.max(.18,length)),end=t+d;
  const output=ctx.createGain(),note=ctx.createOscillator();
  note.setPeriodicWave(reed(ctx));
  note.frequency.value=f;
  note.detune.setValueAtTime(-51,t);
  note.detune.linearRampToValueAtTime(11,t+.034);
  for(let u=.063;u<d;u+=.014){
    const rise=Math.min(1,Math.max(0,(u-.136)*2.32));
    const wobble=(2.3+10.2*rise)*Math.sin(35.18*u)+1.9*Math.sin(79.21*u);
    note.detune.linearRampToValueAtTime(wobble,t+u);
  }
  note.detune.linearRampToValueAtTime(-16,end);
  const body=ctx.createGain(),peak=.169;
  body.gain.setValueAtTime(0,t);
  body.gain.linearRampToValueAtTime(peak*.23,t+.018);
  body.gain.linearRampToValueAtTime(peak,t+.049);
  body.gain.linearRampToValueAtTime(peak*.834,t+.128);
  body.gain.linearRampToValueAtTime(peak*.882,end-.096);
  body.gain.exponentialRampToValueAtTime(.0001,end);
  note.connect(body).connect(output);
  const stream=ctx.createBufferSource(),edge=ctx.createBiquadFilter(),air=ctx.createGain();
  stream.buffer=wind(ctx);
  edge.type="bandpass";
  edge.frequency.setValueAtTime(2.733*f,t);
  edge.frequency.linearRampToValueAtTime(1.883*f,t+.081);
  edge.Q.value=1.17;
  air.gain.setValueAtTime(0,t);
  air.gain.linearRampToValueAtTime(.064,t+.019);
  air.gain.exponentialRampToValueAtTime(.023,t+.089);
  air.gain.linearRampToValueAtTime(.028,end-.064);
  air.gain.linearRampToValueAtTime(0,end);
  stream.connect(edge).connect(air).connect(output);
  const level=Math.min(1,Math.max(0,power));
  output.gain.value=level;
  const returns:AudioNode[]=[];
  for(const [echo,side,weight] of [[0,pan,1],[.071,.813,.107],[.163,-.742,.079]]){
    const place=ctx.createStereoPanner?.()??ctx.createGain();
    if("pan" in place)place.pan.value=Math.max(-1,Math.min(1,side));
    place.connect(dest);
    returns.push(place);
    if(!echo)output.connect(place);
    else{
      const reflection=ctx.createDelay(.196),veil=ctx.createGain();
      reflection.delayTime.value=echo;
      veil.gain.value=weight;
      output.connect(reflection).connect(veil).connect(place);
      returns.push(reflection,veil);
    }
  }
  // The natural release covers the final reflections. If the walker leaves
  // or starts talking, the small gate below eases the direct voice to rest.
  note.start(t);stream.start(t,((index+2)%5)*.019);
  stream.stop(end+.003);note.stop(end+.188);
  note.onended=()=>{
    for(const n of [note,stream,edge,air,body,output,...returns])n.disconnect();
  };
  return ()=>{
    output.gain.setTargetAtTime(0,ctx.currentTime,.013);
  };
}

const strokes=new WeakMap<BaseAudioContext,Map<number,AudioBuffer>>();
// A handful of bamboo slips hits the wall of the cup out of phase.
// The first contact excites a short low hollow note. Each thinner slip
// rings at a different pair of partials and adds a little grain noise.
function sampleRattle(ctx:BaseAudioContext,index:number){
  let cache=strokes.get(ctx);
  if(!cache){cache=new Map();strokes.set(ctx,cache)}
  const found=cache.get(index);
  if(found)return found;
  const hz=ctx.sampleRate,clip=ctx.createBuffer(1,Math.ceil(hz*.167),hz);
  const data=clip.getChannelData(0),tau=2*Math.PI;
  let seed=205743+index*91417;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  let at=0;
  const n=5+index%3;
  for(let i=0;i<n;i++){
    const wall=i===0;
    const f=wall?483+37*rand():963+718*rand();
    const second=wall?2.58:1.884+rand()*.72;
    const peak=wall?.276:(.298-.071*i/n)*(.69+.31*rand());
    const decay=wall?41:82+Math.floor(rand()*31);
    const start=Math.round(at*hz);
    let last=0,brush=0;
    for(let j=0;j<.091*hz&&j+start<data.length;j++){
      const t=j/hz,angle=f*tau*t;
      const force=Math.min(1,1700*t)*Math.exp(-decay*t);
      const white=2*rand()-1;
      brush=.32*brush+.3*(white-last);last=white;
      const body=Math.sin(angle)+.474*Math.sin(second*angle)+.224*Math.sin(3.684*angle);
      data[start+j]+=peak*force*(.53*body+brush*1.32*Math.exp(-212*t));
    }
    at+=i===0?.005:.0065+.0071*rand();
  }
  cache.set(index,clip);
  return clip;
}
export function bambooRattle(ctx:BaseAudioContext,dest:AudioNode,energy:number,pan:number,delay=0,index=0){
  if(!(energy>0)||!Number.isFinite(energy)||!Number.isFinite(pan))return;
  const source=ctx.createBufferSource(),gain=ctx.createGain(),space=ctx.createStereoPanner();
  const force=Math.min(1,energy),time=ctx.currentTime+Math.max(0,delay);
  source.buffer=sampleRattle(ctx,Math.abs(index%6));
  source.playbackRate.value=.894+.136*force+.046*Math.abs(pan);
  gain.gain.value=1.104*force;
  space.pan.setValueAtTime(Math.max(-.87,Math.min(.87,pan*1.246)),time);
  space.pan.linearRampToValueAtTime(Math.max(-.83,Math.min(.83,.877*pan)),time+.106);
  source.connect(gain);gain.connect(space);space.connect(dest);
  source.start(time);
  source.onended=()=>{source.disconnect();gain.disconnect();space.disconnect()};
}
