import {describe,expect,it} from "vitest";
import {PerspectiveCamera,Vector3} from "three";
import {WalkBook,sketchPages} from "../../src/world/walkSheet";
import {GardenCat,type CatPath} from "../../src/world/gardenCat";
import {OpenWorldNavGrid} from "../../src/world/navGrid";
import {NORTH_ENTRY} from "../../src/world/northPlan";
import {WORLD_CATS} from "../../src/world/worldLayout";
import {createCoPresenceSim} from "../../src/state/coPresenceSim";
import {CourtyardAttention} from "../../src/world/attention";
import {WalkingPair} from "../../src/scene/atelier/walkingPair";

describe("two tracks on the painted garden plans",()=>{
  it("counts footsteps and separate waits, never an instantaneous map jump",()=>{
    const page=new WalkBook();
    page.add(0,42,1.3,42,false);
    page.contact();
    page.add(0,41.7,1.3,41.8,false);
    page.relocate();
    page.add(0,41.2,1.35,41.7,false);
    page.add(0,-32,1.2,-28.3,true);
    page.add(0,-32.46,1.2,-28.3,true);
    page.contact();
    page.add(0,-28.1,1.2,-28.3,false);
    page.add(0,-29.4,1.2,-28.3,true);
    const copy=page.snapshot();
    expect(copy.metres).toBeCloseTo(.76);
    expect(copy.steps).toBe(2);
    expect(copy.waits).toBe(2);
    expect(copy.places).toEqual(["south_ginkgo_avenue","main_hall_sutra"]);
    expect(copy.person[1]).toEqual({x:0,z:41.2,cut:true});
    expect(copy.cat[1].cut).toBe(true);
    expect(copy.cat.at(-1)).toEqual({x:1.2,z:-28.3,cut:true});
    expect(Object.keys(copy).sort()).toEqual(["cat","metres","person","places","steps","waits"]);
    for(const a of [...copy.cat,...copy.person])expect(Object.keys(a).sort()).toEqual(["cut","x","z"]);
  });

  it("draws the ends of each stroke at the common gate, in either direction",()=>{
    const x=17.762,z=NORTH_ENTRY;
    const steps=[{x:x-.12,z:z+.2,cut:true},{x:x+.18,z:z-.3,cut:false},{x:x+.36,z:z+.3,cut:false}];
    const [south,north]=sketchPages(steps);
    expect(south.length).toBe(4);
    expect(north.length).toBe(3);
    expect(south[1]).toMatchObject({z,cut:false});
    expect(north[0]).toMatchObject({z,cut:true});
    expect(north[0].x).toBeCloseTo(x,7);
    expect(south[2].x).toBeCloseTo(x+.27,7);
    expect(south[2].cut).toBe(true);
    expect(north[2].cut).toBe(false);
    const [a,b]=sketchPages(steps.map(v=>({...v,cut:true})));
    expect([a.length,b.length]).toEqual([2,1]);
  });

  it("caps both brushes without modifying the already opened book",()=>{
    const book=new WalkBook();
    const write=(i:number)=>{
      // Many tiny strokes and jumps. The recovered first point may
      // start in the middle of a previously continuous line.
      if(i%4<2)book.relocate();
      book.add(i%18,42,i%18+1.3,42,false);
    };
    for(let i=0;i<4096;i++)write(i);
    const opened=book.snapshot(),before=JSON.stringify(opened);
    for(let i=4096;i<66536;i++)write(i);
    const next=book.snapshot();
    expect(JSON.stringify(opened)).toBe(before);
    for(const list of [next.person,next.cat]){
      expect(list.length).toBeLessThanOrEqual(4096);
      expect(list.length).toBeGreaterThan(1100);
      expect(list[0].cut).toBe(true);
    }
    expect(next.person.at(-1)?.x).toBe(66535%18);
  });

  it("retains two distinct end marks on a very short pause",()=>{
    const book=new WalkBook();
    book.add(0,42,1.3,42,false);
    book.add(0,41.97,1.3,42.01,false);
    const s=book.snapshot();
    expect(s.person.map(p=>p.z)).toEqual([42,41.97]);
    expect(s.cat.map(p=>p.z)).toEqual([42,42.01]);
    expect(s.metres).toBeCloseTo(.03);
  });
});

const grid=new OpenWorldNavGrid();
const catAt=(x:number,z:number):CatPath=>({x,z,def:WORLD_CATS[0],planned:{x,z},route:[]});

