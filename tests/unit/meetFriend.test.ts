import {it,expect} from "vitest";
import {FootTraffic,PassingLane} from "../../src/world/passing";
import {SanctuaryStage} from "../../src/scene/SanctuaryStage";
import {ArrivalPositions} from "../../src/world/arrivalPositions";
import {OpenWorldNavGrid,GroveLine,type WorldPoint} from "../../src/world/navGrid";
import {VISITOR_ARRIVALS} from "../../src/world/worldLayout";

const grid=new OpenWorldNavGrid();
const gap=(p:WorldPoint,q:WorldPoint)=>Math.hypot(p.x-q.x,p.z-q.z);

function rig(x:number,z:number){
  const displayed={x:0,z:47.5};
  const slot={inUse:true,peerId:"guest",rig:{group:{position:displayed}},activeAt:-1};
  const arrivals=new ArrivalPositions();
  const rings:WorldPoint[]=[];
  const peer={source:"broadcast",id:slot.peerId,x:5.6,z:47.5,action:"still"} as const;
  const scene=Object.assign(Object.create(SanctuaryStage.prototype),{
    navGrid:grid,groveLine:new GroveLine(),playerX:x,playerZ:z,playerSpeed:0,turn:{clear(){}},stride:{clear(){}},
    arrivals,peerSlots:[slot],elapsed:4.7,foliage:{spawnGroundRipple(x:number,_y:number,z:number){rings.push({x,z})}}
  });
  return {scene,slot,arrivals,rings,displayed,peer};
}
it("takes the one-time map destination from the received position while the body walks around a queue",()=>{
  for(const sign of [1,-1]){
    const {scene,peer,slot,displayed}=rig(-sign*4.1,47.5);
    const target={...peer,x:sign*5.6};
    for(const lag of [0,.31,.5,1.35,2.1,4.2,5.52,8.4]){
      displayed.x=target.x-sign*lag;
      displayed.z=47.5-.3*lag;
      scene.groveLine.side=sign;scene.groveLine.yaw=.382;
      expect(scene.meetVisitor(target)).toBe("walking");
      expect(scene.groveLine.side).toBe(0);
      expect(scene.groveLine.yaw).toBe(0);
      expect(slot.activeAt).toBe(scene.elapsed);
      const end=scene.pathQueue.at(-1);
      expect(gap(end,target)).toBeCloseTo(1.85,4);
      const still={...end};
      displayed.x=target.x+.7;target.z+=.02;
      expect(scene.pathQueue.at(-1)).toEqual(still);
      target.z-=.02;
    }
  }
});
it("recognises an arrival beside you even if their last stride is still playing",()=>{
  const {scene,peer,displayed,rings}=rig(3.83,47.5);
  displayed.x=-2;
  expect(scene.meetVisitor(peer)).toBe("near");
  expect(scene.pathQueue).toHaveLength(0);
  expect(gap(peer,rings[0])).toBeLessThan(.001);
});
it("uses the reserved stone when several companions share the same coordinates",()=>{
  const {scene,peer,arrivals,displayed}=rig(-5.4,47.5);
  const target={...peer,x:0};
  const party=Array.from({length:7},(_,i)=>({peer:{...target,id:i?"other"+i:target.id}}));
  arrivals.update(party,scene.playerX,scene.playerZ);
  const place=arrivals.target(target);
  expect(gap(place,target)).toBeGreaterThan(1.1);
  expect(VISITOR_ARRIVALS.some(a=>a.spots.some(([x,z])=>place.x===a.x+x&&place.z===a.z+z))).toBe(true);
  displayed.x=-4.71;
  expect(scene.meetVisitor(target)).toBe("walking");
  expect(gap(scene.pathQueue.at(-1),place)).toBeCloseTo(1.85,4);
});
it("can walk to a friend outside the set of locally drawn silhouettes",()=>{
  const {scene,slot,peer}=rig(-5.1,47.5);
  slot.inUse=false;
  expect(scene.meetVisitor(peer)).toBe("walking");
  expect(gap(scene.pathQueue.at(-1),peer)).toBeCloseTo(1.85,4);
  expect(slot.activeAt).toBe(-1);
});

it("follows a slow foreground frame on foot and resets on a move to a new courtyard",()=>{
  const lane=new PassingLane(grid),traffic=new FootTraffic();
  const origin={x:0,z:47.5},dt=.236;
  traffic.begin(4,39,dt);
  expect(lane.follow(origin,traffic,dt,true)).toEqual(origin);
  let p=origin;
  for(let i=1;i<=5;i++){
    const target={x:i*.914,z:origin.z};
    const next=lane.follow(target,traffic,dt,false);
    expect(lane.arrived).toBe(false);
    expect(lane.dx).toBeCloseTo(next.x-p.x,5);
    expect(lane.dz).toBeCloseTo(next.z-p.z,5);
    expect(gap(next,target)).toBeLessThan(.18);
    expect(gap(next,p)).toBeLessThan(1.43);
    p=next;
  }
  const bridge={x:0,z:17};
  expect(lane.follow(bridge,traffic,dt,false)).toEqual(bridge);
  expect(lane.arrived).toBe(true);
  expect([lane.dx,lane.dz]).toEqual([0,0]);
});
