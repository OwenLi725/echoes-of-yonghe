// Site coordinates use east as +x, north as -z. Each tower is drawn in
// joiner's coordinates, with +z looking out of its doors into the court.
export type TowerKind="bell"|"drum";
export const deck=4.194;
export const headRadius=.904;
export const drumHeight=5.512;
export const faceZ=.614;
export const postHeight=7.129;
export type Triple=[number,number,number];

export function tower(kind:TowerKind) {
  const sign=kind==="bell"?1:-1;
  const x=sign*16.2,z=1.2;
  return {
    x,z,angle:-sign*Math.PI/2,sign,kind,
    doorstep:{x:11.82*sign,z},
    bounds:{hw:3.22,hd:3.03,dz:0},
    place([a,b,c]:Triple):Triple{return [x-sign*c,b,z+sign*a]},
    local([a,b,c]:Triple):Triple{return [sign*(c-z),b,sign*(x-a)]},
    lens:[x,z,2.96,2.98,0,8.62] as const
  };
}
export const EAST_BELL=tower("bell");
export const WEST_DRUM=tower("drum");
export const belfries=[EAST_BELL,WEST_DRUM] as const;
