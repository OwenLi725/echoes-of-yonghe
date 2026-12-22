import * as T from "three";
import {contactShadow,type HumanAvatarRig} from "./walker";

// On distant steps the two GPU multiplications (world, then eye) can
// round to the other side of a paving stone. Compose in double precision
// exactly as when the same plane is submitted by one person. Keep world
// matrices for culling and the eye in the current draw for photographs.
const capacity=32;
const views=new WeakMap<T.MeshBasicMaterial,Float32Array>();
function contactViews(material:T.MeshBasicMaterial){
  const found=views.get(material);
  if(found)return found;
  const forms=new Float32Array(16*capacity);
  material.customProgramCacheKey=()=>"contact-views-"+capacity;
  material.onBeforeCompile=shader=>{
    shader.uniforms.contactViews={value:forms};
    shader.vertexShader="#ifdef USE_INSTANCING\nuniform mat4 contactViews["+capacity+"];\n#endif\n"+
      shader.vertexShader.replace("#include <project_vertex>",`
        #ifdef USE_INSTANCING
          vec4 mvPosition=contactViews[gl_InstanceID]*vec4(transformed,1.);
          gl_Position=projectionMatrix*mvPosition;
        #else
          #include <project_vertex>
        #endif
      `);
  };
  material.needsUpdate=true;
  views.set(material,forms);
  return forms;
}

// Each person still calculates their own footprint on the local slope.
// Send the little contact planes to the eye in one pass. They have one
// pigment, blend mode and render order. Keep the individual planes for
// isolated portraits, depth overrides and any replacement material.
export function groupContacts(scene:T.Scene,actors:readonly HumanAvatarRig[]){
  const sample=contactShadow();
  const sources:T.Mesh[]=[];
  for(const rig of actors){
    for(const o of rig.group.children){
      if(o instanceof T.Mesh&&o.geometry===sample.geometry&&o.material===sample.material)sources.push(o);
    }
  }
  // A larger gathering can leave any extra planes on their normal path.
  const slots=sources.slice(0,capacity).map(o=>({o,intersects:o.intersectsFrustum}));
  const active:T.Mesh[]=[],forms=contactViews(sample.material),view=new T.Matrix4();
  const contacts=new T.InstancedMesh(sample.geometry,sample.material,Math.max(1,slots.length));
  contacts.name="Contact under visitors";
  contacts.count=0;
  contacts.renderOrder=sample.renderOrder;
  contacts.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const same=(o:T.Mesh)=>contacts.visible&&!scene.overrideMaterial&&o.parent?.parent===scene&&
    o.renderOrder===contacts.renderOrder&&o.layers.mask===contacts.layers.mask&&
    o.geometry===contacts.geometry&&o.material===contacts.material&&o.frustumCulled;
  for(const {o,intersects} of slots){
    o.intersectsFrustum=f=>!same(o)&&intersects.call(o,f);
  }
  contacts.intersectsFrustum=f=>{
    let n=0;
    for(const {o,intersects} of slots){
      if(!o.visible||!o.parent?.visible||!same(o)||!intersects.call(o,f))continue;
      active[n]=o;
      contacts.setMatrixAt(n++,o.matrixWorld);
    }
    contacts.count=n;
    if(!n)return false;
    contacts.instanceMatrix.needsUpdate=true;
    contacts.computeBoundingSphere();
    return true;
  };
  contacts.onBeforeRender=(_renderer,_scene,camera)=>{
    for(let i=0;i<contacts.count;i++){
      view.multiplyMatrices(camera.matrixWorldInverse,active[i].matrixWorld).toArray(forms,i*16);
    }
  };
  scene.add(contacts);
  return ()=>{
    for(const {o,intersects} of slots)o.intersectsFrustum=intersects;
    scene.remove(contacts);
    contacts.dispose();
  };
}
