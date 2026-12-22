import * as T from "three";
import {Carver,tau,type P} from "./carver";
import type {Studio} from "./studio";

// Distance along the pour is time of flight. The horizontal velocity is
// nearly constant while gravity accelerates the column vertically. The
// cross-section narrows as velocity rises.
export function blendStream(studio:Studio){
  const g=new Carver();
  g.patch(14,34,"#f6c65d",0,(u,t)=>[Math.sin(tau*u),t,Math.cos(tau*u)],true);
  const geometry=studio.track(g.geometry());
  const from=new T.Vector3(),to=new T.Vector3();
  const uniforms={a:{value:from},b:{value:to},strength:{value:1},time:{value:0}};
  const glaze=studio.track(new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      uniform vec3 a,b;
      uniform float strength,time;
      varying vec2 rim;
      varying float t;
      void main(){
        t=position.y;
        float width=.0126*sqrt(strength/(1.+1.71*t));
        width*=1.+.053*sin(23.*t-42.*time)+.17*smoothstep(.902,1.,t);
        rim=position.xz;
        vec3 p=mix(a,b,vec3(t,t*(.131+.869*t),t));
        p.xz+=rim*width;
        p.x+=.021*t*(1.-t);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 rim;
      varying float t;
      uniform float time,strength;
      void main(){
        float sky=smoothstep(.13,.89,-rim.x);
        float flow=pow(.5+.5*cos(t*43.-time*49.),5.);
        vec3 tea=mix(vec3(.368,.106,.017),vec3(1.,.558,.134),sky);
        tea+=vec3(.867,.702,.516)*exp(-64.*(rim.x-.43)*(rim.x-.43))*(.66+.34*flow);
        tea+=flow*.236;
        gl_FragColor=vec4(tea,.851*smoothstep(0.,.11,strength));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  const root=new T.Mesh(geometry,glaze);
  root.name="Amber pour";
  root.frustumCulled=false;root.visible=false;
  studio.root.add(root);
  return {root,move(lip:P,target:P,stream:number,t:number){
    root.visible=stream>.004;
    if(!root.visible)return;
    from.set(...lip);to.set(...target);
    to.y-=.004;
    uniforms.strength.value=stream;
    uniforms.time.value=t;
  }};
}
