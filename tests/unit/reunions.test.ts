import {describe,it,expect} from "vitest";
import {encounters,findGuest,gestures,guests,known,seasonNames} from "../../src/data/reunions";
import {WORLD_CATS,WORLD_NPCS} from "../../src/world/worldLayout";
import {createDefaultWorldState,sanitizeWorldState} from "../../src/state/sanctuaryStore";
import {catStool,seatHeight} from "../../src/scene/atelier/catStool";
import {TempleCatRig} from "../../src/scene/atelier/cat";
import {createSharedAtmosphereUniforms} from "../../src/scene/celShaders";
import {Vector3} from "three";

describe("the reunion album",()=>{
  it("includes every companion once, each with a separate couplet inside the print margins",()=>{
    expect(seasonNames).toHaveLength(4);
    expect(gestures).toHaveLength(4);
    expect(encounters.every(c=>c.visits.length===3||c.visits.length===4)).toBe(true);
    expect(guests.map(v=>v.subject.id).sort()).toEqual([...WORLD_NPCS,...WORLD_CATS].map(a=>a.id).sort());
    expect(new Set(guests.map(v=>v.words.join(" "))).size).toBe(23);
    for(const visit of guests){
      expect(seasonNames[visit.season]).toBeTruthy();
      expect(visit.place.length).toBeLessThanOrEqual(6);
      expect(visit.subject.name.length).toBeLessThanOrEqual(4);
      for(const line of visit.words)expect(line.length).toBeLessThanOrEqual(10);
    }
  });
  it("reads prior conversations and petting without changing merit, marks or wishes",()=>{
    const now=Date.now();
    const world=createDefaultWorldState("2026-12-15",now);
    for(const [index,{subject}] of guests.entries()){
      expect(known(world,subject)).toBe(false);
      expect(findGuest(world)).toBe(index);
      if("coatKind" in subject)world.pettedCats.push(subject.id);
      else world.talkedNpcs.push(subject.id);
      const saved=sanitizeWorldState(world,now);
      expect(known(saved,subject)).toBe(true);
      expect(findGuest(saved,subject.id)).toBe(index);
      expect(saved.merit).toBe(world.merit);
      expect(saved.discoveries).toEqual(world.discoveries);
    }
    expect(findGuest(world,"absent")).toBe(0);
  });
  it("places all four paws on the cushion through the turns of three cats",()=>{
    const stool=catStool();
    stool.geometry.computeBoundingBox();
    expect(stool.geometry.boundingBox!.max.y).toBeCloseTo(seatHeight,4);
    const atmosphere=createSharedAtmosphereUniforms();
    const p=new Vector3();
    for(const who of WORLD_CATS){
      const rig=new TempleCatRig(who.id,who.coatKind,atmosphere);
      rig.portrait=true;
      rig.group.scale.setScalar(1.228);rig.group.position.y=seatHeight;
      const body=rig.body;
      const joints=body.geometry.getAttribute("skinIndex");
      for(let frame=0;frame<127;frame++){
        rig.group.rotation.y=.994+.71*Math.sin(frame*.29);
        rig.animate(frame/20,frame<30?1:0,false,1/20,false,.31,.72);
        rig.group.updateMatrixWorld(true);
        const low=[1,1,1,1];
        for(let i=0;i<joints.count;i++){
          const j=joints.getX(i);
          if(j<6||j>12||j%2)continue;
          const k=j/2-3;
          body.getVertexPosition(i,p).applyMatrix4(body.matrixWorld);
          if(p.y<low[k])low[k]=p.y;
          // Allow any rotation around the origin. The stool centre is
          // offset along the world axis, independent of the cat's yaw.
          if(p.y<seatHeight+.027&&Math.hypot(p.x,p.z)+.018>.356)throw Error(who.id+" missed the cushion");
        }
        expect(Math.min(...low)).toBeGreaterThan(seatHeight-.0002);
        expect(Math.max(...low)).toBeLessThan(seatHeight+.0002);
      }
      rig.dispose();
    }
    stool.geometry.dispose();stool.material.dispose();
  });
});
