import {mix,sat,smooth,tau} from './carver';
import {stepLength} from '../../world/walk';

// Upper and lower leg lengths are measured between the three pivots,
// accounting for the slight forward offset of the relaxed knee.
const thigh=Math.hypot(.442,.013),shin=Math.hypot(.414,.013);
const restHip=Math.atan2(-.013,.442),restKnee=Math.atan2(.013,.414)-restHip;
const cycle=(v:number)=>v-Math.floor(v);
const arc=(p:number)=>Math.sin(Math.PI*sat(p));

export function solePhase(theta:number,foot:number,speed:number,width=1,grade=0){
  const t=cycle(theta/tau+(foot<0?.5:0));
  const jog=smooth(2.1,5.45,speed);
  // Shorten the reach on a flight of stairs. Shortening the support
  // interval in the same proportion keeps a planted foot stationary.
  const climb=smooth(.018,.49,Math.abs(grade));
  const reach=(.308+.099*jog)*Math.min(1,.53+speed*.29)*(1-.285*climb);
  // Foot speed during contact exactly counters the forward root speed.
  const stance=Math.min(.485,reach*width*.83/stepLength(speed));
  const swing=sat((t-stance)/(1-stance));
  const drive=t<stance?1-2*t/stance:
    -Math.cos(Math.PI*swing)-.128*Math.sin(2*Math.PI*swing);
  const heel=t<stance?-.063*(1-smooth(0,.21,t/stance))+.189*smooth(.78,1,t/stance):
    .189+.38*arc(swing*1.65)-.252*smooth(.53,1,swing);
  const lift=Math.pow(Math.max(0,Math.sin(Math.PI*swing)),1.38)*(.081+.133*jog)*(1-.277*climb);
  return {t,reach,z:drive*reach,drive,heel,lift,stance,jog};
}

export function hipRise(theta:number,speed:number){
  const jog=smooth(2.1,5.45,speed);
  return -.049-.023*jog-(.029+.021*jog)*Math.cos(2*theta+.19);
}

export function gait(theta:number,s:number,speed:number,walk:number,hip:number,tilt:number,scale:number,slope=0,cross=0,correction=0,step?:{lift:number;dz:number}){
  const {reach,z,heel,lift}=solePhase(theta,s,speed,scale,slope);
  const roll=heel*walk;
  const toe=roll-Math.atan(slope);
  const footZ=mix(.039*s+(step?.dz??0),z,walk);
  const top=hip-.037;
  // The pivot rises as the shoe rolls onto its forefoot.
  const floor=slope*footZ+cross*s*.13;
  const soleLift=lift*walk+(step?.lift??0)*(1-walk);
  const footY=.107*Math.hypot(1,slope,cross)+floor+soleLift+correction+Math.max(0,.215*Math.sin(roll),-.112*Math.sin(roll));
  const vertical=top-footY;
  const d=Math.min(thigh+shin-.00006,Math.max(.01,Math.hypot(footZ,vertical)));
  const a=Math.acos(Math.max(-1,Math.min(1,(thigh*thigh+d*d-shin*shin)/(2*thigh*d))));
  const k=Math.acos(Math.max(-1,Math.min(1,(d*d-thigh*thigh-shin*shin)/(2*thigh*shin))));
  const hipPitch=-Math.atan2(footZ,vertical)-a;
  const hipTurn=hipPitch-restHip-tilt;
  const kneeTurn=k-restKnee;
  const ankleTurn=toe-hipTurn-kneeTurn-tilt;
  return {upper:hipTurn,lower:kneeTurn,ankle:ankleTurn,reach,roll,
    kneeY:.963-thigh*Math.cos(hipPitch),kneeZ:-thigh*Math.sin(hipPitch),
    footY:footY-hip+1,footZ,lift:soleLift};
}
