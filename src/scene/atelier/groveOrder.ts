import * as T from "three";
import {pineTree} from "./pineTree";
import {pineSprays} from "./pineSprays";
import {pinePigment} from "./pineSkin";
import {bambooBed} from "./bamboo";
import type {Carver} from "./carver";
import {magnoliaTree} from "./yulanTree";
import {magnoliaBlossoms,winterMagnolias} from "./yulanFlowers";
import {magnoliaLeaves} from "./yulanCrown";
import {crownLight,fillLight} from "./yulanLight";

type Indices=Uint16Array|Uint32Array;
type Shape={
  position:Float32Array;
  normal:Int16Array;
  color:Uint16Array;
  surface:Uint16Array;
  index:Indices;
  horizon:Indices;
  sphere:[number,number,number,number];
};
export interface GroveOrder{
  grove:"yulan";
  trunk:Shape;
  leaf:Shape;
  flower:Shape;
  bud:Shape;
  spring:Uint8Array;
  summer:Uint8Array;
}

// Build these surfaces only once, while the visitor is still arriving.
// Transfer the packed streams rather than copying the modeller's arrays.
// The local path uses the same packing, bounds and triangle order.
function pack({tree,far}:{tree:Carver,far:number[]}):Shape{
  const g=tree.geometry(true);
  const a=g.attributes;
  const {center:c,radius:r}=g.boundingSphere!;
  const horizon=tree.count<65535?new Uint16Array(far):new Uint32Array(far);
  return {position:a.position.array as Float32Array,normal:a.normal.array as Int16Array,
    color:a.color.array as Uint16Array,surface:a.surface.array as Uint16Array,
    index:g.index!.array as Indices,horizon,sphere:[c.x,c.y,c.z,r]};
}
function lit({tree,far}:{tree:Carver,far:number[]},density:number){
  const light=crownLight();
  fillLight(light,tree,density);
  return {mesh:pack({tree,far}),field:light.image.data as Uint8Array};
}
export function growMagnolias():GroveOrder{
  const specimen=magnoliaTree();
  const trunk=pack(specimen);
  const {tips}=specimen;
  const {mesh:flower,field:spring}=lit(magnoliaBlossoms(tips),.489);
  const {mesh:leaf,field:summer}=lit(magnoliaLeaves(tips),.648);
  const bud=pack(winterMagnolias(tips));
  return {grove:"yulan",trunk,leaf,flower,bud,spring,summer};
}

// Branch frames are stored as columns followed by a single ripeness flag.
// A structured clone does not retain methods on Matrix4 objects.
export interface EvergreenOrder {
  grove:"evergreen";
  timber:Shape;
  needles:Shape;
  bamboo:Shape;
  pineLight:Uint8Array;
  caneLight:Uint8Array;
  plates:ReturnType<typeof pinePigment>;
  sockets:Float64Array;
}

export function growEvergreens():EvergreenOrder{
  const w=pineTree(),s=pineSprays(w.tufts),b=bambooBed();
  const sockets=new Float64Array(17*w.frames.length);
  w.frames.forEach(({frame,green},i)=>{
    frame.toArray(sockets,17*i);
    sockets[17*i+16]=Number(green);
  });
  const forest=crownLight(),canes=crownLight();
  fillLight(forest,s.tree,.224,5,.225);
  fillLight(canes,b.tree,.463,4.35,.2);
  return {
    grove:"evergreen",timber:pack(w),needles:pack(s),bamboo:pack(b),
    pineLight:forest.image.data as Uint8Array,caneLight:canes.image.data as Uint8Array,
    plates:pinePigment(),sockets
  };
}

export function pineSockets({sockets}:EvergreenOrder){
  return Array.from({length:sockets.length/17},(_,j)=>({
    frame:new T.Matrix4().fromArray(sockets,17*j),
    green:sockets[17*j+16]===1
  }));
}
export type GardenParcel=GroveOrder|EvergreenOrder;
export function gardenBuffers(g:GardenParcel){
  const models=g.grove==="yulan"?[g.trunk,g.leaf,g.flower,g.bud]:[g.timber,g.needles,g.bamboo];
  const maps=g.grove==="yulan"?[g.spring,g.summer]:[g.pineLight,g.caneLight,g.plates,g.sockets];
  const streams=models.flatMap(b=>
    [b.position,b.normal,b.color,b.surface,b.index,b.horizon]);
  return [...streams,...maps].map(a=>a.buffer as ArrayBuffer);
}
export function unpackTree(part:Shape){
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.BufferAttribute(part.position,3));
  g.setAttribute("normal",new T.BufferAttribute(part.normal,3,true));
  g.setAttribute("color",new T.Float16BufferAttribute(part.color,3));
  g.setAttribute("surface",new T.Float16BufferAttribute(part.surface,3));
  g.setIndex(new T.BufferAttribute(part.index,1));
  const [x,y,z,r]=part.sphere;
  g.boundingSphere=new T.Sphere(new T.Vector3(x,y,z),r);
  const far=new T.BufferGeometry();
  for(const name of ["position","normal","color","surface"])far.setAttribute(name,g.getAttribute(name));
  far.setIndex(new T.BufferAttribute(part.horizon,1));
  return {g,far};
}
