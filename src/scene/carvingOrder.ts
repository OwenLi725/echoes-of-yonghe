import {BufferAttribute,BufferGeometry,Sphere,Vector3} from "three";
import {castingPanels,setCastingPanels,type Epoch,type Patch} from "./bronzeSculpture";
import type {Icon} from "./northSculpture";
import type {Standing} from "./standingBronzes";

export type Figure=Epoch|Icon|Standing|"gate";
export interface Casting{
  name:Figure;
  detail:number;
  position:Float32Array;
  normal:Float32Array;
  patina:Float32Array;
  uv:Float32Array;
  index:Uint16Array|Uint32Array;
  sphere:[number,number,number,number];
  panels:Patch[];
}

// Transfer the four actual vertex streams. Lighting is applied by the
// caller to the original patina order, including both sides of each seam.
export function wrapCasting(name:Figure,detail:number,g:BufferGeometry):Casting{
  const {center:c,radius:r}=g.boundingSphere!;
  const stream=(key:string)=>g.getAttribute(key).array as Float32Array;
  return {name,detail,position:stream("position"),normal:stream("normal"),
    uv:stream("uv"),patina:stream("patina"),index:g.index!.array as Uint16Array|Uint32Array,
    sphere:[c.x,c.y,c.z,r],panels:castingPanels(g)??[]};
}

export function openCasting(data:Casting){
  const g=new BufferGeometry();
  g.setAttribute("position",new BufferAttribute(data.position,3));
  g.setAttribute("uv",new BufferAttribute(data.uv,2));
  g.setAttribute("patina",new BufferAttribute(data.patina,3));
  g.setIndex(new BufferAttribute(data.index,1));
  g.setAttribute("normal",new BufferAttribute(data.normal,3));
  const [x,y,z,r]=data.sphere;
  g.boundingSphere=new Sphere(new Vector3(x,y,z),r);
  setCastingPanels(g,data.panels);
  return g;
}
