import {embeddedArt} from "../embeddedArt";
import * as T from "three";
import silk from "../../assets/palace/silverRiver.webp?inline";
import {catalogue,equator,onHorizon,direction} from "../../rituals/starPaths";
import type {Studio} from "./studio";

// The equatorial pole of the Milky Way. Its projected plane and the star
// cloud are rotated together. Cloud, moonlight and meteors are hand lit.
const pole=equator(192.85948,27.12825);
const basis=equator(293,20).projectOnPlane(pole).normalize();
const moonDefault=new T.Vector3(.38,.54,-.75).normalize();
export const skyAir=()=>({
  uBasis:{value:new T.Vector3()},uRiver:{value:null as T.Texture|null},
  uMilkyWay:{value:new T.Vector3()},uDisk:{value:.03264},
  uMoon:{value:new T.Vector4(...moonDefault.toArray() as [number,number,number],.73)},
  uWatching:{value:0},uLens:{value:1},uSeason:{value:0},uStill:{value:0},
});

export const skyVars=/* glsl */`
  uniform vec3 uMilkyWay;
  uniform vec3 uBasis;
  uniform sampler2D uRiver;
  uniform vec4 uMoon;
  uniform float uDisk;
  uniform float uWatching;
  uniform float uSeason;
  uniform float uStill;
`;

