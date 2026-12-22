import {it,expect} from "vitest";
import {createCoPresenceSim} from "../../src/state/coPresenceSim";
import {OpenWorldNavGrid} from "../../src/world/navGrid";
import {frameAvenue} from "../../src/world/gatePlan";
import {residents} from "../../src/world/residents";

it("gives the sweeping attendant a clear sightline through the first stroke",()=>{
  const host=residents.find(s=>s.id==="monk_mingchen")!;
  const grid=new OpenWorldNavGrid();
  const guests=createCoPresenceSim(grid,"festive");
  expect(grid.isWalkable(host.x,host.z)).toBe(true);
  for(let i=0;i<24;i++){
    guests.step(.125,i*125,0,47.5);
    for(const p of guests.getTravelers()){
      if(p.z<37.1)continue;
      expect(grid.isWalkable(p.x,p.z)).toBe(true);
      expect(Math.hypot(p.x-host.x,p.z-host.z)).toBeGreaterThan(1.46);
      // Project the silhouettes onto the plane of the first sweep.
      for(const eye of [54.1,56.9,58.1]){
        const relative=(eye-host.z)/(eye-p.z);
        expect(Math.abs(relative*p.x-host.x)).toBeGreaterThan(.58*(1+relative));
      }
    }
  }
});

it("protects both edges at arrival without fighting a manual tour",()=>{
  for(const aspect of [.33,.38,.39,.421,.453,.465]){
    const extra=frameAvenue(0,47.5,0,.155,10.51,aspect,54);
    const halfSpan=aspect*Math.tan((54+extra)*Math.PI/360);
    expect(halfSpan).toBeCloseTo(.239,3);
    expect(frameAvenue(0,47.5,Math.PI,.155,10.51,aspect,54)).toBe(0);
    expect(frameAvenue(0,47.5,0,.155,4.8,aspect,54)).toBe(0);
    expect(frameAvenue(0,28,0,.155,10.5,aspect,54)).toBe(0);
    expect(frameAvenue(-7,47.5,0,.155,10.5,aspect,54)).toBe(0);
    let previous=extra;
    for(let z=47.5;z>30;z-=.08){
      const now=frameAvenue(.03,z,0,.155,10.51,aspect,54);
      expect(now).toBeLessThanOrEqual(previous);
      expect(previous-now).toBeLessThan(.2);
      previous=now;
    }
  }
  expect(frameAvenue(0,47.5,0,.155,9.32,1.57,44)).toBe(0);
});
