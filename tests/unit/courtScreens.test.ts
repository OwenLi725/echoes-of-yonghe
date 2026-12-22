import {test,expect} from "vitest";
import * as T from "three";
import {Wall,screenCourts} from "../../src/scene/courtScreens";
import {screenGrove} from "../../src/scene/groveVisibility";

test("wall shadow volume agrees with tracing all eight corners, from either side",()=>{
  const eye=new T.Vector3();
  let seed=241903;
  const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  let yes=0,no=0;
  for(const alongX of [true,false]){
    const wall=new Wall(alongX,-24,-11.8,11.7,.04,6.45,()=>true);
    for(let i=0;i<240;i++){
      const low=roll()*70-35,side=roll()*56-28;
      eye.set(alongX?low-24:side,roll()*10.4,alongX?side:low-24);
      if(!wall.project(eye,.27))continue;
      for(let j=0;j<148;j++){
        const u=roll()*56-28,v=roll()*135-72,y0=roll()*6.53-.71;
        const x0=alongX?v-24:u,z0=alongX?u:v-24;
        const x1=x0+roll()*5.93,y1=y0+roll()*6.18,z1=z0+roll()*6.14;
        let ok=true;
        for(const x of [x0,x1])for(const z of [z0,z1])for(const y of [y0,y1]){
          const a=alongX?eye.x:eye.z,b=alongX?x:z;
          const t=(-24-a)/(b-a);
          const at=(alongX?eye.z:eye.x)*(1-t)+(alongX?z:x)*t;
          const foot=y*t+eye.y*(1-t);
          if(!(t>0&&t<1&&Math.abs(b+24)>.07&&at> -11.8&&at<11.7&&foot>.04&&foot<6.45))ok=false;
        }
        const hidden=wall.hides(x0,x1,y0,y1,z0,z1);
        if(ok!==hidden)throw Error(JSON.stringify({alongX,eye,x0,x1,y0,y1,z0,z1,ok,hidden}));
        if(hidden)yes++;else no++;
      }
    }
  }
  expect(yes).toBeGreaterThan(900);
  expect(no).toBeGreaterThan(44000);
});

test("reflection, sun, gaps, near plane and missing panels are never hidden by the eye",()=>{
  const scene=new T.Scene(),main=new T.PerspectiveCamera(62,1,.25,140);
  const other=main.clone(),sun=new T.DirectionalLight();
  const root=new T.Group(),mainHallInteriorGroup=new T.Group(),mainHallExteriorGroup=new T.Group();
  const mat=new T.MeshStandardMaterial(),plants=new T.Group(),mainHallExteriorMats=[mat];
  const shape=new T.BoxGeometry(1,1,1);
  shape.setAttribute("surface",shape.getAttribute("position"));
  const statue=new T.Mesh(shape,mat);
  statue.position.set(0,2,-67);
  const tree=new T.InstancedMesh(shape,mat,1);
  tree.setMatrixAt(0,new T.Matrix4().makeTranslation(1.5,2,-72));
  const shade=screenGrove(tree);
  plants.add(tree,shade);
  root.add(mainHallInteriorGroup,mainHallExteriorGroup,statue);
  scene.add(root,plants);
  screenCourts(scene,main,sun,{root,mainHallInteriorGroup,mainHallExteriorGroup,mainHallExteriorMats},plants);
  function draw(camera:T.PerspectiveCamera,z=-21,y=2){
    camera.position.set(0,y,z);
    camera.updateMatrixWorld();
    scene.updateMatrixWorld();
    scene.onBeforeRender({} as T.WebGLRenderer,scene,camera,shape,mat,root);
    return new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  }
  const f=draw(main);
  expect(statue.intersectsFrustum(f)).toBe(false);
  expect(tree.intersectsFrustum(f)).toBe(false);
  expect(tree.count).toBe(0);
  const light=sun.shadow.getFrustum().copy(f);
  expect(shade.intersectsFrustum(light)).toBe(true);
  expect(statue.intersectsFrustum(light)).toBe(true);
  const mirror=draw(other);
  expect(statue.intersectsFrustum(mirror)).toBe(true);
  expect(tree.intersectsFrustum(mirror)).toBe(true);
  expect(tree.count).toBe(1);
  expect(statue.intersectsFrustum(draw(main,-46.64))).toBe(true);
  expect(statue.intersectsFrustum(draw(main,-28,18))).toBe(true);
  mainHallInteriorGroup.visible=false;
  mat.opacity=.671;
  expect(statue.intersectsFrustum(draw(main))).toBe(true);
  mat.opacity=1;
  expect(statue.intersectsFrustum(draw(main))).toBe(false);
  mainHallExteriorGroup.visible=false;
  expect(statue.intersectsFrustum(draw(main))).toBe(true);
  shape.dispose();tree.dispose();shade.dispose();mat.dispose();sun.dispose();
});

