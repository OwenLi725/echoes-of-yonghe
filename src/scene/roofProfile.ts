/** Shared tile surface, gable infill and sockets for the main hall. Metres in hall space. */
export const mainRoof={
  eave:6.30, z:-37.8, w:14.60, d:11.20, rise:6.219, kick:.928, crown:10.46,
  aperture:.813, across:40, steps:20, shoulder:9,
} as const;

export function tileLevel(rise:number,kick:number,t:number,u:number){
  return rise*Math.pow(1-t,1.55)+kick*Math.pow(t,3.5)*Math.pow(Math.abs(u),3.6);
}

export const split=mainRoof.shoulder/mainRoof.steps;
export function gableHeight(u:number){
  return mainRoof.eave+tileLevel(mainRoof.rise,mainRoof.kick,Math.abs(u)*split,1);
}
export function sideHeight(u:number){
  return mainRoof.eave+tileLevel(mainRoof.rise,mainRoof.kick,split,u);
}
