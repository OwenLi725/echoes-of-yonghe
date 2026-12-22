/** Original Web Audio score. These are voiced for the game, without samples
 * or measured responses from a place of worship. The same gesture controls
 * the dry direction and how much of the reflected sound reaches the player.
 */
export type PlaceInHall = "all" | -1 | 0 | 1;
const notes = [146.83, 196.0, 293.66, 329.63] as const;

// Side-wall reflections precede the short, diffuse tail. Higher components
// decay faster. Seeded noise keeps the stereo image stable across visits.
function response(ctx: AudioContext) {
  const hz=ctx.sampleRate;
  const buf=ctx.createBuffer(2,Math.ceil(hz*2.24),hz);
  let seed=27735;
  for(const side of [0,1]){
    const pcm=buf.getChannelData(side);
    let state=0;
    const level=.013*Math.sqrt(48000/hz);
    for(let i=Math.floor(.052*hz);i<pcm.length;i++){
      const t=i/hz;
      seed=(1664525*seed+1013904223)>>>0;
      const x=seed/2147483648-1;
      state+=(x-state)*.37;
      pcm[i]=level*(state+.46*x*Math.exp(-t*4.8))*Math.exp(-t*2.99);
    }
    const taps=side?[.0321,.0494,.0731,.1167,.1521]:[.0256,.0541,.0824,.1094,.1473];
    taps.forEach((time,i)=>pcm[Math.round(time*hz)]+=[.20,-.137,.12,.083,-.061][i]);
  }
  return buf;
}

export class SanctumChimes {
  private readonly walls: ConvolverNode;
  private readonly striker: AudioBuffer;
  private last=-1;
  private active: GainNode[]=[];
  constructor(private ctx:AudioContext,private dest:AudioNode){
    this.walls=ctx.createConvolver();
    this.walls.normalize=false;
    this.walls.buffer=response(ctx);
    this.walls.connect(dest);
    this.striker=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.052),ctx.sampleRate);
    const taps=this.striker.getChannelData(0);
    let state=0;
    for(let i=0;i<taps.length;i++){
      const t=i/ctx.sampleRate;
      state+=(Math.random()*2-1-state)*.18;
      taps[i]=.56*state*(1-Math.exp(-t*1850))*Math.exp(-t*122);
    }
  }

  play(place:PlaceInHall) {
    const ctx=this.ctx, now=ctx.currentTime;
    if(now-this.last<.18)return;
    this.last=now;
    const hz=notes[place==="all"?0:place+2];
    const depth=place==="all"?.85:place===0?.22:.57;
    const pan=ctx.createStereoPanner();
    pan.pan.value=place==="all"?0:place*.54;
    pan.connect(this.dest);
    const voice=ctx.createGain(),send=ctx.createGain();
    voice.gain.value=.143*(1-.28*depth);
    send.gain.value=.64+.9*depth;
    voice.connect(pan);
    voice.connect(send);
    send.connect(this.walls);
    this.active.push(voice);
    if(this.active.length>3){
      this.active.shift()!.gain.setTargetAtTime(.00001,now,.082);
    }

    const striker=ctx.createBufferSource();
    striker.buffer=this.striker;
    striker.playbackRate.value=.86+hz*.00064;
    striker.connect(voice);
    striker.start(now);

    // A slow beat on the rim, bright, uneven upper modes and a much faster
    // transient. Three short attacks can overlap without accumulating gain.
    const modes=[
      [hz,.74,6.4],[hz+.83,.33,5.85],
      [hz*2.014,.28,4.2],[hz*2.014+1.55,.14,4.5],
      [hz*2.706,.17,3.4],[hz*4.12,.108,2.2],
      [hz*5.46,.087,1.5],[hz*7.39,.083,.61]
    ];
    modes.forEach(([freq,gain,len],i)=>{
      const o=ctx.createOscillator(),g=ctx.createGain();
      o.frequency.setValueAtTime(freq*1.002,now);
      o.frequency.exponentialRampToValueAtTime(freq,now+.064);
      g.gain.value=0;
      g.gain.linearRampToValueAtTime(gain,now+(i<2?.019:.006));
      g.gain.exponentialRampToValueAtTime(.0001,now+len);
      o.connect(g);g.connect(voice);
      o.start(now);
      o.stop(now+len+.03);
      if(i===0)o.onended=()=>{
        this.active=this.active.filter(playing=>playing!==voice);
        voice.disconnect();send.disconnect();pan.disconnect();
      };
    });
  }
}
