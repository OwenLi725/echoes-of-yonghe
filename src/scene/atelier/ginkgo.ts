import * as T from "three";
import {Carver,tau,type P} from "./carver";
import type {PainterlyAtmosphereUniforms} from "../celShaders";

export interface GinkgoSpur {
  joint:T.Vector3;
  fruiting:T.Vector3;
  angle:number;
}

// The low, partly bare branches can be seen from underneath. Short shoots
// carry leaves in whorls. Their divided fans have a notched middle, folded
// blades and slender stems, with warmer colour on the side facing the sky.
export function fanSprigs(spurs:readonly GinkgoSpur[]){
  const g=new Carver();
  let seed=46431;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const point=(v:T.Vector3):P=>[v.x,v.y,v.z];
  const dyes=["#e0992e","#ffd23f","#f4ae19","#ffdc52","#e8931b","#f7c337","#fbdc73"];
  function leaf(a:T.Vector3,yaw:number,drop:number,span:number){
    const f=new T.Vector3(Math.sin(yaw),0,Math.cos(yaw));
    const side=new T.Vector3(f.z,0,-f.x);
    const angle=.744+random()*.377,roll=.82*(random()-.5);
    const colour=dyes[Math.floor(dyes.length*random())];
    const arc=1.02+random()*.44;
    const radius=span*(.913+.25*random());
    const base=a.clone().addScaledVector(f,span*.592);
    base.y-=drop*span*.44;
    g.patch(1,1,"#b27824",0,(u,v)=>{
      const p=a.clone().lerp(base,v).addScaledVector(side,.008*(u-.5));
      return [p.x,p.y,p.z,.87+.37*v];
    });
    g.patch(10,2,colour,1,(u,v,i)=>{
      const t=2*u-1;
      // The first split is deeper than the tiny scallops around the rim.
      const notch=i===5?.22:i%2?.041:.001;
      const reach=radius*(.024+.98*v)*(1-notch);
      const w=reach*Math.sin(angle*t);
      const h=reach*Math.cos(angle*t);
      const x=h*Math.cos(drop+.45*v);
      const y=-h*Math.sin(drop+.45*v)+w*roll+reach*(.25*t*t+.072*(i%2));
      const p=base.clone().addScaledVector(f,x).addScaledVector(side,w);
      return [p.x,p.y+y,p.z,arc*(.469+.438*v+(i%2)*.133),u,v];
    });
  }
  for(const {joint,fruiting,angle} of spurs){
    for(const s of [-1,1]){
      const yaw=angle+s*(.597+.597*random());
      const dir=new T.Vector3(Math.sin(yaw),0,Math.cos(yaw));
      const start=s===1?fruiting:joint;
      const length=.693+.629*random();
      const elbow=start.clone().addScaledVector(dir,length*.46);
      elbow.y-=.251*random()+.126;
      const tip=start.clone().addScaledVector(dir,length);
      tip.y=Math.max(2.69,elbow.y-.17+random()*.591);
      const ring=[start,elbow,tip].map(point);
      g.line("#8c5229",ring,[.032,.019,.008],0,5,3);
      // Whorls sit at the same nodes as the turned branch. A small spur
      // carries a second whorl towards the aisle.
      const fork=elbow.clone().add(new T.Vector3(-dir.z*s*.41,.105-random()*.317,dir.x*s*.41));
      g.line("#96542a",[point(elbow),point(fork)],[.018,.005],0,4);
      for(const anchor of [elbow,fork,tip]){
        const phase=random()*tau;
        const n=anchor===elbow?3:5;
        for(let j=0;j<n;j++)
          leaf(anchor,phase+tau*j/n,.23+random()*1.173,.118+random()*.078);
      }
    }
  }
  return g.geometry(true);
}

export function goldenLeaves(air:PainterlyAtmosphereUniforms,tint:T.Color,snow:{value:number},visibility:string){
  return new T.ShaderMaterial({
    vertexColors:true,side:T.DoubleSide,
    uniforms:{uTime:air.uTime,uWind:air.uWindStrength,uWalker:air.uWalker,
      uTint:{value:tint},uSeason:air.uSeason,uSnow:snow,uHaze:air.uMistColor,uDensity:air.uMistDensity},
    vertexShader:`
      attribute vec3 surface;
      uniform float uTime,uWind,uDensity,uSnow;
      uniform vec3 uTint,uHaze,uSeason;
      varying vec3 fan;
      varying float amount;
      ${visibility}
      void main(){
        vec3 site=(instanceMatrix*vec4(position,1.)).xyz;
        vec3 n=normalize(mat3(instanceMatrix)*normal);
        float distance=length(site-cameraPosition);
        vec3 sun=normalize(vec3(.52,.86,.39));
        float ray=abs(dot(n,sun));
        float blade=surface.z;
        float uv=surface.y;
        vec3 ink=color*(.563+.451*ray+.178*blade);
        vec3 green=mix(vec3(.16,.66,.096),vec3(.58,1.05,.21),uSeason.x);
        ink=mix(ink,green*(.087+.683*ink.r+.311*ink.g),blade*(uSeason.x+uSeason.y));
        ink=mix(ink,vec3(.938,.921,1.),uSnow*blade*smoothstep(.297,.824,abs(n.y)));
        float mist=clamp(1.-exp(-distance*uDensity*.58),0.,.83);
        fan=mix(ink*uTint,uHaze,mist);
        float phase=dot(site.xz,vec2(1.64,.853));
        float t=sin(uTime*1.623+phase)+.38*sin(uTime*3.73-phase*.593);
        // Root the stem, then let the two tips of the blade turn separately.
        float wind=blade*uv*uv*uWind;
        site.x+=wind*t*.022;
        site.y+=wind*(.027*t+.015*sin(phase+surface.x*4.+uTime*4.6));
        site.z+=wind*.014*sin(uTime*1.6+phase);
        amount=branchVisibility()*smoothstep(.72,2.1,distance)*(1.-smoothstep(20.,26.,distance));
        gl_Position=projectionMatrix*viewMatrix*vec4(site,1.);
      }
    `,
    fragmentShader:`
      varying vec3 fan;
      varying float amount;
      void main(){
        if(amount<.999&&amount<=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))))discard;
        gl_FragColor=vec4(fan,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
}
