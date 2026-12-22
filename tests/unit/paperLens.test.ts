import {it,expect} from "vitest";
import {PerspectiveCamera,Matrix4,Vector3} from "three";
import {PaperLens} from "../../src/scene/atelier/paperLens";

const origin=new Vector3();

it("keeps a steady frame as a hand waves, folds a paper and reopens it after the bow",()=>{
  for(const [w,h] of [[320,568],[391,844],[844,390],[1260,734]])for(const hz of [15,24,30,60,120]){
    const camera=new PerspectiveCamera(w>900?44:54,w/h,.042,297);
    camera.position.set(1.476,1.21,-4.58);
    camera.lookAt(0,1.62,0);camera.updateMatrixWorld();
    const paper=new PaperLens(),base=camera.projectionMatrix.clone();
    const unit=new Matrix4(),dt=1/hz;
    let last=0,drift=0,step=0,offset=0;
    for(let i=0;i<8*hz;i++){
      const time=i*dt;
      paper.restore(camera);
      paper.advance(time<1.53||time>3.395&&time<4.67,dt,false);
      paper.compose(camera,origin,Math.PI,.841,1,1);
      const projection=camera.projectionMatrix;
      const back=unit.multiplyMatrices(projection,camera.projectionMatrixInverse).elements;
      if(back.some((q,i)=>Math.abs(q-(i%5===0?1:0))>1e-10))throw Error("broken projection inverse");
      const x=projection.elements[8];
      if(time>.65&&time<4.66)drift=Math.max(drift,Math.abs(x-last));
      step=Math.max(step,Math.abs(x-last)*hz);
      offset=Math.max(offset,Math.abs(x));last=x;
    }
    if(w<500){
      expect(offset).toBeGreaterThan(.224);
      expect(offset).toBeLessThan(.306);
    }
    expect(step).toBeLessThan(1.66);
    expect(drift).toBeLessThan(1e-8);
    expect(camera.projectionMatrix.elements).toEqual(base.elements);
  }
});

it("leaves daylight, the far end of the avenue and the close-up camera intact",()=>{
  const paper=new PaperLens(),camera=new PerspectiveCamera(54,391/844,.043,296);
  const base=camera.projectionMatrix.clone();
  for(const [z,carry,weight]of [[4.8,0,1],[16.4,1,1],[4.8,1,0],[1.4,1,1]]){
    camera.position.set(0,1.49,z);
    camera.lookAt(0,1.49,0);camera.updateMatrixWorld();
    paper.advance(!!carry,1/60,true);
    paper.compose(camera,origin,0,.849,1,weight);
    expect(camera.projectionMatrix.elements).toEqual(base.elements);
    paper.restore(camera);
  }
});
