import {BufferAttribute,Sphere,Vector3} from "three";

// Each hand-built patch uses a flat list of Float32 xyz positions, a
// triangle list and explicit pairs of edge vertices. Accumulate face area
// in the same order as the indices. Normalization and the first bounds
// pass can then share the visit to each vertex.
export function finishPatches(p:Float32Array,faces:readonly number[],seams:readonly number[]){
  const n=new Float32Array(p.length);
  for(let i=0;i<faces.length;i+=3){
    const a=faces[i]*3,b=faces[i+1]*3,c=faces[i+2]*3;
    const x=p[c]-p[b],y=p[c+1]-p[b+1],z=p[c+2]-p[b+2];
    const u=p[a]-p[b],v=p[a+1]-p[b+1],w=p[a+2]-p[b+2];
    const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
    n[a]+=nx;n[a+1]+=ny;n[a+2]+=nz;
    n[b]+=nx;n[b+1]+=ny;n[b+2]+=nz;
    n[c]+=nx;n[c+1]+=ny;n[c+2]+=nz;
  }
  let l=Infinity,d=Infinity,f=Infinity,r=-Infinity,h=-Infinity,b=-Infinity;
  for(let i=0;i<n.length;i+=3){
    const x=n[i],y=n[i+1],z=n[i+2],k=1/(Math.sqrt(x*x+y*y+z*z)||1);
    n[i]=x*k;n[i+1]=y*k;n[i+2]=z*k;
    l=Math.min(l,p[i]);r=Math.max(r,p[i]);
    d=Math.min(d,p[i+1]);h=Math.max(h,p[i+1]);
    f=Math.min(f,p[i+2]);b=Math.max(b,p[i+2]);
  }
  for(let i=0;i<seams.length;i+=2){
    const a=seams[i]*3,b=seams[i+1]*3;
    const x=n[a]+n[b],y=n[a+1]+n[b+1],z=n[a+2]+n[b+2];
    const k=1/(Math.sqrt(x*x+y*y+z*z)||1);
    n[a]=n[b]=x*k;n[a+1]=n[b+1]=y*k;n[a+2]=n[b+2]=z*k;
  }
  const center=new Vector3();
  if(p.length)center.set((l+r)*.5,(d+h)*.5,(f+b)*.5);
  let squared=0;
  for(let i=0;i<p.length;i+=3){
    const x=center.x-p[i],y=center.y-p[i+1],z=center.z-p[i+2];
    squared=Math.max(squared,x*x+y*y+z*z);
  }
  return {normals:new BufferAttribute(n,3),sphere:new Sphere(center,Math.sqrt(squared))};
}
