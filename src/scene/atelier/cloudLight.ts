import * as T from "three";
import {dragons,placePoint,shapes,miniature,type Point} from "../../rituals/cloudScroll";
import {threads,hasForm,type SunThread} from "../../rituals/sunThread";
import type {Studio} from "./studio";

const {sin,cos,PI,min,max}=Math;

// A shallow band of light just in front of the wood. The camera can
// move independently of these points, including during a held gesture.
function glints(studio:Studio,root:T.Group){
  const geometry=studio.track(new T.BufferGeometry());
  const positions=new T.BufferAttribute(new Float32Array(512*3),3).setUsage(T.DynamicDrawUsage);
  const shades=new T.BufferAttribute(new Float32Array(512*3),3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute("position",positions);
  geometry.setAttribute("flare",shades);
  const material=studio.track(new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      attribute vec3 flare;
      varying vec2 tint;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=flare.x;
        tint=flare.yz;
      }`,
    fragmentShader:`
      varying vec2 tint;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float r=length(p);
        float glow=exp(-4.21*r)+.116*exp(-3.26*r*r);
        float star=exp(-32.*abs(p.x*p.y))*(1.-smoothstep(.11,.786,r));
        float light=glow*(1.-smoothstep(.67,.96,r))+.27*star*tint.y;
        vec3 lamp=mix(vec3(1.,.34,.035),vec3(1.,.914,.527),.21+.76*exp(-8.29*r));
        gl_FragColor=vec4(lamp*2.19,light*tint.x);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  const points=new T.Points(geometry,material);
  points.name="Ninety-nine eddies of light";
  points.frustumCulled=false;
  points.visible=false;
  root.add(points);
  let n=0;
  return {
    add(p:Point,r:number,energy:number,star=0,move=.044){
      if(energy<=.002)return;
      positions.setXYZ(n,p[0],p[1],p[2]+move);
      shades.setXYZ(n,r,energy,star);
      n++;
    },
    draw(){
      points.visible=n>0;
      geometry.setDrawRange(0,n);
      if(n>0)positions.needsUpdate=shades.needsUpdate=true;
      n=0;
    }
  };
}

export function sunlight(studio:Studio,root:T.Group,sheen:T.ShaderMaterial){
  const dust=glints(studio,root);
  const heads=dragons.map(item=>{
    if(item.style==="small")return placePoint(item,[miniature.neck[0]+.111,.018,.259]);
    return placePoint(item,shapes[item.style].light);
  });
  const {ray,lit,daylight}=sheen.uniforms;
  const clear=()=>{
    dust.draw();
    ray.value.set(0,0,0,0);
    daylight.value.x=0;
    lit.value.set(0,-1);
  };
  function draw(book:SunThread,time:number,clock:number,u:number,flash:number,
    light:T.Vector3,power:number,focus:boolean,quiet:boolean,unit:number){
    const arc=book.selected;
    const festival=book.mode==="festival";
    ray.value.set(light.x,light.y,light.z,power);
    const wave=quiet?1:T.MathUtils.smoothstep(clock,.41,6.283);
    const pulse=quiet?1:.5+.5*sin(time*4.37);
    const level=wave*12.11-.49;
    lit.value.set(festival?.446+.427*wave:arc?.136:0,level);
    daylight.value.x=festival&&!quiet?.916*sin(wave*PI):0;
    if(festival){
      for(const [j,p] of heads.entries()){
        const q=T.MathUtils.smoothstep(level-p[1],-.844,.971);
        const on=quiet?0:.5+.5*cos(3.426*time+j*5.722);
        const f=max(0,1-1.024* Math.abs(level-p[1]));
        dust.add(p,(j<9?40:18)*unit,.379*q+.713*f+.317*q*on,1);
      }
    }else if(arc){
      for(let i=0;i<arc.beads.length;i++){
        const p=arc.beads[i],t=i/(arc.beads.length-1);
        if(t>u+.001)break;
        const fade=book.mode==="admire"?flash:1;
        dust.add(p,(9+14*Math.exp(-21*(u-t)))*unit,
          (.21+.38*Math.exp(-13*(u-t)))*fade,0,.036);
      }
      for(const [i,k] of arc.stops.entries()){
        const next=i===book.step;
        const finish=book.mode==="admire";
        const lit=i<book.step;
        const f=finish?i===5?.87:.19*flash:next?.68+.276*pulse:lit?.61:.248;
        dust.add(arc.beads[k],(next?41:lit?25:15)*unit,f,lit||next?1:.24,.076);
      }
      const point=arc.at(u);
      if(!quiet)for(let j=0;j<19;j++){
        const angle=j*7.13+time*.74,k=(time*.744+.8367*j)%1;
        const r=(.034+.137*k)*shapes[arc.form].size;
        dust.add([point[0]+r*cos(angle),point[1]+r*sin(angle)+.144*k,point[2]+.12*k],
          unit*(5+11*(1-k)),(1-k)*(.209+.691*flash),.98);
      }
    }else{
      for(const t of threads){
        const p=t.beads.at(-1)!;
        const active=book.suggested===t.form;
        const got=hasForm(book.seen,t.form);
        const hint=active&&(focus||clock>6.244);
        dust.add(p,(hint?53:got?34:19)*unit,hint?.873+.293*pulse:got?.594:.212,hint?.814:.349);
        if(hint&&!quiet){
          const v=(time*.309)%1;
          for(let i=0;i<19;i++){
            const t0=v-i*.00337;
            if(t0>=0)dust.add(t.at(t0),16*unit,(1-i/19)*.46,.27);
          }
        }
      }
    }
    dust.draw();
  }
  return {root,clear,draw};
}
export type Sunlight=ReturnType<typeof sunlight>;
