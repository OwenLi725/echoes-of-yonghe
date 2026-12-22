import {describe,expect,it} from "vitest";
import {OpenWorldNavGrid,type WorldPoint} from "../../src/world/navGrid";
import {ResidentWalk} from "../../src/world/procession";
import {canPass,FootTraffic,PassingLane} from "../../src/world/passing";
import {WORLD_NPCS, WORLD_CATS} from "../../src/world/worldLayout";
import {createCoPresenceSim} from "../../src/state/coPresenceSim";
import {softenRoute,walkFrame} from "../../src/world/walk";
import {paving} from "../../src/world/footing";

const grid=new OpenWorldNavGrid();

describe("feet on paving",()=>{
  it("has no sudden drops across a shoe-length, including the sides of stairs",()=>{
    let max=0,count=0;
    for(let x=-43.647;x<43.52;x+=.125)for(let z=-172.525;z<55.1;z+=.125){
      if(!grid.isWalkable(x,z))continue;
      for(let i=0;i<2;i++){
        const u=i?.051:0,v=i?0:.051;
        if(!grid.isWalkable(x+u,z+v)||!grid.isWalkable(x-u,z-v))continue;
        const d=Math.abs(paving(x+u,z+v)-paving(x-u,z-v));
        if(d>.164)throw Error("unprotected plinth at "+[x,z,d]);
        max=Math.max(max,d);count++;
      }
    }
    expect(count).toBeGreaterThan(1_650_000);
    expect(max).toBeLessThan(.14);
  });

  it("lets the three cats yield to a walking or running visitor without leaving the path",()=>{
    let minimum=10;
    for(const hz of [15,24,30,60,120])for(const speed of [1.7,4.12,6.32]){
      for(const cat of WORLD_CATS)for(const direction of [-1,1]){
        const dt=1/hz,traffic=new FootTraffic(),lane=new PassingLane(grid,true);
        const horizontal=cat.id==="yinxing";
        const p={x:cat.x,z:cat.z},begin=horizontal?2.44:2.978;
        let prev=p;
        for(let j=0;j*dt<begin*2/speed+.553;j++){
          const t=direction*Math.min(begin,-begin+j*speed*dt);
          const px=p.x+(horizontal?t:0),pz=p.z+(horizontal?-.29:t);
          if(!grid.isWalkable(px,pz))throw Error("invalid approach "+[px,pz]);
          traffic.begin(px,pz,dt);
          const q=lane.step(p,traffic,dt);
          minimum=Math.min(minimum,Math.hypot(q.x-px,q.z-pz));
          if(!canPass(grid,q.x,q.z,prev.x,prev.z,true)||
             Math.hypot(q.x-prev.x,q.z-prev.z)>4.74*dt)throw Error("cat jumped at "+[q.x,q.z]);
          prev=q;
        }
        expect(Math.hypot(prev.x-p.x,prev.z-p.z)).toBeLessThan(.034);
      }
    }
    expect(minimum).toBeGreaterThan(.87);
  });
});

const stops=[[0,37],[0,12],[-10,10.51],[-20.5,9.4],[-36,-34],[-33,-50],[-17,-27.5],
  [0,-19],[7,-19],[16,-19],[17.76,-50],[1,-67],[0,-91],[0,-126],[.35,-140],
  [17,-68],[0,-36],[-4,-11],[0,0],[0,47.5]];

