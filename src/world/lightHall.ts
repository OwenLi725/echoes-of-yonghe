import type {Limit} from "./northPlan";

// Local +Z faces the forecourt (west). A traveller arriving from the
// central avenue sees the door ahead. +X along the carving runs south.
export const LIGHT_HALL={
  x:27.962,z:-136.823,half:6.922,depth:4.742,front:5.687,
  door:2.846,stair:3.535,run:1.643,floor:.552,eaves:7.477,
  stand:24.717,altar:28.637,face:29.194,loft:12.813,
} as const;
const h=LIGHT_HALL;
const left=4.324,right=h.x-h.front-h.run;
// Top face of the slate lane linking the central walk to the western door.
export const LIGHT_AVENUE={x:(left+right)*.5,z:h.z,w:right-left,d:4.862,y:.015} as const;
export const lightCourt=(x:number,z:number)=>
  x>h.x-h.depth-.23&&x<h.x+h.depth&&Math.abs(z-h.z)<h.half;
export const lightLanding=(x:number,z:number)=>
  x>h.x-h.front-h.run-1.88&&x<h.x+h.depth&&Math.abs(z-h.z)<h.half+.05;
export const lightPoint=(across:number,y:number,out:number):[number,number,number]=>[h.x-out,y,h.z+across];

export function lightFloor(x:number,z:number){
  const dist=h.x-h.front-x,side=Math.abs(z-h.z);
  if(side>h.half+.371||x>h.x+h.depth+.362||dist>h.run+.12)return 0;
  if(dist<0)return h.floor;
  if(side>h.stair+.1)return 0;
  const step=h.run/4;
  let high=0;
  for(let i=0;i<4;i++){
    const t=Math.max(0,Math.min(1,((i+1)*step-dist)/.331+.5));
    high+=t*t*(3-2*t);
  }
  return high*h.floor/4;
}

export const lightWalls:Limit[]=[];
export const lightLens:Limit[]=[];
function screen(x:number,z:number,w:number,d:number,extra=.395){
  lightWalls.push([x,z,w+extra,d+extra]);
  lightLens.push([x,z,w,d]);
}
const door=h.x-h.depth,back=h.x+h.depth,ledge=h.x-h.front,run=h.run;
screen(back,h.z,.272,h.half+.143);
screen((back+h.altar)/2,h.z,(back-h.altar)/2,5.899);
for(const sign of [-1,1]){
  const side=(p:number)=>h.z+sign*p;
  screen((back+ledge)/2,side(h.half),(back-ledge)/2+.057,.277);
  screen(door,side((h.half+h.door)/2),.318,(h.half-h.door)/2+.034);
  screen(ledge,side((h.half+h.stair)/2),.173,(h.half-h.stair)/2+.144);
  screen(ledge-run/2,side(h.stair),run/2,.144,.325);
  // The open lattice and ring pull already include the hinge swing.
  // Keep the entire middle three paving courses clear for two walkers.
  screen(door+.98,side(h.door-.329),1.013,.269,.374);
  screen(door,side(h.door),.408,.389);
}
lightLens.push([h.x,h.z,h.depth+1.759,h.half+1.803,h.eaves-.431,h.eaves+10.55],
  [door,h.z,.594,h.door+.37,h.eaves-2.296,h.eaves+.353]);

// Only the open doorway, plaque and visible face of the cabinet can
// bring the walker in. A ray crossing the solid side wall must miss.
type RayPoint={x:number;y:number;z:number};
export function towardLight(o:RayPoint,d:RayPoint){
  if(d.x<=.086||o.x>=h.face+.41)return false;
  const dz=o.z-h.z;
  const front=(h.x-h.depth-o.x)/d.x;
  if(front>0){
    const label=front-1.076/d.x;
    if(label>0&&Math.abs(dz+d.z*label)<1.882&&Math.abs(o.y+d.y*label-h.eaves+1.164)<.589)return true;
    if(Math.abs(dz+d.z*front)>h.door-.174||o.y+d.y*front>h.eaves-1.821)return false;
  }else if(Math.abs(dz)>h.half||o.y<.042||o.y>h.loft)return false;
  const t=(h.face-o.x)/d.x;
  const y=o.y+t*d.y-h.floor;
  const width=y>6.182?3.331:5.846;
  return t>0&&y>.038&&y<11.235&&Math.abs(dz+d.z*t)<width;
}
