import type {AvatarExpression,AvatarPublicLook as Look} from "../../types/sanctuary";
import {getSkinToneHex} from "../../state/avatarStudio";
import type {Role} from "./figure";

export function readsFolio(look:Look){
  return look.body==="petite"||look.expression==="serene"||
    look.body==="tall"&&look.hairColor!=="silver";
}

export function skinPaint(look:Look,role:Role|undefined,monk:boolean){
  if(!monk)return getSkinToneHex(look.skinTone);
  if(role==="abbot_master")return "#dfa477";
  if(role==="chorister"){
    if(look.body==="tall")return look.hairColor==="silver"?"#d39b6c":"#be7349";
    if(look.body==="slim")return "#d88d58";
    if(look.body==="petite")return "#f2bc86";
    return look.outfitColor==="lapis"?"#e1a977":"#efb381";
  }
  if(look.skinTone==="wheat")return role==="keeper"&&look.body==="tall"?"#cd875c":"#d99765";
  return look.body==="petite"?"#f6c898":"#efb683";
}

// Likeness is reconstructed from the ordinary public clothes and face
// choices. There is no second, private identity or random face seed.
type Drawing=readonly [
  smile:number, tilt:number, aperture:number, brow:number, cheeks:number, chin:number, mark:number
];
const drawings:Record<AvatarExpression,Drawing>={
  warmSmile:[.87,0,0,0,0,0,0],
  serene:[.19,-.23,-.46,-.36,-.32,.47,0],
  bright:[1.74,.13,.38,.06,.54,-.5,1],
  aloof:[-.21,.81,-.56,-.48,-.76,.56,2],
  bold:[-.84,.83,-.22,.86,.27,.57,3],
  crescent:[1.31,-.34,-.65,.32,.93,-.46,4],
  dimple:[1.07,.31,.22,-.17,.51,-.37,5],
  intent:[.07,.18,-.82,-.02,-.54,.42,6],
};

// Small departures from the same drawing, in the same order as the face
// chart above. People remain recognisable as they greet and look down.
type Sculpt=readonly [tilt:number,aperture:number,brow:number,cheeks:number,chin:number];
const residents:Partial<Record<Role,Sculpt>>={
  sweeping_monk:[-.25,-.36,.54,.61,-.39],
  abbot_master:[-.37,-.81,1.29,1.13,.47],
  teaGuest:[.57,.24,.73,.27,.35],
  lotusArtist:[-.29,.16,.02,.23,.19],
  beadMaker:[-.59,-.76,.86,.61,.45],
  printer:[.42,-.45,.37,-.46,.56],
  bridgeArtist:[.06,-.04,-.21,-.71,.41],
  neighbour:[-.59,-.71,.78,.85,.66],
  guide:[.42,.1,.33,-.62,.31],
  florist:[-.16,-.29,-.19,.21,.65],
  flute:[-.28,-.11,.23,.43,-.45],
  scribe:[.09,.33,-.12,-.52,.19],
  server:[.16,.18,.17,-.19,-.04],
  joiner:[.13,-.27,.33,.64,.43],
};
const elder:Sculpt=[-.24,-.47,.46,.81,.62];
const neutral:Sculpt=[0,0,0,0,0];

// Spacing and eye width follow the lid in every expression, including a
// full blink. A positive arch lifts the centre, a negative one the tail.
// The last component controls how far the ends of the smile can travel.
type Profile=readonly [spacing:number,span:number,arch:number,mouth:number];
const profiles:Partial<Record<Role,Profile>>={
  sweeping_monk:[.18,-.21,.56,.52],
  abbot_master:[.45,.95,.93,.91],
  teaGuest:[-.32,-.24,-.56,.43],
  lotusArtist:[.22,.04,.62,.27],
  beadMaker:[.18,.54,-.16,.44],
  printer:[-.42,.62,-.91,-.4],
  bridgeArtist:[-.09,.52,.45,.61],
  neighbour:[.53,.1,.76,.44],
  guide:[.08,-.32,-.3,.57],
  florist:[.06,.87,.96,.78],
  flute:[.32,.28,-.73,.42],
  scribe:[-.18,.29,.12,-.57],
  server:[-.42,.47,-.38,-.16],
  joiner:[.56,-.11,-.87,.91],
  pilgrim_gentleman:[.33,-.44,-.38,.35],
};
const original:Profile=[0,0,0,0];
function profile(look:Look,role?:Role):Profile{
  if(role==="chorister"){
    if(look.body==="tall")return look.hairColor==="silver"?[.21,.62,.86,.54]:[-.51,.49,-.63,.67];
    if(look.body==="slim")return [-.39,-.27,.55,-.49];
    if(look.body==="petite")return [.45,-.22,.13,-.25];
    return look.outfitColor==="lapis"?[.08,.12,-.17,.23]:[.56,.33,.79,.78];
  }
  if(role==="keeper")return look.body==="tall"?[-.31,-.23,-.44,.18]:
    look.body==="petite"?[.54,-.25,.25,.27]:[.34,.46,.56,.49];
  if(role==="pilgrim_lady"&&look.hairColor==="silver")return [.47,.82,.39,.61];
  if(role==="pilgrim_lady"&&look.hairStyle==="longFlow")return [.37,.35,.81,-.68];
  return role&&profiles[role]||original;
}

export function likeness(look:Look,role?:Role){
  const d=drawings[look.expression]??drawings.warmSmile;
  const offset:Sculpt=role==="chorister"?(
    look.body==="tall"?(look.hairColor==="silver"?[-.49,-.16,.98,.85,.25]:[.12,-.47,.85,.54,.41]):
    look.body==="petite"?[.079,.083,.15,.65,-.27]:
    look.body==="slim"?[-.33,-.141,.51,-.71,.19]:
    look.outfitColor==="lapis"?[-.05,.177,.13,.103,-.211]:[-.38,-.137,.34,.27,-.23]
  ):role==="keeper"?(
    look.body==="tall"?[.63,-.13,1.18,-.67,.51]:
    look.body==="petite"?[.02,.12,.09,.49,-.2]:[-.32,-.14,.09,.42,.13]
  ):(role==="pilgrim_gentleman"&&look.hairStyle==="shortModern"?[.41,.46,-.28,-.06,-.34]:role&&residents[role])||(look.hairColor==="silver"?elder:neutral);
  const bounded=(n:number)=>Math.max(-1,Math.min(1,n));
  const tilt=bounded(d[1]+offset[0]),aperture=bounded(d[2]+offset[1]),brow=bounded(d[3]+offset[2]);
  const cheeks=bounded(d[4]*.81+offset[3]+(look.body==="slim"?-.23:0));
  const chin=bounded(d[5]+offset[4]);
  return {profile:profile(look,role),smile:d[0],tilt,aperture,brow,cheeks,chin,mark:d[6]};
}
