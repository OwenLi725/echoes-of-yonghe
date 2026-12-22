// A clump holds its direction while a shoe covers the root. Resolve the
// strongest touch at each root so a toe, coat and a second foot never
// triple the bend. The uncompressed springs are absent from the update.
import {Vector3,type Matrix4,type Object3D,type SkinnedMesh} from "three";

type Walker={group:Object3D;body:SkinnedMesh};
type Guest={rig:Walker;inUse?:boolean};
type Cat={rig:{group:Object3D}};
type Heel={x:number;z:number;frame:number};
const cell=(x:number,z:number)=>Math.floor(x)+512*Math.floor(z);
const limit=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n));
const step=(x:number)=>{const a=limit(x,0,1);return a*a*(3-2*a)};

class Root {
  live=false;
  x=0;z=0;
  vx=0;vz=0;
  fx=0;fz=0;
  force=0;
  constructor(readonly ox:number,readonly oz:number,readonly size:number,readonly id:number){}
}

const toe=new Vector3();
export class SedgeField {
  readonly width=64;
  readonly height:number;
  readonly bytes:Uint8Array;
  private nearby=new Map<number,Root[]>();
  private live:Root[]=[];
  private trail=new WeakMap<Object3D,Heel>();
  private serial=0;

  constructor(roots:readonly Matrix4[]){
    this.height=Math.max(1,Math.ceil(roots.length/this.width));
    this.bytes=new Uint8Array(this.width*this.height*4);
    for(let i=0;i<roots.length;i++){
      const m=roots[i].elements;
      const root=new Root(m[12],m[14],m[5],i);
      const ix=Math.floor(root.ox),iz=Math.floor(root.oz);
      for(let x=ix-1;x<=ix+1;x++)for(let z=iz-1;z<=iz+1;z++){
        const key=cell(x,z),list=this.nearby.get(key);
        if(list)list.push(root);else this.nearby.set(key,[root]);
      }
      this.bytes[i*4]=this.bytes[i*4+1]=128;
    }
  }
  get active(){return this.live.length}
  // Sample the rooted plants at the landing point, before simulation.
  // This also works when reduced motion keeps the leaves completely still.
  brush(x:number,z:number){
    const roots=this.nearby.get(cell(x,z));
    let growth=0;
    if(roots)for(const root of roots){
      const u=x-root.ox,v=z-root.oz;
      const weight=step((.098-u*u-v*v)/.082);
      growth=Math.max(growth,weight*limit(.495+root.size,0,1));
    }
    return growth;
  }
  // The heel follows the posed boot in world space. A short sweep keeps
  // a narrow tuft from falling between two frames during a sprint.
  touch(x:number,y:number,z:number,radius:number,weight:number,fromX=x,fromZ=z){
    const roots=this.nearby.get(cell(x,z));
    if(!roots)return;
    const dx=x-fromX,dz=z-fromZ,d2=dx*dx+dz*dz;
    const moving=d2>.000005&&d2<.274;
    for(const root of roots){
      if(root.size+.074<y)continue;
      let a=root.ox-x,b=root.oz-z;
      if(moving){
        const off=limit(-(a*dx+b*dz)/d2,0,1);
        a+=off*dx;b+=off*dz;
      }
      const d=a*a+b*b;
      if(d>=radius*radius)continue;
      const dist=Math.sqrt(d);
      const f=weight*step((radius-dist)/(.782*radius))*step((root.size+.074-y)/.162);
      if(f<=root.force)continue;
      if(!root.live){
        root.live=true;
        this.live.push(root);
      }
      // A blade directly under a foot folds forwards. Once compressed,
      // it stays on that side until the foot has passed the root.
      const prior=step((.231-dist)/.171)*.213;
      a+=prior*root.x;b+=prior*root.z;
      if(moving){
        const carry=.066*step((.235-dist)/.176)/Math.sqrt(d2);
        a+=carry*dx;b+=carry*dz;
      }
      const length=Math.sqrt(a*a+b*b);
      root.force=f;
      root.fx=length>.001?f*a/length:f;
      root.fz=length>.001?f*b/length:0;
    }
  }

  private human(who:Walker){
    const p=who.group.position;
    if(!who.group.visible||p.y>.62||!this.nearby.has(cell(p.x,p.z)))return;
    this.touch(p.x,p.y+.076,p.z,.49,.659);
    const {bones}=who.body.skeleton;
    for(let i=13;i<=16;i+=3){
      const shoe=bones[i];
      shoe.updateWorldMatrix(true,false);
      toe.set(0,-.077,.097).applyMatrix4(shoe.matrixWorld);
      const {x,y,z}=toe;
      let last=this.trail.get(shoe);
      if(!last){last={x,z,frame:-1};this.trail.set(shoe,last)}
      const walk=last.frame===this.serial-1;
      this.touch(x,Math.max(0,y),z,.341,1,walk?last.x:x,walk?last.z:z);
      last.x=x;last.z=z;last.frame=this.serial;
    }
  }
  frame(dt:number,reduced:boolean,player:Walker|undefined,npcs:readonly Guest[],others:readonly Guest[],cats:readonly Cat[]){
    this.serial++;
    if(!reduced){
      if(player)this.human(player);
      for(const person of npcs)this.human(person.rig);
      for(const visitor of others)if(visitor.inUse)this.human(visitor.rig);
      for(const cat of cats)if(cat.rig.group.visible){
        const p=cat.rig.group.position;
        this.touch(p.x,p.y,p.z,.297,.616);
      }
    }
    return this.advance(dt,reduced);
  }

  advance(dt:number,reduced=false){
    if(!this.live.length)return false;
    const h=limit(dt,0,.115);
    // Exact damped spring solutions. A heavy shoe settles quickly.
    // The stems ring once on release without a frame-rate dependent kick.
    const attack=Math.exp(-40*h),release=Math.exp(-7.93*h);
    const wave=release*Math.sin(13.45*h)/13.45,phase=release*Math.cos(13.45*h);
    let count=0,dirty=false;
    for(const p of this.live){
      const press=p.force>0;
      const u=press?attack:phase,v=press?attack*h:wave;
      const drag=(press?40:7.93)*v,k=(press?1600:243.7874)*v;
      const dx=p.x-p.fx,dz=p.z-p.fz;
      p.x=p.fx+(u+drag)*dx+v*p.vx;
      p.z=p.fz+(u+drag)*dz+v*p.vz;
      p.vx=(u-drag)*p.vx-k*dx;
      p.vz=(u-drag)*p.vz-k*dz;
      p.fx=p.fz=p.force=0;
      if(reduced||!press&&p.x*p.x+p.z*p.z+(p.vx*p.vx+p.vz*p.vz)*.0041<.000005){
        p.live=false;
        p.x=p.z=p.vx=p.vz=0;
      }else this.live[count++]=p;
      const index=p.id*4;
      const x=128+Math.round(limit(p.x,-1,1)*126),z=128+Math.round(limit(p.z,-1,1)*126);
      if(x!==this.bytes[index]||z!==this.bytes[index+1]){
        this.bytes[index]=x;this.bytes[index+1]=z;
        dirty=true;
      }
    }
    this.live.length=count;
    return dirty;
  }
}
