import {it,expect,describe} from "vitest";
import * as T from "three";
import {catalogue,chartDownload,direction,equator,frameStars,landmarks,northPole,onHorizon,position,
  rad,reference,scrolls,stories} from "../../src/rituals/starPaths";

describe("the sky at latitude 40 north",()=>{
  it("keeps source position, colour and magnitude in the locally exportable chart",async()=>{
    const points=catalogue();
    const csv=await chartDownload().text();
    expect(csv.split("\n").filter(Boolean)).toHaveLength(6318);
    expect(points).toHaveLength(6317);
    expect(csv).toContain("11767,37.946,89.264,1.97,0.64");
    expect(points.filter(p=>p.mag>6.2||!Number.isFinite(p.mag+p.colour)||Math.abs(p.sky.length()-1)>1e-7)).toHaveLength(0);
    expect(reference(11767).sky.angleTo(equator(0,90))/rad).toBeCloseTo(.736,4);
    expect(reference(91262).mag).toBeLessThan(reference(97649).mag);
  });
  it("rotates the sky toward the west, with the pole above geographic north",()=>{
    for(let a=-360;a<=360;a+=7.25){
      const r=onHorizon(a);
      expect(equator(0,90).applyMatrix4(r).distanceTo(northPole())).toBeLessThan(1e-8);
      expect(equator(a,40).applyMatrix4(r).y).toBeCloseTo(1,8);
      expect(equator(a+90,0).applyMatrix4(r).x).toBeCloseTo(1,8);
      expect(equator(a-90,0).applyMatrix4(r).x).toBeCloseTo(-1,8);
    }
  });
  it("keeps every star in its own season clear of the moon and above the trees",()=>{
    for(const i of scrolls){
      const s=stories[i],anchors=landmarks(i);
      expect(s.names.length).toBe(s.hip.length);
      expect(new Set(s.hip).size).toBe(s.hip.length);
      expect(s.air.length).toBe(s.n);
      expect(s.clue.length).toBe(s.n);
      expect(s.stroke).toEqual(Array.from({length:s.n-1},(_,j)=>[j,j+1]));
      const moon=direction(s.moon[0]*rad,s.moon[1]*rad);
      for(const p of anchors){
        expect(Math.asin(p.y)/rad).toBeGreaterThan(35);
        expect(p.angleTo(moon)).toBeGreaterThan(.069);
      }
    }
    const [a,b,p]=landmarks(0);
    expect(b.angleTo(p)/a.angleTo(b)).toBeGreaterThan(4.7);
    expect(b.angleTo(p)/a.angleTo(b)).toBeLessThan(5.4);
  });
  it("uses the rendered direction for every touch point in every orientation",()=>{
    for(const [w,h,t,l,b,r] of [[328,565,97,0,164,0],[390,845,110,0,205,0],
      [568,320,56,22,73,22],[1441,882,126,0,129,247],[1024,640,77,0,126,0],[2560,1232,132,0,200,377]]){
      const camera=new T.PerspectiveCamera(45,w/h,.25,260);
      for(const i of scrolls)for(const expanded of [true,false]){
        const frame=frameStars(i,w,h,t,l,b,r,expanded);
        camera.rotation.set(frame.alt,-frame.az,0,"YXZ");
        camera.fov=frame.fov;
        camera.updateProjectionMatrix();
        camera.projectionMatrix.elements[8]=1-2*frame.cx/w;
        camera.projectionMatrix.elements[9]=2*frame.cy/h-1;
        camera.updateMatrixWorld();
        const points=landmarks(i).slice(0,(expanded||i===0)?stories[i].hip.length:stories[i].n).map(p=>{
          const v=p.clone().multiplyScalar(143).project(camera);
          const q=position(frame,p);
          expect(q.visible).toBe(true);
          expect(q.x).toBeCloseTo((v.x+1)*w/2,6);
          expect(q.y).toBeCloseTo((1-v.y)*h/2,6);
          expect(Math.min(q.x-l,w-r-q.x,q.y-t,h-b-q.y)).toBeGreaterThan(17);
          return q;
        });
        if(!!expanded)continue;
        if(i===2)expect(points.map((p,j)=>j?Math.sign(p.y-points[j-1].y):0)).toEqual([0,-1,1,-1,1]);
        if(i===3||i===2)for(let j=1;j<stories[i].n;j++)expect(points[j].x).toBeGreaterThan(points[j-1].x);
      }
    }
  });
});
