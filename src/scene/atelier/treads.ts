import {Vector3,type Mesh} from "three";
import {paving} from "../../world/footing";
import {avenues,type Walkway} from "../../world/avenue";
import {BRIDGE_BOUNDS as bridge,STEPPING_STONES_BOUNDS as ford} from "../../world/worldLayout";

// Travel follows a smooth rise through each flight. A shoe must instead
// find the actual stone nosing, which may be on either side of that line.
// Sample only the walkable strip of each detailed model, once at build time.
const density=48,detail=4,step=detail+1;
function sample(m:Uint16Array,n:number,w:number,f:number,g:number){
  const k=n+w;
  return .001*((m[n]+(m[n+1]-m[n])*f)*(1-g)+(m[k]+(m[k+1]-m[k])*f)*g);
}
const clamp=(x:number,s:number)=>Math.max(0,Math.min(x,s));

// Two box passes form a triangular filter. A narrow stair joint never
// moves the hips, even though its upper lip can catch the toe of a boot.
function profile(field:Uint16Array,w:number,h:number){
  const n=Math.min(8,w-1,h-1),span=1+2*n;
  const a=new Uint16Array(field.length),b=new Uint16Array(field.length);
  const blur=(data:Uint16Array,out:Uint16Array,lines:number,length:number,stride:number,increment:number)=>{
    for(let i=0;i<lines;i++){
      const origin=i*increment;
      let v=data[origin]*(n+1);
      for(let j=1;j<=n;j++)v+=data[origin+j*stride];
      for(let j=0;j<length;j++){
        out[origin+j*stride]=Math.round(v/span);
        v+=data[origin+Math.min(length-1,j+n+1)*stride]-data[origin+Math.max(0,j-n)*stride];
      }
    }
  };
  blur(field,a,h,w,1,w);blur(a,b,w,h,w,1);
  blur(b,a,h,w,1,w);blur(a,b,w,h,w,1);
  return b;
}

// A soft upper bound ahead of a swinging shoe. A toe coming up the
// stairs starts lifting before its leading edge meets the next riser.
function clearance(field:Uint16Array,w:number,h:number){
  const high=field.slice();
  const drop=14;
  for(let j=0;j<h;j++){
    const base=j*w;
    for(let i=base+1;i<base+w;i++)high[i]=Math.max(high[i],high[i-1]-drop);
    for(let i=base+w-2;i>=base;i--)high[i]=Math.max(high[i],high[i+1]-drop);
  }
  for(let i=w;i<high.length;i++)high[i]=Math.max(high[i],high[i-w]-drop);
  for(let i=high.length-w-1;i>=0;i--)high[i]=Math.max(high[i],high[i+w]-drop);
  return high;
}

