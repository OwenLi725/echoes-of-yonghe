import * as T from "three";
import {describe,it,expect} from "vitest";
import {NORTH} from "../../src/world/northPlan";
import {WORLD_STATIONS} from "../../src/world/worldLayout";
import {OpenWorldNavGrid} from "../../src/world/navGrid";
import {sanitizeWorldState,unlockDiscovery} from "../../src/state/sanctuaryStore";
import {restoreDisplay,rotateDisplay,Reply,twigs,wares,songs,type NoteIndex,type Display} from "../../src/rituals/northernArts";
import {RitualView,frames} from "../../src/scene/ritualView";

describe("private flower offering",()=>{
  it("accepts only a finite rotation and a bounded list of known cuttings",()=>{
    const good:Display={ware:"celadon",turn:4,stems:["plum","magnolia","chrysanthemum","peony"]};
    expect(restoreDisplay(good)).toEqual(good);
    expect(restoreDisplay(good)!.stems).not.toBe(good.stems);
    expect(rotateDisplay(good,9).turn).toBe(1);
    expect(rotateDisplay(good,-5).turn).toBe(11);
    for(const ware of wares)for(const stem of twigs){
      const vase={ware,turn:11,stems:[stem]};
      const world=sanitizeWorldState({vase:{...vase,extra:"ignored"}});
      expect(world.vase).toEqual(vase);
      expect(sanitizeWorldState(world).vase).toEqual(vase);
    }
    for(const value of [undefined,null,"x",{},[],{...good,ware:5},{...good,ware:"plate"},
      ...[new Array(3),["rose"],twigs,[],"plum",2,null].map(stems=>({...good,stems})),
      ...[null,12,-1,3.1,Infinity,"4",NaN].map(turn=>({...good,turn}))]){
      expect(restoreDisplay(value)).toBeUndefined();
      expect(sanitizeWorldState({vase:value}).vase).toBeUndefined();
    }
  });
  it("preserves old discoveries and awards each new seal only once",()=>{
    const state=sanitizeWorldState({discoveries:{first_snow_crane:1726298801123}});
    const before=state.merit;
    for(const seal of ["vase_arranged","five_tones","sandalwood"] as const){
      expect(unlockDiscovery(state,seal).unlocked).toBe(true);
      expect(unlockDiscovery(state,seal).reward).toBe(0);
    }
    expect(state.discoveries.first_snow_crane).toBe(1726298801123);
    expect(state.merit-before).toBe(21);
  });
});

describe("five bell replies",()=>{
  it("supports practice, replay, and correcting a single mistaken note",()=>{
    for(const [i,melody] of songs.entries()){
      const r=new Reply(i%3,Math.floor(i/3));
      expect(r.melody).toBe(melody);
      expect(r.melody).toHaveLength(i%3+3);
      expect(r.play(0)).toBe("free");
      r.begin();expect(r.play(melody[0])).toBe("free");r.finish();
      expect(r.play(melody[0])).toBe("step");
      r.begin();expect(r.index).toBe(0);r.finish();
      for(const [j,n] of melody.entries()){
        expect(r.play(((n+3)%5) as NoteIndex)).toBe("miss");
        expect(r.index).toBe(j);
        expect(r.play(n)).toBe(j===melody.length-1?"complete":"step");
      }
      expect(r.play(3)).toBe("free");
    }
  });
});

describe("approach, frame and leave the northern rooms",()=>{
  it("puts each station on the walkable centre of a hall",()=>{
    const nav=new OpenWorldNavGrid();
    for(const h of NORTH){
      const station=WORLD_STATIONS.find(s=>s.zone===h.id)!;
      expect(nav.hasLineOfSight(0,h.forecourt,station.x,station.z)).toBe(true);
      expect(nav.isWalkable(station.x,station.z)).toBe(true);
    }
  });
  it.each([[1440,900,70,142],[844,390,56,93],[390,844,114,106],[320,580,115,120]])(
    "keeps the crown, toes and gesture controls distinct at %dx%d",(w,h,top,bottom)=>{
      const eye=new RitualView();
      const camera=new T.PerspectiveCamera(44,w/h,.25,260);
      const place=()=>{
        camera.position.set(0,3,NORTH[2].z+12);camera.lookAt(0,2.78,NORTH[2].z);
        camera.fov=44;camera.updateProjectionMatrix();
      };
      eye.frame(top,bottom,h);eye.open("standing");place();eye.apply(camera,.016,true);
      const py=(y:number,z:number)=>h*(.5-.5*new T.Vector3(0,y,NORTH[2].z+z).project(camera).y);
      expect(py(20.63,-2.69)).toBeGreaterThan(top);
      expect(py(2.63,-2.187)).toBeLessThan(h-bottom);
      expect(camera.position.z-NORTH[2].z).toBeLessThan(5.23);
      expect(camera.near).toBe(.25);
      for(const id of Object.keys(frames) as (keyof typeof frames)[]){
        eye.open(id);
        eye.adjust(-125,18,10);
        place();eye.apply(camera,1/60,true);
        expect(camera.projectionMatrix.elements.every(Number.isFinite)).toBe(true);
      }
      eye.open(null);place();eye.apply(camera,1/60,true);
      expect(camera.projectionMatrix.elements[9]).toBe(0);
      expect(eye.focus).toBeNull();
      expect(eye.masksActors).toBe(false);
      expect(camera.fov).toBe(44);
    }
  )
});
