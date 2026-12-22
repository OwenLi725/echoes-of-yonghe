import * as T from "three";
import type {Studio} from "./studio";
import type {RidgeMark} from "./ridgeMarks";

interface Section {
  readonly mark:RidgeMark;
  readonly source:T.BufferGeometry;
  readonly first:number;
}
type Submission={tiles:readonly RidgeMark[];shape:T.BufferGeometry;accept:(i:number,f:T.Frustum|T.FrustumArray)=>boolean};

// A texel row holds 256 four-texel records. Vertex and placement data
// are immutable. Reuse the exact local coordinates and full matrices so
// the thin edges land on the same samples as the instanced close pieces.
const page=(n:number)=>new Float32Array(4096*Math.ceil(n/256));
function atlas(studio:Studio,raw:Float32Array){
  const t=studio.track(new T.DataTexture(raw,1024,raw.length/4096,T.RGBAFormat,T.FloatType));
  t.needsUpdate=true;
  return t;
}
function coating(studio:Studio,source:T.MeshStandardMaterial,clay:Float32Array,sites:Float32Array){
  const material=studio.workshop.clone(source);
  const shapes=atlas(studio,clay),sockets=atlas(studio,sites);
  material.name="Glazed tile courses";
  material.customProgramCacheKey=()=>source.customProgramCacheKey()+"-ceramic-table";
  material.onBeforeCompile=(s,r)=>{
    source.onBeforeCompile(s,r);
    s.uniforms.clay={value:shapes};s.uniforms.sockets={value:sockets};
    // The normal comes from the same glaze record as the vertex. Without
    // this declaration the renderer infers flat shading from the absence
    // of a separate normal attribute and drops interpolated highlights.
    const smooth="#undef FLAT_SHADED\n";
    s.fragmentShader=smooth+s.fragmentShader;
    s.vertexShader=smooth+"#define HAS_NORMAL\n"+s.vertexShader.replace("void main() {",`
      attribute vec2 tile;
      uniform highp sampler2D clay;
      uniform highp sampler2D sockets;
      ivec2 slot(int i){return ivec2((i&255)*4,i>>8);}
      void main() {
        ivec2 p0=slot(int(tile.x)),s0=slot(int(tile.y));
        vec3 tilePosition=texelFetch(clay,p0,0).xyz;
        vec3 tileNormal=texelFetch(clay,p0+ivec2(1,0),0).xyz;
        vec3 tileTint=texelFetch(clay,p0+ivec2(2,0),0).xyz;
        vec3 tileFinish=texelFetch(clay,p0+ivec2(3,0),0).xyz;
        mat4 tileFrame=mat4(texelFetch(sockets,s0,0),texelFetch(sockets,s0+ivec2(1,0),0),
          texelFetch(sockets,s0+ivec2(2,0),0),texelFetch(sockets,s0+ivec2(3,0),0));
        #define position tilePosition
        #define normal tileNormal
        #define color tileTint
        #define surface tileFinish
        #define USE_INSTANCING
        #define instanceMatrix tileFrame
    `);
  };
  return material;
}

// The bridge can see 16 distant groups of ridge figures at once. Keep
// a single list per material. Each corner has two unsigned short addresses,
// one in the original shape and the other in the table of roof sockets.
export function distantTiles(studio:Studio,parent:T.Group,paint:T.MeshStandardMaterial,groups:Submission[]){
  const sections:Section[]=[];
  let vertices=0,indices=0,records=0;
  for(const {tiles,shape} of groups){
    records+=shape.attributes.position.count;
    for(const mark of tiles){
      sections.push({mark:{piece:mark.piece,frame:mark.frame},source:shape,first:vertices});
      vertices+=shape.attributes.position.count;
      indices+=shape.index!.count;
    }
  }
  if(!vertices)throw Error("Empty ridge");
  if(records>65536||sections.length>65536)throw Error("Too many glazed fittings");
  const g=studio.track(new T.BufferGeometry());
  const tile=new T.Uint16BufferAttribute(2*vertices,2);
  const draw=new T.BufferAttribute(vertices>65535?new Uint32Array(indices):new Uint16Array(indices),1);
  draw.setUsage(T.DynamicDrawUsage);
  const clay=page(records),sites=page(sections.length);
  const point=new T.Vector3(),ball=new T.Sphere(),span=new T.Sphere();
  let at=0,number=0,vertex=0;
  for(const {tiles,shape} of groups){
    const attrs=shape.attributes;
    for(let i=0;i<attrs.position.count;i++){
      const n=(at+i)*16;
      point.fromBufferAttribute(attrs.position,i).toArray(clay,n);
      point.fromBufferAttribute(attrs.normal,i).toArray(clay,n+4);
      point.fromBufferAttribute(attrs.color,i).toArray(clay,n+8);
      point.fromBufferAttribute(attrs.surface,i).toArray(clay,n+12);
    }
    if(!shape.boundingSphere)shape.computeBoundingSphere();
    for(const mark of tiles){
      span.union(ball.copy(shape.boundingSphere!).applyMatrix4(mark.frame));
      mark.frame.toArray(sites,number*16);
      for(let i=0;i<attrs.position.count;i++)tile.setXY(vertex++,at+i,number);
      number++;
    }
    at+=attrs.position.count;
  }
  g.setAttribute("tile",tile);
  g.setIndex(draw);g.setDrawRange(0,0);
  g.boundingSphere=span;
  const material=coating(studio,paint,clay,sites);
  const mesh=new T.Mesh(g,material);
  mesh.name="Glazed tile courses / distant";
  mesh.raycast=()=>{};
  mesh.receiveShadow=true;
  const active:number[]=[];
  // The actual index order is also used for cutaway and skyline checks.
  mesh.userData.courses={sections,active};
  mesh.intersectsFrustum=view=>{
    let slot=0,count=0,offset=0,dirty=-1;
    for(const group of groups){
      for(let j=0;j<group.tiles.length;j++,slot++){
        if(!group.accept(j,view))continue;
        const {source,first}=sections[slot],ids=source.index!;
        if(active[count]!==slot&&dirty<0)dirty=offset;
        active[count++]=slot;
        if(dirty>=0){
          const a=ids.array;
          for(let k=0;k<a.length;k++)draw.array[offset+k]=first+a[k];
        }
        offset+=ids.count;
      }
    }
    active.length=count;
    if(dirty>=0){
      draw.clearUpdateRanges();
      draw.addUpdateRange(dirty,offset-dirty);draw.needsUpdate=true;
    }
    g.setDrawRange(0,offset);
    return offset>0;
  };
  parent.add(mesh);
  return material;
}
