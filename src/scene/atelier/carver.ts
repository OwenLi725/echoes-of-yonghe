import * as T from "three";
import {finishPatches} from "./patchFinish";

export type P = [number,number,number];
export type Section = [y:number, width:number, depth:number, x?:number, z?:number];
export const tau = 2*Math.PI;
export const sat = (t:number) => Math.max(0,Math.min(1,t));
export const mix = (a:number,b:number,t:number) => a+(b-a)*t;
export function smooth(a:number,b:number,x:number){
  const t=sat((x-a)/(b-a));return t*t*(3-2*t);
}
export function gauss(x:number,w:number){return Math.exp(-x*x/(w*w))}
export function gradient(a:string,b:string,t:number){
  return '#'+new T.Color(a).lerp(new T.Color(b),t).getHexString();
}

type Point = [number,number,number,...number[]];
type Sample = (u:number,v:number,i:number,j:number)=>Point;
type Skin = (x:number,y:number,z:number)=>[number,number,number];
const colors=new Map<string,T.Color>();
function rgb(col:string){
  let c=colors.get(col);
  if(!c){c=new T.Color(col);colors.set(col,c)}
  return c;
}

// Indexed patch builder. Last three optional samples describe cavity shading
// and the two coordinates on the corresponding artisan texture.
export class Carver {
  positions:number[]=[];
  tint:number[]=[];
  surface:number[]=[];
  index:number[]=[];
  bones:number[]=[];
  weights:number[]=[];
  private seams:number[]=[];
  joint:number|Skin=0;
  constructor(readonly rigged=false,readonly simple=false,readonly distanceIndex?:number[]){}
  get count(){return this.positions.length/3}
  // A lathe may need many more cuts through a carved frieze than
  // through the adjoining polished fillets. Join neighbouring rings
  // without T-junctions, even when their sample counts differ.
  static turnedStone(rings:readonly number[],col:string,paint:number,sample:Sample){
    const body=new Carver();
    const c=rgb(col);
    for(let j=0;j<rings.length;j++){
      const n=rings[j],start=body.count;
      for(let i=0;i<=n;i++){
        const u=i/n,v=j/(rings.length-1);
        const [x,y,z,light=1,s=u,t=v]=sample(u,v,i,j);
        body.positions.push(x,y,z);
        body.tint.push(c.r*light,c.g*light,c.b*light);
        body.surface.push(s,t,paint);
      }
      body.seams.push(start,start+n);
      if(!j)continue;
      const m=rings[j-1],prev=start-m-1;
      let a=0,b=0;
      while(a<m||b<n){
        if((a+1)*n<=(b+1)*m){
          body.index.push(prev+a,prev+a+1,start+b);
          a++;
        }else{
          body.index.push(prev+a,start+b+1,start+b);
          b++;
        }
      }
    }
    return body.geometry();
  }
  patch(n:number,m:number,col:string,paint:number,sample:Sample,wrap=false,invert=false,distant?:readonly [number,number]){
    const start=this.count, pitch=n+1, c=rgb(col);
    if(this.distanceIndex){
      // Coarser triangles use the same outer rings, seams, surface
      // coordinates and skinning as the full detail drawing. Keep
      // narrow bands and irregular loft profiles continuous.
      const far=this.distanceIndex;
      const cols=distant?.[0]??(n<7?n:n>=28?Math.ceil(n/2):Math.max(5,Math.round(n*.51)));
      const rows=distant?.[1]??(m<8||n<5||!wrap?m:Math.ceil(m*.545));
      let lower=start;
      for(let v=1;v<=rows;v++){
        const upper=start+Math.round(v*m/rows)*pitch;
        let left=0;
        for(let u=1;u<=cols;u++){
          const right=Math.round(u*n/cols);
          const a=lower+left,b=lower+right,c=upper+right,d=upper+left;
          if(!invert)far.push(a,b,c,a,c,d);
          else far.push(a,c,b,a,d,c);
          left=right;
        }
        lower=upper;
      }
    }
    // Each patch has a uniform material while the sample can return
    // either three coordinates or an additional shade and UV pair.
    const {positions,tint,surface,bones,weights,index}=this;
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const u=i/n,v=j/m;
      const a=sample(u,v,i,j);
      const x=a[0],y=a[1],z=a[2];
      const light=a.length>3?a[3]??1:1;
      const s=a.length>4?a[4]??u:u,t=a.length>5?a[5]??v:v;
      positions.push(x,y,z);
      tint.push(c.r*light,c.g*light,c.b*light);
      surface.push(s,t,paint);
      if(this.rigged){
        const b=this.joint;
        if(typeof b==='number'){
          bones.push(b,0,0,0);weights.push(1,0,0,0)
        }else{
          const pair=b(x,y,z), w=sat(pair[2]);
          bones.push(pair[0],pair[1],0,0);weights.push(1-w,w,0,0)
        }
      }
      const k=start+j*pitch+i;
      if(wrap&&i===0)this.seams.push(k,k+n);
      if(i&&j){
        const bl=k-pitch-1,br=k-pitch,tl=k-1;
        if(!invert)index.push(bl,br,k,bl,k,tl);
        else index.push(bl,k,br,bl,tl,k);
      }
    }
    return this;
  }
  dome(col:string,center:P,r:P,kind=0,n=this.simple?8:16,m=this.simple?5:9,tilt=0,shade=.36){
    const [x,y,z]=center,a=Math.cos(tilt),b=Math.sin(tilt);
    return this.patch(n,m,col,kind,(u,v)=>{
      const t=tau*u, l=(v-.5)*(Math.PI-.001),s=Math.cos(l);
      const X=r[0]*s*Math.sin(t),Y=r[1]*Math.sin(l);
      return [x+X*a-Y*b,y+Y*a+X*b,z+r[2]*s*Math.cos(t),1-(1-v)*shade]
    },true)
  }
  loft(col:string,lines:Section[],kind=0,n=this.simple?10:20,fold=0,shift=0,uvScale=1){
    return this.patch(n,lines.length-1,col,kind,(u,v,i,j)=>{
      const [y,w,d,x=0,z=0]=lines[j],th=tau*(u-.5)+shift;
      const pleat=Math.sin(10*th+y*2.7)+.46*Math.sin(17*th-y*4.5);
      const s=1+fold*pleat;
      return [x+w*s*Math.sin(th),y,z+d*s*Math.cos(th),(.89+fold*pleat*2)*(.82+.18*Math.sin(Math.PI*v)),u*uvScale,v];
    },true);
  }
  // Tubes use parallel transport, avoiding a visible seam on changing tangents.
  line(col:string,path:P[],radius:number|number[],kind=0,n=this.simple?5:8,detail=1){
    const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)));
    const count=(path.length-1)*detail;
    const points=curve.getPoints(count);
    let normal=new T.Vector3(0,0,1);
    const frames=points.map((p,i)=>{
      const t=new T.Vector3().subVectors(points[Math.min(count,i+1)],points[Math.max(0,i-1)]).normalize();
      if(Math.abs(t.dot(normal))>.985)normal.set(1,0,0);
      if(Math.abs(t.dot(normal))>.985)normal.set(0,1,0);
      const binorm=new T.Vector3().crossVectors(t,normal).normalize();
      normal=new T.Vector3().crossVectors(binorm,t).normalize();
      const k=Math.floor(i/detail);
      return {p,normal,binorm,r:typeof radius==='number'?radius:mix(radius[k],radius[Math.min(k+1,path.length-1)],i/detail-k)};
    });
    return this.patch(n,count,col,kind,(u,_v,_i,j)=>{
      const {p,normal:a,binorm:b,r}=frames[j],c=r*Math.cos(tau*u),s=r*Math.sin(tau*u);
      return [p.x+a.x*c+b.x*s,p.y+a.y*c+b.y*s,p.z+a.z*c+b.z*s,.92+.08*Math.cos(tau*u)];
    },true)
  }
  block(col:string,center:P,size:P,kind=0,turn=0,rx=0,rz=0){
    const matrix=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,turn,rz,"YXZ"));
    const p=new T.Vector3(), [x,y,z]=center,[w,h,d]=size;
    for(let k=0;k<6;k++){
      const s=k%2===0?1:-1;
      this.patch(1,1,col,kind,(u,v)=>{
        if(k<2)p.set((u-.5)*w*s,(v-.5)*h,.5*d*s);
        else if(k<4)p.set(.5*w*s,(v-.5)*h,(.5-u)*d*s);
        else p.set((u-.5)*w,.5*h*s,(.5-v)*d*s);
        p.applyMatrix4(matrix);
        return [p.x+x,p.y+y,p.z+z,k===5?.52:k===4?1.12:.85+.14*v];
      });
    }
    return this;
  }
  geometry(pack=false){
    const g=new T.BufferGeometry();
    const points=new Float32Array(this.positions);
    g.setAttribute('position',new T.BufferAttribute(points,3));
    const shade=(data:number[])=>{
      if(!pack)return new T.Float32BufferAttribute(data,3);
      const attr=new T.Float16BufferAttribute(data.length,3);
      for(let i=0;i<data.length;i++)attr.array[i]=T.DataUtils.toHalfFloat(data[i]);
      return attr;
    };
    g.setAttribute('color',shade(this.tint));
    g.setAttribute('surface',shade(this.surface));
    if(this.rigged&&pack){
      // No character blends more than two joints at any vertex.
      // Round the pair together so every sum remains exactly one.
      g.setAttribute('skinIndex',new T.Uint8BufferAttribute(this.bones,4));
      const weights=new T.Uint16BufferAttribute(this.weights.length,4,true);
      for(let i=0;i<this.weights.length;i+=4){
        const w=Math.round(this.weights[i+1]*65535);
        weights.array[i]=65535-w;
        weights.array[i+1]=w;
      }
      g.setAttribute('skinWeight',weights);
    }else if(this.rigged){
      g.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.bones,4));
      g.setAttribute('skinWeight',new T.Float32BufferAttribute(this.weights,4));
    }
    g.setIndex(this.index);
    const {normals:attr,sphere}=finishPatches(points,this.index,this.seams);
    g.boundingSphere=sphere;
    if(pack){
      const normal=new T.Int16BufferAttribute(attr.array.length,3,true);
      for(let i=0;i<attr.array.length;i++)normal.array[i]=Math.round(attr.array[i]*32767);
      g.setAttribute("normal",normal);
    }else g.setAttribute("normal",attr);
    return g;
  }
}
