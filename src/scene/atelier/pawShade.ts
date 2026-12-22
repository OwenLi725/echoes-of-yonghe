import {BufferAttribute,BufferGeometry,DynamicDrawUsage,Sphere,Vector3,type Group} from "three";
import {paving} from "../../world/footing";
import type {StoneSurface} from "./treads";

const centre=14,tip=7;
const count=(n:number)=>(n+1)*(n+1);
const spots=6;
const capacity=count(centre)+spots*count(tip);

// Body, feet and folded tail share the original contact texture and one draw.
// Break a patch at a vertical riser. A single tilted rectangle can
// project the shadow of a lifted paw into the air above the next step.
export class PawShade extends BufferGeometry{
  private readonly vertex=new BufferAttribute(new Float32Array(3*capacity),3).setUsage(DynamicDrawUsage);
  private readonly triangles=new BufferAttribute(new Uint16Array(6*(centre*centre+spots*tip*tip)),1).setUsage(DynamicDrawUsage);
  private cursor=0;
  private used=0;
  constructor(){
    super();
    const tex:number[]=[];
    for(const n of [centre,...Array<number>(spots).fill(tip)]){
      for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)tex.push(i/n,j/n);
    }
    this.setAttribute("uv",new BufferAttribute(new Float32Array(tex),2));
    this.setAttribute("position",this.vertex);
    this.setIndex(this.triangles);
    this.boundingSphere=new Sphere(new Vector3(0,0,0),1.09);
  }
  private triangle(a:number,b:number,c:number){
    const y=this.vertex.getY(a),k=this.vertex.getY(b),m=this.vertex.getY(c);
    if(Math.max(y,k,m)-Math.min(y,k,m)>.039)return;
    const ids=this.triangles.array;
    ids[this.used++]=a;ids[this.used++]=b;ids[this.used++]=c;
  }
  stamp(group:Group,strip:Pick<StoneSurface,"height">|undefined,x:number,z:number,a:number,w:number,h:number,body=false){
    const n=body?centre:tip;
    if(body)this.cursor=this.used=0;
    const c=Math.cos(a),s=Math.sin(a);
    const cc=Math.cos(group.rotation.y),ss=Math.sin(group.rotation.y);
    const base=group.position;
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
      const u=(2*i/n-1)*w,v=(2*j/n-1)*h;
      const px=x+c*u+s*v,pz=z+c*v-s*u;
      const y=strip?strip.height(px,pz):paving(px,pz);
      const dx=px-base.x,dz=pz-base.z;
      const k=this.cursor++;
      this.vertex.setXYZ(k,cc*dx-ss*dz,y+.004-base.y,ss*dx+cc*dz);
      if(i&&j){
        this.triangle(k-n-2,k-1,k);
        this.triangle(k-n-2,k,k-n-1);
      }
    }
  }
  finish(){
    this.setDrawRange(0,this.used);
    this.vertex.needsUpdate=this.triangles.needsUpdate=true;
  }
}
