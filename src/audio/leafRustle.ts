export function leafRustle(ctx:BaseAudioContext,out:AudioNode,power:number,pan:number,sweeping:boolean,delay=0){
  const len=Math.floor(ctx.sampleRate*(sweeping?.338:.164));
  const buf=ctx.createBuffer(1,len,ctx.sampleRate);
  const d=buf.getChannelData(0);
  const shift=Math.random()*9;
  for(let i=0;i<len;i++){
    const t=i/len;
    const rustle=sweeping?.88+.153*Math.sin(21*t+shift)+.072*Math.cos(39*t):1;
    const pressure=sweeping?Math.sin(Math.PI*t)**1.32:(1-t)*Math.min(1,t*24);
    d[i]=(Math.random()*2-1)*pressure*rustle;
  }
  const src=ctx.createBufferSource();
  src.buffer=buf;
  const hp=ctx.createBiquadFilter();
  hp.type="bandpass";
  hp.frequency.value=(sweeping?1521:2600)+Math.random()*700;
  hp.Q.value=sweeping?.739:1.6;
  const g=ctx.createGain();
  g.gain.value=(sweeping?.071:.045)*power;
  src.connect(hp).connect(g);
  if(sweeping&&ctx.createStereoPanner){
    const field=ctx.createStereoPanner();
    field.pan.value=pan;
    g.connect(field).connect(out);
  }else g.connect(out);
  src.start(ctx.currentTime+delay);
}
