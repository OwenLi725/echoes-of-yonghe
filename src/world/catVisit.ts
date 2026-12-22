import type {WorldPoint,OpenWorldNavGrid} from "./navGrid";
import {paving} from "./footing";
import {softenRoute} from "./walk";
import {avenues} from "./avenue";
import {ScenicPause} from "./scenicPause";

export const handDistance=1.012;
const gap=(a:WorldPoint,b:WorldPoint)=>Math.hypot(a.x-b.x,a.z-b.z);
const diff=(a:number,b:number)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const at=(p:WorldPoint,yaw:number,step:number)=>({
  x:p.x+step*Math.sin(yaw),z:p.z+step*Math.cos(yaw)
});

// Test both footprints, with space for the knees and the tail. A bare
// centre-line check misses the stone rim of the planting beds.
function level(grid:OpenWorldNavGrid,p:WorldPoint,size:number){
  const floor=paving(p.x,p.z);
  const lip=avenues[0].curb!,lane=avenues[0];
  if(Math.abs(p.z-lane.z)<lane.depth*.5+size&&
    Math.abs(Math.abs(p.x)-lip.x)<lip.width*.5+size)return false;
  for(const [x,z] of [[size,0],[-size,0],[0,size],[0,-size]]){
    if(!grid.isWalkable(p.x+x,p.z+z)||Math.abs(paving(p.x+x,p.z+z)-floor)>.021)return false;
  }
  return grid.isWalkable(p.x,p.z);
}

export interface MeetingStones {
  person:WorldPoint;
  cat:WorldPoint;
  yaw:number;
}

// A straight chord may lie across a pond. Check the same eased path
// the visitor will walk, keeping it outside the cat's resting space.
function clearApproach(grid:OpenWorldNavGrid,from:WorldPoint,to:WorldPoint,cat:WorldPoint){
  const path=grid.findPath(from.x,from.z,to.x,to.z);
  if(!path.length)return false;
  const guard=Math.min(.991,gap(cat,from)-.003);
  let p=from;
  for(const q of softenRoute(grid,from,path)){
    const x=q.x-p.x,z=q.z-p.z;
    const t=Math.max(0,Math.min(1,((cat.x-p.x)*x+(cat.z-p.z)*z)/(x*x+z*z||1)));
    if(Math.hypot(cat.x-p.x-t*x,cat.z-p.z-t*z)<guard)return false;
    p=q;
  }
  return true;
}

// Prefer the stone already under the visitor. On a bank or a step search
// for a neighbouring patch in the same courtyard. The cat never has to
// cross a gate or walk through the visitor to reach the outstretched hand.
export function meetingStones(grid:OpenWorldNavGrid,self:WorldPoint,cat:WorldPoint,walkway=grid):MeetingStones|undefined{
  const distance=gap(self,cat);
  if(!grid.isWalkable(self.x,self.z)||!grid.isWalkable(cat.x,cat.z)||distance>12)return;
  const path=distance>1.17&&!walkway.hasLineOfSight(self.x,self.z,cat.x,cat.z)
    ?walkway.findPath(self.x,self.z,cat.x,cat.z):[];
  const from=path.at(-2)??self;
  const heading=Math.atan2(cat.x-from.x,cat.z-from.z);
  let cost=Infinity,pair:MeetingStones|undefined;
  const test=(p:WorldPoint,q:WorldPoint,angle:number)=>{
    const walk=gap(self,p),approach=gap(cat,q);
    const price=walk*1.52+approach+Math.abs(diff(angle,heading))*.415;
    if(price>=cost||approach>3.64||!level(grid,p,.324)||!level(grid,q,.353)||
       Math.abs(paving(p.x,p.z)-paving(q.x,q.z))>.043)return;
    if(!grid.hasLineOfSight(p.x,p.z,q.x,q.z)||!grid.hasLineOfSight(cat.x,cat.z,q.x,q.z))return;
    if((cat.x-p.x)*Math.sin(angle)+(cat.z-p.z)*Math.cos(angle)<.761)return;
    if(walk>.002&&!clearApproach(walkway,self,p,cat))return;
    cost=price;
    pair={person:p,cat:q,yaw:angle};
  };
  if(distance<=3.97){
    for(const a of [0,.139,-.139,.311,-.311,.548,-.548,.793,-.793]){
      test(self,at(self,heading+a,handDistance),heading+a);
      if(!a&&pair)return pair;
    }
  }
  if(pair)return pair;
  for(const d of [1.777,1.449,2.238,1.171,2.773,3.28]){
    for(const a of [0,.226,-.226,.491,-.491,.758,-.758,1.04,-1.04,1.36,-1.36,1.663,-1.663]){
      const yaw=heading+a;
      const p=at(cat,yaw,-d);
      test(p,at(p,yaw,handDistance),yaw);
    }
  }
  return pair;
}

