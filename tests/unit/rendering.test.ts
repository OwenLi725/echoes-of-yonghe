import { expect, test } from "vitest";
import * as THREE from "three";
import { createPainterlyMaterial, createSharedAtmosphereUniforms, createWindSwayPainterlyMaterial } from "../../src/scene/celShaders";
import { OpenWorldNavGrid } from "../../src/world/navGrid";
import { SCENIC_ZONES, worldToMapPct } from "../../src/world/worldLayout";

test("shader sharing keeps each surface's colour ramp, grain, rim and sway", () => {
  const atmosphere = createSharedAtmosphereUniforms();
  const first = createWindSwayPainterlyMaterial({ atmosphere, swayAmp: .01, celStrength: .7,
    rimScale: 1.2, worldNoiseScale: .42, worldNoiseStrength: .032 });
  const second = createWindSwayPainterlyMaterial({ atmosphere, swayAmp: .09, celStrength: .15,
    rimScale: .96, worldNoiseScale: .16, worldNoiseStrength: .12 });
  expect(first.customProgramCacheKey()).toBe(second.customProgramCacheKey());
  for (const other of [
    createPainterlyMaterial({ atmosphere }),
    createWindSwayPainterlyMaterial({ atmosphere, softShadowFloor:true }),
    createWindSwayPainterlyMaterial({ atmosphere, worldNoiseStrength:0 }),
  ]) {
    expect(other.customProgramCacheKey()).not.toBe(first.customProgramCacheKey());
    other.dispose();
  }
  const compile = (mat: THREE.MeshStandardMaterial) => {
    const shader = { ...THREE.ShaderLib.standard, uniforms: {} } as Parameters<typeof mat.onBeforeCompile>[0];
    mat.onBeforeCompile(shader, {} as THREE.WebGLRenderer);
    return shader;
  };
  const a = compile(first), b = compile(second);
  expect(a.vertexShader).toBe(b.vertexShader);
  expect(a.fragmentShader).toBe(b.fragmentShader);
  expect(a.uniforms.uPaint.value.toArray()).toEqual([.7,1.2,.032,.42]);
  expect(b.uniforms.uPaint.value.toArray()).toEqual([.15,.96,.12,.16]);
  expect(a.uniforms.uBend.value).toBe(.01);
  expect(b.uniforms.uBend.value).toBe(.09);
  expect(a.uniforms.uTime).toBe(atmosphere.uTime);
  first.dispose();
  second.dispose();
});

test("every pair of sites has a continuous walkable route inside the illustrated map", () => {
  const nav = new OpenWorldNavGrid();
  const zones = Object.values(SCENIC_ZONES);
  let pairs = 0;
  for (const from of zones) for (const to of zones) {
    if (from === to) continue;
    let x = from.spawnX, z = from.spawnZ;
    const path = nav.findPath(x,z,to.spawnX,to.spawnZ);
    expect.soft(path.at(-1),to.id).toMatchObject({ x:to.spawnX,z:to.spawnZ });
    for (const point of path) {
      expect.soft(nav.hasLineOfSight(x,z,point.x,point.z),from.id+" -> "+to.id).toBe(true);
      const spot = worldToMapPct(point.x,point.z);
      expect(Math.min(spot.x,spot.y)).toBeGreaterThan(0);
      expect(Math.max(spot.x,spot.y)).toBeLessThan(100);
      x=point.x; z=point.z;
    }
    pairs++;
  }
  expect(pairs).toBe(110);
});

import {frameDensity,travelDensity} from "../../src/scene/frameDensity";
import {Studio} from "../../src/scene/atelier/studio";
import {PalaceWorkshop} from "../../src/scene/atelier/patina";

test("small displays get enough samples to trace an eyelid without exceeding the automatic budget",()=>{
  expect(frameDensity(568,320,1,"balanced",true)).toBe(2);
  expect(frameDensity(391,844,1,"balanced",true)).toBe(2);
  expect(frameDensity(1280,800,1,"high",true)).toBeGreaterThan(1.32);
  for(const [w,h] of [[568,320],[391,844],[914,411],[1663,842],[1919,1080],[2560,1440],[3840,2160]]){
    for(const d of [1,1.25,1.5,2,3]){
      const q=(["high","balanced","mobile"] as const).map(tier=>frameDensity(w,h,d,tier,true));
      expect(q[0]).toBeLessThanOrEqual(2);
      expect(q[0]).toBeGreaterThanOrEqual(q[1]);
      expect(q[1]).toBeGreaterThanOrEqual(q[2]);
      expect(q[2]).toBeGreaterThanOrEqual(.7);
      const motion=travelDensity(w,h,q[2]);
      expect(motion).toBeLessThanOrEqual(q[2]);
      expect(motion).toBeGreaterThanOrEqual(Math.min(q[2],Math.min(w,h)<526?1:.59));
      if(w*h*q[2]*q[2]<556000)expect(motion).toBe(q[2]);
      for(const [i,limit] of [2800000,1620000,960000].entries()){
        expect(Math.floor(q[i]*w)*Math.floor(q[i]*h)).toBeLessThanOrEqual(Math.max(limit,w*h*.49));
      }
    }
  }
});

test("moving in with the lens restores the bell detail even from a distant viewpoint",()=>{
  const objects:{dispose:()=>void}[]=[];
  const register=<A extends {dispose:()=>void}>(o:A)=>{objects.push(o);return o};
  const workshop=new PalaceWorkshop(createSharedAtmosphereUniforms(),register);
  const studio=new Studio(new THREE.Group(),workshop,register);
  const camera=new THREE.PerspectiveCamera(44,1,.11,180);
  const full=studio.shape("bells",g=>g.dome("#ffe8a9",[0,0,0],[1,1,1],0,24,16));
  const bell=studio.copy("bell",full,[0,0,0]);
  studio.outline(bell,0,0,16,g=>g.dome("#ffe8a9",[0,0,0],[1,1,1]));
  const see=(foot:number,z:number,angle=44)=>{
    camera.fov=angle;
    camera.position.set(0,4,z);
    studio.update(0,foot,.1,0,camera);
    return bell.geometry===full;
  };
  expect(see(4,26)).toBe(false);
  expect(see(4,17)).toBe(false);
  expect(see(24,11)).toBe(true);
  expect(see(24,17)).toBe(true);
  expect(see(24,26)).toBe(false);
  expect(see(24,26,19)).toBe(true);
  for(const o of objects)o.dispose();
});

test("court lamps bound just the finite point-light part of Three's unrolled lighting loop",()=>{
  const source=THREE.ShaderChunk.lights_fragment_begin;
  const mat=createPainterlyMaterial({atmosphere:createSharedAtmosphereUniforms()});
  const shader={...THREE.ShaderLib.standard,uniforms:{}} as Parameters<typeof mat.onBeforeCompile>[0];
  mat.onBeforeCompile(shader,{} as THREE.WebGLRenderer);
  const parts=shader.fragmentShader;
  const start=parts.indexOf("pointLight.distance <= 0.");
  const light=parts.indexOf("getPointLightInfo( pointLight,");
  const fill=parts.indexOf("RE_Direct( directLight,",light);
  const end=parts.indexOf("#pragma unroll_loop_end",light);
  expect(start).toBeGreaterThan(0);
  expect(start).toBeLessThan(light);
  expect(light).toBeLessThan(fill);
  expect(fill).toBeLessThan(end);
  expect(parts.slice(end)).toContain(source.slice(source.indexOf("#pragma unroll_loop_end")));
  expect(THREE.ShaderChunk.lights_fragment_begin).toBe(source);
  mat.dispose();
});