export class Tread {
  private width:number;
  private length:number;
  private heights:Uint16Array;
  private grades:Uint16Array;
  private clearance:Uint16Array;
  private edges:Uint16Array|Uint32Array;
  private refined:Uint16Array;
  private left:number;
  private back:number;
  private drive?:Walkway;
  constructor(mesh:Mesh,x:number,z:number,w:number,d:number,top:number,base?:(x:number,z:number)=>number){
    const l=this.left=x-w/2,b=this.back=z-d/2;
    this.drive=avenues.find(a=>a.curb&&Math.abs(z-a.z)<=(d+a.depth)/2+1&&Math.abs(x-a.x)<=(w+a.width)/2+1);
    if(this.drive){
      const road=this.drive,ground=base;
      base=(x,z)=>Math.max(road.height(x,z),ground?.(x,z)??0);
    }
    const nx=this.width=Math.ceil(w*density)+1,nz=this.length=Math.ceil(d*density)+1;
    const out=this.heights=new Uint16Array(nx*nz);
    if(base)for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
      out[j*nx+i]=Math.round(1000*base(l+i/density,b+j/density));
    }
    mesh.updateWorldMatrix(true,false);
    const pos=mesh.geometry.attributes.position,index=mesh.geometry.index;
    const point=(v:Vector3,k:number)=>{
      v.fromBufferAttribute(pos,index?index.getX(k):k).applyMatrix4(mesh.matrixWorld);
      v.x=(v.x-l)*density;v.z=(v.z-b)*density;
    };
    const a=new Vector3(),u=new Vector3(),v=new Vector3();
    const faces:number[][]=[];
    const count=index?.count??pos.count;
    for(let k=0;k<count;k+=3){
      point(a,k);
      if(a.y>top+.001)continue;
      point(u,k+1);point(v,k+2);
      if(Math.max(u.y,v.y)>top+.001||Math.max(a.y,u.y,v.y)<=0)continue;
      const x0=Math.max(0,Math.floor(Math.min(a.x,u.x,v.x)));
      const x1=Math.min(nx-1,Math.ceil(Math.max(a.x,u.x,v.x)));
      const z0=Math.max(0,Math.floor(Math.min(a.z,u.z,v.z)));
      const z1=Math.min(nz-1,Math.ceil(Math.max(a.z,u.z,v.z)));
      if(x0>x1||z0>z1)continue;
      u.sub(a);v.sub(a);
      const det=u.x*v.z-u.z*v.x;
      if(Math.abs(det)<.001)continue;
      const ax=v.z/det,az=-v.x/det,bx=-u.z/det,bz=u.x/det;
      faces.push([x0,x1,z0,z1,a.x,a.y,a.z,ax,az,bx,bz,u.y,v.y]);
      for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
        const w=(i-a.x)*ax+(j-a.z)*az;
        const t=(i-a.x)*bx+(j-a.z)*bz;
        if(w<-.00001||t<-.00001||w+t>1.00001)continue;
        const y=Math.round(1000*(a.y+u.y*w+v.y*t));
        if(y>out[j*nx+i])out[j*nx+i]=y;
      }
    }
    // A leather sole bridges thin joints and the seams between boards.
    for(let j=1;j<nz-1;j++)for(let i=1;i<nx-1;i++){
      const p=j*nx+i;
      out[p]=Math.max(out[p],Math.min(out[p-1],out[p+1]),Math.min(out[p-nx],out[p+nx]));
    }
    // At a riser, ordinary interpolation invents a little ramp. Only
    // refine cells containing a sharp change in height. Discard all
    // triangle data before the visit begins.
    const cells:number[]=[];
    for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){
      const n=j*nx+i,h0=out[n],h1=out[n+1],h2=out[n+nx],h3=out[n+nx+1];
      if(Math.max(h0,h1,h2,h3)-Math.min(h0,h1,h2,h3)<21)continue;
      cells.push(n);
    }
    const ids=this.edges=cells.length<65536?new Uint16Array(nx*nz):new Uint32Array(nx*nz);
    const field=this.refined=new Uint16Array((cells.length+1)*step*step);
    for(let c=0;c<cells.length;c++){
      const n=cells[c],i=n%nx,j=Math.floor(n/nx);
      ids[n]=c+1;
      if(base)for(let s=0;s<step;s++)for(let r=0;r<step;r++){
        field[(c+1)*step*step+s*step+r]=Math.round(1000*base(l+(i+r/detail)/density,b+(j+s/detail)/density));
      }
    }
    for(const [x0,x1,z0,z1,x,y,z,ax,az,bx,bz,uy,vy] of faces){
      for(let j=z0;j<z1;j++)for(let i=x0;i<x1;i++){
        const bank=ids[j*nx+i];
        if(!bank)continue;
        for(let s=0;s<step;s++)for(let r=0;r<step;r++){
          const dx=i+r/detail-x,dz=j+s/detail-z;
          const u=dx*ax+dz*az,v=dx*bx+dz*bz;
          if(u<-.00001||v<-.00001||u+v>1.00001)continue;
          const id=bank*step*step+s*step+r;
          field[id]=Math.max(field[id],Math.round(1000*(y+uy*u+vy*v)));
        }
      }
    }
    this.grades=profile(out,nx,nz);
    this.clearance=clearance(out,nx,nz);
  }
  blend(x:number,z:number){
    const dx=x-this.left,dz=z-this.back;
    const edge=Math.min(dx,dz,(this.width-1)/density-dx,(this.length-1)/density-dz);
    const t=clamp(edge/.37,1);
    return t*t*(3-2*t);
  }
  distance(x:number,z:number){
    const dx=x-this.left,dz=z-this.back;
    return Math.max(0,-dx,-dz,dx-(this.width-1)/density,dz-(this.length-1)/density);
  }
  includes(x:number,z:number){
    x-=this.left;z-=this.back;
    return x>=0&&z>=0&&x*density<this.width-1&&z*density<this.length-1;
  }
  height(x:number,z:number,grade:boolean|"clear"=false){
    if(!this.includes(x,z))return Math.max(paving(x,z),this.drive?.height(x,z,grade)??0);
    const dx=clamp((x-this.left)*density,this.width-1);
    const dz=clamp((z-this.back)*density,this.length-1);
    const i=Math.floor(dx),j=Math.floor(dz),f=dx-i,g=dz-j;
    const n=j*this.width+i;
    const edge=!grade&&this.edges[n];
    if(edge){
      const x=f*detail,z=g*detail,r=Math.min(detail-1,Math.floor(x)),s=Math.min(detail-1,Math.floor(z));
      return sample(this.refined,edge*step*step+s*step+r,step,x-r,z-s);
    }
    return sample(grade==="clear"?this.clearance:grade?this.grades:this.heights,n,this.width,f,g);
  }
}

export type StoneSurface=Tread|Walkway;
export class Treads{
  private readonly strips:Tread[]=[];
  collect(...args:ConstructorParameters<typeof Tread>){
    this.strips.push(new Tread(...args));
  }
  // A stride begins to shorten before the first riser. Include the
  // slopes at both river crossings even though their paving is continuous.
  approach(x:number,z:number){
    let d=Math.min(Math.max(bridge.minZ-z,z-bridge.maxZ,Math.abs(x)-bridge.maxX),
      Math.max(ford.minZ-z,z-ford.maxZ,Math.floor(ford.minX)-x,x-Math.ceil(ford.maxX)));
    for(const strip of this.strips)d=Math.min(d,strip.distance(x,z));
    return d;
  }
  // A small animal can have its front feet on the next stone before
  // its chest reaches the threshold. Sample each toe where it lands.
  // Retain a small list, since each step tests several hundred points
  // on the four pads, in addition to the contact shadow.
  around(patch:StonePatch,x:number,z:number){
    const steps=patch.steps,paths=patch.paths;
    steps.length=paths.length=0;
    for(const strip of this.strips)if(strip.distance(x,z)<.942)steps.push(strip);
    for(const lane of avenues)if(lane.distance(x,z)<1.848)paths.push(lane);
    return patch;
  }
  at(x:number,z:number){
    for(const strip of this.strips)if(strip.includes(x,z))return strip;
    for(const lane of avenues)if(lane.distance(x,z)<.886&&paving(x,z)<=.0551)return lane;
  }
}

export class StonePatch{
  readonly steps:Tread[]=[];
  readonly paths:Walkway[]=[];
  height(x:number,z:number){
    for(const strip of this.steps)if(strip.includes(x,z))return strip.height(x,z);
    const y=paving(x,z);
    if(y<=.0551)for(const lane of this.paths)if(lane.distance(x,z)<.886)return lane.height(x,z);
    return y;
  }
}
