import {clamp,marks,pitches,pitchOf,type Sound,type Stroke} from "../rituals/waterMusic";
import {encodeStereo,courtyard} from "./echoScore";
import {rainTrack} from "./courtRain";
import {stringAt} from "./silk";

export function bowlSound(destination:AudioNode,at:number,i:number,depth:number,force:number,kind:Parameters<Sound>[3]){
  const c=destination.context,water=kind==="drip",pitch=pitchOf(i,depth);
  const a=clamp(force),power=(.163+.021*Math.sin(pitch*.051))*a;
  const pan=c.createStereoPanner?.();
  if(pan){pan.pan.value=water?0:(i-2)*.222;pan.connect(destination)}
  const out=pan??destination;
  const strike=(hz:number,end:number,amount:number,length:number,attack=.0017)=>{
    const tone=c.createOscillator(),gain=c.createGain();
    tone.frequency.setValueAtTime(hz,at);
    tone.frequency.exponentialRampToValueAtTime(end,at+Math.min(length*.46,.06));
    const peak=power*amount;
    gain.gain.setValueAtTime(0,at);
    gain.gain.linearRampToValueAtTime(peak,at+attack);
    gain.gain.exponentialRampToValueAtTime(Math.max(.00002,peak*.346),at+length*.147);
    gain.gain.exponentialRampToValueAtTime(.000005,at+length);
    tone.connect(gain);gain.connect(out);tone.start(at);tone.stop(at+length+.016);
  };
  if(water){
    strike(pitch*1.76,pitch*2.36,.637,.067,.0028);
    strike(pitch*.822,pitch*.691,.568,.072);
    strike(pitch,pitch*.9991,.641,.416);
    return;
  }
  // Twin flexural modes drift against one another. The high modes
  // die away first. A heavier bowl leaves a shorter, darker tail.
  const length=(2.093-.649*depth)*(i===2?1.05:1);
  const twin=pitch+[1.806,1.357,2.139,1.95,2.31][i];
  strike(pitch*1.0037,pitch,.649,length,.0037);
  strike(twin*1.002,twin,.321,length*.731,.0063);
  const high=pitch*(2.596+.089*depth+.027*Math.sin(i*3.47));
  strike(high+4,high,.16+.044*a,.712);
  strike(4.62*pitch,4.59*pitch,.116*a,.357);
  strike(6.76*pitch,6.42*pitch,.054*a,.127);
  // Bamboo against the rim, distinct from a drop on the free surface.
  strike(512+17*i,262,.353,.051);
  strike(pitch*3.189,pitch*2.61,.21,.036);
  if(kind==="mark")stringAt(out,at+.076,pitches[i]*.5,.194,"harmonic");
}

// Quiet answers on a low string are printed with the same timing and
// balance as the live performance. A rapid flourish stays a solo.
export function accompany(out:AudioNode,at:number,notes:readonly Stroke[],k:number){
  const {note,force}=notes[k];
  const final=k===notes.length-1;
  if(final||k%4===0){
    const shift=note===2||note===4?2:0;
    const hz=final?pitches[0]*.25:pitches[shift]*.25;
    stringAt(out,at+.029,hz,.129*force,"open",0,.357);
    if(final)stringAt(out,at+.399,pitches[3]*.5,.092,"harmonic",0,-.418);
  }
  if(k%4===2&&k+1<notes.length&&notes[k+1].at-notes[k].at>.42)
    stringAt(out,at+.211,pitches[note]*.5,.089*force,"pressed",0,-.289);
}
export function aNote(out:AudioNode,start:number,notes:readonly Stroke[],i:number){
  const hit=notes[i],at=start+hit.at;
  bowlSound(out,at,hit.note,marks[hit.note],hit.force,"tap");
  accompany(out,at,notes,i);
}
export async function rainWave(notes:readonly Stroke[]){
  if(!notes.length||notes.length>96||notes.some((n,k)=>!Number.isInteger(n.note)||n.note<0||n.note>=5||
      !Number.isFinite(n.at+n.force)||n.at<(notes[k-1]?.at??0)||n.at>25))throw Error("Invalid rain phrase");
  const rate=44100,start=.56,end=start+notes[notes.length-1].at+3.46;
  const ctx=new OfflineAudioContext(2,Math.ceil(rate*end),rate);
  const bridge=ctx.createGain(),room=courtyard(bridge);
  bridge.connect(ctx.destination);
  for(const roof of [false,true]){
    const water=ctx.createBufferSource(),bed=ctx.createGain();
    water.buffer=rainTrack(ctx,roof);water.loop=true;
    water.connect(bed);bed.connect(ctx.destination);
    bed.gain.setValueAtTime(0,0);
    bed.gain.linearRampToValueAtTime(roof?.185:.269,.432);
    bed.gain.setValueAtTime(roof?.185:.269,end-1.566);
    bed.gain.linearRampToValueAtTime(0,end-.1);
    water.start();water.stop(end);
  }
  notes.forEach((_,i)=>aNote(room,start,notes,i));
  return encodeStereo(await ctx.startRendering());
}
