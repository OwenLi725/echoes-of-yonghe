import * as T from "three";
import type {Form} from "../rituals/cloudScroll";
import type {ArchitectureBuildResult} from "./architectureBuilder";
import {PortraitPlate} from "./atelier/portraitPlate";

export function impressions(renderer:T.WebGLRenderer,cabinet:ArchitectureBuildResult["cabinet"],forms:Form[]){
  if(renderer.getContext().isContextLost())throw Error("Light unavailable");
  const overlay=new T.Scene();
  const matrix=new T.Group();
  matrix.position.copy(cabinet.root.position);
  matrix.rotation.copy(cabinet.root.rotation);
  overlay.add(matrix);
  const grain=new PortraitPlate();
  const clear=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha();
  const sheet=new Map<Form,HTMLCanvasElement>();
  const capacity=Math.min(2048,renderer.capabilities.maxTextureSize);
  try{
    renderer.setClearColor(0,0);
    for(const form of forms){
      // Print the original close carving on an independent plate. Do
      // not switch the live mesh or borrow a frame from the moving view.
      const object=cabinet.specimens.get(form)!;
      const {daylight,lit,ray,clock}=object.material.uniforms;
      const instant=clock.value;
      const sun=daylight.value.clone(),tone=lit.value.clone(),lamp=ray.value.clone();
      matrix.add(object);
      try{
        clock.value=0;
        daylight.value.set(0,0);lit.value.set(.323,-1);ray.value.set(0,0,0,0);
        overlay.updateMatrixWorld();
        const extents=new T.Box3().setFromObject(object,true);
        const size=extents.getSize(new T.Vector3()),center=extents.getCenter(new T.Vector3());
        const w=size.z*.512,h=size.y*.512;
        const cam=new T.OrthographicCamera(-w,w,h,-h,.022,10);
        cam.position.copy(center);cam.position.x-=5;
        cam.lookAt(center);
        cam.updateProjectionMatrix();cam.updateMatrixWorld();
        const image=document.createElement("canvas");
        const density=Math.min(capacity,forms.length===1?2048:form==="earth"?2048:1472)/Math.max(w,h);
        image.width=Math.round(w*density);image.height=Math.round(h*density);
        grain.expose(renderer,overlay,cam,image);
        const pixels=image.getContext("2d")!.getImageData(0,0,image.width,image.height).data;
        let filled=false,clear=false;
        for(let i=3;i<pixels.length&&!(filled&&clear);i+=4*233){
          if(pixels[i]>193)filled=true;
          if(pixels[i]===0)clear=true;
        }
        if(!filled||!clear)throw Error("The impression was incomplete");
        sheet.set(form,image);
      }finally{
        matrix.remove(object);
        clock.value=instant;
        daylight.value.copy(sun);lit.value.copy(tone);ray.value.copy(lamp);
      }
    }
  }finally{
    renderer.setClearColor(clear,alpha);
    grain.dispose();
  }
  return sheet;
}
