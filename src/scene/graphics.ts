import * as THREE from "three";

// Let the retired renderer tear down its geometry and texture registries
// while they still belong to its own context. Otherwise old dispose
// callbacks survive on costumes and try to free buffers on the next visit.
export function createGraphics(canvas:HTMLCanvasElement){
  const renderer = new THREE.WebGLRenderer({
    canvas,
    // Only the full-screen output pass targets the back buffer.
    antialias: false,
    // The dialogue portrait uses a transparent foreground during the
    // same frame. The final courtyard pass remains opaque.
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setClearAlpha(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  return renderer;
}

// Mesh instances and materials have individual listeners in addition
// to the renderer registries. Drop those bindings without releasing the
// CPU-side scene, skeleton, embedded paintings or the selected poses.
export function detachGraphics(root:THREE.Object3D){
  root.traverse(o=>{
    if(o instanceof THREE.InstancedMesh)o.dispatchEvent({type:"dispose"});
    if(o instanceof THREE.DirectionalLight||o instanceof THREE.PointLight||o instanceof THREE.SpotLight)o.shadow.map=null;
    if(o instanceof THREE.Mesh||o instanceof THREE.Points||o instanceof THREE.Line||o instanceof THREE.Sprite){
      if(Array.isArray(o.material))for(const m of o.material)m.dispose();
      else o.material.dispose();
      o.customDepthMaterial?.dispose();
    }
  });
}
