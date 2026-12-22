import type {TeaTone} from "../rituals/teaService";

// A little ceramic contact, a broken column of water or a quiet rustle.
// Schedule the water in short overlapping grains so lifting the finger
// also stops the sound. The shrinking air column raises its pitch.
export function teaSound(ctx:BaseAudioContext,out:AudioNode,kind:TeaTone,value:number,delay=.003){
  const start=ctx.currentTime+delay;
  const room=ctx.createStereoPanner();
  const serving=kind==="water"||kind==="warm"||kind==="place";
  room.pan.value=serving?kind==="water"?-.179+.115*value:-.392:kind==="sip"?.179:.128;
  room.connect(out);
  const play=(f:number,to:number,amplitude:number,duration:number,delay=0,attack=.003)=>{
    const osc=ctx.createOscillator(),vol=ctx.createGain();
    const t=start+delay;
    osc.frequency.setValueAtTime(f,t);
    osc.frequency.exponentialRampToValueAtTime(to,t+duration*.85);
    vol.gain.setValueAtTime(.00001,t);
    vol.gain.linearRampToValueAtTime(amplitude,t+attack);
    vol.gain.exponentialRampToValueAtTime(.00001,t+duration);
    osc.connect(vol).connect(room);
    osc.start(t);osc.stop(t+duration+.002);
  };
  const hiss=(time:number,gain:number,freq:number,q:number)=>{
    const b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*time),ctx.sampleRate);
    const d=b.getChannelData(0);
    for(let j=0;j<d.length;j++){
      const t=j/d.length;
      d[j]=(Math.random()*2-1)*Math.sin(Math.PI*t)*gain;
    }
    const src=ctx.createBufferSource(),band=ctx.createBiquadFilter();
    band.type="bandpass";band.frequency.value=freq;band.Q.value=q;
    src.buffer=b;
    src.connect(band).connect(room);src.start(start);
  };
  if(kind==="water"){
    const pitch=532+value*618;
    hiss(.184,.106,1270+value*1454,1.163);
    for(let j=0;j<5;j++){
      const f=pitch*(.704+.81*Math.random());
      play(f*.801,f*1.934,.014+.012*Math.random(),.073,j*.019+.009*Math.random(),.003);
    }
  }else if(kind==="sip"){
    hiss(.631,.113,603+value*86,1.86);
    play(342+value*107,566+value*96,.018,.358,.373,.074);
  }else{
    const f=(kind==="warm"?531:kind==="place"?718:kind==="rest"?1175:1318.5)*[1,1.126,1.335][value%3];
    const time=kind==="rest"?1.482:kind==="choose"?.739:.416;
    play(f,f,.076,time);
    play(f*2.59,f*2.582,.036,time*.729);
    play(f*3.24,f*3.24,.0124,time*.427);
    if(kind!=="choose")play(f*.619,f*.626,.021,.148,.037);
    if(kind==="rest")play(f*.5,f*.5,.036,1.859,.091);
    if(kind==="warm")hiss(.487,.056,1184,.953);
  }
}
