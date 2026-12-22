import {test,expect} from "vitest";
import {Vector3,PerspectiveCamera} from "three";
import {RitualView} from "../../src/scene/ritualView";
import {pavilionCenser,COURT_DING} from "../../src/scene/atelier/imperialCenser";
import {Model} from "../../src/scene/atelier/studio";
import {attendCeremony} from "../../src/scene/atelier/incenseAltar";
import {HumanAvatarRig} from "../../src/scene/atelier/walker";
import {createDefaultPublicLook} from "../../src/state/avatarStudio";
import {Offering,incensePose,stickLength,lamp,burnerZ} from "../../src/rituals/offering";
import {WORLD_PROPS,OFFERING_TABLE,WORLD_STATIONS} from "../../src/world/worldLayout";
import {OpenWorldNavGrid} from "../../src/world/navGrid";

test("keeps the walker clear of the entire offering stand and close enough to light incense",()=>{
  const grid=new OpenWorldNavGrid(),{x,z,hw,hd}=OFFERING_TABLE;
  let through=0;
  for(let i=-49;i<=49;i++)for(let j=-31;j<=31;j++){
    if(grid.isWalkable(x+i*(hw+.238)/49,z+j*(hd+.238)/31))through++;
  }
  expect(through).toBe(0);
  const mark=WORLD_STATIONS.find(p=>p.kind==="incense")!;
  expect(grid.isWalkable(mark.x,mark.z)).toBe(true);
  expect(mark.z-z-hd).toBeGreaterThan(.38);
  expect(mark.z-z-hd).toBeLessThan(1.09);
  expect(grid.findPath(0,3.416,mark.x,mark.z).length).toBeGreaterThan(0);
});

test("both sides of the distance switch have the same silhouette and finite metalwork",()=>{
  const stone=WORLD_PROPS.find(p=>p.id==="courtyard_censer")!;
  const counts=[];
  for(const quality of [false,true]){
    const g=new Model();
    pavilionCenser(g,quality);
    const b=g.geometry();
    b.computeBoundingBox();
    const {min,max}=b.boundingBox!;
    expect(Math.abs(min.y)).toBeLessThan(.01);
    expect(Math.abs(max.y-stone.height)).toBeLessThan(.01);
    expect(Math.abs(max.y-COURT_DING.top)).toBeLessThan(.01);
    expect(max.x).toBeLessThan(stone.blockRadius!);
    expect(min.z).toBeGreaterThan(-stone.blockRadius!);
    expect(b.attributes.normal.array.every(Number.isFinite)).toBe(true);
    counts.push(g.index.length);
    b.dispose();
  }
  expect(counts[0]*1.8).toBeLessThan(counts[1]);
});

test("each offering follows exactly three bows, one placement and one completion",()=>{
  for(const fps of [18,24,60,95,120,0]){
    const action=new Offering();
    let completed=0;
    for(const to of [1,2,3,4,5,8]){
      expect(action.start()).toBe(true);
      expect(action.start()).toBe(false);
      const start=action.tick;
      action.paused=true;action.update(36);expect(action.tick).toBe(start);
      action.paused=false;
      for(let frames=0;action.moving&&frames<600;frames++){
        completed+=Number(action.update(fps?1/fps:0,!fps));
      }
      expect(action.tick).toBe(to);
      expect(action.ritual.bowCount).toBe(Math.max(0,Math.min(3,to-3)));
      expect(completed).toBe(Number(to===8));
    }
    expect(action.start()).toBe(false);
    expect(action.update(1)).toBe(false);
    expect(action.step).toBe("complete");
    action.clear();expect(action.tick).toBe(0);
    action.start();action.update(.4);action.clear();
    expect(action.ritual.completedCount).toBe(0);
    expect(action.step).toBe("take");
  }
});

test("every visitor reaches the wick and the ash and leaves space in front of the face",()=>{
  const v=new Vector3(),hand=new Vector3(),axis=new Vector3();
  for(const body of ["petite","balanced","slim","tall"] as const){
    const rig=new HumanAvatarRig({...createDefaultPublicLook(),body});
    const pose=incensePose(2,rig.robeHeight);
    expect(new Vector3(...pose.end).distanceTo(new Vector3(...lamp))).toBeLessThan(.00001);
    expect(pose.warmth).toBe(1);expect(pose.flame).toBe(1);
    expect(incensePose(3).flame).toBe(0);
    expect(incensePose(3).smoke).toBe(1);
    const rest=incensePose(8,rig.robeHeight);
    expect(rest.hand[2]).toBe(burnerZ);
    expect(rest.axis).toEqual([0,1,0]);
    const skin=rig.body.geometry.getAttribute("skinIndex");
    let reach=0,gap=2;
    for(let i=0;i<=200;i++){
      const t=i/25;
      const {p,discrepancy}=attendCeremony(rig,t,t+.34,false,.04);
      if(p.arms>.88)reach=Math.max(reach,discrepancy);
      hand.set(-p.hand[0],p.hand[1],p.z-p.hand[2]);
      axis.set(-p.axis[0],p.axis[1],-p.axis[2]);
      rig.group.updateMatrixWorld(true);
      for(let j=0;j<skin.count;j+=9){
        if(skin.getX(j)!==3)continue;
        // World coordinates of the deformed head vs. finite centreline
        // of the actual bundle, leaving room for both outer embers.
        rig.body.getVertexPosition(j,v);
        v.applyMatrix4(rig.body.matrixWorld);
        v.set(-v.x,v.y,p.z-v.z).sub(hand);
        const along=Math.max(-.129,Math.min(stickLength,v.dot(axis)));
        gap=Math.min(gap,v.addScaledVector(axis,-along).length());
      }
    }
    expect(reach,body+" arm stretch").toBeLessThan(.016);
    expect(gap,body+" stick clearance").toBeGreaterThan(.054);
    rig.dispose();
  }
});

test("changing from the far side of the roof to the feet never cuts through the casting",()=>{
  const camera=new PerspectiveCamera(50,1.63,.25,150);
  const lens=new RitualView();
  lens.open("turret");lens.adjust(.82,.32,1.535);
  lens.apply(camera,.03,true);
  lens.open("lions");
  let min=10;
  for(let i=0;i<66;i++){
    camera.position.set(0,2.1,-9.88);lens.apply(camera,1/60,false);
    min=Math.min(min,Math.hypot(camera.position.x,camera.position.z-COURT_DING.z));
  }
  expect(min).toBeGreaterThan(1.764);
});
