// A family of damped modes. Each struck note has its own transient, a
// slight pitch relaxation and two quiet, differently delayed reflections.
type Part=[hz:number,amplitude:number,duration:number,sag?:number,att?:number];
export function strike(ctx:BaseAudioContext,to:AudioNode,start:number,gain:number,modes:Part[],pan:number){
  const bus=ctx.createGain();
  bus.gain.value=gain;
  const place=(from:AudioNode,level:number,p:number)=>{
    const volume=ctx.createGain();
    volume.gain.value=level;
    const stereo=ctx.createStereoPanner();
    stereo.pan.value=p;
    from.connect(volume);volume.connect(stereo);stereo.connect(to);
  };
  place(bus,1,pan);
  for(const [delay,p,amount] of [[.073,-.71,.148],[.146,.68,.092]]){
    const d=ctx.createDelay(.19);d.delayTime.value=delay;
    const stone=ctx.createBiquadFilter();
    stone.type="lowpass";stone.frequency.value=1622;
    bus.connect(d);d.connect(stone);place(stone,amount,p);
  }
  for(const [hz,amp,duration,sag=0,att=.005] of modes){
    const o=ctx.createOscillator();
    o.frequency.setValueAtTime(hz+sag,start);
    if(sag)o.frequency.exponentialRampToValueAtTime(hz,start+Math.min(.117,duration*.679));
    const e=ctx.createGain();
    e.gain.setValueAtTime(0,start);
    e.gain.linearRampToValueAtTime(amp,start+att);
    e.gain.exponentialRampToValueAtTime(.00002,start+duration);
    o.connect(e);e.connect(bus);
    o.start(start);o.stop(start+duration+.01);
  }
}
export function morningBell(ctx:BaseAudioContext,to:AudioNode,power:number,delay=0){
  const p=Math.min(1,Math.max(.18,power));
  const l=6+p*3.12;
  strike(ctx,to,ctx.currentTime+delay,.341*(.196+.804*p),[
    [109.7,.448,l,.49,.026],[110.19,.253,l*.836,.53,.029],
    [220.31,.451,l*.899,-.213,.014],[220.94,.274,l*.728,-.163,.017],
    [282.68,.181,4.68,1.7],[345.74,.106,3.77],[438.78,.165,3.334],
    [561.73,.119,4.46],[701.88,.099,1.96],[926.52,.111*p,2.77],
    [1287.54,.066*p,1.79],[1723,.047*p,.793],[2462,.031*p,.514],
    [77,.399,.286,82,.003],[503,.16,.128,141,.002],[1840,.079*p,.079,228,.0017],
  ],-.066);
}
export function eveningDrum(ctx:BaseAudioContext,to:AudioNode,rim:boolean,x:number,delay=0){
  const variation=1-.018*Math.abs(x);
  strike(ctx,to,ctx.currentTime+delay,rim?.421:.412,rim?[
    [201*variation,.345,.214,42],[433*variation,.451,.227,133,.002],[651.8,.214,.317,13],
    [1023,.163,.129,13,.001],[1933,.097,.092,-121,.002],[2421,.072,.059,107,.0012],[109,.182,.481,68]
  ]:[
    [64*variation,.622,1.668,33,.006],[93*variation,.451,.931,23,.004],
    [126.6,.31,.746,13,.004],[163,.139,.656,22],[226,.159,.294,39],
    [342,.179,.228,174,.002],[512,.107,.167,93,.0013],[1307,.087,.056,357,.0012]
  ],.35*x);
}

// Successive wheels climb an open pentatonic phrase. The bearing has
// a shorter, drier attack than the suspended bronze bell in the tower.
export function wheelNote(ctx:BaseAudioContext,to:AudioNode,index:number,answer:boolean,force:number,delay=0){
  const hz=[293.66,329.63,392,440,493.88,587.33,659.25][index];
  if(!hz)return;
  const power=Math.min(1,Math.max(.13,(force-3)*.125));
  const pan=(index-3)*.181;
  strike(ctx,to,ctx.currentTime+delay,.106*(.58+power*.47),[
    [hz*.5,.188,1.411,.61,.022],
    [hz,.587,2.014,.382,.011],
    [hz*2.012,.251,.912,.93],
    [hz*3.157,.136,.417],
    [hz*4.206,.038*power,.262],
    [471,.224,.112,76,.002],[1897,.122,.079,37,.002]
  ],pan);
  if(answer)strike(ctx,to,ctx.currentTime+delay+.271,.153,[
    [146.83,.59,4.171,.228,.048],[147.24,.224,3.097,.136,.043],
    [220.11,.466,3.873,.206,.029],[439.86,.188,2.641,.364,.014],
    [658.7,.141,2.378,.21,.024],[879.324,.064,2.111]
  ],0);
}
