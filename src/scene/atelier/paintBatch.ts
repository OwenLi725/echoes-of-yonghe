import * as T from "three";
import type {Studio} from "./studio";

type View=T.Frustum|T.FrustumArray;
type Member={mesh:T.Mesh,used:boolean,z:number,eligible:boolean,copy:number};
const slots=16;

function eligible(o:T.Mesh,m:T.Material){
  if(o.material!==m||!o.receiveShadow||
    o instanceof T.InstancedMesh||o instanceof T.SkinnedMesh||
    o.renderOrder!==0||!o.frustumCulled||!o.layers.isEnabled(0)||
    o.onBeforeRender!==T.Mesh.prototype.onBeforeRender||o.onAfterRender!==T.Mesh.prototype.onAfterRender)return false;
  const g=o.geometry,{position,color,normal,surface}=g.attributes;
  return !!g.index&&!g.drawRange.start&&g.drawRange.count===Infinity&&!g.morphAttributes.position&&
    position instanceof T.BufferAttribute&&position.array instanceof Float32Array&&
    normal instanceof T.BufferAttribute&&normal.array instanceof Int16Array&&normal.normalized&&
    color instanceof T.Float16BufferAttribute&&surface instanceof T.Float16BufferAttribute&&
    position.itemSize===3&&normal.itemSize===3&&color.itemSize===3&&surface.itemSize===3&&
    position.usage===T.StaticDrawUsage&&normal.usage===T.StaticDrawUsage&&color.usage===T.StaticDrawUsage&&
    surface.usage===T.StaticDrawUsage&&g.index.usage===T.StaticDrawUsage;
}

// The same painted material on many small carvings. All three transforms
// are rounded just once on upload, matching the individual meshes. Keep
// the half-float pigments and the original local normals and UV seams.
class Sheet{
  private readonly models=new Float32Array(slots*16);
  private readonly eyes=new Float32Array(slots*16);
  private readonly normals=new Float32Array(slots*9);
  readonly members:Member[]=[];
  private readonly prepared:number[]=[];
  private readonly shape:T.BufferGeometry;
  readonly mesh:T.Mesh;
  constructor(studio:Studio,private readonly capacity:number){
    const src=studio.workshop.material(),m=studio.workshop.clone(src);
    m.customProgramCacheKey=()=>src.customProgramCacheKey()+"-paints-"+slots;
    m.onBeforeCompile=(s,r)=>{
      src.onBeforeCompile(s,r);
      s.uniforms.sites={value:this.models};
      s.uniforms.eyes={value:this.eyes};
      s.uniforms.axes={value:this.normals};
      s.vertexShader=s.vertexShader.replace("#include <batching_vertex>",`
        #ifdef USE_BATCHING
          mat4 batchingMatrix=mat4(1.);
        #endif
      `).replace("void main() {",`
        #ifdef USE_BATCHING
          #define crest gl_DrawID
        #else
          attribute float crest;
        #endif
        uniform mat4 sites[${slots}];
        uniform mat4 eyes[${slots}];
        uniform mat3 axes[${slots}];
        void main() {
        #define modelMatrix sites[int(crest)]
        #define modelViewMatrix eyes[int(crest)]
        #define normalMatrix axes[int(crest)]
      `);
    };
    this.shape=studio.track(new T.BufferGeometry());
    this.shape.boundingSphere=new T.Sphere(new T.Vector3(),248);
    this.mesh=new T.Mesh(this.shape,m);
    this.mesh.name="Polychrome fittings";
    this.mesh.receiveShadow=true;
    this.mesh.raycast=()=>{};
    this.mesh.onBeforeRender=(_r,_s,lens)=>this.sync(lens);
  }
  private readonly mv=new T.Matrix4();
  private readonly normal=new T.Matrix3();
  sync(lens:T.Camera){
    const {mv,normal}=this;
    for(let j=0;j<this.members.length;j++){
      const matrix=this.members[j].mesh.matrixWorld;
      matrix.toArray(this.models,16*j);
      mv.multiplyMatrices(lens.matrixWorldInverse,matrix).toArray(this.eyes,16*j);
      normal.getNormalMatrix(mv).toArray(this.normals,9*j);
    }
  }
  get firstItem(){return this.members[0]}
  get active(){return this.members.length>1}
  get limit(){return this.capacity}
  set(list:Member[],offset:number,end:number){
    this.members.length=0;
    for(let i=offset;i<end;i++){
      list[i].used=true;
      this.members.push(list[i]);
    }
  }