// Stress the available space with the entire local cast, including every
// festival visitor, even in courts the player is not looking at.
const routes=[[6.32,15,20261207],[4.12,30,20261207],[4.12,60,20261207],
  [6.32,15,322],[6.32,15,329],[4.12,60,323],
  [4.12,30,329],[4.12,60,329],[5.23,45,633],[6.32,60,696],
  // Back-to-back destinations, a turn by the wheels and a lane
  // beside the river where a late sidestep used to reach a wall.
  [6.32,60,667],[6.32,60,697],[6.32,60,707],[5.23,60,664],
  [6.32,30,724],[6.32,60,724],[5.23,45,769],[6.32,60,756],[6.32,60,875],
  [6.32,60,785],[5.23,45,785],[4.12,60,785],
  // Turning back through the narrow bay after a stop. A trailing
  // visitor in the second case also has a neighbour to their right.
  [5.23,60,693],[6.32,15,828],
  [6.32,60,704],[6.32,90,811],[6.32,60,872],[6.32,90,873],[6.32,45,880],
  // Returning from the wish pool, the inside shoulder meets the wall
  // just as the runner continues from the end of the previous leg.
  [6.32,60,692],[5.23,45,630],
  // Two walkers can be headed for the very same opening.
  [6.32,30,655],[5.23,24,880],
  // Walkers already escaping along the same narrow passage must be
  // free to keep going even as a column comes beside them.
  [5.23,60,653],[6.32,24,791],[6.32,30,791],[6.32,60,846],
  // Two walkers and a runner between walls, then a new destination
  // just as a guest reaches the inside edge of a sharp turn.
  [6.32,30,760],[6.32,15,811]];
// With YONGHE_CROWDS=full include unseen starting distributions, the long
// queue at the river and both approaches to the stele and cloud terrace.
if(process.env.YONGHE_CROWDS==="full"){
  const batch=(start:number,end:number,paces:number[][])=>{
    for(let id=start;id<=end;id++)for(const [v,hz] of paces){
      if(!routes.some(([speed,f,seed])=>id===seed&&f===hz&&v===speed))routes.push([v,hz,id]);
    }
  };
  batch(300,335,[[6.32,15],[4.12,30],[4.12,60]]);
  const turns=[[6.32,24],[6.32,60],[4.12,15],[4.12,24],[5.23,45]];
  batch(20261207,20261207,turns);
  batch(620,635,turns);
  // Fresh crowds around a runner's second approach to the prayer wheels.
  batch(640,711,[[6.32,30],[4.12,30],[4.12,45],[5.23,60],[6.32,60]]);
  if(process.env.YONGHE_STRESS==="extended"){
    batch(721,800,[[6.32,24],[6.32,30],[6.32,60],[5.23,45],[4.12,60]]);
    batch(801,883,[[6.32,60],[6.32,45],[6.32,90],[4.12,24],[6.32,15]]);
  }
}
// Looking across the lane smooths the actors toward the old heading.
// Check both the plain route and the moving camera used in free play.
const views=[[6.32,15,828,6],[6.32,15,828,3],[5.23,60,693,0],
  // The lens favours a wide arc as a runner turns around the edge of
  // a gallery. The visitor walking along that wall must allow the turn.
  [6.32,120,880,1],[6.32,45,880,2],[6.32,60,880,0],
  [6.32,45,655,1],[6.32,24,655,6],[6.32,144,655,5],
  // The runner returns at an intermediate pace, with the other
  // walker already stopped at the inner corner of the gallery.
  [5.23,24,880,1],[5.23,24,880,6],
  // Looking past the pool as a walker stops abruptly against its parapet.
  [6.32,30,791,6],[6.32,30,760,4],[6.32,15,811,0],
  // Hold a camera beside the rack as a second visitor clears the
  // inside pier. Include the return along the edge of the carp terrace.
  [6.32,12,972,3],[6.32,24,995,7],[6.32,60,1443,0],[6.32,30,1586,1],
  [6.32,50,1601,4],[6.32,60,1643,7],[6.32,15,1014,6],[6.32,12,1112,7],[4.12,15,1934,4]];
