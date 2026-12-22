import {WORLD_PROPS} from "./worldLayout";

export const bambooBeds=WORLD_PROPS.filter(p=>p.kind==="emerald_bamboo");

// The woody stems have a shared footprint. The sprays above can extend
// over paving. Each point below is also used to build the actual culm.
export const bambooFeet=Array.from({length:16},(_,i)=>{
  const a=2.39996*i,d=.061+.645*Math.sqrt((i+.24)/16);
  return {x:Math.sin(a)*d,z:Math.cos(a)*d,a,young:i>=12};
});
export function bedFrame(index:number){
  const site=bambooBeds[index];
  const across=Math.min(1.05,site.blockRadius??.9);
  return {x:site.x,z:site.z,across,up:site.height/9.571,yaw:index*2.39+.473};
}
export function canePositions(index:number){
  const {x,z,across,yaw}=bedFrame(index);
  const c=Math.cos(yaw)*across,s=Math.sin(yaw)*across;
  return bambooFeet.map(p=>[x+c*p.x+s*p.z,z+c*p.z-s*p.x] as const);
}