  // The fallback shares the same position, enamel and normal buffers
  // with the library. A turn only changes the order of its triangles
  // and a one-byte selector for each affected vertex.
  clear(){this.prepared.length=0}
  compact(book:T.BatchedMesh,copies:Map<T.BufferGeometry,Stock>){
    if(!this.active)return;
    const g=this.shape,source=book.geometry;
    if(!g.index){
      const size=source.attributes.position.count;
      for(const field in source.attributes)g.setAttribute(field,source.attributes[field]);
      g.setAttribute("crest",new T.Uint8BufferAttribute(size,1).setUsage(T.DynamicDrawUsage));
      g.setIndex(new T.BufferAttribute(new Uint32Array(6*this.limit),1).setUsage(T.DynamicDrawUsage));
    }
    const crest=g.attributes.crest as T.BufferAttribute,index=g.index!;
    let i=0,from=-1;
    for(let k=0;k<this.members.length;k++){
      const piece=this.members[k],geo=piece.mesh.geometry;
      const id=copies.get(geo)!.ids[piece.copy];
      if(this.prepared[k]!==id){
        this.prepared[k]=id;
        const {vertexStart:v,vertexCount:n}=book.getGeometryRangeAt(id);
        crest.array.fill(k,v,v+n);
        crest.addUpdateRange(v,n);
        if(from<0)from=i;
      }
      if(from>=0){
        const {indexStart:s,indexCount:t}=book.getGeometryRangeAt(id);
        index.array.set(source.index!.array.subarray(s,s+t),i);
      }
      i+=geo.index!.count;
    }
    if(from>=0){
      this.prepared.length=this.members.length;
      index.addUpdateRange(from,i-from);
      index.needsUpdate=crest.needsUpdate=true;
    }
    g.setDrawRange(0,i);
  }
}

