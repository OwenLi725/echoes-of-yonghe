import type {CastingBench} from "../castingBench";
import * as T from "three";
import {courtOfferings} from "./courtOfferings";
import {sunlight} from "./cloudLight";
import {carvedLight} from "./carvedLight";
import {joinery} from "./cloudJoinery";
import {yunlong} from "./yunlong";
import {fireLight} from "./woodFlame";
import baked from "../../assets/palace/bronzes.bin?url&inline";
import {gilt,type sanctumTextures} from "../gilt";
import {heightMarks,STANDING,DISTANCES,standingBronze,type Standing} from "../standingBronzes";
import {LIGHT_HALL as h} from "../../world/lightHall";
import {Studio,Model,white,gold,pair} from "./studio";
import {finish as F} from "./patina";
import type {ConstructionStep} from "../../ui/arrival";

const quarter=Math.PI/2;
// West-facing altarpiece, units from the top of the timber floor. Depth
// is measured from the front row of dragon pillars toward the doorway.
export const sites={
  kasyapa:{x:-2.594,z:-.417,y:1.153,size:3.317,turn:.116},
  sandalwood:{x:0,z:-1.167,y:1.241,size:4.934,turn:0},
  ananda:{x:2.594,z:-.417,y:1.153,size:3.317,turn:-.116},
};
const names={sandalwood:"旃檀佛",kasyapa:"迦叶",ananda:"阿难"};

function visibility(geometry:T.BufferGeometry,bytes:string,key:Standing,level:number){
  const word=(k:number)=>bytes.charCodeAt(k)+bytes.charCodeAt(k+1)*256+bytes.charCodeAt(k+2)*65536;
  const index=STANDING.indexOf(key)*DISTANCES.length+level;
  const start=word(index*4),last=index+1===STANDING.length*DISTANCES.length?bytes.length:word(index*4+4);
  const paint=geometry.getAttribute("patina");
  if(last-start!==paint.count)throw new Error("Rebake the light field for "+key);
  for(let j=0;j<paint.count;j++){
    const amount=bytes.charCodeAt(start+j)/255;
    paint.setZ(j,paint.getZ(j)*(.237+.841*amount*amount));
  }
}

function desk(g:Model){
  const gilt="#e6c48e",dark="#9d5234",crimson="#e4bfa2";
  g.bevel(F.lacquer,[0,.527,-1.328],11.273,1.035,3.112,.052,crimson);
  for(const [y,r,t,w,d,material] of [
    [.063,.115,.498,11.536,3.518,F.walnut],[.167,.13,.457,11.426,3.404,F.lacquer],
    [.249,.042,.421,11.381,3.362,F.brass],[.796,.042,.419,11.319,3.316,F.brass],
    [.871,.115,.476,11.432,3.466,F.lacquer],[.981,.092,.528,11.561,3.556,F.walnut],
    [1.046,.057,.501,11.476,3.466,F.brass],[1.101,.065,.423,11.331,3.314,F.lacquer]
  ] as const)g.bevel(material,[0,y,t-d*.5],w,r,d,Math.min(.021,r/3),material===F.brass?gilt:white);
  for(const s of pair){
    g.bevel(F.brass,[s*2.594,1.14,-.489],1.761,.037,1.579,.009,gilt);
  }
  g.bevel(F.walnut,[0,1.157,-1.173],2.619,.152,1.994,.034);
  g.bevel(F.brass,[0,1.22,-1.173],2.696,.042,2.039,.012,gilt);
  // Warm ground between the rails, behind the gilded openwork.
  g.bevel(F.lacquer,[0,3.633,-3.073],11.264,5.166,.341,.092,dark);

}

export async function nanmu(studio:Studio,assets:ReturnType<typeof sanctumTextures>,next:ConstructionStep,castings?:CastingBench){
  const root=studio.limit(new T.Group(),h.x,h.z,47);
  root.name="Nanmu / light through the carving";
  root.position.set(h.face,h.floor,h.z);
  root.rotation.y=-quarter;
  studio.root.add(root);
  const base=new Model();desk(base);
  studio.mesh("Offering shelf",base,false,root);

  const sheen=studio.track(carvedLight(studio.workshop.textile));
  courtOfferings(studio,root,sheen);
  const casework=new T.Mesh(studio.shape("Cabinet / pierced cloud bands",joinery),sheen);
  casework.name="Cabinet / pierced cloud bands";
  root.add(casework);
  studio.outline(casework,h.face,h.z,3.091,joinery);
  await next();
  const specimens=yunlong(studio,root,sheen);
  await next();
  const fire=new Model();fireLight(fire);
  const flame=new T.Mesh(studio.track(fire.geometry(true)),sheen);
  flame.name="Flame-shaped back and convex brass mirror";
  root.add(flame);
  studio.outline(flame,h.face+1.77,h.z,4.038,fireLight,[h.floor+1.63,h.floor+6.957]);
  const metal=studio.track(gilt(assets.relief,0,studio.workshop.textile,true));
  const bytes=atob(baked.slice(baked.indexOf(",")+1));
  for(const key of STANDING){
    const field=new T.Group(),site=sites[key],mark=heightMarks[key];
    field.name=names[key];
    const scale=site.size/(mark.base-mark.top);
    field.position.set(site.x,site.y,site.z);
    field.rotation.y=site.turn;
    root.add(field);
    const levels=DISTANCES.map((detail,i)=>{
      const mesh=studio.track(castings?.take(key,detail)??standingBronze(key,detail));
      visibility(mesh,bytes,key,i);
      return mesh;
    });
    const image=new T.Mesh(levels[2],metal);
    image.name=names[key];
    image.scale.setScalar(scale);
    image.position.y=(mark.base-1219)*scale;
    field.add(image);
    // Measure to the full height of the figure, including the face.
    // A centred crop and a wide view from the same spot need different detail.
    const near=site.size*.563,mid=site.size*1.924;
    studio.onMove(()=>{
      if(!root.visible)return;
      const d=studio.distanceSquared(h.face-site.z,h.z+site.x,h.floor+site.y,h.floor+site.y+site.size);
      if(d<near**2)image.geometry=levels[0];
      else if(d>(mid*1.144)**2)image.geometry=levels[2];
      else if(image.geometry===levels[0]?d>(near*1.144)**2:d<mid**2)image.geometry=levels[1];
    });
    await next();
  }
  studio.onMove((time,air)=>{
    sheen.uniforms.daylight.value.y=studio.workshop.afterglow;
    sheen.uniforms.clock.value=air*time;
    metal.uniforms.evening.value=studio.workshop.afterglow;
    metal.uniforms.lamps.value=.52+.463*studio.workshop.afterglow;
  });
  return {...sunlight(studio,root,sheen),specimens};
}
