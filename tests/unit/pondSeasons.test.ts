import {describe,it,expect} from "vitest";
import * as T from "three";
import {Studio,Model} from "../../src/scene/atelier/studio";
import {finish as F,type PalaceWorkshop} from "../../src/scene/atelier/patina";
import {winterCup} from "../../src/scene/atelier/lotusLamps";
import {spentLotus} from "../../src/scene/atelier/lotusPods";
import {waterGarden} from "../../src/scene/atelier/nelumbo";
import {Flutter,fly} from "../../src/scene/atelier/darters";
import {eddies} from "../../src/scene/atelier/flotsam";
import {WISHPOND_COVE as basin,RIVER_MIN_Z,RIVER_MAX_Z} from "../../src/world/worldLayout";
import {rainPin} from "../../src/rituals/fourSounds";
import {seasonStop} from "../../src/ui/echoJourney";
import {DayVisit} from "../../src/scene/DayVisit";
import {cuts} from "../../src/data/oneDay";

describe("The pond across the seasons",()=>{
  it("uses the same brass outlines on near and distant cups and finite sites on the dried heads",()=>{
    for(const simple of [false,true]){
      const cup=new Model(false,simple);
      winterCup(cup);
      const n=cup.geometry(true);
      n.computeBoundingBox();
      expect(n.boundingBox!.min.y).toBeLessThan(-.051);
      expect(n.boundingBox!.max.y).toBeGreaterThan(.229);
      const surface=n.attributes.surface;
      const kinds=new Map<number,number>();
      for(let j=0;j<surface.count;j++){
        const key=surface.getZ(j);
        kinds.set(key,(kinds.get(key)??0)+1);
      }
      expect(kinds.get(F.gilded)).toBeGreaterThan(1100);
      expect(kinds.get(F.iceGlass)).toBeGreaterThan(701);
      for(const attr of Object.values(n.attributes))expect(attr.array.every(Number.isFinite)).toBe(true);
      n.dispose();
    }
    for(let i=0;i<6;i++){
      const m=new Model();
      spentLotus(m,i);
      const g=m.geometry(true);
      for(const attr of Object.values(g.attributes))expect(attr.array.every(Number.isFinite)).toBe(true);
      expect(g.boundingSphere!.radius).toBeLessThan(1.43);
      g.dispose();
    }
  });

  it("keeps all three touch targets, spouts and lights aligned at close and far range through repeated changes",()=>{
    const root=new T.Group();
    const material=new T.MeshStandardMaterial();
    const workshop={material:()=>material,clone:()=>material.clone(),afterglow:0} as unknown as PalaceWorkshop;
    const cache=new Set<{dispose():void}>();
    const studio=new Studio(root,workshop,v=>{cache.add(v);return v});
    const garden=waterGarden(studio);
    const resources=cache.size;
    const camera=new T.PerspectiveCamera(42,1.66,.08,70),p=new T.Vector3();
    const active=(name:RegExp)=>{
      const list:T.Object3D[]=[];
      root.traverseVisible(o=>{if(name.test(o.name))list.push(o)});
      return list;
    };
    for(let j=0;j<18;j++){
      const season=(["summer","winter","spring","autumn"] as const)[j%4];
      const winter=season==="winter";
      garden.setSeason(season,"sunny");
      for(const x of [6.8,-8]){
        camera.position.set(x,2,17);
        studio.update(1,17,100*j,1,camera);
        const names=active(/Water garden \/ (glass|flower) /);
        expect(names).toHaveLength(3);
        expect(names.every(o=>o.name.includes(winter?"glass":"flower"))).toBe(true);
        expect(active(/^Bronze standard/)).toHaveLength(winter?3:0);
        expect(active(/darter$/)).toHaveLength(season==="summer"?1:0);
        expect(active(/under the arch/)).toHaveLength(winter?0:1);
        for(let i=0;i<3;i++){
          garden.strike(i);
          for(let frame=0;frame<48;frame++){
            studio.update(1,17,100*j+2*i+frame/60,1,camera);
            garden.center(i,p);
            const [sx,y,sz]=rainPin(i);
            expect(Math.hypot(p.x-sx,p.z-sz)).toBeLessThan(.109);
            expect(p.y-y).toBeGreaterThan(.067);
            expect(p.y-y).toBeLessThan(.262);
          }
        }
      }
      studio.update(-20,11);
      expect(active(/seed pod/).length>0).toBe(winter||season==="autumn");
      expect(active(/Nelumbo \/ first leaf/).length>0).toBe(season==="spring");
      expect(active(/Nelumbo \/ bloom/).length>0).toBe(season==="summer"||season==="autumn");
      expect(active(/darter$/)).toHaveLength(season==="summer"?2:season==="autumn"?1:0);
      garden.setSeason(season,"rain");
      studio.update(-20,11);
      expect(active(/darter$/)).toHaveLength(0);
    }
    expect(cache.size).toBe(resources);
    cache.forEach(g=>g.dispose());
    material.dispose();
  });

  it("keeps the dragonflies off the water and outside the brass bowl even when the notes overlap",()=>{
    let closest=Infinity,low=Infinity,high=0,fast=0,jump=0;
    const motion=new Flutter();
    const current=Array.from({length:3},()=>({x:0,y:0,z:0,pitch:0,yaw:0,bank:0}));
    for(let frame=0;frame<60*314;frame++){
      const t=frame/60;
      if(frame%43===0||frame%47===0){
        const speed=motion.value(t);
        motion.add(t);
        jump=Math.max(jump,Math.abs(motion.value(t)-speed));
      }
      for(let k=0;k<3;k++){
        const {x,y,z}=current[k];
        const d=fly(t,k,motion.value(t),current[k]);
        if(frame)fast=Math.max(fast,Math.hypot(d.x-x,d.y-y,d.z-z)*60);
        closest=Math.min(closest,Math.hypot(d.x-basin.centerX,d.z-basin.centerZ));
        low=Math.min(low,d.y);high=Math.max(high,d.y);
      }
    }
    expect(jump).toBe(0);
    expect(closest).toBeGreaterThan(1.81);
    expect(low).toBeGreaterThan(.526);
    expect(high).toBeLessThan(2.17);
    expect(fast).toBeLessThan(18);
  });

  it("keeps the floating petals within the river and off the offering dish",()=>{
    const petals=eddies();
    expect(petals.length).toBeGreaterThan(100);
    for(const {x,z,size} of petals){
      expect(size).toBeGreaterThan(.61);
      expect(z).toBeGreaterThan(RIVER_MIN_Z+.38);
      expect(z).toBeLessThan(RIVER_MAX_Z-.38);
      expect(Math.hypot(x-basin.centerX,z-basin.centerZ)).toBeGreaterThan(2.057);
    }
  });

  it("uses the winter wording in the film and at the three glass lamps",()=>{
    const winter=new DayVisit(false,"winter");
    const summer=new DayVisit(false,"summer");
    for(let i=0;i<cuts.length;i++){
      winter.goto(i);summer.goto(i);
      if(winter.id==="water"||winter.id==="bridge"){
        expect(winter.subtitle).toContain("琉璃");
        expect(summer.subtitle).toContain("蜻蜓");
      }
    }
    expect(seasonStop(1,"winter").hint).toContain("盏");
    expect(seasonStop(1,"summer").hint).toContain("朵");
    expect(seasonStop(0,"spring").line).toContain("玉兰");
    expect(seasonStop(0,"autumn").line).toContain("金黄");
  });
});
