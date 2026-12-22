import * as THREE from "three";

// A small, fixed-view planar reflection. The moving surface samples the actual
// architecture through this projection. The shore is redrawn at a lower rate.
export class PondMirror {
  private readonly reflected = new THREE.PerspectiveCamera();
  private readonly target = new THREE.WebGLRenderTarget(640,400, {type:THREE.HalfFloatType});
  private readonly normal = new THREE.Vector3(0,1,0);
  private readonly plane = new THREE.Plane();
  private readonly targetPoint = new THREE.Vector3();
  private readonly clip = new THREE.Vector4();
  private readonly corner = new THREE.Vector4();
  private next = 0;
  invalidate(){this.next=0}
  private readonly projection = new THREE.Matrix4();
  private readonly height = .055;
  update(active:boolean, t:number, gl:THREE.WebGLRenderer, scene:THREE.Scene, eye:THREE.PerspectiveCamera,
    pond:THREE.ShaderMaterial) {
    const u=pond.uniforms;
    u.uReflect.value=active?1:0;
    if(!active) {this.next=0; return;}
    if(t<this.next && this.reflected.aspect===eye.aspect)return;
    this.next=t+.18;
    const cam=this.reflected;
    cam.copy(eye);
    const aim=eye.getWorldDirection(this.targetPoint);
    cam.position.y=2*this.height-eye.position.y;
    aim.y*=-1;
    cam.lookAt(aim.add(cam.position));
    cam.updateMatrixWorld();
    const matrix=cam.projectionMatrix;
    // Use the water plane as the virtual camera's near plane. This excludes
    // the stone riverbed even when the eye is below the ground.
    this.plane.set(this.normal,-this.height).applyMatrix4(cam.matrixWorldInverse);
    const c=this.clip.set(...this.plane.normal.toArray(),this.plane.constant);
    const q=this.corner.set(Math.sign(c.x),Math.sign(c.y),1,1).applyMatrix4(cam.projectionMatrixInverse);
    c.multiplyScalar(2/c.dot(q));
    const m=matrix.elements;
    m[2]=c.x; m[6]=c.y; m[10]=c.z+1; m[14]=c.w;
    this.projection.multiplyMatrices(matrix,cam.matrixWorldInverse);
    u.uMirrorMatrix.value=this.projection;
    u.uMirror.value=this.target.texture;
    const old=gl.getRenderTarget(), update=gl.shadowMap.autoUpdate;
    const pv=pond.visible;
    try {
      pond.visible=false;
      gl.shadowMap.autoUpdate=false;
      gl.setRenderTarget(this.target);
      gl.clear();
      gl.render(scene,cam);
    } finally {
      gl.setRenderTarget(old);
      gl.shadowMap.autoUpdate=update;
      pond.visible=pv;
    }
  }
  dispose(){this.target.dispose()}
}