export const weatherLight=/* glsl */`
  float rime=smoothstep(.29,.95,uStarVis);
  float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
  float halo = pow(sunDot, 12.0) * 0.26 + pow(sunDot, 180.0) * 0.71;
  col += uSunColor*(halo+.45*smoothstep(.99943,.99949,sunDot))*(1.-rime)*(1.-uOvercast);
  if (rime>.001&&h>.012) {
    float fall=smoothstep(.015,.304,h);
    vec3 clearSky=mix(vec3(.025,.079,.162),vec3(.002,.007,.031),smoothstep(.013,.613,h));
    clearSky=mix(clearSky,vec3(.011,.014,.057),smoothstep(.67,.98,h));
    col=mix(col,clearSky,fall*rime*(.694+.232*uWatching));
    float veil=dot(dir,uMilkyWay);
    if(abs(veil)<.478){
      // Project the painted river onto the celestial equator of the
      // Galaxy. Its meridian, latitude and the star field turn together.
      float a=atan(dot(dir,cross(uBasis,uMilkyWay)),dot(dir,uBasis));
      float v=asin(veil)*1.053;
      float fade=1.-smoothstep(.286,.442,abs(v));
      float g=.54+.16*cos(a*2.)+.19*sin(a-1.23);
      vec2 st=vec2(.602+a*.31831,.5+v);
      vec3 glow=texture2D(uRiver,st).rgb;
      vec3 pearl=texture2D(uRiver,vec2(st.x*2.+.327,.617-1.31*v)).bgr;
      // Layer faint gauze behind the darker rift. Use a second mirrored
      // fold, offset in longitude, to avoid a repeated bright nucleus.
      vec3 dust=vec3(.78,.782,.986)*glow*(.933+.189*cos(a));
      vec3 wake=pearl*vec3(.183,.172,.269)*(.654+.38*sin(a+.376));
      float belt=exp(-64.*v*v);
      float under=.036*cloudField(dir.xz*9.213+dir.y*vec2(7.3,-3.427));
      vec3 base=vec3(.349,.511,1.)*(.0037+belt*under);
      col+=rime*fall*fade*(dust+wake+base)*(.64+uWatching*.38)*(.717+.408*g);
    }
    float md=clamp(dot(dir,uMoon.xyz),0.,1.);
    float haze=(.32*pow(md,21.)+.52*pow(md,293.)+.27*pow(md,805.));
    float bright=.53+.47*abs(uMoon.w);
    float cutCloud=.97-.501*coverage;
    vec3 milk=vec3(1.,.79,.426);
    vec3 haloColor=mix(vec3(.415,.597,.967),milk,.71*smoothstep(1.28,1.92,uSeason)*(1.-smoothstep(2.,2.5,uSeason)));
    col+=haloColor*cutCloud*bright*rime*haze*.38;
    // Derivatives must be evaluated outside the per-pixel branch. A
    // derivative on just one side left a broken ring around the halo.
    float edge=clamp(.82*fwidth(length(dir-uMoon.xyz))/uDisk,.003,.207);
    if(md>.9965){
      vec3 e=normalize(vec3(-uMoon.z,0.,uMoon.x));
      vec3 up=normalize(cross(e,uMoon.xyz));
      vec2 m=vec2(dot(dir,e),dot(dir,up))/uDisk;
      float r=length(m);
      // Spherical lunar terminator, faint earthshine and mineral patches.
      float radius=sqrt(max(0.,1.-r*r));
      float z=clamp(2.*abs(uMoon.w)-1.,-1.,1.);
      float direct=dot(vec3(m,radius),vec3(sign(uMoon.w)*sqrt(max(.0,1.-z*z)),.116,z));
      float lunar=smoothstep(-.031-edge,.083+edge,direct);
      float maria=cloudField(4.4*m+radius*.72+3.6);
      float grit=cloudNoise(m*63.4);
      float ridges=cloudField(13.5*m+vec2(3.,7.));
      float glass=.83+.24*ridges+.09*grit-.304*smoothstep(.471,.584,maria+.048*grit);
      float rim=pow(max(0.,1.-radius),2.7);
      vec3 colour=mix(vec3(.025,.057,.136)*(.894+.32*glass),
        mix(vec3(1.,.898,.61),vec3(.889,.941,1.),radius*.664)*(1.69+.82*max(.001,direct))*glass,lunar);
      col=mix(col,colour+milk*rim*.128,rime*cutCloud*(1.-smoothstep(1.-edge,1.+edge,r)));
    }

    // Occasional short showers. A trail is anchored in the sky, so looking
    // around the dome has parallax-free motion and pausing stops the trace.
    if(uStill<.5&&h>.19){
      float speed=1.+.47*uWatching;
      float cycle=uTime*speed/10.697;
      float flight=fract(cycle)*10.697;
      if(flight<1.536){
        float idx=floor(cycle);
        float a=hash(vec2(idx,.94))*6.283185;
        vec3 from=normalize(vec3(sin(a),.744+2.358*hash(vec2(idx,.123)),-cos(a)));
        vec3 tangent=normalize(vec3(cos(a),0.,sin(a))-.357*vec3(0.,1.,0.));
        vec3 side=normalize(cross(from,tangent));
        vec3 path=normalize(cross(side,from));
        float x=dot(dir,path);
        float y=abs(dot(dir,side));
        float lead=.291-.566*flight;
        if(x>lead&&x<lead+.356&&dot(dir,from)>.73){
          float behind=(x-lead)/.356;
          float w=.00077+.0013*behind;
          float tail=exp(-5.*behind)*smoothstep(.0,.143,flight)*(1.-smoothstep(.639,1.519,flight));
          col+=vec3(.83,1.,1.46)*(3.22*exp(-y/w)+.27*exp(-y/.009))*tail*rime;
        }
      }
    }
  }
`;

