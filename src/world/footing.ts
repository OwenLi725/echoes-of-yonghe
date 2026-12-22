import {slateFloor} from "./gatePlan";
import {avenues} from "./avenue";
import {NORTH_PAVING_HEIGHT,northPaths} from "./northPlan";
import {LIGHT_AVENUE as lane} from "./lightHall";
import {onFord} from "./ford";
import {sampleGroundElevation} from "./navGrid";
import {BRIDGE_BOUNDS as b,HALL_SLAB as floor,MAIN_HALL_TERRACE as main} from "./worldLayout";

// Travel coordinates are measured to the foundation. The final dressed
// stones sit above the foundation and cast their own contact shadows.
export function paving(x:number,z:number){
  const y=sampleGroundElevation(x,z);
  const u=Math.abs(x);
  if(u<=floor.width*.5&&Math.abs(z-floor.z)<=floor.depth*.5)return main.elevation+floor.rise;
  const slate=slateFloor(x,z);
  if(slate>0)return Math.max(y,slate);
  if(Math.abs(x-lane.x)<=lane.w/2&&Math.abs(z-lane.z)<=lane.d/2)return Math.max(lane.y,y);
  if(z< -46&&y<NORTH_PAVING_HEIGHT)for(const p of northPaths){
    if(Math.abs(z-p.z)<=p.d*.5&&Math.abs(x-p.x)<=p.w*.5)return NORTH_PAVING_HEIGHT;
  }
  if(z>=b.minZ&&z<=b.maxZ&&u<b.maxX){
    const s=24*(z-b.minZ)/(b.maxZ-b.minZ),t=Math.floor(s);
    const arc=(i:number)=>Math.sin(i*Math.PI/24)*b.peakY;
    return .043+arc(t)*(1-s+t)+arc(t+1)*(s-t);
  }
  if(u<main.stepMaxX&&z>=main.maxZ-.413&&z<main.stepSouthZ+.42){
    const exit=Math.min(1,Math.max(0,(z-main.maxZ+.413)/.413));
    const approach=Math.min(1,Math.max(0,(main.stepSouthZ+.42-z)/.42));
    // The carved face sits about half a tread above the running slope.
    // Travel along this plane to preserve a smooth camera path.
    const trim=.056+.017*Math.max(0,Math.min(1,(u-.98)/.318));
    const court=avenues[1];
    const landing=u<=court.width*.5?court.h:0;
    return y+trim*exit*approach+landing*(1-approach);
  }
  for(const path of avenues)if(Math.abs(z-path.z)<=path.depth*.5&&Math.abs(x-path.x)<=path.width*.5){
    return Math.max(y,path.h);
  }
  return y;
}

const limit=(v:number)=>Math.max(-.45,Math.min(.45,v));

export function incline(x:number,z:number,yaw:number){
  // Average over the footprint so that a riser does not cause a one
  // frame ankle flip. Do not take a derivative across a river or a wall.
  const bridge=z>b.minZ&&z<b.maxZ&&Math.abs(x)<b.maxX;
  const stairs=z<main.stepSouthZ+.39&&z>main.maxZ-.39&&Math.abs(x)<main.stepMaxX;
  const ford=onFord(x,z);
  if(!stairs&&!bridge&&!ford&&(z< -9.7||z>9.81||Math.abs(x)>8.68)&&z> -57)return {side:0,forward:0};
  const q=.331;
  const dx=bridge||stairs||ford?0:limit((paving(x+q,z)-paving(x-q,z))/(2*q));
  const dz=limit((paving(x,z+q)-paving(x,z-q))/(2*q));
  const c=Math.cos(yaw),s=Math.sin(yaw);
  return {side:dx*c-dz*s,forward:dz*c+dx*s};
}
