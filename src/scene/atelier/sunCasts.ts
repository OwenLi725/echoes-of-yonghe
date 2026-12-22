import * as T from "three";
import {CastDepth} from "./castDepth";
import {SKYLINE_SHADOW} from "../groveVisibility";

// The smaller sunlight maps cover 64 metres in 512 or 1024 samples.
// Build a second index from the distant drawing. Each cell keeps the
// mean position of its original vertices. This leaves a straight wall
// on its actual plane even when it does not fall on a grid boundary.
export function silhouette(source:T.BufferGeometry,cell=.092){
  const v=source.getAttribute("position"),triangles=source.getIndex()!;
  const count=new Uint32Array(v.count);
  const xyz=new Float32Array(v.count*3);
  const map=new Uint32Array(v.count);
  const cells=new Map<number,number>();
  for(let i=0;i<v.count;i++){
    const x=v.getX(i),y=v.getY(i),z=v.getZ(i);
    const hash=Math.round(x/cell)+32768*(Math.round(y/cell)+32768*Math.round(z/cell));
    let j=cells.get(hash);
    if(j===undefined){j=cells.size;cells.set(hash,j)}
    map[i]=j;
    xyz[3*j]+=x;
    xyz[3*j+1]+=y;
    xyz[3*j+2]+=z;
    count[j]++;
  }
  for(let i=0;i<cells.size;i++){
    xyz[i*3]/=count[i];
    xyz[i*3+1]/=count[i];
    xyz[i*3+2]/=count[i];
  }
  const cast=new T.BufferGeometry();
  const index:number[]=[];
  for(let i=0;i<triangles.count;i+=3){
    const a=map[triangles.getX(i)],b=map[triangles.getX(i+1)],c=map[triangles.getX(i+2)];
    if(a!==b&&a!==c&&b!==c)index.push(a,b,c);
  }
  cast.setIndex(index);
  cast.setAttribute("position",new T.BufferAttribute(xyz.slice(0,cells.size*3),3));
  cast.computeBoundingSphere();
  return cast;
}

// Use an index into the actual posed garment. Vertices on different
// bones (a hand beside a sleeve, a loose lock behind the head) must not
// merge. Keep a real vertex close to each cell centre, so the skin
// weights and the embroidery's displacement still follow the live pose.
export function garmentShadow(g:T.BufferGeometry){
  const v=g.getAttribute("position"),bones=g.getAttribute("skinIndex");
  const index=g.index!,grid=new Map<number,number>();
  const map=new Uint32Array(v.count);
  const samples:number[]=[],error:number[]=[];
  const scale=1/.064;
  // Two sleeve positions may share a buffer. Only a vertex of the
  // occupied hand can represent one of its cells in the shadow.
  const {start,count}=g.drawRange;
  const end=Math.min(index.count,start+count);
  const keep=new Uint8Array(v.count);
  for(let i=start;i<end;i++)keep[index.getX(i)]=1;
  for(let i=0;i<v.count;i++){
    if(!keep[i])continue;
    const x=v.getX(i)*scale,y=v.getY(i)*scale,z=v.getZ(i)*scale;
    const a=Math.round(x),b=Math.round(y),c=Math.round(z);
    const id=a+256*(b+256*(c+256*bones.getX(i)));
    const d=(x-a)**2+(y-b)**2+(z-c)**2;
    let k=grid.get(id);
    if(k===undefined){
      k=samples.length;
      grid.set(id,k);
      samples.push(i);error.push(d);
    }else if(d<error[k]){
      samples[k]=i;error[k]=d;
    }
    map[i]=k;
  }
  const reduced:number[]=[];
  for(let i=start;i<end;i+=3){
    const a=map[index.getX(i)],b=map[index.getX(i+1)],c=map[index.getX(i+2)];
    if(a!==b&&b!==c&&a!==c)reduced.push(samples[a],samples[b],samples[c]);
  }
  const cast=new T.BufferGeometry();
  for(const name in g.attributes)cast.setAttribute(name,g.getAttribute(name));
  cast.setIndex(reduced);
  cast.boundingSphere=g.boundingSphere;
  return cast;
}

type Walker={sunlight:(width:number)=>void};
export class SunCasts {
  private size=2048;
  private readonly walkers:Walker[]=[];
  follow(actor:Walker){
    this.walkers.push(actor);
    actor.sunlight(this.size);
  }
  private readonly copies=new WeakMap<T.BufferGeometry,T.BufferGeometry>();
  private readonly pairs:{object:T.Mesh,cast:T.Mesh}[]=[];
  constructor(private readonly track:<A extends {dispose:()=>void}>(asset:A)=>A){}
  // A number of standalone fittings have just one level of detail.
  // Only solid, rigid carver meshes are eligible. Collect first, then
  // add children, so traversal cannot discover its own new shadows.
  private readonly solids:T.Mesh[]=[];
  finish(root:T.Object3D){
    const done=new Set(this.pairs.map(p=>p.object));
    const items:T.Mesh[]=[];
    root.traverse(o=>{
      if(!(o instanceof T.Mesh)||!o.castShadow||!o.layers.isEnabled(0))return;
      if(!this.solids.includes(o))this.solids.push(o);
      if(!done.has(o)&&
        o.geometry.getAttribute("surface")&&!o.customDepthMaterial&&
        !o.geometry.morphAttributes.position)items.push(o);
    });
    for(const m of items)this.add(m,m.geometry);
  }
  add(object:T.Mesh,distant:T.BufferGeometry){
    if(!object.castShadow||object instanceof T.InstancedMesh||object instanceof T.SkinnedMesh||
      !distant.index||!object.geometry.index||object.geometry.index.count<40000||
      !(object.material instanceof T.MeshStandardMaterial)||object.material.transparent||object.material.alphaTest||
      object.material.displacementMap||object.material.side!==T.DoubleSide)return;
    let geometry=this.copies.get(distant);
    if(!geometry){
      // Small indoor implements need a finer rim than the distant roofs.
      const solid=distant===object.geometry;
      geometry=this.track(silhouette(distant,solid?.049:.092));
      this.copies.set(distant,geometry);
    }
    if(!geometry.index?.count)return;
    const cast=new T.Mesh(geometry,object.material);
    cast.layers.set(SKYLINE_SHADOW);
    cast.name=object.name+" · sunlight";
    cast.castShadow=true;
    cast.visible=false;
    object.add(cast);
    this.pairs.push({object,cast});
  }
  depth?:CastDepth;
  attach(scene:T.Scene,sun:T.DirectionalLight){
    this.depth??=this.track(new CastDepth(this.pairs,scene,sun,this.track,this.solids));
  }
  resize(width:number){
    if(width!==this.size){
      this.size=width;
      for(const actor of this.walkers)actor.sunlight(width);
    }
    for(const {object,cast} of this.pairs){
      object.castShadow=width>1024;
      cast.visible=!object.castShadow;
    }
  }
}
