import {it,expect} from "vitest";
import {OpenWorldNavGrid} from "../../src/world/navGrid";
import {ResidentWalk} from "../../src/world/procession";
import {canPass,FootTraffic} from "../../src/world/passing";
import {gatherings} from "../../src/world/companions";
import {shelters} from "../../src/world/eaves";
import {WORLD_NPCS,WHEEL_ROOF,WORLD_PRAYER_WHEELS} from "../../src/world/worldLayout";
import {offersPaper} from "../../src/scene/atelier/rainWalk";
import {LENS_BLOCKERS} from "../../src/world/cameraPaths";

const grid=new OpenWorldNavGrid();
const group=()=>WORLD_NPCS.map((n,i)=>new ResidentWalk(n,grid,i));
const actors=()=>group().filter(a=>shelters.has(a.def.id));

it("covers the full length of the wheel walk, including the outstretched hand",()=>{
  const {dx,dz,shift,x,z}=WHEEL_ROOF;
  const roof=LENS_BLOCKERS.find(p=>p[0]===x&&p[1]===z+shift);
  expect(roof![2]).toBeGreaterThan(dx);
  expect(roof![3]).toBeGreaterThan(dz);
  expect(roof![4]).toBeGreaterThan(2.24);
  for(const {x:u} of WORLD_PRAYER_WHEELS){
    for(let v=-19.87;v<=-19.28;v+=.07){
      expect(grid.isWalkable(u,v)).toBe(true);
      expect(Math.abs(u-x)+.61).toBeLessThan(dx);
      expect(Math.abs(v-z-shift)+.58).toBeLessThan(dz);
    }
  }
  expect(actors()).toHaveLength(7);
  for(const a of actors())expect(offersPaper(a.def.id)).toBe(false);
});

for(const rate of [15,30,60])it("walks to cover from any patrol stop and resumes after rain at "+rate+" Hz",()=>{
  const dt=1/rate;
  for(const a of actors()){
    const {id,patrol}=a.def;
    const place=shelters.get(id)!;
    expect(grid.isWalkable(place.x,place.z),id).toBe(true);
    const walk=(n:number,rain:boolean)=>{
      let reached=false;
      for(let j=0;j<n*rate;j++){
        const {x,z}=a;
        a.weather(rain,dt,false);
        a.step(dt,j*dt,39.72,44,false,false);
        // The way to the second wheel passes through the same sheltered
        // point. Confirm a complete stop on the actual patrol instead of
        // guessing the state from a single position after 17 seconds.
        if(!rain&&a.onMark&&a.speed<.04&&(patrol??[a.def]).some(q=>Math.hypot(a.x-q.x,a.z-q.z)<.04))reached=true;
        if(!canPass(grid,a.x,a.z,x,z,false)||a.speed>2.11)throw Error([id,x,z,a.x,a.z,a.speed].join(" "));
      }
      return reached;
    };
    for(const p of patrol??[a.def]){
      a.stand(p.x,p.z,0);
      walk(19,true);
      expect(a.visiting,id).toBe(false);
      expect(a.underEaves,id).toBe(true);
      expect(Math.hypot(a.x-place.x,a.z-place.z)).toBeLessThan(.04);
      expect(a.weatherLine()).toBe(place.lines[0]);
      expect(a.weatherLine()).toBe(place.lines[1]);
      expect(a.weatherLine()).toBeUndefined();
      expect(walk(17,false),id).toBe(true);
      expect(a.underEaves).toBe(false);
      expect(a.weatherLine()).toBeUndefined();
      if(!patrol)expect(Math.hypot(a.x-p.x,a.z-p.z)).toBeLessThan(.04);
    }
  }
});

it("does not start away from a visitor, a quiet page, or a raised flute",()=>{
  for(const a of actors()){
    const [x,z]=[a.x,a.z];
    for(let i=0;i<180;i++){
      a.weather(true,.05,true);
      a.step(.05,i*.05,x-1.3,z+1.4,i<90,i>=90);
    }
    expect([a.x,a.z]).toEqual([x,z]);
    expect(a.underEaves).toBe(false);
    for(let i=0;i<6;i++)a.weather(true,.02,false);
    a.weather(false,.02,false);
    expect(a.onMark).toBe(true);
  }
});

it("gives shared walks priority and returns to the dry side of each doorway",()=>{
  const people=group(),pairs=[...gatherings(people).values()];
  const traffic=new FootTraffic();
  const dt=1/24,px=36,pz=49;
  let left=0;
  const advance=(t:number)=>{
    for(const pair of pairs){
      pair.update(dt,px,pz,false,false,true);
      if(pair.complete&&pair.observer){pair.leave();left++}
    }
    traffic.begin(px,pz,dt);
    for(const a of people){
      const {x,z}=a;
      a.weather(t<23||t>29,dt,false);
      a.step(dt,t,px,pz,false,false,traffic);
      traffic.add(a.x,a.z,x,z,dt);
    }
  };
  for(let i=0;i<22*24;i++)advance(i*dt);
  const covered=()=>people.filter(a=>a.underEaves).length;
  expect(covered()).toBe(7);
  for(const pair of pairs)pair.start(true);
  for(let i=22*24;i<143*24;i++)advance(i*dt);
  expect(left).toBe(3);
  expect(pairs.every(p=>!p.active)).toBe(true);
  expect(covered()).toBe(7);
});
