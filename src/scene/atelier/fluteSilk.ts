import {Bone,Quaternion,Vector3} from "three";
import {Carver,mix,tau} from "./carver";
import {GOLD,JEWEL,THREAD} from "./wardrobe";

const eye=-.536,lip=-.025,link=.114,drop=.135;
const knot=41,thread=42;
const down=new Vector3(0,-1,0);

export function fluteCord(g:Carver){
  const n=g.simple?9:16;
  const red="#b82326",gilt="#eab959",shade="#751520";
  const x=eye,y=lip;
  g.joint=23;
  // A pair of narrow turns around the cane, just beside the thread wrap.
  g.patch(n+4,2,red,THREAD,(u,v)=>{
    const a=tau*u,r=.0284+.0016*Math.sin(Math.PI*v);
    return [x+.008*(v-.5),r*Math.cos(a),r*Math.sin(a)];
  },true);
  g.joint=knot;
  g.dome(gilt,[x,y-.006,0],[.008,.009,.008],GOLD,n,6);
  for(const s of [-1,1]){
    g.line(shade,[[x,y-.006,0],[x+s*.008,y-.019,0],[x+s*.008,y-.032,0],[x,y-.044,0]],.0028,THREAD,5);
    g.line(red,[[x,y-.037,s*.003],[x+.013*s,y-.049,0],[x,y-.062,-s*.003]],.0036,THREAD,6,2);
  }
  g.dome("#f2c266",[x,y-.049,0],[.01,.012,.01],GOLD,n,7);
  g.dome("#277f74",[x,y-.078,0],[.018,.02,.018],JEWEL,n,10);
  for(const at of [.061,.095]){
    g.loft(gilt,[[y-at-.004,.013,.013,x],[y-at,.014,.014,x],[y-at+.004,.013,.013,x]],GOLD,n);
  }
  g.dome(shade,[x,y-.107,0],[.014,.016,.014],THREAD,n,8);
  g.joint=thread;
  const top=y-link;
  g.loft(gilt,[[top-.017,.017,.017,x],[top-.012,.019,.019,x],[top+.003,.013,.013,x]],GOLD,n);
  g.loft(shade,[[top-.012,.0198,.0198,x],[top-.008,.019,.019,x]],THREAD,n);
  const yarns=g.simple?30:64;
  g.patch(yarns,6,red,THREAD,(u,v)=>{
    const q=tau*u,stem=1-v;
    const t=q+.27*stem;
    const wave=Math.sin(q*(yarns/2)+1.331)+.51*Math.sin(7*q+1.24);
    const r=mix(.0145,.0298,stem)*(1+.066*wave);
    const end=.0067*Math.sin(q*5+.59)+.003*wave;
    return [x+r*Math.sin(t),top-.012-stem*(drop+end),r*Math.cos(t),.648+.296*wave];
  },true);
  if(!g.simple){
    for(let i=0;i<13;i++){
      const a=i*tau/13;
      const path=Array.from({length:5},(_,k)=>{
        const h=k/4,t=a+.27*h,r=mix(.013,.0317+.002*Math.sin(a*7),h);
        return [x+r*Math.sin(t),top-.013-h*(drop+.008*Math.sin(5*a)),r*Math.cos(t)] as [number,number,number];
      });
      g.line(i%3?"#d93626":"#8f2222",path,[.001,.0018,.0016,.0014,.00032],THREAD,4);
    }
  }
  g.joint=23;
}

// The silk moves in figure space. Do not accumulate velocity across a
// cut, a pose preview or reduced motion. Project each short time step
// back onto a fixed length to keep the two ends of the knot together.
class Strand{
  private readonly base=new Vector3();
  private readonly old=new Vector3();
  private readonly tip=new Vector3();
  private readonly velocity=new Vector3();
  private readonly direction=new Vector3();
  private readonly q=new Quaternion();
  private ready=false;
  constructor(readonly node:Bone,readonly length:number,readonly limit:number,readonly loss:number){}
  step(parent:Quaternion,root:Vector3,dt:number,still:boolean){
    const d=this.direction;
    if(still||!this.ready||this.base.distanceToSquared(root)>.121){
      this.velocity.set(0,0,0);
      d.copy(down);this.tip.copy(root).addScaledVector(d,this.length);
    }else{
      const n=Math.ceil(dt*120),h=dt/n,drag=Math.exp(-this.loss*h);
      for(let j=n;j;j--){
        this.base.lerp(root,1/j);
        this.old.copy(this.tip);
        this.velocity.y-=12.1*h;
        this.tip.addScaledVector(this.velocity,h);
        d.copy(this.tip).sub(this.base);
        d.y=Math.min(-.001,d.y);d.normalize();
        if(d.y>-Math.cos(this.limit)){
          const f=Math.sin(this.limit)/Math.hypot(d.x,d.z);
          d.set(f*d.x,-Math.cos(this.limit),f*d.z);
        }
        this.tip.copy(this.base).addScaledVector(d,this.length);
        this.velocity.subVectors(this.tip,this.old).multiplyScalar(drag/h);
      }
    }
    this.ready=!still;
    this.base.copy(root);
    this.q.setFromUnitVectors(down,d);
    this.node.quaternion.copy(parent).invert().multiply(this.q);
    parent.copy(this.q);root.copy(this.tip);
  }
}

export class FluteSilk{
  private readonly joint:Strand;
  private readonly fringe:Strand;
  private readonly place=new Vector3();
  private readonly turn=new Quaternion();
  constructor(bones:Bone[]){
    const attach=(id:number,parent:number,label:string,x:number,y:number)=>{
      if(bones.length!==id)throw new Error("Missing flute pivot");
      const b=new Bone();
      b.name=label;b.position.set(x,y,0);
      bones[parent].add(b);bones.push(b);
      return b;
    };
    this.joint=new Strand(attach(knot,23,"knot",eye,lip),link,.306,7.23);
    this.fringe=new Strand(attach(thread,knot,"fringe",0,-link),drop,.422,8.35);
  }
  follow(b:Bone[],dt:number,still:boolean){
    this.place.copy(this.joint.node.position);this.turn.identity();
    for(const i of [23,7,6,5,2,1,0]){
      this.place.applyQuaternion(b[i].quaternion).add(b[i].position);
      this.turn.premultiply(b[i].quaternion);
    }
    this.joint.step(this.turn,this.place,dt,still);
    this.fringe.step(this.turn,this.place,dt,still);
  }
}
