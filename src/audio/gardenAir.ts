import type {Season,TimeOfDay,WeatherType} from "../types/sanctuary";
import {RIVER_CENTER_Z,WISHPOND_COVE} from "../world/worldLayout";

export type Listener={
  x:number;z:number;rightX:number;rightZ:number;
  sky:WeatherType;day:TimeOfDay;season:Season;roof:number;drains?:readonly number[];
};

const limit=(v:number)=>Math.max(0,Math.min(1,v));
const between=(near:number,far:number,d:number)=>{
  const t=limit((d-near)/(far-near));return 1-t*t*(3-2*t);
};
const bearing=(p:Listener,x:number,z:number)=>{
  const dx=x-p.x,dz=z-p.z;
  return (dx*p.rightX+dz*p.rightZ)/Math.max(2.94,Math.hypot(dx,dz));
};

export function gardenField(p:Listener){
  const wet=p.sky==="rain",winter=p.season==="winter",night=p.day==="night";
  const cover=limit(p.roof);
  const open=(1-.873*cover)*(wet?.276:1);
  const span=Math.abs(p.z-RIVER_CENTER_Z);
  const bank=between(4.713,17.332,span);
  const pond=WISHPOND_COVE;
  const cove=between(4.9,13.418,Math.hypot(p.x-pond.centerX,p.z-pond.centerZ));
  const sway=bearing(p,pond.centerX,pond.centerZ);
  const side=bearing(p,Math.max(-41,Math.min(41,p.x)),RIVER_CENTER_Z);
  let flow=(winter?0:1)*open*Math.min(1,.861*bank+.507*cove);
  let current=.57*(sway*cove+side*(1-cove));
  // Use the lips of the finished stone carvings. The whole row shares
  // a bed of running water. A continuous mix avoids jumping hard left
  // or right when the next outlet becomes the closest one.
  let spray=0;
  if(wet&&p.drains){
    const row=p.drains;
    let total=0,stereo=0;
    for(let i=0;i<row.length;i+=4){
      const dx=row[i]-p.x,dz=row[i+2]+.252-p.z;
      const r2=dx*dx+dz*dz;
      if(r2>=39.69)continue;
      const dist=Math.sqrt(r2);
      const weight=row[i+3]**2*between(.67,6.3,dist)*between(.16,1.14,dz)/(1.31+r2);
      total+=weight;
      stereo+=weight*(dx*p.rightX+dz*p.rightZ)/Math.max(1.05,dist);
    }
    spray=.879*total/(.191+total)*(1-.55*cover);
    if(spray>0){
      current=.81*stereo/(total+.042);
      flow=Math.max(flow,spray);
    }
  }
  const wind=(winter?.613:1)*(1-.912*cover)*(wet?.31:p.sky==="breeze"?1.477:p.sky==="snow"?.714:1);
  const bird=open*(night||winter?0:p.day==="dawn"?1:p.day==="dusk"?.396:.659);
  const insect=open*(p.season==="summer"?(night?1:p.day==="dusk"?.74:.089):0);
  return {flow,current,wind,bird,insect,spray};
}

// The opening and closing clicks of a beak surround a short whistle.
// Use distinct, non-repeating contours instead of transposing one call.
type Chirp=readonly [number,number,number,number,number,number];
const calls:readonly (readonly Chirp[])[]=[
  [[0,.138,1812,2671,2143,.77],[.226,.128,2083,2626,1640,.55],[.556,.174,1714,2144,1726,.47]],
  [[0,.27,1680,2116,2325,.589],[.336,.106,2489,2332,1861,.77]],
  [[0,.114,2327,3287,2651,.39],[.206,.119,2184,3192,2497,.446],[.337,.131,2411,3281,2091,.42]],
  [[0,.199,1198,1611,1432,.633],[.245,.114,1331,1842,1687,.492],[.38,.194,1717,1698,1319,.538]]
];

