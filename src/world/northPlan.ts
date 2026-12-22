import type {Icon} from "../scene/northSculpture";
import type {Epoch} from "../scene/bronzeSculpture";
import {LIGHT_HALL,lightCourt,lightFloor,lightLens,lightWalls} from "./lightHall";
import type {ZoneId} from "../types/sanctuary";

export const NORTH_ENTRY=-55.6;
export const NORTH_END=-174.12;
export const WANFU_Z=-158;
export const NORTH_WALL=42.08;
export const BYPASS_X=17.76;
export const BYPASS_HALF=2.86;

export type NorthId="yongyou_hall"|"falun_hall"|"wanfu_pavilion";
export interface Hall{
  id:NorthId;
  name:string;
  z:number;
  halfWidth:number;
  back:number;
  front:number;
  platform:number;
  stairs:number;
  stairWidth:number;
  rises:number;
  floor:number;
  posts:readonly number[];
  inner:number;
  eaves:number;
  ceiling:number;
  altarWidth:number;
  altarFront:number;
  forecourt:number;
}
export const NORTH:readonly Hall[]=[
  {id:"yongyou_hall",name:"永佑殿",z:-74.5,halfWidth:12.26,back:6.44,front:5.76,platform:7.8,stairs:2.64,stairWidth:5.36,rises:6,
    floor:.864,posts:[3.09,7.716,12.26],inner:3.94,eaves:6.42,ceiling:6.61,altarWidth:6.52,altarFront:.27,forecourt:-58.82},
  {id:"falun_hall",name:"法輪殿",z:-112,halfWidth:11.56,back:11.063,front:8.323,platform:9.65,stairs:3.01,stairWidth:5.28,rises:7,
    floor:1.054,posts:[3.48,7.53,11.56],inner:4.862,eaves:8.151,ceiling:10.49,altarWidth:5.25,altarFront:.587,forecourt:-94.68},
  {id:"wanfu_pavilion",name:"萬福閣",z:WANFU_Z,halfWidth:10.84,back:8.63,front:8.56,platform:10.14,stairs:3.42,stairWidth:5.06,rises:8,
    floor:1.248,posts:[3.671,7.305,10.84],inner:5.17,eaves:7.198,ceiling:22.93,altarWidth:5.607,altarFront:1.41,forecourt:-135.24}
];
export interface CarvingSite{
  icon:Icon;
  title:string;
  court:NorthId;
  x:number;
  z:number; // local to court
  seat:number;
  size:number;
  halo:number;
  epoch:Epoch;
}

export const INNER:CarvingSite[]=[
  {icon:"healing",title:"药师佛",court:"yongyou_hall",x:-3.363,z:-2.787,seat:1.124,size:2.74,halo:1.055,epoch:-1},
  {icon:"longevity",title:"无量寿佛",court:"yongyou_hall",x:0,z:-2.956,seat:1.169,size:3.061,halo:1.072,epoch:0},
  {icon:"voice",title:"狮吼佛",court:"yongyou_hall",x:3.363,z:-2.787,seat:1.124,size:2.74,halo:1.047,epoch:1},
  {icon:"teacher",title:"宗喀巴大师",court:"falun_hall",x:0,z:-3.283,seat:1.449,size:6.106,halo:2.047,epoch:0},
  {icon:"standing",title:"白檀弥勒",court:"wanfu_pavilion",x:0,z:-3.661,seat:1.381,size:18,halo:3.493,epoch:0}
];

// The rendering, the woven surface, the two resident pilgrims and
// visitors arriving from the courtyard share these measurements.
export const matRun=1.672,matPile=.018;
export const matSpacing=(h:Hall)=>h.id==="yongyou_hall"?3.33:2.86;
export function prayerMat(h:Hall,side:-1|0|1){
  const x=side*matSpacing(h),z=h.z+h.altarFront+matRun;
  const site=INNER.find(s=>s.court===h.id&&(h.id!=="yongyou_hall"||Math.sign(s.x)===side))!;
  const focus={x:site.x,z:h.z+site.z};
  return {x,z,focus,face:Math.atan2(focus.x-x,focus.z-z)};
}

export const northern=(id:ZoneId):id is NorthId=>id==="yongyou_hall"||id==="falun_hall"||id==="wanfu_pavilion";
export const northernZone=(z:number):NorthId=>z< -126.1?"wanfu_pavilion":z< -89.43?"falun_hall":"yongyou_hall";

// The same surfaces carry walkers, weather and the dressed stones.
export const NORTH_PAVING_HEIGHT=.022;
export const northPaths=[
  ...[-BYPASS_X,BYPASS_X].map(x=>({x,z:-50.62,w:4.085,d:8.44})),
  ...NORTH.map((h,i)=>{
    const start=i===0?-54.98:NORTH[i-1].z-NORTH[i-1].back-2.537,end=h.z+h.platform+h.stairs;
    return {x:0,z:(start+end)/2,w:8.054,d:start-end};
  })
];

export function northFloor(x:number,z:number){
  if(x>19.8)return lightFloor(x,z);
  const u=Math.abs(x);
  for(const h of NORTH){
    const p=z-h.z;
    if(u>h.halfWidth+.86||p< -h.back-.91||p>h.platform+h.stairs+.15)continue;
    if(p<=h.platform){
      const along=.876-Math.abs(p-h.altarFront-matRun);
      if(along<=0)return h.floor;
      const across=.654-Math.min(u,Math.abs(u-matSpacing(h)));
      if(across<=0)return h.floor;
      const t=Math.min(1,Math.min(along,across)/.144);
      return h.floor+matPile*t*t*(3-2*t);
    }
    if(u>h.stairWidth+.11)continue;
    const steps=Math.max(0,Math.min(h.rises,(h.platform+h.stairs-p)*h.rises/h.stairs+.52));
    const t=steps%1;
    return (Math.floor(steps)+t*t*(3-2*t))*h.floor/h.rises;
  }
  return 0;
}

