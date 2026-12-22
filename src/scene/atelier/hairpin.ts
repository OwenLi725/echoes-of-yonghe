import {MathUtils,Quaternion,Vector3,type Bone,type BufferGeometry} from "three";
import type {Carver,P} from "./carver";

export const pin={short:18,back:22,long:37,second:38,left:39,right:40} as const;
type Joint=typeof pin[keyof typeof pin];
type Mount={joint:Joint,anchor:Vector3,tip:Vector3};
const fitting=new WeakMap<Carver,Mount[]>();
const mounts=new WeakMap<BufferGeometry,readonly Mount[]>();

// Store the centre of the actual eyelet alongside the pattern. The width
// of the face changes the position of an earring even within a hairstyle.
export function hang(g:Carver,joint:Joint,root:P,tip:P){
  let list=fitting.get(g);
  if(!list)fitting.set(g,list=[]);
  list.push({joint,anchor:new Vector3(...root),tip:new Vector3(...tip)});
  g.joint=joint;
}
export function finishPins(g:Carver,pattern:BufferGeometry){
  const list=fitting.get(g);
  if(list)mounts.set(pattern,list);
}
const empty:readonly Mount[]=[];
export const mountsFor=(pattern:BufferGeometry)=>mounts.get(pattern)??empty;

type Rest=readonly [string,number,number,number,number];
const clamp=MathUtils.clamp;
function fit(m:Mount,rest:readonly Rest[],bones:Bone[],scale:number){
  const {joint,anchor,tip}=m;
  const bone=bones[joint];
  const [,,x,y,z]=rest[joint],[,,a,b,c]=rest[3];
  const base=new Vector3(x,y,z);
  bone.quaternion.identity();
  bone.position.set(x-a,y-b,z-c);
  const side=Math.sign(anchor.x);
  const ear=joint===pin.left||joint===pin.right;
  const rear=joint===pin.back||joint===pin.second;
  const length=Math.max(.047,anchor.distanceTo(tip)*scale);
  // A short stud responds faster than the long drop below a bun.
  const frequency=Math.sqrt(9.81/length);
  const damping=frequency*(ear?.96:rear?.74:.68);
  return {
    bone,side,ear,rear,frequency,damping,
    root:new Vector3(anchor.x-a,anchor.y-b,anchor.z-c),
    offset:anchor.clone().sub(base),
    x:0,z:0,dx:0,dz:0
  };
}

// The shape and its immutable measurements may be shared. Every wearer
// owns the motion of their chains, including the swing after a last step.
export class Hairpins {
  private drops:ReturnType<typeof fit>[]=[];
  private readonly head=new Quaternion();
  private readonly down=new Vector3();
  private readonly scratch=new Vector3();
  private previous=0;
  private first=true;
  dress(pattern:BufferGeometry,rest:readonly Rest[],bones:Bone[],scale:number){
    this.drops=mountsFor(pattern).map(m=>fit(m,rest,bones,scale));
    this.first=true;
  }

  frame(bones:Bone[],facing:number,walk:number,phase:number,reduced:boolean,dt:number){
    if(!this.drops.length)return;
    const q=this.head.copy(bones[0].quaternion);
    for(let i=1;i<=3;i++)q.multiply(bones[i].quaternion);
    const h=facing+Math.atan2(2*(q.w*q.y+q.x*q.z),1-2*(q.y*q.y+q.x*q.x));
    const turn=h-this.previous;
    this.previous=h;
    const snap=this.first||reduced||dt>.24||dt<=0;
    this.first=false;
    const yaw=snap?0:clamp(Math.atan2(Math.sin(turn),Math.cos(turn))/Math.max(1/120,dt),-4,4);
    const down=this.down.set(0,-1,0).applyQuaternion(q.invert());
    const pitch=reduced?0:Math.atan2(-down.z,Math.max(.13,-down.y));
    const roll=reduced?0:Math.asin(clamp(down.x,-1,1));
    const step=reduced?0:walk;
    const fore=.088*step*Math.sin(phase*2-.24);
    const across=.126*step*Math.cos(phase-.21);
    const count=Math.min(24,Math.max(1,Math.ceil(dt*100))),time=dt/count;
    for(const d of this.drops){
      const {root,ear,rear,frequency:w,side}=d;
      // The hair shields rear drops from travelling through the head.
      // A temple pin can fall forward during a bow. Its opposite limit
      // is the comb. Ear chains have shorter travel beside the jaw.
      const low=ear?-.37:rear?-.039:-.71;
      const high=ear?.24:rear?.336:.043;
      const lateral=ear?.125:rear?.248:.155;
      const x=clamp(pitch+fore-.044*yaw*root.x,low,high);
      const z=clamp(roll+across-.064*yaw*root.z,-lateral,lateral);
      const outer=ear?.043:rear?.196:.081;
      const lateralGoal=side*Math.max(-outer,side*z);
      if(snap){
        d.x=x;d.z=lateralGoal;d.dx=d.dz=0;
      }else{
        for(let i=0;i<count;i++){
          d.dx+=time*((x-d.x)*w*w-d.damping*d.dx);
          d.dz+=time*((lateralGoal-d.z)*w*w-d.damping*d.dz);
          d.x+=time*d.dx;d.z+=time*d.dz;
          if(d.x<low||d.x>high){d.x=clamp(d.x,low,high);d.dx=0}
          if(side*d.z< -outer||side*d.z>lateral){
            d.z=side*clamp(side*d.z,-outer,lateral);d.dz=0;
          }
        }
      }
      const bone=d.bone;
      bone.rotation.set(d.x,0,d.z,"ZXY");
      // The inverse bind matrix puts the pin at offset in bone space.
      // Translate by exactly the amount needed to leave it at root.
      bone.position.copy(root).sub(this.scratch.copy(d.offset).applyQuaternion(bone.quaternion));
    }
  }
}