function sideBus(node:AudioNode,pan:number){
  const c=node.context;
  if(!c.createStereoPanner)return node;
  const dir=c.createStereoPanner();
  dir.pan.value=pan;dir.connect(node);
  return dir;
}
function whistle(bus:AudioNode,t:number,d:number,p:number,q:number,r:number,power:number){
  const c=bus.context,osc=c.createOscillator(),gain=c.createGain();
  osc.frequency.setValueAtTime(p,t);
  osc.frequency.exponentialRampToValueAtTime(q,t+.432*d);
  osc.frequency.exponentialRampToValueAtTime(r,t+d);
  const v=gain.gain;
  v.setValueAtTime(0,t);
  v.linearRampToValueAtTime(power*.313,t+.047*d);
  v.linearRampToValueAtTime(power,t+.21*d);
  v.linearRampToValueAtTime(power*.723,t+.56*d);
  v.exponentialRampToValueAtTime(.000001,t+d);
  osc.connect(gain).connect(bus);
  osc.start(t);osc.stop(t+d+.001);
}

export function treeCall(bus:AudioNode,at:number,id:number,gain:number,pan:number){
  const perch=sideBus(bus,pan),tune=calls[id%calls.length],pitch=1+.088*Math.sin(id*5.7);
  for(const [offset,d,f,g,h,a] of tune){
    const t=at+offset;
    whistle(perch,t,d,f*pitch,g*pitch,h*pitch,a*.031*gain);
    whistle(perch,t+.0009,d*.853,f*1.996*pitch,g*1.994*pitch,h*2*pitch,a*.00371*gain);
  }
  const last=tune[tune.length-1];
  whistle(sideBus(bus,-.761*pan),at+last[0]+last[1]+.58,.148,1722*pitch,2378*pitch,1872*pitch,.0051*gain);
}

export function cricket(bus:AudioNode,at:number,n:number,gain:number,pan:number){
  const side=sideBus(bus,pan);
  const f=3697+258*Math.cos(n*4.663);
  for(let i=0;i<5;i++){
    const power=(.53+.47*Math.sin(i*.829))*.0079*gain;
    whistle(side,at+i*.041,.031,f,f*1.053,f*.988,power);
    whistle(side,at+.328+i*.04,.028,f,f*1.031,f*.993,power*.76);
  }
}

export function lapping(bus:AudioNode,at:number,id:number,level:number,pan:number){
  const side=sideBus(bus,pan);
  const f=532+271*Math.sin(id*4.933);
  whistle(side,at,.117,.881*f,1.329*f,1.758*f,level*.0114);
  whistle(side,at+.073,.086,1.616*f,2.284*f,2.971*f,level*.00476);
  whistle(side,at+.249,.134,1.2*f,1.667*f,2.301*f,level*.0073);
}

const noiseCache=new WeakMap<BaseAudioContext,AudioBuffer>();
export function waterAndWind(c:BaseAudioContext){
  const known=noiseCache.get(c);
  if(known)return known;
  const noise=c.createBuffer(2,Math.round(c.sampleRate*4.063),c.sampleRate);
  let seed=3814;
  for(let k=0;k<2;k++){
    const channel=noise.getChannelData(k);
    let r=0,lo=0;
    for(let i=0;i<noise.length;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const w=seed/2147483648-1;
      r+=.116*(w-r);
      lo+=.009*(r-lo);
      channel[i]=.671*r+lo+.11*w;
    }
  }
  noiseCache.set(c,noise);
  return noise;
}