type Stock={ids:number[],count:number};
// A shared store for the shapes already seen on this walk. Only the
// ordered instance IDs change as the camera turns. Without multi-draw
// support each sheet falls back to one compact, indexed mesh.
class PaintedLibrary{
  readonly book:T.BatchedMesh;
  private readonly copies=new Map<T.BufferGeometry,Stock>();
  private readonly ids:number[]=[];
  constructor(studio:Studio,private readonly sheets:Sheet[]){
    const limit=sheets.reduce((n,s)=>n+s.limit,0);
    const book=this.book=studio.track(new T.BatchedMesh(slots,limit,limit*6,sheets[0].mesh.material as T.Material));
    // Each run has its own uniform palette and its own place in the
    // renderer's opaque order. All of them read the same geometry.
    (book as T.Mesh).material=sheets.map(s=>s.mesh.material as T.Material);
    book.name="Carvings in view";
    book.receiveShadow=true;
    book.sortObjects=false;book.perObjectFrustumCulled=false;
    book.boundingSphere=new T.Sphere(new T.Vector3(),248);
    book.raycast=()=>{};
    book.visible=false;
    const present=book.onBeforeRender;
    book.onBeforeRender=(r,scene,c,geometry,m,group)=>{
      const page=sheets.find(sheet=>sheet.mesh.material===m)!;
      page.sync(c);
      const n=page.members.length;
      for(let j=0;j<this.ids.length;j++){
        const id=this.ids[j];
        book.setVisibleAt(id,j<n);
        if(j<n)book.setGeometryIdAt(id,this.copies.get(page.members[j].mesh.geometry)!.ids[0]);
      }
      present.call(book,r,scene,c,geometry,m,group);
    };
  }
  load(native:boolean){
    const book=this.book,{geometry}=book;
    geometry.clearGroups();
    for(const entry of this.copies.values())entry.count=0;
    let poses=0,v=0,t=0;
    for(let i=0;i<this.sheets.length;i++){
      const page=this.sheets[i];
      if(!page.active)continue;
      poses=Math.max(poses,page.members.length);
      let count=0;
      for(const member of page.members){
        const g=member.mesh.geometry;
        let entry=this.copies.get(g);
        if(!entry)this.copies.set(g,entry={ids:[],count:0});
        // A draw ID distinguishes identical pavilions in different
        // places. With an ordinary index each needs its own selector.
        member.copy=native?0:entry.count;
        if(member.copy>=entry.count){
          entry.count++;
          if(entry.count>entry.ids.length){
            v+=g.attributes.position.count;
            t+=g.index!.count;
          }
        }
        count+=g.index!.count;
      }
      geometry.addGroup(0,count,i);
    }
    if(!poses)return false;
    if(v>book.unusedVertexCount||t>book.unusedIndexCount){
      for(const id of this.ids)book.deleteInstance(id);
      this.ids.length=0;
      for(const [g,entry] of this.copies){
        while(entry.ids.length>entry.count)book.deleteGeometry(entry.ids.pop()!);
        if(!entry.count)this.copies.delete(g);
      }
      for(const page of this.sheets)page.clear();
      book.optimize();
    }
    const first=!geometry.index;
    for(const [g,entry] of this.copies){
      while(entry.ids.length<entry.count)entry.ids.push(book.addGeometry(g));
    }
    if(first){
      // Three creates a generic Uint16 attribute for packed half floats.
      // Keep exactly those bits but restore their original WebGL type.
      for(const key of ["color","surface"])geometry.setAttribute(key,
        new T.Float16BufferAttribute(geometry.attributes[key].array,3));
    }
    if(native){
      const sample=this.copies.values().next().value!.ids[0];
      while(this.ids.length<poses)this.ids.push(book.addInstance(sample));
    }else{
      for(const page of this.sheets)page.compact(book,this.copies);
      geometry.index!.clearUpdateRanges();
    }
    return true;
  }
}
// Pick contiguous runs in the original opaque drawing order. A roof
// overlaps the door frame below it and the fish sits on its brocade.
// Equal-depth samples along these joints must always have the same owner.
class Runs{
  private readonly score:Uint16Array;
  private readonly lengths:Uint8Array;
  private readonly stride:number;
  constructor(count:number,private readonly sheets:Sheet[]){
    this.stride=count+1;
    this.score=new Uint16Array((sheets.length+1)*this.stride);
    this.lengths=new Uint8Array(sheets.length*this.stride);
  }
  choose(list:Member[]){
    const n=list.length,{stride,score,lengths,sheets}=this;
    // At every position, either leave this object on the ordinary
    // path, or include it at the start of the next contiguous run.
    for(let k=sheets.length-1;k>=0;k--){
      const row=k*stride,cap=sheets[k].limit;
      score[row+n]=0;
      for(let i=n-1;i>=0;i--){
        let best=score[row+i+1],take=0,v=0,t=0;
        for(let j=i;j<Math.min(n,i+slots);j++){
          if(!list[j].eligible)break;
          const g=list[j].mesh.geometry;
          v+=g.attributes.position.count;t+=g.index!.count;
          if(v>cap||t>6*cap)break;
          const saved=j-i+score[row+stride+j+1];
          if(saved>best){best=saved;take=j+1-i}
        }
        score[row+i]=best;
        lengths[row+i]=take;
      }
    }
    let i=0;
    for(let k=0;k<sheets.length;k++){
      const row=k*stride;
      while(i<n&&!lengths[row+i])i++;
      const end=i<n?i+lengths[row+i]:i;
      sheets[k].set(list,i,end);i=end;
    }
  }
}

