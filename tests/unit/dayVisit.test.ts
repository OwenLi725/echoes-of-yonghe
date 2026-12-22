import {describe,expect,test} from "vitest";
import {PerspectiveCamera,Vector3} from "three";
import {journey,cuts,starts,daySeconds} from "../../src/data/oneDay";
import {DayVisit} from "../../src/scene/DayVisit";
import {OpenWorldNavGrid} from "../../src/world/navGrid";
import {WORLD_NPCS,resolveZoneAt} from "../../src/world/worldLayout";
import {HumanAvatarRig,outfitOf} from "../../src/scene/avatarRig";
import {offersPaper} from "../../src/scene/atelier/rainWalk";

const floor=new OpenWorldNavGrid();
function actors(){
  return WORLD_NPCS.map(def=>{
    const {look,role}=outfitOf(def);
    return {def,rig:new HumanAvatarRig(look,undefined,false,role,offersPaper(def.id))};
  });
}
const viewports=[[1440,900],[1024,768],[844,390],[568,320],[391,844],[320,568]] as const;

describe("A day at Yonghe",()=>{
  test("all ten stops enter a walkable part of their own courtyard",()=>{
    expect(journey).toHaveLength(10);
    for(const chapter of journey){
      const [x,z]=chapter.landing;
      expect(resolveZoneAt(x,z),chapter.name).toBe(chapter.zone);
      expect(floor.isWalkable(x,z),chapter.name).toBe(true);
    }
  });
  test("all cuts can be selected on the 100 millisecond dial",()=>{
    const day=new DayVisit(false);
    expect(new Set(cuts.map(c=>c.take.id)).size).toBe(18);
    for(const [index,at] of starts.entries()){
      day.seek(Number(at.toFixed(1)));
      expect(day.cut).toBe(index);
      expect(day.local).toBe(0);
      expect(day.id).toBe(cuts[index].take.id);
    }
    day.goto(-2);day.seek(NaN);day.advance(-1);day.advance(Infinity);
    expect(day.elapsed).toBe(0);
    day.seek(daySeconds+.8);
    expect(day.done).toBe(true);
    day.play();
    expect([day.cut,day.done,day.quiet,day.elapsed]).toEqual([0,false,false,0]);
  });
  for(const rate of [15,30,60])test("plays to the final exposure at "+rate+" Hz with pauses",()=>{
    const day=new DayVisit(false),seen=new Set<string>();
    for(let i=0;i<rate*daySeconds+2;i++){
      const place=day.elapsed;
      if(i%rate===0){
        day.pause(true);day.advance(.105);day.pause(false);
        expect(day.elapsed).toBe(place);
      }
      day.advance(1/rate);seen.add(day.id);
    }
    expect(day.elapsed).toBe(daySeconds);
    expect(day.fraction).toBeCloseTo(1,6);
    expect(day.quiet).toBe(true);
    expect(day.revision).toBe(cuts.length);
    expect([...seen]).toEqual(cuts.map(c=>c.take.id));
  });
  test("a still visit only turns a page on request",()=>{
    const day=new DayVisit(true);
    for(const {take} of cuts){
      day.advance(8);
      expect(day.id).toBe(take.id);
      expect(day.time).toBe(day.poseTime);
      expect(day.quiet).toBe(true);
      day.play();
    }
    expect(day.done).toBe(true);
    day.play();
    expect(day.id).toBe("gate");
    expect(day.quiet).toBe(true);
  });
  test("each path stays on stone and each portrait clears the controls throughout the cut",()=>{
    const day=new DayVisit(false),people=actors();
    const camera=new PerspectiveCamera(53,1,.1,250);
    const face=new Vector3(),jaw=new Vector3(),cap=new Vector3();
    const failures=new Set<string>();
    let frames=0;
    for(const [i,{take}] of cuts.entries()){
      const count=Math.ceil(12*take.seconds);
      for(let k=0;k<=count;k++){
        day.seek(starts[i]+(take.seconds-.0001)*k/count);
        if(!k)for(let j=0;j<14;j++)day.pose(people,1/24);
        day.pose(people,1/12);
        const cast=people.filter(a=>a.rig.group.visible);
        for(const {def,rig} of cast){
          const {x,z}=rig.group.position;
          if(!floor.isWalkable(x,z))failures.add(take.id+" off path "+def.id);
          if(cast.some(other=>rig!==other.rig&&rig.group.position.distanceTo(other.rig.group.position)<.94))
            failures.add(take.id+" contact "+def.id);
          rig.group.updateMatrixWorld(true);
        }
        for(const [width,height] of viewports){
          camera.aspect=width/height;day.apply(camera);
          frames++;
          if(day.aim.clone().project(camera).lengthSq()>1.001||!Number.isFinite(camera.fov))
            failures.add(take.id+" out of view");
          for(const {def,rig} of cast){
            // The two people crossing the gate leave the sweep close-up
            // behind the monk. Only his face is held through that cut.
            if(day.id==="sweep"&&def.id!=="monk_mingchen")continue;
            const head=rig.body.skeleton.bones[3].matrixWorld;
            face.set(0,.331,.315).applyMatrix4(head).project(camera);
            jaw.set(0,.085,.315).applyMatrix4(head).project(camera);
            cap.set(0,.82,0).applyMatrix4(head).project(camera);
            if(!(Math.abs(face.x)<.72&&face.y>-.47&&face.y<.7&&cap.y<.966&&
                 Math.abs(face.z)<1&&(jaw.y+1)*height/2>(height<=430?82:132)))
              failures.add([take.id,width,def.id,"face"].join(" "));
          }
        }
      }
    }
    expect(frames).toBeGreaterThan(7100);
    expect([...failures]).toEqual([]);
  },30000);
});
