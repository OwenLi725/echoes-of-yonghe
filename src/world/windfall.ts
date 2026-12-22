import {residents} from "./residents";

export interface Windfall {
  x:number;y:number;z:number;
  vx:number;vy:number;vz:number;
  spin:number;
  settled:boolean;
}
export type Point=Pick<Windfall,"x"|"y"|"z">;
export const walkLeaves=24;
export const sweepLeaves=48;
const rests=residents.find(p=>p.id==="monk_mingchen")!.patrol!;

// Loose fans of ginkgo leaves between the grooves in the south avenue.
// Use each stopping point and facing from the actor's walk so that moving
// a stop in the plan doesn't leave the broom sweeping an empty stone.
export function windfallHome(i:number){
  if(i<walkLeaves)return {
    x:.695*Math.sin(2.44*i+.376),z:25.1+i*1.015+.317*Math.cos(i*2.154)
  };
  const k=i-walkLeaves;
  const foot=rests[k%rests.length],face=foot.face??0;
  const c=Math.cos(face),s=Math.sin(face);
  const f=(Math.floor(k/rests.length)+.5)*rests.length/sweepLeaves;
  const a=-.385+.825*(f-.5)+.082*Math.cos(k*1.505);
  const b=.659+.132*Math.sin(k*2.27);
  return {x:foot.x+c*a+s*b,z:foot.z-s*a+c*b};
}

// Use the swept segment, not just a disc at the current tip. At low frame
// rates a leaf may lie between samples. Never bridge a cut or a lifted brush.
export function sweep(leaves:readonly Windfall[],p:Point,q:Point,dt:number){
  const x=q.x-p.x,z=q.z-p.z;
  const d2=x*x+z*z;
  const len=Math.sqrt(d2);
  if(dt<=0||dt>.117||len<.053*dt||len>3.051*dt||Math.abs(q.y-p.y)>.103)return 0;
  const push=Math.min(1,(len/dt)*1.118),r=.186;
  let hits=0;
  for(let i=0;i<leaves.length;i++){
    const l=leaves[i];
    if(!l.settled||Math.abs(l.y-q.y)>.071)continue;
    const u=l.x-p.x,v=l.z-p.z;
    const t=Math.min(1,Math.max(0,(u*x+v*z)/d2));
    const dx=u-t*x,dz=v-t*z;
    const distance=dx*dx+dz*dz;
    if(distance>=r*r)continue;
    const side=(x*v-z*u)/(len*r);
    const a=(.316+.713*push+.277*Math.sin(i*4.17))*(1-.36*distance/(r*r));
    l.vx=(x-.63*side*z)*a/len;
    l.vz=(z+.63*side*x)*a/len;
    l.vy=.426+.585*push+.146*Math.cos(i*3.11);
    l.spin=(i%2?-1:1)*(2.172+4.882*push);
    l.settled=false;
    hits++;
  }
  return hits;
}

// A footfall, a tap and a wheel gust all have a single impulse per leaf.
// Applying the same kick on every frame used to eject leaves across a court.
export function scatter(leaves:readonly Windfall[],x:number,z:number,radius:number,impulse:number){
  if(radius<=0||impulse<=0)return 0;
  let hits=0;
  for(let i=0;i<leaves.length;i++){
    const l=leaves[i];
    if(!l.settled)continue;
    const dx=l.x-x,dz=l.z-z,d2=dx*dx+dz*dz;
    if(d2>=radius*radius)continue;
    const dist=Math.sqrt(d2),power=(1-dist/radius)*impulse;
    const j=Math.sin(l.x*11+l.z*4.1+i);
    const u=dist<.021?Math.cos(i):dx/dist,v=dist<.021?Math.sin(i):dz/dist;
    l.vx=power*(.858*u-.247*j*v);
    l.vz=power*(.858*v+.247*j*u);
    l.vy=.922+.222*j+power*.533;
    l.spin=7.8*j;
    l.settled=false;
    hits++;
  }
  return hits;
}