if(process.env.YONGHE_CROWDS==="full"){
  for(const [speed,hz,cast] of [[6.32,15,828],[5.23,60,693],[6.32,60,828],[4.12,60,693],
    [6.32,60,692],[6.32,45,880],[6.32,60,880],[6.32,120,880],
    [6.32,15,655],[6.32,24,655],[6.32,30,655],[6.32,45,655],
    [6.32,60,655],[6.32,90,655],[6.32,120,655],[6.32,144,655],[5.23,24,880],
    [5.23,60,653],[6.32,24,791],[6.32,60,846],[6.32,30,760],[6.32,15,811]]){
    for(let view=0;view<8;view++){
      if(!views.some(([v,h,s,a])=>v===speed&&h===hz&&s===cast&&a===view))views.push([speed,hz,cast,view]);
    }
  }
}
const walks=routes.map(row=>[...row,-1]).concat(views);
it.each(walks)("keeps traffic apart at %s units/s and %s Hz, cast %s, view %s",(speed,hz,seed,side)=>{
  const dt=1/hz,traffic=new FootTraffic();
  const sim=createCoPresenceSim(grid,"festive",seed);
  const guests=sim.getTravelers().map(()=>new PassingLane(grid));
  const residents=WORLD_NPCS.map((v,i)=>new ResidentWalk(v,grid,i));
  let player={x:0,z:47.5};
  let path:WorldPoint[]=[],index=-1,previous:WorldPoint[]=[];
  let passed=0,minimum=10,peak=0;
  // Follow the same circuit through the return visit. The visitors
  // sometimes pause at separate shrines for long stretches. Keep the
  // full exposure target and check clearance on every extra step.
  for(let j=0;j<hz*210;j++){
    if(!path.length){
      const [x,z]=stops[++index%stops.length];
      path=softenRoute(grid,player,grid.findPath(player.x,player.z,x,z));
    }
    player=walkFrame(player.x,player.z,path,speed*dt);
    sim.step(dt,j*1000*dt,player.x,player.z);
    traffic.begin(player.x,player.z,dt,path);
    const visible:WorldPoint[]=[player];
    for(const a of residents){
      const x=a.x,z=a.z;
      a.step(dt,j*dt,player.x,player.z,false,false,traffic);
      traffic.add(a.x,a.z,x,z,dt);
      visible.push({x:a.x,z:a.z});
    }
    const lens=side<0?undefined:{x:player.x+6.85*Math.sin(side*Math.PI/4),z:player.z+6.85*Math.cos(side*Math.PI/4)};
    for(const [i,peer] of sim.getTravelers().entries()){
      const q=guests[i].step(peer,traffic,dt,false,false,undefined,lens);
      traffic.add(q.x,q.z,q.x-guests[i].dx,q.z-guests[i].dz,dt);
      visible.push(q);
    }
    for(let i=1;i<visible.length;i++){
      const p=visible[i],prev=previous[i];
      if(prev&&residents[i-1]?.def.id!=="keeper_shen"){
        if(!grid.hasLineOfSight(prev.x,prev.z,p.x,p.z))throw Error("off route "+[i,p.x,p.z]);
        if(Math.abs(paving(prev.x,prev.z)-paving(p.x,p.z))>.229)throw Error("step "+[i,p.x,p.z]);
        peak=Math.max(peak,Math.hypot(prev.x-p.x,prev.z-p.z)/dt);
      }
      for(let k=0;k<i&&j>hz*.431;k++){
        const a=visible[k],d2=(p.x-a.x)**2+(p.z-a.z)**2;
        if(d2<2.8*2.8)passed++;
        if(d2<minimum)minimum=d2;
      }
    }
    previous=visible;
    if(j+1===180*hz)expect(index).toBeGreaterThan(18);
  }
  expect(index).toBeGreaterThan(18);
  expect(passed).toBeGreaterThan(600*hz);
  expect(peak).toBeLessThan(4.61);
  expect(Math.sqrt(minimum)).toBeGreaterThan(.799);
},15000);

it("keeps a shoulder clear for the stride after two visitors pass on the bridge",()=>{
  for(const hz of [15,30,60,120])for(const sign of [-1,1]){
    const traffic=new FootTraffic(),lane=new PassingLane(grid);
    let direction=0,count=0;
    for(let i=0;i<hz*3.2;i++){
      const t=i/hz-1,dt=1/hz;
      const target={x:sign*.173,z:16.1+1.05*t};
      traffic.begin(0,16.1-4.12*t,dt);
      const at=lane.step(target,traffic,dt);
      if(t>=0&&t<.694){
        direction ||=Math.sign(at.x);
        if(at.x*direction<.69)throw Error("turned back across the lens at "+[hz,t,at.x]);
        count++;
      }
      if(t>2.039)expect(Math.abs(at.x-target.x)).toBeLessThan(.093);
    }
    expect(count).toBeGreaterThan(8);
  }
});
