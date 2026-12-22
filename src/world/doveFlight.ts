import {EAST_BELL,deck} from "./towerPlan";

type Patch="avenue"|"bridge"|"court"|"rail";
const clip=(t:number)=>Math.max(0,Math.min(1,t));
const ease=(t:number)=>t*t*(3-2*t);
const ground=(x:number,z:number)=>Math.abs(x)<(z>23?3.4:3.6)?.056:.008;
const pi=Math.PI;

// Each line connects two quiet pockets of paving. A flock can leave at
// the sound of the bell before anyone sets foot on its landing strip.
function bird(patch:Patch,x:number,z:number,face:number,size:number,
    endX:number,endZ:number,curve:number,rise:number,duration:number,lag:number){
  const perch=patch==="rail";
  const dx=endX-x,dz=endZ-z,span=Math.hypot(dx,dz);
  const y=perch?deck+.725:ground(x,z),target=ground(endX,endZ);
  return {
    patch,perch,x,z,face,size,y,dx,dz,span,curve,rise,duration,lag,target,
    bearing:face,launch:Infinity,flight:0,away:false,rest:0,
    px:x,py:y,pz:z,lift:0,bank:0,pitch:0,spread:0,beat:0,flex:0
  };
}
export function gardenFlock(){
  return [
    // The lions stand at ±4.41,40.08. The longer crossings either
    // clear their heads or turn south, beyond both vermilion lamps.
    bird("avenue",-2.13,41.14,1.28,1.11,-6.084,44.82,.836,2.73,1.551,.026),
    bird("avenue",-1.48,41.74,-1.12,.94,-7.55,45.38,1.802,2.83,1.507,.092),
    bird("avenue",-1.25,40.56,-1.96,1.02,-9.24,45.85,1.94,4.76,1.926,.174),
    bird("avenue",1.31,41.61,1.01,1.05,7.272,46.516,1.941,3.33,1.617,.141),
    bird("avenue",2.12,41.22,-1.23,.91,5.06,44.5,1.36,4.91,1.741,.043),
    bird("bridge",1.212,30.109,.89,1.12,5.46,25.28,-1.724,2.92,1.447,.093),
    bird("bridge",2.486,30.37,-1.01,.94,5.84,31.13,.31,1.77,1.146,.024),
    bird("bridge",1.83,31.419,2.96,.98,7.36,32.48,1.762,2.52,1.386,.133),
    bird("bridge",-1.28,29.36,-1.30,1.08,-6.6,32.48,.6,2.79,1.42,.077),
    bird("court",-4.67,2.78,1.07,1.04,-8.54,3.49,.531,2.15,1.312,.284),
    bird("court",-3.89,2.17,-.62,.92,-9.27,1.779,-.246,2.68,1.521,.173),
    bird("court",3.29,2.91,-1.44,1.13,8.84,3.49,.355,2.26,1.352,.167),
    bird("court",2.38,2.46,2.58,.93,9.478,1.865,-.364,2.49,1.409,.242),
    // Keep the first two metres under the lower edge of the painted
    // cornice. The birds fan out eastwards through the open bay.
    ...[[-2.084,.717,.981,-10.66,-1.74],[-.773,-.85,1.064,-8.87,-2.276],
        [.386,-1.475,.891,2.34,.451],[1.585,1.731,.976,4.944,.881]].map(([u,face,s,end,bow],i)=>{
      const [x,,z]=EAST_BELL.place([u,0,-2.555]);
      return bird("rail",x,z,face,s,31.52+i*1.82,end,bow,3.41+.25*i,2.62+i*.089,.039+.113*i);
    })
  ];
}
export type Dove=ReturnType<typeof bird>;

export function ringDoves(flock:readonly Dove[],now:number){
  for(const b of flock)if((b.perch||b.patch==="court")&&!b.away&&b.flight===0)
    b.launch=Math.min(b.launch,now+b.lag);
}

// Progress is shared by the moving shadow, the centre of the body and
// its tangent. A second pulse cannot reverse an airborne bird.
export function advanceDove(b:Dove,i:number,time:number,dt:number,playerX:number,playerZ:number,quiet:boolean){
  const dx=playerX-b.x,dz=playerZ-b.z,distance=dx*dx+dz*dz;
  const radius=3.17+(i%3)*.19;
  let start=false;
  if(quiet){
    // No surprise burst on leaving reduced motion. Settle at the nearer
    // end and keep the bird there until the next live step.
    b.launch=Infinity;b.flight=b.flight>=.5?1:0;b.away=b.flight===1;b.rest=0;
    b.bearing=b.away?-b.face:b.face;
  }else{
    if(!b.away&&b.flight===0){
      if(!b.perch&&distance<radius*radius)b.launch=Math.min(b.launch,time+Math.min(.132,b.lag));
      if(time>=b.launch){start=true;b.away=true;b.rest=0}
    }
    if(b.away&&b.flight>=1){
      if(b.perch||distance>24)b.rest+=dt;
      else b.rest=0;
      if(b.rest>(b.perch?1.34:1.1+(i%4)*.27))b.away=false;
    }
    if(b.away){
      const step=start?Math.min(dt,time-b.launch):dt;
      b.flight=clip(b.flight+step/b.duration);
      b.launch=Infinity;
    }else b.flight=clip(b.flight-dt*.838/b.duration);
  }
  const u=b.flight,arc=Math.sin(pi*u),phase=i*2.413;
  const f=b.perch?u*.594+ease(u)*.406:ease(u);
  const speed=b.perch?.594+.406*6*u*(1-u):6*u*(1-u);
  const bank=Math.cos(pi*u),flapping=clip(arc*4.95);
  const stroll=quiet||b.perch?0:.078*(1-flapping);
  b.px=b.x+b.dx*f+stroll*Math.sin(time*1.2+phase);
  b.pz=b.z+b.dz*f+b.curve*arc+stroll*Math.cos(time*1.35+phase);
  // Let the birds clear the railing before climbing in open air.
  const bend=b.perch?.36+.64*ease(clip(u*2.61)):1;
  b.lift=b.rise*arc*bend;
  b.py=b.y+f*(b.target-b.y)+b.lift+(quiet?0:.004*Math.sin(4.6*time+phase)*(1-flapping));
  const sign=b.away?1:-1;
  const target=flapping>.054?
    Math.atan2(sign*b.dx*Math.max(.187,speed),sign*(b.dz*Math.max(.187,speed)+b.curve*pi*bank)):
    b.flight>.5?-b.face:b.face;
  const delta=target-b.bearing;
  if(!quiet)b.bearing+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*17));
  b.bank=flapping*(.128*b.curve*sign+.161*Math.sin(delta));
  b.pitch=flapping*(-.269*bank*sign+.065*(b.perch?sign:0));
  b.spread=flapping;
  const rhythm=(29+i%4)*time+phase;
  b.beat=Math.sin(rhythm)*(1-.126*arc);
  b.flex=-.486*Math.cos(rhythm)-.225*b.beat;
  return start;
}
