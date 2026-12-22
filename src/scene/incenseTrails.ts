import * as THREE from "three";

/** Layered, view-facing threads of incense, emitted by the pierced lids at
 * either end of the table. The taper follows an advancing wave up the strand. */
export function incenseTrails(count=6){
  const ribbon=new THREE.PlaneGeometry(1,1,1,68);
  const material=new THREE.ShaderMaterial({
    uniforms:{time:{value:0}},
    transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:`
      uniform float time;
      varying vec2 coord;
      varying float strength;
      void main(){
        float t=uv.y;
        float k=float(gl_InstanceID);
        float phase=k*2.741;
        float drift=t*9.65-time*.86+phase;
        float billow=sin(3.4*t-drift*.73)*.31;
        vec3 p=instanceMatrix[3].xyz;
        p.x+=t*(.103*sin(1.21*drift)+.206*sin(drift*.58)+.092*sin(2.07*drift+billow)+.12*t);
        p.y+=t*(1.96+.608*sin(phase));
        p.z+=t*(.092*sin(drift+.31)+.157*cos(drift*.56));
        vec4 center=modelViewMatrix*vec4(p,1.);
        float width=.024+.36*t*(1.+.317*cos(1.3*drift+billow));
        center.x+=position.x*width;
        strength=(.39+.083*sin(drift*1.62))*(1.-t)*(1.-t)*smoothstep(0.,.12,t)*smoothstep(.47,1.5,-center.z);
        gl_Position=projectionMatrix*center;
        coord=uv;
      }
    `,
    fragmentShader:`
      varying vec2 coord;
      varying float strength;
      void main(){
        float x=abs(coord.x-.5)*2.;
        float a=strength*exp(-5.42*x*x);
        gl_FragColor=vec4(.89,.763,.532,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  const plumes=new THREE.InstancedMesh(ribbon,material,count);
  const m=new THREE.Matrix4();
  for(let i=0;i<count;i++){
    const x=(i<3?-5.54:5.54)+(i%3-1)*.029;
    plumes.setMatrixAt(i,m.makeTranslation(x,1.45,-41.32+.006*(i%2)));
  }
  plumes.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,2.38,-41.32),6.21);
  return plumes;
}
