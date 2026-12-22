import type * as T from "three";

// Rasterize the highest skin under every point and the lowest surface
// of the object above it in the palm's actual, posed coordinate system.
// Units are metres. Keep the 1 mm samples within the stretch of the palm.
export const pitch=.001;
export const size=216;
export const originX=-.102,originZ=-.063;
export function relief(t:T.BufferGeometry,vertices:Float32Array,top:boolean){
  const pixels=new Float32Array(size*size);
  pixels.fill(top?-Infinity:Infinity);
  const idx=t.index!;
  const end=Math.min(t.drawRange.start+t.drawRange.count,idx.count);
  for(let n=t.drawRange.start;n<end;n+=3){
    const a=3*idx.getX(n),b=3*idx.getX(n+1),c=3*idx.getX(n+2);
    const x=vertices[a],z=vertices[a+2],h=vertices[a+1];
    if(!Number.isFinite(x+vertices[b]+vertices[c]))continue;
    const dx1=vertices[b]-x,dz1=vertices[b+2]-z,dy1=vertices[b+1]-h;
    const dx2=vertices[c]-x,dz2=vertices[c+2]-z,dy2=vertices[c+1]-h;
    const inv=dx1*dz2-dx2*dz1;if(Math.abs(inv)<1e-14)continue;
    const left=Math.max(0,Math.ceil((x+Math.min(0,dx1,dx2)-originX)/pitch));
    const right=Math.min(size-1,Math.floor((x+Math.max(0,dx1,dx2)-originX)/pitch));
    const low=Math.max(0,Math.ceil((z+Math.min(0,dz1,dz2)-originZ)/pitch));
    const high=Math.min(size-1,Math.floor((z+Math.max(0,dz1,dz2)-originZ)/pitch));
    for(let row=low;row<=high;row++)for(let col=left;col<=right;col++){
      const u=col*pitch+originX-x,v=row*pitch+originZ-z;
      const p=(u*dz2-v*dx2)/inv,q=(dx1*v-dz1*u)/inv;
      if(p<0||q<0||p+q>1)continue;
      const y=h+dy1*p+dy2*q,i=row*size+col;
      pixels[i]=top?Math.max(y,pixels[i]):Math.min(y,pixels[i]);
    }
  }
  return pixels;
}