export function enclosedAt(x:number,z:number){
  if(z> -65)return;
  if(lightCourt(x,z))return LIGHT_HALL;
  for(const h of NORTH)if(z>=h.z-h.back&&z<=h.z+h.front+.21&&Math.abs(x)<h.halfWidth)return h;
}

// Shared intervals keep a straight approach through every doorway. The
// walking grid reserves space for a person's shoulders, the lens for glass.
export type Limit=readonly [x:number,z:number,w:number,d:number,base?:number,top?:number];
// A return aisle runs between the teaching seat and the rear wall.
export const TEACHING_SCREEN=5.837;
export const CARVED_HILL={x:0,z:NORTH[1].z-TEACHING_SCREEN-.335,y:NORTH[1].floor+.813,stop:NORTH[1].z-8.888};
export const northWalls:Limit[]=[...lightWalls];
export const northLens:Limit[]=[...lightLens];
export const shrineLimits=new Set<Limit>();
export const northPillars:Array<readonly[number,number,number]>=[];
export const SKY_LINKS=[
  {z:WANFU_Z,x:26.16,w:5.59,d:5.83,eaves:6.721},
  {z:-112.5,x:29.51,w:5.21,d:6.674,eaves:5.833},
] as const;
function masonry(x:number,z:number,w:number,d:number){
  northWalls.push([x,z,w,d]);northLens.push([x,z,w,d]);
}
for(const h of NORTH){
  const l=h.halfWidth,w=h.posts[0];
  masonry(0,h.z-h.back-.212,l+.53,.929);
  const deep=h.id==="falun_hall"?TEACHING_SCREEN:h.back;
  northWalls.push([0,h.z+(h.altarFront-deep)/2,h.altarWidth+.398,(h.altarFront+deep)/2+.364]);
  if(h.id==="falun_hall"){
    masonry(0,h.z-TEACHING_SCREEN-.134,6.218,.489);
    masonry(0,h.z-TEACHING_SCREEN-.756,2.986,.807);
  }
  const altar:Limit=[0,h.z+(h.altarFront-deep)/2,h.altarWidth,(h.altarFront+deep)/2];
  northLens.push(altar);
  shrineLimits.add(altar);
  northLens.push([0,h.z,l+1.53,h.front+1.52,h.eaves-.328,h.ceiling+5.1]);
  for(const s of [-1,1]){
    masonry(s*(l+.12),h.z+(h.platform-h.back)/2,.77,(h.platform+h.back)/2+.294);
    masonry(s*(l+w)/2,h.z+h.front,(l-w)/2+.24,.416);
    // The carved noses project beyond the face. Keep the walker and
    // clothing outside them, and the lens against the stone itself.
    const edge=s*(l+h.stairWidth)/2,breadth=(l-h.stairWidth)/2+.35;
    northWalls.push([edge,h.z+h.platform+.231,breadth,.573]);
    northLens.push([edge,h.z+h.platform,breadth,.389]);
    masonry(s*(h.stairWidth+.13),h.z+h.platform+h.stairs/2,.364,h.stairs/2+.145);
    // Open leaves run almost parallel to the visitor. The bronze handle
    // and free edge extend well past the wall on the room side.
    const doorZ=h.z+h.front-.935;
    northWalls.push([s*(w-.305),doorZ,.506,1.248]);
    northLens.push([s*(w-.316),doorZ,.323,1.03]);
    if(h.id==="yongyou_hall"){
      masonry(s*9.118,h.z-5.837,1.985,.858);
    }else{
      masonry(s*(l-.531),h.z-3.702,.809,3.592);
      if(h.id==="falun_hall")masonry(s*(l-.531),h.z-8.886,.809,1.687);
      if(h.id==="wanfu_pavilion")masonry(s*7.192,h.z-7.031,1.792,1.665);
    }
    for(const x of h.posts){
      northPillars.push([s*x,h.z+h.front,1.224]);
      northLens.push([s*x,h.z+h.front,.426,.426]);
    }
    for(const z of [-h.inner,h.inner-.77]){
      // Retain the path between the first altar and its forward columns.
      const innerAisle=h.id==="yongyou_hall"&&z>0;
      northPillars.push([s*h.posts[1],h.z+z,innerAisle?1.133:1.263]);
      northLens.push([s*h.posts[1],h.z+z,.433,.433]);
    }
    if(h.id==="falun_hall")masonry(s*14.05,h.z,2.78,5.083);
  }
}

masonry(-7.993,NORTH[1].z+1.024,.789,1.939);

for(const s of [-1,1]){
  northLens.push([s*BYPASS_X,-50.8,3.932,1.94,3.91,7.1]);
  for(const side of [-1,1])northWalls.push([s*BYPASS_X+side*2.553,-50.8,.523,1.844]);
  northLens.push([s*NORTH_WALL,-114.78,.423,59.59]);
  for(const wing of SKY_LINKS){
    masonry(s*wing.x,wing.z,wing.w+.33,wing.d+.359);
  }
  for(const t of [-1,1])for(const x of [13.62,17.931]){
    northPillars.push([s*x,WANFU_Z+t*1.621,.862]);
    northLens.push([s*x,WANFU_Z+t*1.621,.31,.31]);
  }
  northLens.push([s*15.51,WANFU_Z,5.11,2.31,6.49,13.27]);
  masonry(s*43.5,-113,1.952,62.64);
}
masonry(0,NORTH_END,43,.677);
northLens.push([0,-50.81,14.9,.352]);
