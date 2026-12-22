import {Matrix4,Vector3} from "three";
import type {P} from "./carver";

export const procession=["rider","dragon","phoenix","lion","skyHorse","seaHorse","suanni","fish"] as const;
export type Companion=typeof procession[number];
export type Ornament=Companion|"chiwen"|"eave"|"drip";
export interface RidgeMark {piece:Ornament;frame:Matrix4}

export function mount(mark:RidgeMark[],piece:Ornament,x:number,y:number,z:number,yaw:number,s:number,tilt=0){
  const frame=new Matrix4().makeRotationY(yaw);
  if(tilt)frame.multiply(new Matrix4().makeRotationX(tilt));
  frame.scale(new Vector3(s,s,s)).setPosition(x,y,z);
  mark.push({piece,frame});
}

// g.place() and the galleries both turn the roof after fitting the hips.
// Transform the sockets with the same matrix as the clay underneath.
export function setRoof(mark:RidgeMark[],first:number,rotation:Matrix4,x:number,y:number,z:number,scale=1,reflect=false){
  if(first===mark.length)return;
  const transform=rotation.clone().scale(new Vector3(reflect?-scale:scale,scale,scale)).setPosition(x,y,z);
  for(let i=first;i<mark.length;i++){
    const m=mark[i].frame.premultiply(transform);
    // Each beast is bilaterally symmetric about its direction of travel.
    // Keep positive determinants even when the original pavilion is mirrored.
    if(reflect)m.scale(new Vector3(-1,1,1));
  }
}

// The rider sits next to the upturned tip, looking away from the crown.
// Measure the spacing along the run, including the break at a gable.
// A short hip takes smaller pieces, never a row compressed along one axis.
export function train(mark:RidgeMark[],on:(t:number)=>P,inner:number,size:number,count:3|5|7){
  const [a,,b]=on(inner),[x,,z]=on(1);
  const reach=Math.hypot(x-a,z-b),yaw=Math.atan2(x-a,z-b);
  const pitch=1.213;
  const scale=Math.min(size,reach/(1.481+count*pitch));
  const unit=(1-inner)/reach*scale;
  for(let i=0;i<=count;i++){
    const t=1-(.726+i*pitch)*unit;
    const [u,h,v]=on(t);
    const slope=(on(t+.31*unit)[1]-on(t-.31*unit)[1])/(.62*scale);
    // A wedge of clay levels the saddle when the roof turns steeply
    // upwards. Preserve some tilt in the figures against the skyline.
    const tilt=Math.atan(slope);
    const reduce=Math.min(.184,Math.abs(tilt)*.56)*Math.sign(tilt);
    mount(mark,procession[i],u,h,v,yaw,scale,reduce-tilt);
  }
}
