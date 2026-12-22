import type {CastingBench} from "../castingBench";
import * as T from "three";
import {galleryFigure} from "../castingDistance";
import {carveBudai} from "../gateSculpture";
import baked from "../../assets/palace/welcome.bin?url&inline";
import {GATE,WELCOME_Z} from "../../world/gatePlan";
import {gilt,type sanctumTextures} from "../gilt";
import type {Studio} from "./studio";

export function seatedGeometry(detail:number,castings?:CastingBench){
  const geometry=castings?.take("gate",detail)??carveBudai(detail);
  if(detail!==1)return geometry;
  const bytes=atob(baked.slice(baked.indexOf(",")+1));
  const tint=geometry.getAttribute("patina");
  if(bytes.length!==tint.count+4)throw new Error("Rebake the gate light field");
  for(let i=0;i<tint.count;i++){
    const v=bytes.charCodeAt(4+i)/255;
    tint.setZ(i,tint.getZ(i)*(.259+.798*v*v));
  }
  return geometry;
}

export function seatedBudai(studio:Studio,assets:ReturnType<typeof sanctumTextures>,castings?:CastingBench){
  const mat=studio.track(gilt(assets.relief,0,studio.workshop.textile));
  const levels=new T.LOD();
  levels.name="Yonghemen / welcome";
  levels.position.set(0,1.376,WELCOME_Z);
  for(const [detail,range] of [[1,0],[.39,11.978]]){
    const figure=new T.Mesh(studio.track(seatedGeometry(detail,castings)),mat);
    figure.scale.setScalar(.002043);
    levels.addLevel(figure,range,.123);
    if(detail===1)studio.gallery.add(figure,studio.track(galleryFigure(figure.geometry)),
      0,levels.position.z,levels.position.y,levels.position.y+2.45,2.93);
  }
  studio.root.add(levels);
  studio.limit(levels,0,GATE.z,49);
  studio.onMove(()=>{
    mat.uniforms.evening.value=studio.workshop.afterglow;
    mat.uniforms.lamps.value=.558+.336*studio.workshop.afterglow;
  });
}