export class PaintBatch{
  private readonly pieces:Member[]=[];
  private readonly list:Member[]=[];
  private readonly sheets:Sheet[]=[];
  private readonly group=new T.Group();
  private view?:View;
  private override=false;
  private installed=false;
  private readonly position=new T.Vector4();
  private readonly projection=new T.Matrix4();
  private direction=1;
  private readonly original:T.MeshStandardMaterial;
  private readonly order=new WeakMap<T.Material,Sheet>();
  private readonly library:PaintedLibrary;
  private native=false;
  private runs?:Runs;
  constructor(private readonly studio:Studio){
    this.group.name="Painted architecture";
    studio.root.add(this.group);
    this.original=studio.workshop.material();
    for(let i=0;i<4;i++){
      const sheet=new Sheet(studio,152*1024);
      this.sheets.push(sheet);
      this.group.add(sheet.mesh);
      this.order.set(sheet.mesh.material as T.Material,sheet);
      sheet.mesh.intersectsFrustum=f=>{
        if(this.override)return false;
        if(sheet===this.sheets[0]){
          this.gather(f);
          this.library.load(false);
        }
        return sheet.active;
      };
    }
    this.library=new PaintedLibrary(studio,this.sheets);
    const {book}=this.library;
    this.group.add(book);
    book.intersectsFrustum=f=>{
      if(this.override)return false;
      this.gather(f);
      return this.library.load(true);
    };
  }
  finish(){
    this.studio.root.traverse(o=>{
      if(o instanceof T.Mesh&&!(o instanceof T.InstancedMesh||o instanceof T.SkinnedMesh)&&o.material===this.original){
        this.pieces.push({mesh:o,used:false,z:0,eligible:false,copy:0});
      }
    });
    this.runs=new Runs(this.pieces.length,this.sheets);
  }
  // A shared draw occupies the exact sort position of its first member.
  // Leave the renderer's normal ordering intact for all other pairs.
  private readonly first=(a:T.RenderItem,b:T.RenderItem)=>{
    const lane=a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder;
    if(lane)return lane;
    const left=this.order.get(a.material)?.firstItem,right=this.order.get(b.material)?.firstItem;
    return (left?this.original.id:a.material.id)-(right?this.original.id:b.material.id)||
      a.materialVariant-b.materialVariant||(left?.z??a.z)-(right?.z??b.z)||
      (left?.mesh.id??a.id)-(right?.mesh.id??b.id);
  };
  attach(scene:T.Scene){
    const before=scene.onBeforeRender,after=scene.onAfterRender;
    scene.onBeforeRender=(renderer,world,camera,...args)=>{
      before.call(scene,renderer,world,camera,...args);
      // Only our regular paint materials can interpret the per-piece
      // transforms. A uniform depth or silhouette pass needs each
      // original mesh, even when it reuses the same frustum object.
      this.override=world.overrideMaterial!=null;
      if(this.override){this.view=undefined;return}
      this.projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      this.direction=camera.reversedDepth?-1:1;
      if(this.group.visible){
        const enabled=renderer.extensions.has("WEBGL_multi_draw");
        if(this.native!==enabled){
          this.native=enabled;this.library.book.visible=enabled;
          for(const page of this.sheets)page.mesh.visible=!enabled;
        }
        renderer.setOpaqueSort(this.first);
      }
    };
    scene.onAfterRender=(renderer,...args)=>{
      renderer.setOpaqueSort(null);
      after.call(scene,renderer,...args);
    };
  }
  private install(){
    // Capture the final camera-specific wall and gate visibility tests.
    for(const piece of this.pieces){
      const o=piece.mesh,inside=o.intersectsFrustum;
      o.intersectsFrustum=f=>!(piece.used&&this.group.visible&&this.view===f)&&inside.call(o,f);
    }
    this.installed=true;
  }
  private gather(f:View){
    if(!this.installed)this.install();
    const m=this.original,list=this.list;
    list.length=0;
    for(const piece of this.pieces){
      piece.used=false;
      const mesh=piece.mesh;
      if(!m.visible||mesh.material!==m||!mesh.parent||!mesh.layers.isEnabled(0)||mesh.renderOrder)continue;
      let obj:T.Object3D|null=mesh;
      while(obj?.visible)obj=obj.parent;
      if(obj||mesh.frustumCulled&&!mesh.intersectsFrustum(f))continue;
      const geo=mesh.geometry;
      if(!geo.boundingSphere)geo.computeBoundingSphere();
      const p=geo.boundingSphere!.center;
      piece.z=this.position.set(p.x,p.y,p.z,1).applyMatrix4(mesh.matrixWorld).applyMatrix4(this.projection).z*this.direction;
      piece.eligible=eligible(mesh,m);
      list.push(piece);
    }
    list.sort((a,b)=>a.z-b.z||a.mesh.id-b.mesh.id);
    this.runs?.choose(list);
    this.view=f;
  }
}