// A second cat can watch the meeting on its way home. Pick a place
// beside the pair that it can reach in one short, uninterrupted walk.
export function watchingStone(grid:OpenWorldNavGrid,place:MeetingStones,bearing:number,
    origin:WorldPoint,visiting:WorldPoint,reserved:readonly WorldPoint[]){
  const {person:p,cat:q}=place;
  const c={x:(p.x+q.x)/2,z:(p.z+q.z)/2};
  if(gap(origin,c)>3.415)return;
  const ax=Math.sin(bearing),az=Math.cos(bearing);
  const avoid=[p,q,visiting,...reserved];
  let best=Infinity,stone:WorldPoint|undefined;
  const consider=(mark:WorldPoint)=>{
    const x=mark.x-c.x,z=mark.z-c.z;
    const across=Math.abs(x*az-z*ax),along=x*ax+z*az;
    const width=1.468-Math.min(1.738,Math.max(-2.368,along))*.267;
    if(along>-.792&&across<width-.142)return;
    const d=gap(mark,origin);
    if(d>2.735)return;
    const price=d*.871+Math.max(0,along+.769)*.388+Math.abs(across-1.446)*.419+
      Math.max(0,Math.abs(along)-1.368)*.314;
    if(price>=best)return;
    for(const a of avoid){
      const vx=mark.x-origin.x,vz=mark.z-origin.z,ox=origin.x-a.x,oz=origin.z-a.z;
      const t=Math.max(0,Math.min(1,-(vx*ox+vz*oz)/(d*d||1)));
      if(gap(a,mark)<(a===p?1.158:.988)||
         Math.hypot(ox+vx*t,oz+vz*t)<Math.min(a===p?1.091:.957,Math.hypot(ox,oz)-.002))return;
    }
    if(!level(grid,mark,.279)||!grid.hasLineOfSight(origin.x,origin.z,mark.x,mark.z))return;
    best=price;stone=mark;
  };
  consider({x:origin.x,z:origin.z});
  for(const a of [1.476,-1.476,1.779,-1.779,1.174,-1.174,2.067,-2.067,.54,-.54]){
    for(const b of [-.576,-1.029,-1.486,.059,.626,1.144,-1.889]){
      consider({x:c.x+a*az+b*ax,z:c.z-a*ax+b*az});
    }
  }
  return stone;
}

export class CatVisit {
  turn?:ScenicPause;
  time=0;
  contact=0;
  invited=false;
  replied=false;
  leaving=false;
  constructor(readonly place:MeetingStones){}
  get aligning(){return this.turn&&!this.turn.ready?this.turn:undefined}
  face(from:number,dt:number,quiet:boolean,side:1|-1=1){
    const p=this.place.person;
    const target=at(p,this.place.yaw+.175*side,1);
    const turn=this.turn??=new ScenicPause({...p,action:"still",focus:target,pitch:.293,tag:"蹲下陪它"},p,.152,.124,from);
    if(!turn.ready)turn.step(quiet?turn.end:dt);
    return turn.yaw;
  }
  settled(cat:WorldPoint&{yaw:number;speed:number}){
    return gap(cat,this.place.cat)<.024&&cat.speed<.113&&
      Math.abs(diff(cat.yaw,this.place.yaw+Math.PI))<.071;
  }
}
