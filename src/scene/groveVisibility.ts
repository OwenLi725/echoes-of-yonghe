import * as T from "three";

// The sunlight includes the usual layer and an independent list of trees.
// A single buffer cannot be shortened for the eye without also dropping the
// shadows of the trees just behind the viewer.
export const SKYLINE_SHADOW = 7;

type ScreenCheck=(frustum:T.Frustum|T.FrustumArray,sphere:T.Sphere)=>boolean;
const screens=new WeakMap<T.InstancedMesh,{behind?:ScreenCheck}>();
export function screenBeds(object:T.InstancedMesh,behind:ScreenCheck){
  const lens=screens.get(object);
  if(lens)lens.behind=behind;
}

// Static, world-space placements. A breeze moves only the tips, so the same
// generous bounds work through the seasons. The camera, pond reflection and
// sun each use their own actual frustum. There is no cutoff at a fixed range.
export function screenGrove(mesh:T.InstancedMesh):T.InstancedMesh;
export function screenGrove(mesh:T.InstancedMesh,shadows:false,padding?:number):void;
export function screenGrove(mesh:T.InstancedMesh,shadows=true,padding=.54) {
  return viewBatches(mesh,shadows,padding).shade;
}

// Use the same placement sphere and near-plane depth for both batches.
// Crown materials can share a short transition, using complementary
// pixel masks. The sun sees an independent list at one fixed detail.
export function gradedGrove(mesh:T.InstancedMesh,wood:T.BufferGeometry,distance:number,overlap=0){
  const {shade,further}=viewBatches(mesh,true,.54,wood,distance,overlap);
  return {shade:shade!,further:further!};
}
// Ground cover already has contact paint. It can share the two eye
// ranges without allocating a third list or a second shadow in the sun.
export function gradedBed(mesh:T.InstancedMesh,small:T.BufferGeometry,distance:number){
  return viewBatches(mesh,false,.021,small,distance).further!;
}
// The close sprays fade before the cutoff in the material. Keep the
// same conservative placement spheres in raised and reflected views.
export function nearFoliage(mesh:T.InstancedMesh,distance:number){
  viewBatches(mesh,false,.126,undefined,distance);
}
function viewBatches(mesh:T.InstancedMesh,shadows:boolean,padding:number,small?:T.BufferGeometry,distance=0,overlap=0){
  const {geometry,material,instanceMatrix,instanceColor}=mesh;
  if(!geometry.boundingSphere)geometry.computeBoundingSphere();
  const transform=new T.Matrix4();
  const spheres=Array.from({length:mesh.count},(_,i)=>{
    mesh.getMatrixAt(i,transform);
    const sphere=geometry.boundingSphere!.clone();
    sphere.radius+=padding;
    return sphere.applyMatrix4(transform);
  });
  const placements=instanceMatrix.array.slice();
  const paint=instanceColor?.array.slice();
  // Store full bounds for the renderer's opaque sort, independent of order.
  mesh.computeBoundingSphere();
  function install(batch:T.InstancedMesh,initial:boolean,band:0|1|2=0) {
    const lens:{behind?:ScreenCheck}={};
    if(batch.layers.isEnabled(0))screens.set(batch,lens);
    const indices=new Int32Array(spheres.length);
    for(let i=0;i<indices.length;i++)indices[i]=initial?i:-1;
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
    batch.instanceColor?.setUsage(T.DynamicDrawUsage);
    // The sun shares the horizon geometry. Its depth pass needs no mask
    // and must leave the horizon's instanced attribute bound in place.
    const cut=band&&overlap?new T.InstancedBufferAttribute(new Float32Array(spheres.length),1):null;
    if(cut)batch.geometry.setAttribute("groveCut",cut.setUsage(T.DynamicDrawUsage));
    batch.intersectsFrustum=frustum=>{
      let count=0,dirty=false,changed=false;
      const m=batch.instanceMatrix.array,c=batch.instanceColor?.array;
      for(let i=0;i<spheres.length;i++) {
        const sphere=spheres[i];
        if(!frustum.intersectsSphere(sphere))continue;
        let fade=0;
        if(band){
          const depth="planes" in frustum?frustum.planes[5].distanceToPoint(sphere.center):-Infinity;
          const threshold=distance+.843*sphere.radius;
          if(cut){
            const u=Math.fround(T.MathUtils.smoothstep(depth,threshold-overlap,threshold+overlap));
            if(band===1?u>=1:u<=0)continue;
            fade=band===2?-u:u;
          }else if((depth>threshold)!==(band===2))continue;
        }
        if(lens.behind?.(frustum,sphere))continue;
        if(cut&&cut.array[count]!==fade){cut.array[count]=fade;changed=true}
        if(indices[count]!==i){
          indices[count]=i;
          for(let j=0;j<16;j++)m[count*16+j]=placements[i*16+j];
          if(c&&paint)for(let j=0;j<3;j++)c[count*3+j]=paint[i*3+j];
          dirty=true;
        }
        count++;
      }
      if(dirty) {
        batch.instanceMatrix.needsUpdate=true;
        if(batch.instanceColor)batch.instanceColor.needsUpdate=true;
      }
      if(cut&&changed)cut.needsUpdate=true;
      batch.count=count;
      return count>0;
    };
  }
  install(mesh,true,small||distance>0?1:0);
  let further:T.InstancedMesh|undefined;
  if(small){
    further=new T.InstancedMesh(small,material,spheres.length);
    further.name=mesh.name+" · horizon";
    further.receiveShadow=mesh.receiveShadow;
    further.boundingSphere=mesh.boundingSphere!.clone();
    if(instanceColor)further.instanceColor=new T.InstancedBufferAttribute(instanceColor.array.slice(),3);
    install(further,false,2);
  }
  if(!shadows)return {further};
  const shade=new T.InstancedMesh(small??geometry,material,spheres.length);
  shade.name=mesh.name+" · sunlight";
  shade.layers.set(SKYLINE_SHADOW);
  mesh.castShadow=false;
  shade.castShadow=true;
  shade.boundingSphere=mesh.boundingSphere?.clone()??null;
  install(shade,false);
  return {shade,further};
}

