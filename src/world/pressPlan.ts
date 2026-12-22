export const stele={x:-34.5,z:-38.8} as const;
export const press={x:stele.x+2.136,z:stele.z+4.765,yaw:-.188,height:.838};
export const leaves=Array.from({length:4},(_,i)=>({
  x:(1.5-i)*.231,y:1.102,z:-.213,angle:i%2?-.271:.271
}));
export function atDesk(x:number,y:number,z:number):[number,number,number]{
  const c=Math.cos(press.yaw),s=Math.sin(press.yaw);
  return [press.x+c*x+s*z,y,press.z-s*x+c*z];
}