test("never culls through the return of a wall being cut away",()=>{
  const scene=new T.Scene(),root=new T.Group(),plants=new T.Group();
  const mat=new T.MeshStandardMaterial(),shape=new T.BoxGeometry(.69,.76,.69);
  const sun=new T.DirectionalLight(),camera=new T.PerspectiveCamera(62,1,.25,140);
  camera.position.set(-16,1.81,11);
  camera.updateMatrixWorld();
  shape.setAttribute("surface",shape.getAttribute("position"));
  const panels=new T.Mesh(shape,mat),tree=new T.Mesh(shape,mat);
  tree.position.set(-16,1.86,2);
  panels.name="Vermilion precinct walls";
  root.add(panels,tree);
  scene.add(root);
  const section=new T.Vector4(0,0,1,0);
  screenCourts(scene,camera,sun,{root,studio:{workshop:{section}},
    mainHallInteriorGroup:new T.Group(),mainHallExteriorGroup:new T.Group(),mainHallExteriorMats:[mat]},plants);
  const draw=()=>{
    scene.updateMatrixWorld();
    scene.onBeforeRender({} as T.WebGLRenderer,scene,camera,shape,mat,root);
    const vp=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    return tree.intersectsFrustum(new T.Frustum().setFromProjectionMatrix(vp));
  };
  expect(draw()).toBe(false);
  section.set(0,-1,6.92,.17);
  expect(draw()).toBe(true);
  section.w=0;
  expect(draw()).toBe(false);
  const p=camera.projectionMatrix.elements;
  p[6]=.627;p[10]=-.63;p[14]=-3.78;
  expect(draw()).toBe(true);
  shape.dispose();mat.dispose();sun.dispose();
});

test("a screen joined to the coffered ceiling blocks only rays intersecting real wood",()=>{
  const eye=new T.Vector3();
  const wall=new Wall(false,-6,-5.91,5.91,1.13,9.46,()=>true,.858);
  const back=new Wall(false,-6,-5.91,5.91,1.13,9.46,()=>true);
  let seed=15637,extension=0;
  const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<220;i++){
    eye.set(roll()*21-10.5,roll()*12,roll()*33-11);
    if(!wall.project(eye,.61))continue;
    back.project(eye,.61);
    for(let j=0;j<133;j++){
      const x0=roll()*28-14,z0=roll()*63-58,y0=roll()*19-2;
      const x1=x0+roll()*6,z1=z0+roll()*10,y1=y0+roll()*10;
      if(!wall.hides(x0,x1,y0,y1,z0,z1))continue;
      if(!back.hides(x0,x1,y0,y1,z0,z1))extension++;
      for(const x of [x0,x1])for(const y of [y0,(y0+y1)*.5,y1])for(const z of [z0,z1]){
        const at=(a:number,b:number,t:number)=>a+(b-a)*t;
        const u=(-6-eye.z)/(z-eye.z),v=(9.46-eye.y)/(y-eye.y);
        if(u>0&&u<1&&Math.abs(at(eye.x,x,u))<=5.91&&at(eye.y,y,u)>=1.13&&at(eye.y,y,u)<=9.46)continue;
        if(v>0&&v<1&&Math.abs(at(eye.x,x,v))<=5.91&&at(eye.z,z,v)>=-6&&at(eye.z,z,v)<=.858)continue;
        throw Error("An open ray was culled");
      }
    }
  }
  expect(extension).toBeGreaterThan(120);
  wall.project(eye.set(0,9.06,-2),.61);
  expect(wall.hides(0,1,13,15,-12,-10)).toBe(false);
  wall.project(eye.set(6.4,3,4),.61);
  expect(wall.hides(0,1,17,20,-18,-11)).toBe(false);
});
