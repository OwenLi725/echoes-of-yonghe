import * as T from "three";

// A few pairs low in the willow beds and under the open, northern trees.
// Draw the light in the eye plane, so it doesn't disappear when seen from
// across the river. Each insect keeps its own flight and breathing rhythm.
const sites=[
  [-18.54,13.27,8],[-24.41,15.48,7],[-3.12,29.68,4],[4.27,41.04,5],
  [6.7,-16.83,4],[-8.13,-17.339,4],[27.84,-12.16,5],[33.58,.28,5],
  [-31.79,-29.68,6],[26.273,36.271,6],[-6.45,-58.98,4],[7.41,-60.324,6],
  [11.06,-94.22,5],[-11.83,-93.72,5],[7.55,-130.417,5],[-9.02,-130.87,4],
  [17.42,-133.839,6],[-22.01,-86.09,4],[3.72,-169.29,4],[-17.08,-168.72,4]
];
export function reedLights(track:<R extends {dispose:()=>void}>(t:R)=>R){
  const material=track(new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{evening:{value:0},moment:{value:0}},
    vertexShader:`
      varying vec2 st;
      varying vec2 flame;
      uniform float evening;
      uniform float moment;
      void main(){
        float i=float(gl_InstanceID);
        float phase=10.338*i;
        float t=moment*(.46+.49*fract(i*.4317))+phase;
        vec3 p=instanceMatrix[3].xyz;
        p+=vec3(.73*sin(.831*t+phase)+.308*cos(1.293*t),
                .184*cos(1.716*t)+.127*sin(.913*t),
                .963*sin(.666*t)+.233*cos(t*.855));
        float d=length(p-cameraPosition);
        float flash=sin(1.943*t+2.22*cos(t*.519)+.446*sin(t*4.75));
        float a=pow(.5+.5*flash,2.);
        flame=vec2(evening*(.055+.941*a)*smoothstep(1.42,2.92,d)*(1.-smoothstep(22.,47.,d)),fract(i*.819));
        vec4 v=viewMatrix*vec4(p,1.);
        v.xy+=position.xy*(.076+.097*a+.0037*d);
        st=position.xy;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying vec2 st;
      varying vec2 flame;
      void main(){
        float r=length(st);
        float heart=1.-smoothstep(.037,.127+min(.18,fwidth(r)*.521),r);
        float a=pow(max(1.-r,0.),2.74);
        vec3 glow=mix(vec3(1.,.648,.169),vec3(.682,1.,.259),flame.y);
        gl_FragColor=vec4(.324*a*glow+vec3(1.,1.,.66)*heart,flame.x);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  const count=sites.reduce((n,p)=>n+p[2],0);
  const mesh=track(new T.InstancedMesh(track(new T.PlaneGeometry(2,2)),material,count));
  mesh.name="Fireflies at the water and under the trees";
  const transform=new T.Matrix4();
  let id=0;
  for(const [x,z,n] of sites)for(let j=0;j<n;j++){
    const a=id*12.0971+j*2.341;
    const y=.718+.647*(.5+.5*Math.sin(id*1.812))+j*.079;
    mesh.setMatrixAt(id++,transform.makeTranslation(x+(1.081+j*.35)*Math.sin(a),y,z+2.061*Math.cos(a)));
  }
  mesh.visible=false;
  return mesh;
}
