import {describe,it,expect} from "vitest";
import * as T from "three";
import {SkyWatch} from "../../src/scene/skyWatch";
import {landmarks,scrolls} from "../../src/rituals/starPaths";
import {slideOver,inkCrosses} from "../../src/ui/skyTrace";
import {DECK,LENS,MAT,SCOPE,CRANES,terraceHeight} from "../../src/world/overlookPlan";
import {OpenWorldNavGrid} from "../../src/world/navGrid";

describe("looking up from the west terrace",()=>{
  it("keeps the actual lens, model stars and touch projection together during turns, the reveal and a resize",()=>{
    const scope=new SkyWatch(),c=new T.PerspectiveCamera(44,1287/773,.25,260);
    const here={w:1287,h:773,top:74,left:24,bottom:150,right:72};
    const there={w:391,h:844,top:63,left:0,bottom:219,right:0};
    for(const i of scrolls){
      const pins=landmarks(i);
      let box=here;
      scope.open(i,box);
      const visible=scope.point(0);
      for(let j=0;j<192;j++){
        if(j===2)scope.turn(60,30,1.86);
        if(j===17)scope.reset();
        if(j===33)scope.reveal(true);
        if(j===113)scope.resize(box=there);
        if(j===125)scope.face(0);
        const {w,h}=box;
        c.aspect=w/h;
        scope.apply(c,1/60,false);
        for(const [k,d] of pins.entries()){
          const p=d.clone().multiplyScalar(143).add(c.position).project(c),hit=scope.point(k);
          expect(hit.x).toBeCloseTo(w*(1+p.x)/2,6);
          expect(hit.y).toBeCloseTo(h*(1-p.y)/2,6);
        }
        if(j===11)expect(scope.zoom).toBeGreaterThan(1.75);
      }
      expect(scope.point(0).x).toBeCloseTo(box.w/2,1);
      expect(scope.settled).toBe(true);
      scope.reveal(false,true);
      scope.resize(here);
      scope.turn(0,Infinity,1);
      scope.apply(c,0,true);
      expect(scope.point(0)).toEqual(visible);
      scope.close();
      expect(scope.point(0).visible).toBe(false);
    }
  });
  it("stays attached to the sphere at both poles and when the device pauses",()=>{
    const scope=new SkyWatch(),c=new T.PerspectiveCamera(54,320/568,.25,260);
    scope.open(3,{w:320,h:568,top:68,left:0,bottom:206,right:0});
    for(let i=0;i<200;i++){
      scope.turn(1609,i<100?326:-302,i<100?5:.01);
      scope.apply(c,0,true);
      expect(scope.alt).toBeLessThan(Math.PI/2);
      expect(scope.alt).toBeGreaterThan(0);
      expect(c.fov).toBeGreaterThan(1.8);
      expect(c.fov).toBeLessThan(124);
      expect(c.projectionMatrix.elements.every(Number.isFinite)).toBe(true);
      for(let k=0;k<7;k++)expect(Number.isFinite(scope.point(k).x)).toBe(true);
    }
  });
  it("accepts an intervening star without triggering the one behind the stroke",()=>{
    const a={x:10,y:10},b={x:510,y:230};
    const mid=slideOver({x:260,y:120},a,b);
    expect(mid).toEqual({t:.5,dist:0});
    expect(slideOver({x:36,y:36},a,b,mid.t).dist).toBeGreaterThan(100);
    expect(slideOver(a,b,b).dist).toBeGreaterThan(500);
    expect(inkCrosses({x:261,y:130,w:60,h:12},a,b)).toBe(true);
    expect(inkCrosses({x:261,y:164,w:60,h:12},a,b)).toBe(false);
  });
  it("keeps a smooth way past each lamp, outside the tripod and across the steps",()=>{
    const grid=new OpenWorldNavGrid();
    for(const [x,z] of CRANES)expect(grid.isWalkable(x,z)).toBe(false);
    expect(grid.isWalkable(LENS.x,LENS.z)).toBe(false);
    for(const p of [MAT,SCOPE]){
      expect(grid.isWalkable(p.x,p.z)).toBe(true);
      expect(grid.findPath(-34.5,-34.05,p.x,p.z).at(-1)).toEqual(p);
    }
    expect(terraceHeight(SCOPE.x,SCOPE.z)).toBeCloseTo(DECK.top);
    expect(terraceHeight(MAT.x,MAT.z)).toBeCloseTo(DECK.top+.232);
    let highest=0;
    for(let x=-39;x< -27;x+=.08)for(let z=-56;z< -46.5;z+=.075){
      if(!grid.isWalkable(x,z))continue;
      for(let k=0;k<12;k++){
        const u=x+.3071*Math.sin(k*Math.PI/6),v=z+.3071*Math.cos(k*Math.PI/6);
        if(grid.hasLineOfSight(x,z,u,v))
          highest=Math.max(highest,Math.abs(terraceHeight(x,z)-terraceHeight(u,v)));
      }
    }
    expect(highest).toBeLessThan(.229);
  });
});