describe("a companion in a working temple",()=>{
  it("waits at five doorways and never changes the visitor's navigation map",()=>{
    const walk=new GardenCat(grid),cat=catAt(0,43);
    for(const [x,z] of [[0,-34],[0,-72],[0,-108],[0,-154],[24.717,-136.823]]){
      const spot=walk.arrive(cat,{x,z},Math.PI);
      expect(walk.waiting).toBe(true);
      expect(walk.grid.isWalkable(spot.x,spot.z)).toBe(true);
      expect(walk.grid.isWalkable(x,z)).toBe(false);
      expect(grid.isWalkable(x,z)).toBe(true);
      expect(Math.hypot(x-spot.x,z-spot.z)).toBeLessThan(9);
      expect(walk.grid.findPath(cat.x,cat.z,spot.x,spot.z).length).toBeGreaterThan(0);
    }
    walk.arrive(cat,{x:1,z:30},Math.PI);
    expect(walk.waiting).toBe(false);
    expect(walk.grid).toBe(new GardenCat(grid).grid);
  });

  it("reserves the near side of the current view when the invitation closes",()=>{
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16,walk=new GardenCat(grid);
      const cat=catAt(Math.sin(a)*1.25,36+Math.cos(a)*1.25);
      walk.greet(cat,{x:0,z:36},a);
      const spot=cat.route.at(-1)!;
      expect(Math.abs(spot.x*Math.cos(a)-(spot.z-36)*Math.sin(a))).toBeGreaterThan(1.05);
      walk.follow(cat,{x:0,z:36},a,0,1/24);
      expect(cat.route.at(-1)).toEqual(spot);
    }
  });

  it("leaves a full turning circle at rest and eases down to wait on stairs",()=>{
    const walk=new GardenCat(grid),cat=catAt(1.32,38);
    const near=walk.stride(cat,0,38,1/60);
    let far=near;
    for(let i=0;i<60;i++){
      const before=far;
      far=walk.stride(cat,0,32,1/60);
      expect(far).toBeLessThan(before);
      expect(far).toBeGreaterThan(before-.14);
    }
    expect(near).toBeCloseTo(2.17);
    expect(far).toBeCloseTo(1.008,2);
    walk.greet(cat,{x:0,z:38},Math.PI);
    walk.goHome(cat);
    const route=cat.route.slice();
    walk.follow(cat,{x:0,z:40},0,3.8,1/15);
    expect(walk.goingHome).toBe(true);
    expect(cat.route).toEqual(route);
    expect(cat.route.at(-1)).toMatchObject({x:cat.def.x,z:cat.def.z});
  });

  it("leaves a sidestep at the start of a sprint and a clear stride away",()=>{
    const walk=new GardenCat(grid),cat=catAt(1.34,38.04);
    expect(walk.runningRoom(cat,0,38,1,0)).toBeLessThan(.45);
    expect(walk.runningRoom(cat,0,38,0,1)).toBe(1);
    expect(walk.runningRoom(cat,0,38,-1,0)).toBe(1);
    expect(walk.runningRoom(cat,0,38,0,0)).toBe(1);
    expect(walk.runningRoom(cat,-2,38,1,0)).toBe(1);
  });

  it("glances down at the companion briefly without adopting the camera as a target",()=>{
    const gaze=new CourtyardAttention();
    const small=catAt(1.32,36.16);
    const step=(companion:boolean)=>gaze.step(1/60,0,36,0,0,1.54,grid,[],[small],true,companion?small:undefined);
    for(let i=0;i<72;i++)step(false);
    expect(gaze.following).toBeUndefined();
    gaze.notice(small);
    for(let i=0;i<66;i++)step(true);
    expect(gaze.following).toBe(small);
    expect(gaze.yaw).toBeGreaterThan(.42);
    expect(gaze.pitch).toBeGreaterThan(.25);
    for(let i=0;i<144;i++)step(true);
    expect(gaze.following).toBeUndefined();
    expect(gaze.pitch).toBeLessThan(.001);
  });

  it("lets a narrow screen include the paws and releases its projection intact",()=>{
    for(const aspect of [320/568,391/844,1260/786]){
      const view=new PerspectiveCamera(38,aspect,.1,176);
      view.position.set(0,1.8,4.8);view.lookAt(0,1.06,0);view.updateMatrixWorld(true);
      const start=view.projectionMatrix.clone(),inverse=view.projectionMatrixInverse.clone();
      const shot=new WalkingPair();
      for(let i=0;i<96;i++)shot.advance({x:1.32,z:0},0,0,0,1/60,false);
      shot.compose(view,0,1.48,0,1,568);
      expect(view.projectionMatrix.equals(start)).toBe(aspect>1);
      const paw=new Vector3(1.65,0,0);
      const q=paw.clone().project(view);
      expect(q.x).toBeLessThan(.96);
      expect(Math.abs(q.y)).toBeLessThan(.96);
      expect(q.unproject(view).distanceTo(paw)).toBeLessThan(.000001);
      shot.restore(view);
      expect(view.projectionMatrix.equals(start)).toBe(true);
      expect(view.projectionMatrixInverse.equals(inverse)).toBe(true);
    }
  });

  it("spreads recognisable colours, silhouettes, hair and expressions over returning visitors",()=>{
    const looks=createCoPresenceSim(grid,"festive",143).residentLooks();
    const alternate=createCoPresenceSim(grid,"sparse",3223).residentLooks();
    expect(looks.length).toBe(24);
    for(const field of ["outfitColor","hairStyle","expression"] as const){
      const list=looks.map(p=>p[field]);
      const n=field==="hairStyle"?2:field==="expression"?3:4;
      expect(list).toEqual(alternate.map(p=>p[field]));
      expect(new Set(list).size).toBe(24/n);
      expect(list.every(a=>list.filter(b=>a===b).length===n)).toBe(true);
    }
    const coats=looks.map(p=>p.outfit+p.outfitColor);
    expect(new Set(coats).size).toBe(24);
  });
});
