import {STEPPING_STONES_BOUNDS as b} from "./worldLayout";

export const onFord=(x:number,z:number)=>x>=Math.floor(b.minX)&&x<Math.ceil(b.maxX)&&z>=b.minZ&&z<=b.maxZ;

export const fordHeight=(z:number)=>{
  const t=Math.max(0,Math.min(1,(z-b.minZ)/(b.maxZ-b.minZ)));
  return b.peakY*Math.sin(Math.PI*t);
};
export function fordSlabs(){
  const count=11;
  const points=(k:number)=>{
    const z=b.minZ+(b.maxZ-b.minZ)*k/count;
    const x=[Math.floor(b.minX)-.039,28.41+.189*Math.sin(2.4*k),
      30.572+.207*Math.cos(1.925*k),Math.ceil(b.maxX)+.037];
    return x.map((px,i)=>({x:px,z:z+(k===0||k===count?0:.102*Math.sin(3.872*k+1.314*i))}));
  };
  return Array.from({length:count},(_,k)=>{
    const a=points(k),d=points(k+1);
    return [0,1,2].map(i=>[a[i],d[i],d[i+1],a[i+1]]);
  });
}
