import {expect,it} from "vitest";
import * as T from "three";
import {sunFootprint} from "../../src/scene/atelier/castDepth";
import {SunCasts} from "../../src/scene/atelier/sunCasts";
import {SKYLINE_SHADOW} from "../../src/scene/groveVisibility";

function sunnyCourt(){
  const scene=new T.Scene(),sun=new T.DirectionalLight();
  scene.add(sun.target,sun);
  const {shadow}=sun,c=shadow.camera;
  Object.assign(c,{left:-32,right:32,top:32,bottom:-32,near:2,far:140});
  c.layers.enable(SKYLINE_SHADOW);
  c.updateProjectionMatrix();
  function frame(x:number,z:number,d:T.Vector3,size:number){
    shadow.mapSize.setScalar(size);
    const p=sunFootprint(sun.target.position,x,z,d,size);
    sun.position.set(p.x+65*d.x,Math.max(14,65*d.y),p.z+65*d.z);
    scene.updateMatrixWorld(true);
    shadow.updateMatrices(sun);
  }
  return {scene,sun,c,frame};
}

it("moves architecture by whole shadow texels at every change of anchor and sun elevation",()=>{
  const {c,frame,sun}=sunnyCourt();
  const stone=new T.Vector3(2.31,1.83,-8.64),sample=new T.Vector3(),last=new T.Vector3();
  for(const d of [[.42,.78,.46],[.035,.027,-.71],[-.52,.45,.058],[-.032,1,.052]]){
    const sunray=new T.Vector3(...d).normalize();
    for(const width of [512,1024]){
      let changed=0;
      for(let i=0;i<540;i++){
        const x=1.77*Math.sin(i/108),z=16.83-i*.078;
        frame(x,z,sunray,width);
        const p=sun.target.position;
        if(Math.hypot(p.x-x,p.z-z)>2.06)throw Error("walking out of the window");
        sample.copy(stone).project(c).multiplyScalar(width*.5);
        if(i){
          const du=sample.x-last.x,dv=sample.y-last.y;
          if(Math.abs(Math.round(du)-du)>1e-5||Math.abs(Math.round(dv)-dv)>1e-5)
            throw Error("moving grain in sunlight "+[...d,du,dv]);
          if(Math.abs(du)+Math.abs(dv)>.9)changed++;
        }
        last.copy(sample);
      }
      expect(changed).toBeGreaterThan(10);
      expect(changed).toBeLessThan(34);
    }
  }
});
it("invalidates cached stone for movement, visibility, target and light changes",()=>{
  const {scene,c,sun,frame}=sunnyCourt();
  const things:{dispose:()=>void}[]=[];
  const casts=new SunCasts(m=>{things.push(m);return m});
  const geo=new T.BoxGeometry(1,1,1,48,48,48),mat=new T.MeshStandardMaterial({side:T.DoubleSide});
  const building=new T.Mesh(geo,mat),parent=new T.Group(),far=new T.Mesh(geo,mat);
  building.castShadow=far.castShadow=true;
  far.position.set(170,0,-145);
  parent.add(building,far);
  casts.add(building,geo);casts.add(far,geo);
  casts.attach(scene,sun);
  scene.add(parent);
  const target=(w:number)=>{
    const t=new T.WebGLRenderTarget(w,w,{depthTexture:new T.DepthTexture(w,w,T.UnsignedIntType)});
    things.push(t);
    return sun.shadow.map=t;
  };
  target(512);
  const trace:string[]=[];
  const renderer={
    getRenderTarget:()=>sun.shadow.map,
    setRenderTarget:(m:T.RenderTarget)=>{if(m!==sun.shadow.map)throw Error("incorrect target")},
    initRenderTarget:()=>{},
    copyTextureToTexture:(src:T.DepthTexture,dst:T.DepthTexture)=>{
      if(dst===sun.shadow.map!.depthTexture)trace.push("read");
      else if(src===sun.shadow.map!.depthTexture)trace.push("fill");
      else throw Error("wrong destination");
    },
    shadowMap:{type:T.PCFShadowMap},
  } as unknown as T.WebGLRenderer;
  const d=new T.Vector3(.44,.81,.52).normalize(),camera=new T.PerspectiveCamera(),group=new T.Group();
  const record=(x=0)=>{
    trace.length=0;
    casts.resize(sun.shadow.map!.width);
    frame(x,0,d,sun.shadow.map!.width);
    scene.traverseVisible(obj=>{
      if(!(obj instanceof T.Mesh)||!obj.castShadow||!obj.layers.test(c.layers))return;
      obj.onBeforeShadow(renderer,scene,camera,c,obj.geometry,mat,group);
      if(obj.name.endsWith(" · sunlight"))trace.push("draw");
    });
    return trace.join("/");
  };
  expect(record()).toBe("draw/fill");
  expect(record(.05)).toBe("read");
  far.visible=false;
  expect(record()).toBe("read");
  building.position.y=2;
  expect(record()).toBe("draw/fill");
  parent.visible=false;
  expect(record()).toBe("fill");
  expect(record()).toBe("read");
  parent.visible=true;
  expect(record()).toBe("draw/fill");
  expect(record(6)).toBe("draw/fill");
  expect(record(6.01)).toBe("read");
  target(1024);
  expect(record()).toBe("draw/fill");
  expect(record()).toBe("read");
  casts.depth!.invalidate();
  expect(record()).toBe("draw/fill");
  casts.depth!.reuse=false;
  expect(record()).toBe("draw");
  target(2048);
  expect(record()).toBe("");
  expect(building.castShadow).toBe(true);
  geo.dispose();mat.dispose();
  for(const resource of things)resource.dispose();
});
