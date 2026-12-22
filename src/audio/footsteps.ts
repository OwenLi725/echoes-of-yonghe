import type {Footstep,FootstepSurface} from "../types/sanctuary";

// Short mono recordings made from seeded, damped resonances. The wearer
// puts weight on the heel first, then the cloth sole brushes the ground.
// Render each take once. Only playback, pan and level change on a step.
const rate=24000;
const voices=["stone","wood","wet","snow","grass","leaves"] as const;
type Voice=typeof voices[number];

function sample(ctx:BaseAudioContext,kind:Voice,indoor:boolean,take:number){
  const n=Math.round(rate*(indoor?.397:.255));
  const wav=ctx.createBuffer(1,n,rate),out=wav.getChannelData(0);
  let seed=1276021+194743*take+8595587*voices.indexOf(kind);
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const tau=Math.PI*2;
  const tune=.937+.12*random();
  // Narrow modes for timber, wide transients for grit and water.
  function noise(start:number,centre:number,width:number,level:number,attack:number,tail:number){
    const from=Math.round(start*rate),end=Math.min(n,Math.ceil(from+5.9*tail*rate+attack*rate));
    const a=centre*tune*tau/rate,d=Math.exp(-Math.PI*width/rate);
    const u=2*d*Math.cos(a),v=d*d,gain=level*Math.sin(a)*Math.sqrt(2*(1-v));
    const cap=Math.max(2,Math.round(attack*rate)),decay=Math.exp(-1/(tail*rate));
    let before=0,last=0,pressure=1;
    for(let i=from;i<end;i++){
      const s=(random()*2-1)*gain+u*last-v*before;
      before=last;last=s;
      const j=i-from;
      if(j>=cap)pressure*=decay;
      out[i]+=s*pressure*Math.min(1,j/cap);
    }
  }
  const front=.026+.015*random();
  if(kind!=="leaves"){
    const wet=kind==="wet",hollow=kind==="wood",soft=kind==="snow"||kind==="grass";
    noise(0,hollow?127:91,79,soft?.054:.104,.003,.026);
    noise(.001,222,152,soft?.038:.063,.002,.018);
    noise(.0007,795,571,soft?.007:.037,.001,.012);
    noise(front,149,104,.04,.004,.021);
    noise(front+.002,1139,829,soft?.008:.017,.002,.016);
    if(hollow){
      // A low board answering the ball of the foot.
      noise(.001,286,24,.042,.006,.048);
      noise(.003,479,43,.026,.004,.032);
      noise(front,353,31,.022,.005,.033);
      noise(front+.007,1800,361,.014,.006,.017);
    }
    if(!soft&&!hollow){
      noise(.0001,2243,1225,.035,.0006,.006);
      noise(.014,1825,975,.012,.017,.024);
      for(let i=0;i<7;i++)noise(.049*random(),900+random()*1837,665,.009,.0009,.006);
    }
    if(wet){
      noise(.002,2182,1452,.034,.006,.042);
      noise(.025,5741,3295,.019,.011,.036);
      // A few tiny droplets leave the toe after the initial splash.
      for(let j=0;j<12;j++){
        const span=.005+.017*random(),level=.005+random()*.023,hz=750+random()*2341;
        const from=Math.floor((.012+.101*random()**1.5)*rate);
        for(let i=0;i<span*rate;i++){
          const t=i/rate,v=t/span;
          out[from+i]+=level*Math.sin(tau*hz*t*(1+.276*v))*Math.sin(v*Math.PI)*(1-v);
        }
      }
    }
    if(kind==="snow"){
      noise(.003,527,307,.031,.013,.047);
      noise(.017,1901,954,.026,.017,.038);
      for(let j=0;j<53;j++){
        const t=random();
        noise(.117*t*t,1251+4100*random(),764,.0136*(1-.46*t),.00073,.0049);
      }
    }
    if(kind==="grass"){
      noise(.002,362,297,.041,.013,.027);
      noise(.006,1344,482,.016,.018,.046);
    }
  }else{
    // A soft bundle of blades and short slips against individual stalks.
    noise(.002,3096,1730,.022,.023,.04);
    noise(.018,1528,969,.025,.031,.037);
    for(let i=0;i<14;i++){
      noise(.096*random(),2247+random()*3516,948,.012,.004,.008+random()*.009);
    }
  }
  if(indoor){
    const f=Math.floor(rate*.025),l=Math.floor(rate*.047),r=Math.floor(rate*.072);
    let echo=0;
    for(let i=f;i<n;i++){
      echo=.44*echo+.56*(.25*out[i-f]+(i>=l?.201*out[i-l]:0)-(i>=r?.126*out[i-r]:0));
      out[i]+=echo;
    }
  }
  // Match takes by energy with a separate peak ceiling. Taper both ends.
  let peak=0,power=0;
  for(let i=0;i<n;i++){
    const v=out[i]*=Math.min(1,i*.21,(n-1-i)/621);
    power+=v*v;peak=Math.max(peak,Math.abs(v));
  }
  const target=kind==="leaves"?.00368:kind==="grass"?.00543:kind==="snow"?.0062:.00674;
  const scale=Math.min(.089/peak,target*Math.sqrt(.218*rate/power));
  for(let i=0;i<n;i++)out[i]*=scale;
  return wav;
}

export class CourtyardSteps{
  private bank=new Map<string,AudioBuffer>();
  private take=0;
  private fetch(ctx:BaseAudioContext,material:Voice,room:boolean,index:number){
    const key=material+(room?"-hall":"-open")+index;
    let clip=this.bank.get(key);
    if(!clip){
      clip=sample(ctx,material,room,index);
      this.bank.set(key,clip);
    }
    return clip;
  }
  prime(ctx:BaseAudioContext){
    this.fetch(ctx,"stone",false,0);
    this.fetch(ctx,"stone",false,1);
  }
  play(ctx:BaseAudioContext,bus:AudioNode,floor:FootstepSurface,inside:boolean,step:Footstep,delay=0){
    const n=this.take++;
    const v=Math.min(1,step.speed/6.32);
    const pitch=.886+.206*v+(step.side===1?.018:-.018)+.031*Math.sin(n*2.369);
    const volume=(.446+.69*Math.sqrt(v))*(inside?.827:1);
    const time=ctx.currentTime+delay;
    let end:AudioNode=bus;
    if(ctx.createStereoPanner){
      const pan=ctx.createStereoPanner();
      pan.pan.value=step.pan;
      pan.connect(bus);
      end=pan;
    }
    const play=(kind:Voice,gain:number,offset:number)=>{
      const source=ctx.createBufferSource(),g=ctx.createGain();
      source.buffer=this.fetch(ctx,kind,inside,n%6);
      source.playbackRate.value=pitch;
      g.gain.value=volume*gain;
      source.connect(g).connect(end);
      source.start(time+offset);
    };
    play(floor,1,0);
    if(step.brush>.044)play("leaves",step.brush*(floor==="snow"?.432:1),.012);
  }
}
