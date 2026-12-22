import type {PerspectiveCamera} from "three";
import type {AvatarPublicLook} from "../../types/sanctuary";
import profiles from "./mirror.json";

// Periodic cubic interpolation with zero slope at an extremum. A tip
// moving through the frame can never make the lens pump with the stride.
function interpolate(path:number[],a:number,b:number,c:number,d:number,t:number){
  const p=path[a],q=path[b],r=path[c],s=path[d];
  const l=q-p,m=r-q,n=s-r;
  const left=l*m>0?2*l*m/(l+m):0,right=m*n>0?2*m*n/(m+n):0;
  return q+t*(left+t*(3*m-2*left-right+t*(left+right-2*m)));
}

// The path is baked in centimetres from the swept silhouette of the
// actual skinned actor. Sideways pans keep an asymmetric ribbon in view.
export function frameHair(camera:PerspectiveCamera,look:AvatarPublicLook,yaw:number,zoom:number){
  const path=profiles[look.hairStyle][look.body],length=path.length;
  if(!length)return;
  const turns=yaw/(2*Math.PI),phase=(turns-Math.floor(turns))*(length/3);
  const whole=Math.floor(phase),b=3*whole%length,t=phase-whole;
  const a=(b+length-3)%length,c=(b+3)%length,d=(b+6)%length;
  const factor=zoom*.01;
  camera.translateX(factor*interpolate(path,a,b,c,d,t));
  camera.translateY(factor*interpolate(path,a+1,b+1,c+1,d+1,t));
  camera.translateZ(factor*interpolate(path,a+2,b+2,c+2,d+2,t));
}