// Keep transforms and colours in world order and submit only what this
// lens sees. The mirror and sunlight can request different subsets during
// a single frame. Pair the wings so both travel with the same bird.
export function movingBatch(mesh:T.InstancedMesh,bounds:readonly T.Sphere[],show?:(i:number,f:T.Frustum|T.FrustumArray)=>boolean){
  const per=mesh.count/bounds.length;
  const colour=mesh.instanceColor;
  const dye=colour?.array.slice();
  const poses=mesh.instanceMatrix.array.slice();
  const visible=new Int32Array(bounds.length).fill(-1);
  let moved=true,tinted=true;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  colour?.setUsage(T.DynamicDrawUsage);
  mesh.intersectsFrustum=frustum=>{
    let count=0,paint=false,adjust=false;
    const data=mesh.instanceMatrix.array;
    for(let i=0;i<bounds.length;i++){
      if((show&&!show(i,frustum))||!frustum.intersectsSphere(bounds[i]))continue;
      const change=visible[count]!==i;
      visible[count]=i;
      if(change||moved){
        for(let j=0;j<per*16;j++)data[count*per*16+j]=poses[i*per*16+j];
        adjust=true;
      }
      if(colour&&dye&&(change||tinted)){
        for(let j=0;j<per*3;j++)colour.array[count*per*3+j]=dye[i*per*3+j];
        paint=true;
      }
      count++;
    }
    // A bird outside the mirror can re-enter the eye in its old
    // slot, with a new pose and colour even if its index did not change.
    if(moved||tinted)visible.fill(-1,count);
    moved=tinted=false;
    if(paint&&colour)colour.needsUpdate=true;
    mesh.count=count*per;
    if(adjust)mesh.instanceMatrix.needsUpdate=true;
    return count>0;
  };
  return (i:number,m?:T.Matrix4,c?:T.Color)=>{
    if(m){m.toArray(poses,i*16);moved=true}
    if(c&&dye){c.toArray(dye,i*3);tinted=true}
  };
}

// One world-space flight can be seen in an eye view and a reflection
// during the same frame. Classify the whole bird from its body sphere
// in each lens so the paired wings never split across levels of detail.
export function movingPair(full:T.InstancedMesh,far:T.InstancedMesh,bounds:readonly T.Sphere[],distance:number){
  if(full.instanceColor)far.instanceColor=new T.InstancedBufferAttribute(full.instanceColor.array.slice(),3);
  const distant=(i:number,f:T.Frustum|T.FrustumArray)=>
    "planes" in f&&f.planes[5].distanceToPoint(bounds[i].center)>distance+bounds[i].radius;
  const large=movingBatch(full,bounds,(i,f)=>!distant(i,f));
  const small=movingBatch(far,bounds,distant);
  return (i:number,m:T.Matrix4)=>{
    large(i,m);
    small(i,m);
  };
}
