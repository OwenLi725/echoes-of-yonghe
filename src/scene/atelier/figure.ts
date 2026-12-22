import type {BufferGeometry} from "three";
import {dress, arms, slippers, selectDyes} from './tailor';
import {makePortrait} from "./porcelain";
import type {AvatarPublicLook as Look, NpcRigKind, ResidentRole} from "../../types/sanctuary";
import {Carver} from "./carver";
import {broom} from "./broom";

import {crafts} from "./crafts";
import {roundGrips} from "./knuckles";
import {finishPins} from "./hairpin";
import {fingerBones} from "./fingers";

export type Role = NpcRigKind | ResidentRole | "chorister" | "tea_host";
export const pivots:[string,number,number,number,number][]=[
  ["hips",-1,0,1,0], ["spine",0,0,1.064,0], ["chest",1,0,1.32,0],
  ["head",2,0,1.625,0],["locks",3,0,2.16,-.32],
  ["shoulderL",2,.219,1.471,0],["elbowL",5,.276,1.151,.018],["palmL",6,.283,.851,.067],
  ["shoulderR",2,-.219,1.471,0],["elbowR",8,-.276,1.151,.018],["palmR",9,-.283,.851,.067],
  ["thighL",0,.118,.963,0],["kneeL",11,.118,.521,.013],["ankleL",12,.118,.107,0],
  ["thighR",0,-.118,.963,0],["kneeR",14,-.118,.521,.013],["ankleR",15,-.118,.107,0],
  ["sash",0,0,1.023,-.178],["pendant",3,-.346,2.231,.314],
  ["robe",0,0,1.03,0],["handle",10,-.275,.742,.089],
  ["tips",4,0,1.71,-.488],["silk",3,0,2.234,-.453],
  ["itemL",7,.283,.745,.083],["itemR",10,-.283,.745,.083],
  ...fingerBones,["straw",20,-.275,-.086,.089],
  ["cutting",23,.283,.745,.083],
  ["second chain",3,-.335,2.246,.402],["second drop",3,.207,2.217,-.429],
  ["left earring",3,-.406,1.805,.011],["right earring",3,.406,1.805,.011],
];

export const monkRole=(role?:Role)=>role==="sweeping_monk"||role==="abbot_master"||role==="chorister"||role==="keeper";
const sides=[-1,1] as const;

function implement(g:Carver,role?:Role){
  if(role==="sweeping_monk"||role==="gardener")broom(g);
  else crafts(g,role);
}

// Two draw ranges share a single vertex buffer, from dark cuff to
// fingernail. An open palm and a grip never overlap in the same draw.
type Sleeves={near:BufferGeometry,far:BufferGeometry};
export function makeWalker(look:Look,simple=false,role?:Role,distant?:BufferGeometry,wet?:Sleeves,gathered=false,formal=false){
  const g=new Carver(true,simple,distant?[]:undefined),p=selectDyes(look,role,monkRole(role));
  if(wet)arms(g,-1,look,p,role);
  const start=g.index.length,away=g.distanceIndex?.length??0;
  if(role!=="chorister")for(const s of sides)slippers(g,p,look,s);
  dress(g,p,look,role);
  // Keep the resident’s own colours, embroidery and face when they put
  // down a brush or a broom to stand for a photograph.
  if(!wet)arms(g,-1,look,p,role,false,gathered,formal);
  arms(g,1,look,p,role,false,false,formal);
  if(!formal)implement(g,role);
  makePortrait(g,look,role,monkRole(role));
  const end=g.index.length,last=g.distanceIndex?.length??0;
  if(wet)arms(g,-1,look,p,role,true);
  const shape=g.geometry(true);
  finishPins(g,shape);
  roundGrips(g,shape);
  shape.boundingSphere!.center.set(0,1,0);
  shape.boundingSphere!.radius=1.974;
  if(distant&&g.distanceIndex){
    for(const name in shape.attributes)distant.setAttribute(name,shape.attributes[name]);
    distant.setIndex(g.distanceIndex);
    distant.boundingSphere=shape.boundingSphere;
  }
  if(wet){
    const split=(dry:BufferGeometry,rain:BufferGeometry,from:number,until:number)=>{
      for(const name in dry.attributes)rain.setAttribute(name,dry.attributes[name]);
      rain.setIndex(dry.index);
      rain.boundingSphere=dry.boundingSphere;
      dry.setDrawRange(0,until);
      rain.setDrawRange(from,dry.index!.count-from);
    };
    split(shape,wet.near,start,end);
    if(distant)split(distant,wet.far,away,last);
  }
  return shape;
}
