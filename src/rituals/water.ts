import {WISHPOND_COVE as c} from "../world/worldLayout";
import {WATER_LEVEL as water} from "../world/shoal";

export const RIM=1.237, SEAT=.986, WELL=.958;
export const FLIGHT=.782;
const bound=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));

export function swipe(dx:number,dy:number,width:number,height:number){
  const unit=Math.min(width*.577,height*.398,269);
  return {dx:bound(dx/unit,-1,1),power:bound(-dy/unit,0,1.74)};
}
export function cast(dx:number,power:number,fixed?:boolean){
  // The eye looks down the positive z axis. Right on screen is negative x.
  const sx=-.252*dx;
  const x=-2.45*dx,z=(power-1)*2.54;
  const d=Math.hypot(x,z);
  const hit=fixed??(d<.893);
  const bearing=fixed===false?-1.48:Math.atan2(x,z);
  // A glancing miss skips outside the foot of the cup. On a hit, keep the
  // lip and the inner wall clear as the coin descends the last 30 cm.
  const r=fixed===true?0:hit?Math.min(.477,.552*d):Math.max(1.888,Math.min(2.7,d*.86));
  return {hit,sx:c.centerX+sx,x:c.centerX+r*Math.sin(bearing),z:c.centerZ+r*Math.cos(bearing),power};
}
export type Toss=ReturnType<typeof cast>;
export function flight(plan:Toss,t:number){
  t=bound(t,0,1);
  const reach=plan.hit?t:t+.956*t*(1-t);
  const x=plan.sx+(plan.x-plan.sx)*reach;
  const z=11.096+(plan.z-11.096)*reach;
  const h=plan.hit?SEAT+.016:water;
  const lift=(plan.hit?1.237:1.442)+.246*(plan.power-1);
  const y=1.057+(h-1.057)*t+4*lift*t*(1-t);
  return {x,y,z};
}

export const floatSlots:[number,number][]=[
  [.072,-2.127],[-.972,-1.877],[1.008,-1.796],[-.72,-2.934],[.761,-2.929],
  [-1.447,1.072],[1.598,-.566],[.78,1.623],[-.433,1.882],
  [1.162,2.745],[-.589,3.266],[.302,4.034],
];
export const slotPoint=(i:number,t:number)=>{
  const [a,b]=floatSlots[i];
  return {
    x:c.centerX+a+.066*Math.sin(t*.612+i*1.314),
    y:water+.012*Math.sin(t*2.07+i*1.847),
    z:c.centerZ+b+.077*Math.cos(t*.585+i*1.987)
  };
};
