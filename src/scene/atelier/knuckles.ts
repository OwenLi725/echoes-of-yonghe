import {Vector3,type Quaternion,type BufferGeometry} from "three";
import {type Carver,smooth} from "./carver";

type Patch={start:number,end:number,digit:boolean};
type Grip={side:number,turn:Quaternion,inverse:Quaternion,patches:Patch[]};
const visits=new WeakMap<Carver,Grip[]>();

export function handPatches(g:Carver,side:number,hand:{turn:Quaternion,inverse:Quaternion}){
  let pair=visits.get(g);
  if(!pair)visits.set(g,pair=[]);
  const patches:Patch[]=[];
  pair.push({side,turn:hand.turn,inverse:hand.inverse,patches});
  return patches;
}

type Point={id:number,patch:number,at:Vector3,n:Vector3,weight:number};

// Smooth the transition at the web of the hand. The palm and fingers
// belong to different joints, so first pose both in the grip frame.
// Leave the fingertip, nail, contact geometry and skin weights intact.
export function roundGrips(g:Carver,body:BufferGeometry){
  const pair=visits.get(g);
  if(!pair)return;
  const {normal,color}=body.attributes;
  for(const {side,turn,inverse,patches} of pair){
    const cloud:Point[]=[],cells=new Map<number,Point[]>();
    const span=.019,sq=span*span;
    const hash=(p:Vector3)=>Math.floor(p.x/span)+Math.floor(p.y/span)*64+Math.floor(p.z/span)*4096;
    for(let k=0;k<patches.length;k++){
      const {start,end,digit}=patches[k];
      for(let i=start;i<end;i++){
        const f=i*3,t=g.surface[f+1];
        const weight=digit?1-smooth(.318,.55,t):k?1:smooth(.12,.36,t);
        if(!weight)continue;
        const n=new Vector3().fromBufferAttribute(normal,i);
        const at=new Vector3(g.positions[f]-.283*side,g.positions[f+1]-.745,g.positions[f+2]-.083);
        if(!k){at.applyQuaternion(turn);n.applyQuaternion(turn)}
        const pt={id:i,patch:k,at,n,weight},cell=hash(at);
        cloud.push(pt);
        let bin=cells.get(cell);
        if(!bin)cells.set(cell,bin=[]);
        bin.push(pt);
      }
    }
    const avg=new Vector3(),tint=new Vector3(),next=new Vector3();
    for(const {id,patch,at,n,weight} of cloud){
      const p=hash(at);
      avg.set(0,0,0);tint.set(0,0,0);
      let same=0,other=0;
      for(let dz=-4096;dz<=4096;dz+=4096)for(let dy=-64;dy<=64;dy+=64)for(let dx=-1;dx<=1;dx++){
        const bin=cells.get(p+dz+dy+dx);
        if(!bin)continue;
        for(const v of bin){
          const d=v.at.distanceToSquared(at);
          if(d>=sq)continue;
          const part=(1-d/sq)**2*smooth(-.779,.204,n.dot(v.n));
          avg.addScaledVector(v.n,part);
          const f=v.id*3;
          tint.x+=g.tint[f]*part;tint.y+=g.tint[f+1]*part;tint.z+=g.tint[f+2]*part;
          if(v.patch===patch)same+=part;else other+=part;
        }
      }
      if(other<=0||same===0)continue;
      const ratio=weight*smooth(0,.229,other/(same+other));
      next.copy(n).lerp(avg.normalize(),ratio).normalize();
      if(!patch)next.applyQuaternion(inverse);
      normal.setXYZ(id,next.x,next.y,next.z);
      next.fromBufferAttribute(color,id).lerp(tint.multiplyScalar(1/(same+other)),ratio);
      color.setXYZ(id,next.x,next.y,next.z);
    }
  }
}
