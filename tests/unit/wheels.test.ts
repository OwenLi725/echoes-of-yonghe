import {test,expect} from "vitest";
import * as T from "three";
import {WORLD_PRAYER_WHEELS as rows} from "../../src/world/worldLayout";
import {createPrayerWheelBank,spinPrayerWheel,stepPrayerWheelBank,WHEEL_RESONANCE_SPEED} from "../../src/rituals/tactileRituals";
import {WalkBy,BrushStroke,onRail,touchingDrum} from "../../src/rituals/rolling";
import {RitualView} from "../../src/scene/ritualView";
import {OpenWorldNavGrid} from "../../src/world/navGrid";
import {castWheel} from "../../src/scene/atelier/mani";
import {Model} from "../../src/scene/atelier/studio";

test("the two brass castings clear the axle and occupy the same picking envelope",()=>{
  const cost=[];
  for(const close of [false,true]){
    const g=new Model();
    castWheel(g,close);
    const b=g.geometry();
    cost.push(g.index.length);
    b.computeBoundingBox();
    expect(b.attributes.normal.array.every(Number.isFinite)).toBe(true);
    for(const end of [b.boundingBox!.min,b.boundingBox!.max]){
      expect(Math.abs(end.x)).toBeCloseTo(.566,1);
      expect(Math.abs(end.y)).toBeCloseTo(.882,1);
    }
    b.dispose();
  }
  expect(cost[1]).toBeGreaterThan(cost[0]*1.33);
});

test("a flick between two input events catches every bearing once in travel order",()=>{
  const drag=(elapsed:number,backward=false,h=0)=>{
    const played:number[]=[],forces:number[]=[];
    const t=new BrushStroke((i,p,extra)=>{
      if(!extra){played.push(i);forces.push(p)}
    });
    const a={x:6.4,y:h},b={x:16,y:h};
    t.pass(backward?b:a,11);
    t.pass(backward?a:b,11+elapsed);
    t.pass(backward?b:a,12+elapsed);
    return {played,forces};
  };
  expect(drag(16).played).toEqual([0,1,2,3,4,5,6]);
  expect(drag(122,true).played).toEqual([6,5,4,3,2,1,0]);
  expect(drag(100,false,1.02).played).toEqual([]);
  expect(drag(18).forces[3]).toBeGreaterThan(drag(211).forces[3]);
});

test("constant drag gives the same rotations on a phone and a fast screen",()=>{
  const spin=(rate:number)=>{
    const b=createPrayerWheelBank();
    spinPrayerWheel(b,5,9.71,100);
    for(let i=0;i<rate*3;i++)stepPrayerWheelBank(b,1/rate);
    return b.wheels[5];
  };
  for(const n of [15,24,48,60,90,120]){
    expect(spin(n).angle).toBeCloseTo(spin(144).angle,9);
    expect(spin(n).omega).toBeCloseTo(spin(144).omega,9);
  }
});

test("the usable east walking lane sounds seven notes once at a walking pace in either direction",()=>{
  const nav=new OpenWorldNavGrid();
  for(const sign of [-1,1]){
    for(const rate of [18,48,60,90]){
      const path=new WalkBy(),b=createPrayerWheelBank();
      const hits:number[]=[];
      const hit=(i:number)=>{
        spinPrayerWheel(b,i,9.93,hits.length*337+644);
        hits.push(i);
      };
      for(let n=0;n<=rate*3.92;n++){
        const x=11.2+sign*(-6.82+n*3.44/rate);
        expect(nav.isWalkable(x,-19.36)).toBe(true);
        path.move(x,-19.36,hit);
        if(hits.length===7)break;
        stepPrayerWheelBank(b,1/rate);
      }
      expect(hits).toEqual(rows.map(w=>sign===1?w.index:6-w.index));
      expect(b.resonanceTriggeredCount).toBe(1);
      expect(b.wheels.every(w=>w.omega>=WHEEL_RESONANCE_SPEED)).toBe(true);
    }
  }
  const walker=new WalkBy(),hits:number[]=[];
  for(let i=0;i<126;i++)walker.move(6.4,-18.904+Math.cos(i*.7)*.164,index=>hits.push(index));
  expect(hits).toEqual([0]);
});

test("the screen ray hits actual metal and leaves a gap for paving at each aspect",()=>{
  for(const [w,h,top,bottom] of [[320,568,111,124],[391,844,111,125],[844,390,61,81],[1260,796,67,123]]){
    const lens=new RitualView(),cam=new T.PerspectiveCamera(50,w/h,.25,200);
    lens.open("wheels",false,true);lens.frame(top,bottom,h);lens.apply(cam,.04,false);
    for(const row of rows){
      const ray=new T.Raycaster();
      const touch=(x:number,y:number)=>{
        const p=new T.Vector3(x,y,row.z).project(cam);
        ray.setFromCamera(new T.Vector2(p.x,p.y),cam);
        return touchingDrum(ray.ray);
      };
      expect(touch(row.x,1.44)).toBe(row.index);
      expect(onRail(ray.ray).x).toBeCloseTo(row.x,5);
      expect(touch(row.x,2.46)).toBe(-1);
      expect(touch(row.x+.8,1.44)).toBe(-1);
      const loc=new T.Vector3(row.x,1.44,row.z).project(cam);
      expect((1-loc.y)*h*.5).toBeGreaterThan(top);
      expect((1-loc.y)*h*.5).toBeLessThan(h-bottom);
      expect(Math.abs(loc.x)).toBeLessThan(.91);
    }
  }
});
