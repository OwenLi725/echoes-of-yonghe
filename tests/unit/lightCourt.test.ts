import {describe,it,expect} from "vitest";
import {restingGaze} from "../../src/scene/EyeLevel";
import {LIGHT_HALL as room,lightCourt,lightFloor,lightPoint} from "../../src/world/lightHall";
import {enclosedAt,NORTH} from "../../src/world/northPlan";
import {OpenWorldNavGrid,sampleGroundElevation} from "../../src/world/navGrid";
import {resolveZoneAt} from "../../src/world/worldLayout";
const nav=new OpenWorldNavGrid();

describe("side court opposite the westering sun",()=>{
  const {x,z,half,depth,front,run,stand,floor}=room;
  it("carries the walker up a gradual four step rise with room on either side",()=>{
    const left=x-front-run;
    for(const gap of [-1,0,1]){
      expect(nav.hasLineOfSight(0,z+gap,room.altar-.962,z+gap)).toBe(true);
      let h=0;
      for(let j=0;j<=300;j++){
        const u=left-.476+j*.021;
        const v=sampleGroundElevation(u,z+gap);
        expect(v).toBeGreaterThanOrEqual(h);
        expect(v-h).toBeLessThan(.015);
        expect(nav.isWalkable(u,z+gap)).toBe(true);
        h=v;
      }
      expect(h).toBeCloseTo(floor);
    }
    expect(lightFloor(0,z)).toBe(0);
    expect(lightFloor(x+depth+.608,z)).toBe(0);
    expect(lightFloor(x-front-run/2,z-4)).toBe(0);
    expect(lightFloor(x,z+half+1)).toBe(0);
    expect(lightPoint(1,2,3)).toEqual([x-3,2,z+1]);
  });
  it("gives the building an actual door, two sides and a solid back",()=>{
    for(const d of [-1,1]){
      expect(nav.isWalkable(x,z+half*d)).toBe(false);
      expect(nav.isWalkable(x-depth,z+half*d*.68)).toBe(false);
      expect(nav.isWalkable(x-depth+1,z+2.551*d)).toBe(false);
      expect(nav.isWalkable(x-front-run/2,z+d*room.stair)).toBe(false);
    }
    expect(nav.isWalkable(x+depth,z)).toBe(false);
    expect(nav.isWalkable(room.altar,z)).toBe(false);
    expect(lightCourt(stand,z)).toBe(true);
    expect(enclosedAt(stand,z)?.floor).toBe(floor);
    expect(enclosedAt(x-front-run,z)).toBeUndefined();
    expect(resolveZoneAt(stand,z)).toBe("wanfu_pavilion");
    for(const h of NORTH)expect(nav.findPath(0,h.forecourt,stand,z).length).toBeGreaterThan(0);
  });
  it("raises the eye toward the standing figure without steering anyone walking back out",()=>{
    const y=room.floor+1.6;
    expect(restingGaze(stand,y,z,-Math.PI/2)).toBeGreaterThan(.24);
    for(const yaw of [0,Math.PI,.5*Math.PI])expect(restingGaze(stand,y,z,yaw)).toBe(.037);
    expect(restingGaze(stand,y,z+6,-.5*Math.PI)).toBe(.037);
    expect(restingGaze(stand-11,y,z,-.5*Math.PI)).toBe(.037);
  });
});
