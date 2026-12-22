import * as T from "three";
import {SKYLINE_SHADOW} from "../groveVisibility";

type Take=<A extends {dispose:()=>void}>(a:A)=>A;
type Side=typeof T.FrontSide|typeof T.DoubleSide;
type Piece={mesh:T.Mesh,submitted:boolean};
const slots=48;
const vertices=(a:Piece)=>a.mesh.geometry.attributes.position.count;
function solid(o:T.Mesh,side:Side){
  const m=o.material,g=o.geometry,p=g.attributes.position;
  return !(o instanceof T.InstancedMesh||o instanceof T.SkinnedMesh||o.customDepthMaterial||
    g.morphAttributes.position||!o.frustumCulled||o.onBeforeShadow!==T.Mesh.prototype.onBeforeShadow||
    o.onAfterShadow!==T.Mesh.prototype.onAfterShadow)&&
    m instanceof T.MeshStandardMaterial&&m.side===side&&m.shadowSide===null&&
    !m.displacementMap&&!m.alphaTest&&!m.alphaToCoverage&&!m.wireframe&&!m.clipShadows&&!m.transparent&&
    !g.drawRange.start&&g.drawRange.count===Infinity&&p instanceof T.BufferAttribute&&
    p.itemSize===3&&p.array instanceof Float32Array&&!p.normalized&&p.usage===T.StaticDrawUsage&&
    (!g.index||g.index.usage===T.StaticDrawUsage);
}

// A bounded set of rigid objects sharing one shadow pass. Keep the
// points in the modeller's local coordinates and give the shader the
// very same light-space matrix a separate draw would have received.
// Baking world positions instead rounds twice and changes depth texels
// on the steps. No colour data, bones or animated vertices are copied.
export class SunBatch {
  private installed=false;
  private readonly pieces:Piece[];
  private readonly selected:Piece[]=[];
  private readonly prepared:T.BufferGeometry[]=[];
  private readonly forms=new Float32Array(slots*16);
  private readonly view=new T.Matrix4();
  private batch?:T.Mesh;
  constructor(private readonly root:T.Group,private readonly sun:T.DirectionalLight,
    objects:readonly T.Mesh[],private readonly side:Side,private readonly limit:number,private readonly take:Take){
    this.pieces=objects.filter(o=>solid(o,side)).map(mesh=>({mesh,submitted:false}));
  }
  private install(){
    // The courtyard has installed its wall occlusion checks by the time
    // of the first frame. Preserve them in every view except that of
    // this light, and skip only pieces committed to the current pass.
    for(const entry of this.pieces){
      const o=entry.mesh,intersects=o.intersectsFrustum;
      o.intersectsFrustum=f=>!(entry.submitted&&f===this.sun.shadow.getFrustum())&&intersects.call(o,f);
    }
    this.installed=true;
  }
  private allocate(){
    const n=this.limit;
    const g=this.take(new T.BufferGeometry());
    g.setAttribute("position",new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage));
    g.setAttribute("form",new T.BufferAttribute(new Uint8Array(n),1).setUsage(T.DynamicDrawUsage));
    g.setIndex(new T.BufferAttribute(n<65535?new Uint16Array(n*6):new Uint32Array(n*6),1).setUsage(T.DynamicDrawUsage));
    const blank=this.take(new T.MeshBasicMaterial({side:this.side}));
    const depth=this.take(new T.MeshDepthMaterial());
    depth.customProgramCacheKey=()=>"sun-forms-"+slots;
    depth.onBeforeCompile=shader=>{
      shader.uniforms.forms={value:this.forms};
      shader.vertexShader="attribute float form;\nuniform mat4 forms["+slots+"];\n"+shader.vertexShader.replace(
        "#include <project_vertex>",`vec4 mvPosition=forms[int(form)]*vec4(transformed,1.);
        gl_Position=projectionMatrix*mvPosition;`);
    };
    const batch=new T.Mesh(g,blank);
    batch.name="Sunlight / "+(this.side===T.DoubleSide?"carvings":"walls");
    batch.customDepthMaterial=depth;
    batch.layers.set(SKYLINE_SHADOW);
    batch.frustumCulled=false;
    batch.castShadow=true;
    this.root.add(batch);
    return this.batch=batch;
  }
  draw(enabled:boolean){
    if(this.batch)this.batch.visible=false;
    if(this.pieces.length<2)return;
    if(!this.installed)this.install();
    const camera=this.sun.shadow.camera,f=this.sun.shadow.getFrustum(),list=this.selected;
    list.length=0;
    for(const piece of this.pieces){
      piece.submitted=false;
      const o=piece.mesh;
      if(!enabled||!o.castShadow||!o.layers.test(camera.layers)||!solid(o,this.side)||
        !(o.material as T.Material).visible)continue;
      let a:T.Object3D|null=o;
      while(a?.visible)a=a.parent;
      if(!a&&o.intersectsFrustum(f))list.push(piece);
    }
    if(list.length<2)return;
    // Large roofs can occupy an entire buffer. Give the small fittings
    // priority. Anything that does not fit remains on the original path.
    list.sort((a,b)=>vertices(a)-vertices(b));
    let n=0,v=0,i=0;
    for(const piece of list){
      const count=vertices(piece),index=piece.mesh.geometry.index?.count??count;
      if(n===slots||v+count>this.limit)break;
      if(i+index>6*this.limit)continue;
      list[n++]=piece;
      v+=count;i+=index;
    }
    if(n<2)return;
    const batch=this.batch??this.allocate(),g=batch.geometry;
    const positions=g.attributes.position as T.BufferAttribute,forms=g.attributes.form as T.BufferAttribute,index=g.index!;
    let dirty=-1,start=0;
    i=v=0;
    for(let k=0;k<n;k++){
      const piece=list[k],mesh=piece.mesh,source=mesh.geometry,p=source.attributes.position;
      this.view.multiplyMatrices(camera.matrixWorldInverse,mesh.matrixWorld).toArray(this.forms,16*k);
      if(dirty<0&&this.prepared[k]!==source){dirty=v;start=i}
      if(dirty>=0){
        this.prepared[k]=source;
        positions.array.set(p.array,3*v);
        forms.array.fill(k,v,v+p.count);
        const ids=source.index?.array;
        if(ids)for(let j=0;j<ids.length;j++)index.array[i+j]=v+ids[j];
        else for(let j=0;j<p.count;j++)index.array[i+j]=v+j;
      }
      piece.submitted=true;
      v+=p.count;
      i+=source.index?.count??p.count;
    }
    if(dirty>=0){
      this.prepared.length=n;
      positions.clearUpdateRanges();forms.clearUpdateRanges();index.clearUpdateRanges();
      positions.addUpdateRange(3*dirty,3*(v-dirty));
      forms.addUpdateRange(dirty,v-dirty);
      index.addUpdateRange(start,i-start);
      positions.needsUpdate=forms.needsUpdate=index.needsUpdate=true;
    }
    g.setDrawRange(0,i);
    batch.visible=true;
  }
}
