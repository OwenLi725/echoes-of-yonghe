import {expect,test} from "vitest";
import {residents} from "../../src/world/residents";
import {OpenWorldNavGrid} from "../../src/world/navGrid";
import {VISITOR_ARRIVALS,WORLD_SEATED_MONKS,WORLD_STATIONS} from "../../src/world/worldLayout";

const grid=new OpenWorldNavGrid();

test("the altar, screens and the six chanting cushions have solid footprints",()=>{
  for(const point of WORLD_SEATED_MONKS)expect(grid.isWalkable(point.x,point.z)).toBe(false);
  for(const s of [-1,1]){
    expect(grid.isWalkable(s*11.7,-41)).toBe(false);
    expect(grid.isWalkable(s*4.8,-30.5)).toBe(false);
    expect(grid.isWalkable(s*9.8,-38.2)).toBe(false);
    expect(grid.isWalkable(s*6.27,-43.7)).toBe(false);
  }
  expect(grid.isWalkable(8,-46.55)).toBe(false);
});

test("the west fortune table, seven lamps and two side aisles remain reachable",()=>{
  const goals=[
    ...WORLD_STATIONS.filter(s=>s.zone==="main_hall_sutra"),
    {x:8,z:-41.5},{x:-8,z:-41.5},{x:0,z:-36}
  ];
  for(const {x,z} of goals) {
    const path=grid.findPath(0,-25.1,x,z);
    expect(path.at(-1)).toMatchObject({x,z});
    let from={x:0,z:-25.1};
    for(const point of path) {
      expect(grid.hasLineOfSight(from.x,from.z,point.x,point.z)).toBe(true);
      from=point;
    }
  }
});

test("all seven companions can stand apart at the gate and two main hall entrances",()=>{
  for(const {x,z,spots} of VISITOR_ARRIVALS) {
    const placed=[[0,0]];
    expect(spots).toHaveLength(7);
    for(const [dx,dz] of spots){
      expect(grid.isWalkable(x+dx,z+dz),JSON.stringify({x,z,dx,dz})).toBe(true);
      for(const [i,j] of placed)expect(Math.hypot(dx-i,dz-j)).toBeGreaterThan(1.1);
      placed.push([dx,dz]);
    }
  }
});

test("the lecterns clear the aisle, and the nave does not obstruct any arrival",()=>{
  for(const {x,z} of WORLD_SEATED_MONKS){
    expect(grid.isWalkable(x-Math.sign(x)*.78,z-.12)).toBe(false);
    for(const at of VISITOR_ARRIVALS)for(const [dx,dz] of at.spots){
      expect(Math.hypot(x-dx-at.x,z-dz-at.z)).toBeGreaterThan(1.23);
    }
  }
  expect(grid.isWalkable(-2.699,-37.433)).toBe(true);
  const host=residents.find(n=>n.id==="abbot_huiming")!;
  expect(grid.isWalkable(host.x,host.z)).toBe(true);
  expect(host.z).toBeGreaterThan(-39.2+.411);
  // From the two side approaches the standing head should sit in a
  // separate gap beside the readers, rather than over another crown.
  for(const [x,z]of [[3.118,-34.92],[2.841,-36.216]]){
    const length=Math.hypot(host.x-x,host.z-z);
    for(const seat of WORLD_SEATED_MONKS.filter(s=>s.x<0)){
      const gap=Math.abs((seat.x-x)*(host.z-z)-(seat.z-z)*(host.x-x))/length;
      expect(gap).toBeGreaterThan(1.13);
    }
  }
});

test("six reciters follow the pulse then fall quiet together",async()=>{
  const {reciting}=await import("../../src/scene/atelier/choir");
  const times=WORLD_SEATED_MONKS.map(({phase})=>{
    const delay=phase*.037;
    expect(reciting(delay-.001,delay)).toEqual(0);
    expect(reciting(1.4,delay)).toEqual(0);
    const sample=Array.from({length:121},(_,i)=>reciting(i/120,delay));
    const peak=Math.max(...sample);
    expect(peak).toBeGreaterThan(.78);
    expect(peak).toBeLessThan(1);
    return sample.indexOf(peak);
  });
  expect(new Set(times).size).toEqual(6);
  expect(Math.max(...times)-Math.min(...times)).toBeLessThanOrEqual(13);
});
