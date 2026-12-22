import {type Event,type Piece,type Pick,pitch} from "../rituals/qinTune";
import {stringAt,silkSample} from "./silk";
import {encodeStereo} from "./echoScore";
import {fluteAt} from "./reedAir";

const returns=new WeakMap<BaseAudioContext,AudioBuffer>();
function reflected(c:BaseAudioContext){
  const found=returns.get(c);
  if(found)return found;
  const rate=c.sampleRate;
  const result=c.createBuffer(2,Math.ceil(rate*2.207),rate);
  for(let ear=0;ear<2;ear++){
    const channel=result.getChannelData(ear);
    let seed=381327+ear*1973,low=0;
    for(let i=0;i<channel.length;i++){
      const now=i/rate;
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      low+=.464*(seed/2147483648-1-low);
      channel[i]=.0173*Math.sqrt(44100/rate)*low*Math.exp(-3.474*now)*Math.min(1,Math.max(0,(now-.04)/.097));
    }
    for(const [j,gain] of [.127,-.088,.079,-.048,.025].entries()){
      const time=[.043,.061,.092,.134,.185][j];
      channel[Math.round(rate*(time+Math.sin(j*33+ear*.85)*.0061))]+=gain;
    }
  }
  returns.set(c,result);return result;
}

export function prepareSilk(c:BaseAudioContext){
  silkSample(c,"open");
  silkSample(c,"harmonic");
  reflected(c);
}

// All of the sounds in the take use the same path for live playing,
// listening again and offline rendering. Every time here is in seconds.
function speak(to:AudioNode,n:Event,at:number){
  if(n.voice==="dizi"){
    fluteAt(to,n,at);
    return;
  }
  const pan=.514*(n.u-.5)+.035*(n.index-3);
  const harmonic=n.node>=0;
  const colour=to.context.createBiquadFilter();colour.type="highshelf";
  colour.frequency.value=1464;colour.gain.value=(harmonic?1.77:3.376)+Math.abs(n.u-.5)*8.153;
  colour.connect(to);
  const {gain,src}=stringAt(colour,at,pitch(n),n.level,harmonic?"harmonic":"open",0,pan);
  // Let the low strings sing without collecting seven seconds of bass
  // under the next question. The last note fades before the file ends.
  gain.gain.setTargetAtTime(0,at+(harmonic?1.237:1.923),.321);
  src.stop(at+4.08);
  src.onended=()=>{src.disconnect();gain.disconnect();colour.disconnect()};
}

export class Performance{
  private bank?:GainNode;
  private tail:GainNode;
  private strings:(GainNode|undefined)[]=[];
  constructor(readonly out:AudioNode){
    this.bank=out.context.createGain();
    const walls=out.context.createConvolver();
    walls.normalize=false;walls.buffer=reflected(out.context);
    const tail=this.tail=out.context.createGain();
    this.bank.connect(walls).connect(tail);
    this.bank.connect(tail);tail.connect(out);
  }
  get clock(){return this.out.context.currentTime}
  sound(n:Event,at=this.clock){
    const c=this.out.context,dest=this.bank;
    if(!dest)return;
    const time=Math.max(at,c.currentTime);
    if(n.voice==="dizi"){speak(dest,n,time);return}
    const old=this.strings[n.index];
    if(old)old.gain.setTargetAtTime(0,time,.049);
    const stop=c.createGain();stop.connect(dest);
    this.strings[n.index]=stop;
    speak(stop,n,time);
  }
  release(){
    const node=this.bank;
    if(!node)return;
    this.bank=undefined;
    this.strings.length=0;
    node.gain.setTargetAtTime(0,node.context.currentTime,.018);
    this.tail.gain.setTargetAtTime(0,node.context.currentTime,.018);
    setTimeout(()=>{node.disconnect();this.tail.disconnect()},199);
  }
}
export async function collectDuet(piece:Piece,added:readonly Pick[]=[]){
  const rate=44100,start=.203;
  const ctx=new OfflineAudioContext(2,Math.ceil(rate*(start+piece.length)),rate);
  const room=new Performance(ctx.destination);
  for(const n of [...piece.cue,...added].sort((a,b)=>a.time-b.time))room.sound(n,start+n.time);
  return encodeStereo(await ctx.startRendering());
}