// Cycles of very different lengths keep the rustle and water out of step.
// Each receives a separate filter and gain downstream of the same cache.
export class CourtAir{
  private readonly sources:AudioBufferSourceNode[]=[];
  private readonly wind:GainNode;
  private readonly leaves:GainNode;
  private readonly flow:GainNode;
  private readonly here:GainNode;
  private readonly side?:StereoPannerNode;
  private next=-1;
  private liquid=0;
  private birds=0;
  private evening=0;
  private lap=0;
  private call=0;
  private buzz=0;
  private playing=false;
  constructor(private readonly bus:AudioNode){
    const c=bus.context;
    this.here=c.createGain();
    this.here.gain.value=0;this.here.connect(bus);
    if(c.createStereoPanner){this.side=c.createStereoPanner();this.side.connect(this.here)}
    const offsets:number[]=[];
    const layer=(hz:number,q:number,speed:number,out:AudioNode,offset:number)=>{
      const source=c.createBufferSource(),filter=c.createBiquadFilter(),amp=c.createGain();
      source.buffer=waterAndWind(c);
      source.loop=true;source.playbackRate.value=speed;
      filter.type="bandpass";filter.frequency.value=hz;filter.Q.value=q;
      amp.gain.value=0;
      source.connect(filter).connect(amp).connect(out);
      offsets.push(offset);
      this.sources.push(source);
      return amp;
    };
    this.wind=layer(293,.583,.841,this.here,0);
    this.leaves=layer(2388,.824,1.138,this.here,1.386);
    this.flow=layer(913,.524,.941,this.side??this.here,2.842);
    try{
      this.sources.forEach((source,i)=>source.start(0,offsets[i]));
    }catch(error){
      this.stop();
      throw error;
    }
  }
  frame(p:Listener,enabled=true,events=true){
    const now=this.bus.context.currentTime;
    if(!this.sources.length||this.playing===enabled&&(!enabled||now<this.next))return;
    const start=!this.playing;
    this.next=now+.068;this.playing=enabled;
    if(!enabled){this.here.gain.setTargetAtTime(0,now,.048);return}
    const field=gardenField(p);
    if(start){
      this.birds=Math.max(this.birds,now+1.037);
      this.evening=Math.max(this.evening,now+.553);
      this.liquid=Math.max(this.liquid,now+.271);
    }
    const set=(node:GainNode,gain:number)=>node.gain.setTargetAtTime(gain,now,start?.137:.371);
    set(this.here,1);
    const air=.941+.195*Math.sin(.421*now)+.146*Math.sin(1.577*now)+.117*Math.sin(2.45*now);
    set(this.wind,.056*field.wind*air);
    set(this.leaves,.026*field.wind*air*air);
    set(this.flow,.138*field.flow*(.952+.256*Math.sin(now*1.736)));
    this.side?.pan.setTargetAtTime(field.current,now,.123);
    if(!events)return;
    if(field.flow>.071&&this.liquid<=now){
      const pan=.421*Math.sin(++this.lap*1.836);
      if(field.spray>.071){
        const f=778+272*Math.sin(this.lap*4.391);
        const side=sideBus(this.here,.31*pan+field.current);
        whistle(side,now+.017,.067,f,f*1.71,f*2.581,.0092*field.spray);
        whistle(side,now+.067,.048,f*1.47,f*2.35,f*2.871,.00351*field.spray);
      }else lapping(this.here,now+.017,this.lap,field.flow,pan+field.current);
      this.liquid=now+1.457+.636*Math.cos(this.lap*2.186);
    }
    if(field.bird>.198&&this.birds<=now){
      const x=(this.call%2===0?-1:1)*Math.max(7.43,Math.abs(p.x)-7.47);
      const z=8.39*Math.round((p.z-4.39)/8.39);
      const pan=bearing(p,x,z);
      treeCall(this.here,now+.023,this.call++,field.bird,.827*pan);
      this.birds=now+10.617+4.37*Math.cos(this.call*1.816);
    }
    if(field.insect>.173&&this.evening<=now){
      cricket(this.here,now+.021,this.buzz,field.insect,.79*Math.sin(++this.buzz*2.558));
      this.evening=now+1.692+.727*Math.sin(.94*this.buzz);
    }
  }
  stop(){
    this.here.disconnect();
    for(const n of this.sources){
      try{n.stop()}catch{/* A device can disappear during setup. */}
      n.disconnect();
    }
    this.sources.length=0;
  }
}
