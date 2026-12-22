import * as T from "three";
import {SunBatch} from "./sunBatch";
import {SKYLINE_SHADOW} from "../groveVisibility";

type Pair={object:T.Mesh,cast:T.Mesh};
type Take=<A extends {dispose:()=>void}>(a:A)=>A;

// Translate the 64 m orthographic window by whole texels along the sun's
// two image axes. A metre on the ground is shorter along the second axis
// when the sun is low. This keeps the shadow on the same stone as we walk.
export function sunFootprint(out:T.Vector3,x:number,z:number,dir:T.Vector3,size:number){
  const texel=64/size;
  const h=Math.hypot(dir.x,dir.z);
  if(size>1024||h<1e-6){
    return out.set(Math.round(x/texel)*texel,0,Math.round(z/texel)*texel);
  }
  const y=Math.max(14/65,dir.y),rise=y/Math.hypot(y,h);
  const a=dir.z/h,b= -dir.x/h;
  const step=2.625;
  const du=texel*Math.max(1,Math.round(step/texel));
  const dv=texel*Math.max(1,Math.round(step*rise/texel))/rise;
  const u=du*Math.round((a*x+b*z)/du),v=dv*Math.round((a*z-b*x)/dv);
  return out.set(a*u-b*v,0,b*u+a*v);
}

// Only the large sealed buildings and carvings have a second, rigid
// silhouette. Keep their depth separate from the live walking skeletons,
// vegetation, lanterns and every other object with its own depth shader.
export class CastDepth{
  private readonly buildings=new T.Group();
  private readonly matrix=new T.Matrix4();
  private saved?:T.WebGLRenderTarget;
  private source?:T.DepthTexture;
  private filling=false;
  private readonly active:boolean[]=[];
  reuse=true;
  combine=true;
  private readonly sealed:SunBatch;
  private readonly solid:SunBatch;
  private readonly walls:SunBatch;
  constructor(private readonly pairs:readonly Pair[],root:T.Scene,private readonly sun:T.DirectionalLight,take:Take,solids:readonly T.Mesh[]=[]){
    // The shadow traversal visits children in order. Empty ranges mark
    // the two boundaries of this group, before any moving object draws.
    const empty=take(new T.BufferGeometry());
    empty.setAttribute("position",new T.Float32BufferAttribute([],3));
    empty.setDrawRange(0,0);
    const blank=take(new T.MeshBasicMaterial());
    const marker=(name:string,run:(r:T.WebGLRenderer,c:T.Camera)=>void)=>{
      const mesh=new T.Mesh(empty,blank);
      mesh.name=name;
      mesh.castShadow=true;
      mesh.frustumCulled=false;
      mesh.layers.set(SKYLINE_SHADOW);
      mesh.onBeforeShadow=(r,_scene,_view,c)=>run(r,c);
      return mesh;
    };
    this.buildings.name="Architecture in the sun";
    for(const {cast} of pairs){
      this.buildings.add(cast);
      cast.matrixWorldAutoUpdate=false;
      cast.matrixAutoUpdate=false;
    }
    const live=new T.Group();
    live.name="Uncached architecture in the sun";
    this.sealed=new SunBatch(this.buildings,sun,pairs.map(p=>p.cast),T.DoubleSide,224*1024,take);
    this.solid=new SunBatch(live,sun,solids,T.DoubleSide,368*1024,take);
    this.walls=new SunBatch(live,sun,solids,T.FrontSide,65532,take);
    root.add(marker("Sunlight / start",(r,c)=>{
      this.start(r,c);
      const batch=this.combine&&c===sun.shadow.camera&&r.shadowMap.type===T.PCFShadowMap;
      this.sealed.draw(batch&&this.buildings.visible);
      this.solid.draw(batch);
      this.walls.draw(batch);
    }),this.buildings,marker("Sunlight / end",(r,c)=>this.end(r,c)),live);
  }

  private sync(camera:T.Camera){
    let changed=false;
    const planes=this.sun.shadow.getFrustum();
    for(let i=0;i<this.pairs.length;i++){
      const {object,cast}=this.pairs[i];
      let on=!object.castShadow&&cast.layers.test(camera.layers)&&!Array.isArray(cast.material)&&cast.material.visible;
      for(let a:T.Object3D|null=object;on&&a;a=a.parent)on=a.visible;
      const moved=on&&!cast.matrixWorld.equals(object.matrixWorld);
      if(moved)cast.matrixWorld.copy(object.matrixWorld);
      // Camera motion can retire an entire courtyard that was already
      // outside the sunlight window. Such changes require no new depth.
      // Test the proxy's physical bounds. Its draw callback remembers
      // which pieces shared the preceding pass and may skip their own
      // submissions. That decision must never enter the cache key.
      cast.visible=on&&(!cast.frustumCulled||planes.intersectsObject(cast));
      if(this.active[i]!==cast.visible||cast.visible&&moved)changed=true;
      this.active[i]=cast.visible;
    }
    return changed;
  }
  private start(renderer:T.WebGLRenderer,camera:T.Camera){
    this.filling=false;
    const shadow=this.sun.shadow;
    const target=renderer.getRenderTarget(),depth=target?.depthTexture;
    this.buildings.visible=camera===shadow.camera&&shadow.mapSize.x<=1024;
    if(!this.buildings.visible){this.source=undefined;return}
    const changed=this.sync(camera);
    if(!this.reuse||!target||target!==shadow.map||!depth||depth.type!==T.UnsignedIntType||
      target.samples||renderer.shadowMap.type!==T.PCFShadowMap){
      this.source=undefined;
      return;
    }
    if(!changed&&this.source===depth&&this.saved?.depthTexture&&this.matrix.equals(shadow.matrix)){
      renderer.copyTextureToTexture(this.saved.depthTexture,depth);
      renderer.setRenderTarget(target);
      this.buildings.visible=false;
    }else{
      this.filling=true;
      this.source=undefined;
    }
  }
  private end(renderer:T.WebGLRenderer,camera:T.Camera){
    if(!this.filling||camera!==this.sun.shadow.camera)return;
    this.filling=false;
    const target=renderer.getRenderTarget();
    if(!target?.depthTexture||target!==this.sun.shadow.map)return;
    const {width,height}=target;
    if(!this.saved){
      this.saved=new T.WebGLRenderTarget(width,height,{
        depthTexture:new T.DepthTexture(width,height,T.UnsignedIntType),
        minFilter:T.NearestFilter,magFilter:T.NearestFilter
      });
    }else this.saved.setSize(width,height);
    renderer.initRenderTarget(this.saved);
    renderer.copyTextureToTexture(target.depthTexture,this.saved.depthTexture!);
    renderer.setRenderTarget(target);
    this.source=target.depthTexture;
    this.matrix.copy(this.sun.shadow.matrix);
  }
  invalidate(){
    this.source=undefined;
    this.saved=undefined;
  }
  dispose(){
    this.saved?.dispose();
    this.invalidate();
  }
}