// All chart stars share a single draw. The points have no camera translation,
// like the sky dome, and are still occluded by tiled roofs and branches.
export function stellarSky(studio:Studio,sky:T.ShaderMaterial){
  const points=catalogue();
  const coords=new Float32Array(points.length*3);
  const colour=new Float32Array(points.length*3);
  const light=new Float32Array(points.length*2);
  const cool=new T.Color("#bcdcff"),ivory=new T.Color("#fff5e1");
  const amber=new T.Color("#ffc28c"),r=new T.Color();
  points.forEach((p,i)=>{
    p.sky.toArray(coords,3*i);
    const b=Math.min(1.78,Math.max(-.25,p.colour));
    if(b<.49)r.copy(cool).lerp(ivory,(b+.25)/.74);
    else r.copy(ivory).lerp(amber,(b-.49)/1.29);
    r.toArray(colour,3*i);
    light[2*i]=p.mag;light[2*i+1]=(i*1.61803398%1)*6.283;
  });
  const data=studio.track(new T.BufferGeometry());
  data.setAttribute("position",new T.BufferAttribute(coords,3));
  data.setAttribute("dye",new T.BufferAttribute(colour,3));
  data.setAttribute("magnitude",new T.BufferAttribute(light,2));
  const u=sky.uniforms;
  const paint=studio.track(embeddedArt(silk));
  paint.flipY=false;
  paint.colorSpace=T.SRGBColorSpace;
  paint.wrapS=T.MirroredRepeatWrapping;
  paint.anisotropy=4;
  u.uRiver.value=paint;
  const mat=studio.track(new T.ShaderMaterial({
    uniforms:{
      uTime:u.uTime,uFade:u.uStarVis,uLuna:u.uMoon,uStill:u.uStill,uWatching:u.uWatching,
      uDisk:u.uDisk,uLens:u.uLens,uEquator:{value:new T.Matrix4()},
    },
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:/* glsl */`
      uniform float uTime,uStill,uFade,uWatching,uLens,uDisk;
      uniform mat4 uEquator;
      uniform vec4 uLuna;
      attribute vec2 magnitude;
      attribute vec3 dye;
      varying vec3 vDye;
      varying float vHeat;
      void main(){
        vec3 dir=mat3(uEquator)*position;
        float m=magnitude.x;
        float peak=clamp((6.5-m)/5.14,.0,1.36);
        float dotMoon=dot(dir,uLuna.xyz);
        float clear=smoothstep(.457,.535,(1.-dotMoon)/(uDisk*uDisk));
        float light=smoothstep(.015,.302,dir.y)*clear*uFade;
        vec3 p=mat3(viewMatrix)*dir;
        float wave=.88+.12*sin(magnitude.y+uTime*(1.44+.084*magnitude.y));
        float fire=mix(wave,1.,uStill);
        vHeat=peak;
        float fade=.217+.921*peak+1.14*peak*peak;
        vDye=dye*fire*light*fade*(.627+uWatching*.432);
        gl_Position=projectionMatrix*vec4(143.*p,1.);
        gl_PointSize=clamp((3.411+6.87*peak+6.44*peak*peak)*uLens,2.,63.);
        if(light<.001||p.z>-.014)gl_Position=vec4(2.,2.,2.,1.);
      }
    `,
    fragmentShader:/* glsl */`
      varying vec3 vDye;
      varying float vHeat;
      void main(){
        vec2 p=2.*gl_PointCoord-1.;
        float r2=dot(p,p);
        float line=min(abs(p.x),abs(p.y));
        float core=1.87*exp(-44.*r2);
        float halo=.291*exp(-6.77*r2);
        float spark=.581*exp(-36.*line-4.18*r2)*smoothstep(.534,1.19,vHeat);
        float a=(core+halo+spark)*(1.-smoothstep(.776,1.,r2));
        gl_FragColor = vec4(vDye*a,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  }));
  const stars=new T.Points(data,mat);
  stars.frustumCulled=false;
  stars.name="HYG 4.1 / J2000";stars.renderOrder=-9;
  studio.root.add(stars);
  const aim=new T.Vector3();
  let prior=-1;
  function show(lst:number,luna?:readonly [number,number,number],index=0){
    if(lst!==prior){
      const mat4=onHorizon(lst,mat.uniforms.uEquator.value);
      u.uMilkyWay.value.copy(pole).applyMatrix4(mat4);
      u.uBasis.value.copy(basis).applyMatrix4(mat4);
      prior=lst;
    }
    const m=luna?direction(luna[0]*Math.PI/180,luna[1]*Math.PI/180,aim):moonDefault;
    u.uMoon.value.set(m.x,m.y,m.z,luna?luna[2]:.76);
    u.uDisk.value=luna?[.039,.034,.025,.032][index]:.03264;
    u.uSeason.value=index;
    u.uWatching.value=luna?1:0;
  }
  function frame(quiet:boolean,density:number){
    stars.visible=u.uStarVis.value>.011;
    u.uStill.value=+quiet;
    u.uLens.value=Math.max(.762,Math.min(2.65,density))*(u.uWatching.value?1.344:1.092);
  }
  show(147);
  return {show,frame};
}
