import * as THREE from "three";
import {advanceDove,gardenFlock,ringDoves} from "../world/doveFlight";
import {movingBatch,movingPair} from "./groveVisibility";
import {doves} from "./atelier/wings";

function contactMap() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const c = canvas.getContext("2d")!;
  const penumbra = c.createRadialGradient(32,32,0,32,32,32);
  penumbra.addColorStop(0, "rgba(255,255,255,.82)");
  penumbra.addColorStop(0.45, "rgba(255,255,255,.44)");
  penumbra.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = penumbra;
  c.fillRect(0,0,64,64);
  return new THREE.CanvasTexture(canvas);
}

/** Shared parts for the entire flock, including their soft contact shadows. */
type Takeoff=(x:number,z:number,dx:number,dz:number,perch:boolean)=>void;
export function createCourtyardBirds(scene: THREE.Scene,onStart?:Takeoff) {
  const flock=gardenFlock();
  const count = flock.length;
  const {body,head,wing,tips,feet}=doves();
  const feathers = new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.83,emissive:0x131419});
  // movingBatch always submits a complete right/left pair. Reflect
  // the camber on the second instance, including the orientation of
  // the triangle normal used by the two-sided lighting pass.
  const flight=feathers.clone();
  flight.customProgramCacheKey=()=>"yonghe/dove-pair/1";
  flight.onBeforeCompile=program=>{
    program.vertexShader=program.vertexShader
      .replace("#include <beginnormal_vertex>",`#include <beginnormal_vertex>
        if ((gl_InstanceID & 1)==1) objectNormal*=vec3(-1.,1.,-1.);`)
      .replace("#include <begin_vertex>",`#include <begin_vertex>
        if ((gl_InstanceID & 1)==1) transformed.y=-transformed.y;`);
  };
  const map = contactMap();
  const contact = new THREE.MeshBasicMaterial({
    map, color:0x42271d, transparent:true, opacity:0.54, depthWrite:false,
  });
  const group = new THREE.Group();
  group.name = "Courtyard doves";
  const parts:THREE.InstancedMesh[]=[];
  const batch = (name: string, geo: THREE.BufferGeometry, mat: THREE.Material, n: number = count) => {
    const mesh = new THREE.InstancedMesh(geo,mat,n);
    mesh.name = name;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(8,3,18),39);
    mesh.receiveShadow = mat !== contact;
    group.add(mesh);
    parts.push(mesh);
    return mesh;
  };
  const bodies = batch("Breast and tail", body.full,feathers);
  const heads = batch("Head",head.full,feathers);
  const wings = batch("Flight feathers",wing.full,flight,2*count);
  const quills = batch("Outer primaries",tips.full,flight,2*count);
  const toes = batch("Webless feet",feet,feathers);
  const spots = batch("Contact shadow",new THREE.PlaneGeometry(.58,.77).rotateX(-Math.PI/2),contact);
  const palette = [0xffffff, 0x8596a5, 0xf8dcc7, 0xe4e8f1, 0xb4b9cb];
  for(let i=0;i<count;i++){
    const tint = new THREE.Color(palette[i%palette.length]);
    bodies.setColorAt(i,tint);
    heads.setColorAt(i,tint);
    wings.setColorAt(2*i,tint);
    wings.setColorAt(2*i+1,tint);
    quills.setColorAt(2*i,tint);
    quills.setColorAt(2*i+1,tint);
    toes.setColorAt(i,tint);
  }
  scene.add(group);
  // Include splayed primary feathers at full extension and the walking
  // shadow on the paving. During flight the shadow stays on the ground.
  const bounds=flock.map(b=>new THREE.Sphere(new THREE.Vector3(),.721*b.size));
  const ground=flock.map(b=>new THREE.Sphere(new THREE.Vector3(),.496*b.size));
  const pair=(mesh:typeof bodies,far:THREE.BufferGeometry)=>
    movingPair(mesh,batch(mesh.name+" · horizon",far,mesh.material,mesh.count),bounds,13.5);
  const breast=pair(bodies,body.far),beak=pair(heads,head.far);
  const featherPose=pair(quills,tips.far),perchPose=movingBatch(toes,bounds);
  const wingPose=pair(wings,wing.far),spot=movingBatch(spots,ground);

  // Scratch transforms are shared by every bird. Nothing is allocated per tick.
  const torso = new THREE.Object3D(), joint = new THREE.Object3D();
  const transform = new THREE.Matrix4(),elbow=new THREE.Matrix4();
  const hand=new THREE.Object3D();
  hand.position.set(.162,.003,.003);
  let last = 0,audibleAt=0;
  const update = (elapsedSeconds:number, playerX:number, playerZ:number, reducedMotion:boolean) => {
    const dt = Math.max(0,Math.min(0.095,elapsedSeconds-last));
    group.visible=playerZ> -58;
    if(!group.visible){
      // A bell sounded in a distant gallery must not startle the birds
      // on the next visit. Keep the renderer out of this update entirely.
      for(let i=0;i<count;i++)advanceDove(flock[i],i,elapsedSeconds,dt,playerX,playerZ,reducedMotion);
      last=elapsedSeconds;
      return;
    }
    last = elapsedSeconds;
    for (let i=0; i<count; i++) {
      const b = flock[i];
      const start=advanceDove(b,i,elapsedSeconds,dt,playerX,playerZ,reducedMotion);
      if(start&&elapsedSeconds>=audibleAt&&Math.hypot(b.x-playerX,b.z-playerZ)<(b.perch?11:7)){
        audibleAt=elapsedSeconds+.624;
        onStart?.(b.x,b.z,b.dx,b.dz,b.perch);
      }
      const {px:x,py:y,pz:z,flight:u,spread:flying,lift:h,beat,bearing}=b;
      const t=reducedMotion?0:elapsedSeconds,phase=i*2.413;
      const cycle=(t*.49+phase)%1;
      const peck=reducedMotion||cycle>.41?0:Math.sin(cycle*Math.PI*2/.41)**4*(1-flying);
      torso.position.set(x,y,z);
      torso.rotation.set(b.pitch,bearing,b.bank,"YXZ");
      torso.scale.setScalar(b.size);
      torso.updateMatrix();
      bounds[i].center.set(x,y+.142*b.size,z);
      breast(i,torso.matrix);
      joint.position.set(0,.186,.072);
      joint.scale.setScalar(1);
      joint.rotation.set(1.38*peck, reducedMotion ? 0 : 0.29*Math.sin(2.15*t+phase)*(1-flying),0);
      joint.updateMatrix();
      beak(i,transform.multiplyMatrices(torso.matrix,joint.matrix));
      joint.position.set(0,.105,-.013);
      joint.rotation.set(1.187*flying,0,0);
      joint.updateMatrix();
      perchPose(i,transform.multiplyMatrices(torso.matrix,joint.matrix));
      const roll = -1.33 + flying*(1.493+beat*1.102);
      joint.scale.set(.305+.695*flying,1,.87+.13*flying);
      for (let j=0; j<2; j++) {
        joint.position.set(j ? -.108 : .108, .198, .017);
        // Both leading edges rotate towards the head on a downbeat.
        // The tips trail at the top, then open during the power stroke.
        const s=j?-1:1;
        joint.rotation.set(s*.147*beat*flying,0,j?Math.PI-roll:roll,"ZXY");
        joint.updateMatrix();
        wingPose(2*i+j,elbow.multiplyMatrices(torso.matrix,joint.matrix));
        hand.position.y=s*.003;
        hand.rotation.set(0,(.155+.139*beat)*flying,s*b.flex*flying,"ZYX");
        hand.updateMatrix();
        featherPose(2*i+j,transform.multiplyMatrices(elbow,hand.matrix));
      }
      const shadow = b.perch&&u<1?0:b.size * Math.max(0,1-h*.37);
      joint.position.set(x,y-h+.009,z);
      joint.rotation.set(0,bearing,0);
      joint.scale.set(shadow,1,shadow);
      joint.updateMatrix();
      ground[i].center.copy(joint.position);
      spot(i,joint.matrix);
    }
  };
  update(0,0,47.5,false);
  const dispose = () => {
    group.removeFromParent();
    for (const batch of parts) {
      batch.dispose();
      batch.geometry.dispose();
    }
    feathers.dispose();
    flight.dispose();
    contact.dispose();
    map.dispose();
  };
  const ring=()=>ringDoves(flock,last);
  return {update,dispose,ring};
}
