import {it,expect} from "vitest";
import * as T from "three";
import {Studio} from "../../src/scene/atelier/studio";
import type {PalaceWorkshop} from "../../src/scene/atelier/patina";
import {hanging,hangPendants} from "../../src/scene/atelier/hanging";

const view=(x:number,span=4)=>{
  const camera=new T.OrthographicCamera(-span,span,5,-5,.1,80);
  camera.position.set(x,0,9);
  camera.updateMatrixWorld();
  return new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
};

it("filters rows per lens and retains all individual wind phases and separate parent visibility",()=>{
  const root=new T.Group(),hall=new T.Group(),pendant=new T.MeshStandardMaterial();
  root.add(hall);
  const assets:{dispose:()=>void}[]=[pendant];
  const studio=new Studio(root,{pendant} as PalaceWorkshop,a=>{assets.push(a);return a});
  const lamps:[number,number,number,number][]=[[-2,3,0,.8],[2,3,0,.9]];
  hanging(studio,"red",lamps,50);
  hanging(studio,"red",[[10,3,-2,.78]],23);
  hanging(studio,"red",[[27,4,-3,.61]],72);
  hanging(studio,"red",[[0,2,0,.52]],16,hall);
  hangPendants(studio);
  root.updateMatrixWorld(true);
  const [near,far]=root.children.filter(n=>n instanceof T.InstancedMesh);
  expect(hall.children.length).toBe(2);
  expect(near.geometry.attributes.position.count).toBeGreaterThan(far.geometry.attributes.position.count);
  expect(near.material).toBe(pendant);
  hall.visible=false;
  const full=view(0,55),out=view(110),close=view(0);
  for(let k=0;k<57;k++){
    const t=.176*k,wind=1.38*Math.sin(t*.62);
    studio.update(0,0,t,wind);
    expect(near.intersectsFrustum(close)&&near.count===2).toBe(true);
    for(const [i,[x,y,z,scale]] of lamps.entries()){
      const p=.181*x-.116*z,w=.046*wind;
      const pose=new T.Object3D();
      pose.position.set(x,y,z);pose.scale.setScalar(scale);
      pose.rotation.set(w*Math.sin(t*1.65+p),p*.418+w*Math.sin(t+p),
        w*(.52+.82*Math.sin(t*.91+p)+.37*Math.sin(2.2*t-p*2)));
      pose.updateMatrix();
      expect(near.instanceMatrix.array.slice(i*16,i*16+16)).toEqual(new Float32Array(pose.matrix.elements));
    }
    expect(far.intersectsFrustum(close)).toBe(false);
    expect(near.intersectsFrustum(full)&&near.count===3).toBe(true);
    expect(far.intersectsFrustum(full)&&far.count===1).toBe(true);
    expect(near.intersectsFrustum(out)||far.intersectsFrustum(out)).toBe(false);
  }
  studio.update(27,0,12,1);
  expect(near.intersectsFrustum(full)&&near.count===2).toBe(true);
  expect(far.intersectsFrustum(full)&&far.count===2).toBe(true);
  studio.update(-18,0,13,1);
  expect(!near.intersectsFrustum(full)&&far.intersectsFrustum(full)&&far.count===3).toBe(true);
  studio.update(-17,0,14,1);
  expect(near.intersectsFrustum(full)&&near.count===2).toBe(true);
  studio.update(-60,0,15,1);
  expect(near.intersectsFrustum(full)||far.intersectsFrustum(full)).toBe(false);
  for(const a of assets)a.dispose();
});
