import * as T from "three";
import type {Carver} from "./carver";

// One local light field travels with all sixteen trees. Each cell stores
// the sky transmitted by the branches above from four directions. The
// active sun is turned into tree space at the vertex, even in a reflection.
const N=56;
const cell=.158;
const plane=N*N;
const half=N*.5-.5;
export const fieldScale=(N*cell).toFixed(4);

export function crownLight(lighting?:Uint8Array){
  const data=lighting??new Uint8Array(4*N*plane);
  const texture=new T.Data3DTexture(data,N,N,N);
  if(!lighting)data.fill(255);
  texture.format=T.RGBAFormat;
  texture.minFilter=texture.magFilter=T.LinearFilter;
  texture.needsUpdate=true;
  return texture;
}

// Each triangle contributes its actual area, divided fractionally between
// the eight cells around its centroid. The rise through a layer uses the
// attenuated light from the unmodified next layer, never a partial row.
export function fillLight(map:T.Data3DTexture,tree:Carver,opacity:number,centre=3,spacing=cell){
  const area=spacing*spacing;
  const mass=new Float32Array(N*plane);
  const {positions:p,index}=tree;
  for(let i=0;i<index.length;i+=3){
    const a=3*index[i],b=3*index[i+1],c=3*index[i+2];
    const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2];
    const vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
    const weight=opacity*.5*Math.sqrt(nx*nx+ny*ny+nz*nz)/area;
    const x=half+(p[a]+p[b]+p[c])/(3*spacing);
    const y=half+(p[a+1]+p[b+1]+p[c+1]-3*centre)/(3*spacing);
    const z=half+(p[a+2]+p[b+2]+p[c+2])/(3*spacing);
    const l=Math.floor(x),m=Math.floor(y),r=Math.floor(z);
    if(l<0||m<0||r<0||l>=N-1||m>=N-1||r>=N-1)throw Error("Canopy light field overflow");
    const j=l+m*N+r*plane;
    const dx=x-l,dy=y-m,dz=z-r;
    for(let s=0;s<2;s++)for(let t=0;t<2;t++){
      const n=j+t*N+s*plane;
      const w=weight*(t?dy:1-dy)*(s?dz:1-dz);
      mass[n]+=w*(1-dx);
      mass[n+1]+=w*dx;
    }
  }
  const out=map.image.data as Uint8Array;
  out.fill(255);
  const beams=new Float32Array(2*plane*4).fill(1);
  let first=0,second=plane*4;
  for(let y=N-2;y>=0;y--){
    for(let z=1;z<N-1;z++)for(let x=1;x<N-1;x++){
      const i=x+y*N+z*plane;
      const origin=4*(x+z*N);
      const trans=Math.exp(-.5*mass[i]);
      for(let d=0;d<4;d++){
        const j=first+origin+d;
        const skip=d===0?4:d===1?-4:d===2?N*4:-N*4;
        const light=.472*beams[j]+.528*beams[j+skip];
        out[i*4+d]=Math.round(255*light*trans);
        beams[second+origin+d]=light*trans*trans;
      }
    }
    const last=second;second=first;first=last;
  }
  map.needsUpdate=true;
}
