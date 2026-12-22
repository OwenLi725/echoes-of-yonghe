import {describe,it,expect} from "vitest";
import * as T from "three";
import {HILL_W as W,HILL_H as H,scenes,LanternHill,hillCount,nearbyLight} from "../../src/rituals/lanternHill";
import {sanitizeWorldState,createDefaultWorldState} from "../../src/state/sanctuaryStore";
import {metalNames,mountainVisitors,rockDepth} from "../../src/scene/atelier/sandalwood";
import {RosewoodMountain} from "../../src/scene/atelier/redHill";
import {Studio} from "../../src/scene/atelier/studio";
import {HillLens} from "../../src/scene/HillLens";
import {NORTH,CARVED_HILL,TEACHING_SCREEN} from "../../src/world/northPlan";
import {OpenWorldNavGrid} from "../../src/world/navGrid";
import {SCENIC_ZONES,WORLD_STATIONS,resolveZoneAt} from "../../src/world/worldLayout";
import {hillBars,hillTune} from "../../src/audio/hillNotes";
import {restingGaze} from "../../src/scene/EyeLevel";

describe("A light behind the teaching seat",()=>{
  it("sets five hundred castings on ledges, six principals and five metal groups",()=>{
    const people=mountainVisitors();
    expect(people).toEqual(mountainVisitors());
    expect(people).toHaveLength(500);
    const principal=people.filter(p=>p.scene>=0);
    expect(principal.map(p=>p.scene)).toEqual([0,0,1,2,3,4]);
    expect(new Set(principal.map(p=>p.metal)).size).toBe(5);
    for(const p of principal){
      expect(scenes[p.scene].alloy).toBe(metalNames[p.metal]);
      expect(nearbyLight(p.x,p.y-.5*p.size)).toBe(p.scene);
    }
    const rest=people.filter(p=>p.scene<0);
    expect(Math.min(...metalNames.map((_,i)=>people.filter(p=>p.metal===i).length))).toBeGreaterThan(76);
    expect(rest.every(p=>p.depth>rockDepth(p.x,p.y)+p.size*.46&&p.x>.45*p.size&&
      p.x<W-.45*p.size&&p.y>p.size&&p.y<H-4)).toBe(true);
    let closest=Infinity;
    for(let i=0;i<rest.length;i++)for(let j=0;j<i;j++){
      const a=rest[i],b=rest[j],dy=(a.y-b.y)-.488*(a.size-b.size);
      closest=Math.min(closest,Math.hypot(a.x-b.x,dy/1.234)*2/(a.size+b.size));
    }
    expect(closest).toBeGreaterThan(.998);
  });

  it("separates a clue from a visit and restores all thirty-two subsets without awarding extra merit",()=>{
    const book=new LanternHill();
    expect(book.turn(-1)).toBe(4);
    expect(book.turn(1)).toBe(0);
    expect(book.pick(0,0)).toBe(-1);
    expect(book.inspect(9)).toBe(false);
    expect(book.seen).toBe(0);
    for(const i of [2,0,4,1,3]){
      const s=scenes[i],x=s.x,y=s.y-.42*s.h;
      expect(book.pick(x,y)).toBe(i);
      expect(book.inspect(i)).toBe(false);
      expect(book.selected).toBe(i);
      book.leave();expect(book.selected).toBe(-1);
    }
    expect(book.complete).toBe(true);
    expect(book.next).toBe(-1);
    const t=Date.now(),world=createDefaultWorldState("2026-12-15",t);
    for(let i=0;i<32;i++){
      const w=sanitizeWorldState({...world,hillLights:i},t);
      expect(w.hillLights).toBe(i);
      expect(hillCount(w.hillLights!)).toEqual(i.toString(2).replaceAll("0","").length);
      expect(w.merit).toBe(world.merit);
      expect(w.discoveries).toEqual(world.discoveries);
    }
    for(const value of [-1,Infinity,.5,NaN,32,null,"31",undefined,{}]){
      expect(sanitizeWorldState({...world,hillLights:value},t).hillLights).toBe(0);
    }
  });
  it("runs the route behind a solid screen from every entrance and from both aisles",()=>{
    const nav=new OpenWorldNavGrid(),hall=NORTH[1],t=CARVED_HILL.stop;
    expect(resolveZoneAt(0,t)).toBe(hall.id);
    expect(nav.isWalkable(0,t)).toBe(true);
    const places=WORLD_STATIONS.filter(s=>s.zone===hall.id);
    expect(places.map(s=>s.kind).sort()).toEqual(["roof_bells","wood_hill"]);
    for(let x=-5.888;x<6;x+=.2)expect(nav.isWalkable(x,hall.z-TEACHING_SCREEN-.05)).toBe(false);
    const entries=Object.values(SCENIC_ZONES).map(z=>[z.spawnX,z.spawnZ]);
    entries.push([0,hall.z+4.23],[7.993,hall.z+3.11],[-8.479,hall.z+4.11],[0,hall.z-13.774]);
    for(const [u,v] of entries){
      const route=nav.findPath(u,v,0,t);
      const end=route.at(-1);
      expect(end).toBeDefined();
      expect(Math.hypot(end!.x,end!.z-t)).toBeLessThan(.89);
      expect(route.some(p=>Math.abs(p.x)>6)).toBe(true);
      if(Math.abs(u)>7&&v>hall.z)expect(route.some(p=>p.x*u>46)).toBe(true);
    }
    expect(restingGaze(0,hall.floor+1.583,t,Math.PI)).toBeGreaterThan(.23);
    expect(restingGaze(0,hall.floor+1.583,t,0)).toBeLessThan(.08);
  });
  it("keeps all five camera targets in their measured openings and picks the visible castings",()=>{
    const assets:{dispose:()=>void}[]=[];
    const studio=new Studio(new T.Group(),{afterglow:.3} as never,item=>{assets.push(item);return item});
    const mountain=new RosewoodMountain(studio);
    const group=mountain.root.children;
    const extras=group.filter((x):x is T.InstancedMesh=>x instanceof T.InstancedMesh);
    expect(extras.reduce((n,o)=>n+o.count,0)).toBe(494);
    for(const a of group){
      if(!(a instanceof T.Mesh))continue;
      expect(Array.from(a.geometry.attributes.position.array).every(Number.isFinite)).toBe(true);
      expect(a.geometry.boundingSphere.radius).toBeGreaterThan(0);
    }
    let hits=0;
    for(const [w,h,x,y,b,d] of [[1260,760,10,10,923,740],[844,390,7,5,552,380],
      [391,844,2,71,387,493],[320,568,2,62,316,287],[568,320,7,5,338,310],[1024,735,14,7,700,721]]){
      const camera=new T.PerspectiveCamera(42,w/h,.25,480);
      const lens=new HillLens(mountain);
      lens.frame(w,h,{left:x,top:y,width:b,height:d});
      lens.apply(camera,1/60,true);
      for(const [i,s] of scenes.entries()){
        const a=lens.project(camera,s.x,s.y-.41*s.h);
        expect(a.visible&&a.x>x&&a.x<x+b&&a.y>y&&a.y<y+d).toBe(true);
        expect(lens.at(camera,a.x,a.y,true)).toBe(i);
        lens.see(i);lens.apply(camera,1/60,true);
        const f=lens.project(camera,s.x,s.y-(i===3?.327:.409)*s.h);
        expect(f.x).toBeCloseTo(x+b/2,3);expect(f.y).toBeCloseTo(y+d/2,3);
        lens.twist(1e4,-1e4);
        lens.magnify(100);lens.apply(camera,1/60,true);
        expect(camera.position.z).toBeLessThan(CARVED_HILL.z-.38);
        expect(camera.position.z).toBeGreaterThan(NORTH[1].z-NORTH[1].back+.56);
        lens.see();lens.apply(camera,1/60,true);
        hits++;
      }
      lens.magnify(1.72);expect(lens.enlarged).toBe(true);
      lens.close();expect(mountain.studying).toBe(false);
    }
    expect(hits).toBe(30);
    for(const item of assets)item.dispose();
  });
  it("rings each casting on entry to its phrase and stops at the coda",()=>{
    for(let i=0;i<5;i++)expect(hillTune.find(v=>v[0]===hillBars[i])?.[1]).toBe(i);
    expect(hillTune.at(-1)?.[1]).toBe(0);
    expect(hillTune.every((v,i)=>!i||v[0]>hillTune[i-1][0])).toBe(true);
  });
});
