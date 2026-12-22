import type {CastingBench} from "./castingBench";
import * as T from "three";
import {FRONT,measure,ICONS,carveIcon,type Icon} from "./northSculpture";
import baked from "../assets/palace/occlusion.bin?url&inline";
import {NORTH,INNER,type CarvingSite} from "../world/northPlan";
import {gilt,type sanctumTextures} from "./gilt";
import {galleryFigure} from "./castingDistance";
import {nimbus} from "./threeAges";
import {Studio} from "./atelier/studio";
export {INNER,type CarvingSite} from "../world/northPlan";

let aoData:string;
export function iconGeometry(icon:Icon,detail=1,castings?:CastingBench){
  const geo=castings?.take(icon,detail)??carveIcon(icon,detail);
  if(detail!==1)return geo;
  const bytes=aoData??=atob(baked.slice(baked.indexOf(",")+1));
  const read=(off:number)=>bytes.charCodeAt(off)+bytes.charCodeAt(off+1)*256+bytes.charCodeAt(off+2)*65536;
  const i=ICONS.indexOf(icon);
  const start=read(i*4),end=i===ICONS.length-1?bytes.length:read((i+1)*4);
  const colors=geo.getAttribute("patina");
  if(end-start!==colors.count)throw new Error("Rebake the light field for "+icon);
  for(let j=0;j<colors.count;j++){
    const u=bytes.charCodeAt(start+j)/255;
    colors.setZ(j,colors.getZ(j)*(.225+.824*u*u));
  }
  return geo;
}

export function scaleOf(site:CarvingSite){
  const {base,top}=measure[site.icon];
  return site.size/(base-top);
}

export function northernIcons(studio:Studio,assets:ReturnType<typeof sanctumTextures>,castings?:CastingBench){
  const disk=nimbus(assets.torana,studio.track);
  const finishes:T.ShaderMaterial[]=[];
  for(const site of INNER){
    const {icon,x,seat,size,halo,epoch}=site,m=measure[icon];
    const h=NORTH.find(q=>q.id===site.court)!;
    const z=h.z+site.z,y=h.floor+seat,S=scaleOf(site);
    const field=new T.Group();field.name=site.title;
    field.position.set(x,y,z);
    field.rotation.y=x?-.085*epoch:0;
    studio.root.add(field);
    const mat=studio.track(gilt(assets.relief,epoch,studio.workshop.textile));
    finishes.push(mat);
    const levels=new T.LOD();field.add(levels);
    for(const full of [true,false]){
      const sculpture=new T.Mesh(studio.track(iconGeometry(icon,full?1:.339,castings)),mat);
      sculpture.position.y=(m.base-FRONT)*S;
      sculpture.scale.setScalar(S);
      sculpture.name=site.title+(full?"":" · distant");
      const threshold=size>10?29.31:size>5?17.6:11.51;
      levels.addLevel(sculpture,full?0:threshold,.096);
      if(full)studio.gallery.add(sculpture,studio.track(galleryFigure(sculpture.geometry)),
        x,z,y,y+size,Math.sqrt(size*(size>10?5.3:4.2)));
    }
    const ring=disk.clone();
    ring.position.set(0,(m.base-m.eye)*S,-167*S);
    ring.scale.setScalar(halo);field.add(ring);
    studio.limit(field,x,z,size>10?62:46);
  }
  studio.onMove(()=>{
    for(const material of finishes){
      material.uniforms.evening.value=studio.workshop.afterglow;
      material.uniforms.lamps.value=.41+.353*studio.workshop.afterglow;
    }
  });
}
