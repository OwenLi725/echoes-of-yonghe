import * as T from "three";
import {RainWalk,rainShades} from "./rainWalk";
import type {Studio} from "./studio";
import type {PainterlyAtmosphereUniforms} from "../celShaders";
import {BRIDGE_BOUNDS as arch,RIVER_MIN_Z,RIVER_MAX_Z} from "../../world/worldLayout";

// The two scales meet without a seam. Coordinates are periodic in world
// space, so a traveller can walk around a falling flake. Relocate a seed
// only on the invisible edge opposite the approaching camera.
const vertex=`
attribute vec4 seed;
attribute vec2 field;
uniform sampler2D canopy;
uniform vec4 region;
uniform vec4 paper[${rainShades}];
uniform float elapsed;
uniform vec3 climate;
varying vec2 st;
varying vec4 light;
varying vec2 ring;
const float waterStart=${RIVER_MIN_Z},waterEnd=${RIVER_MAX_Z};
const float bridge=${arch.minZ},span=${(arch.maxZ-arch.minZ).toFixed(4)};
const float rise=${arch.peakY},width=${arch.maxX};
const float pi=3.14159265;
float curve(float z){
  return rise*sin(pi*clamp((z-bridge)/span,0.,1.));
}
void main(){
  float t=elapsed;
  float radius=field.x;
  float snow=climate.y;
  float tilt=6.283185*seed.w;
  float speed=mix(8.47+3.553*seed.w,.694+.981*seed.w,snow);
  float top=field.y;
  float descent=top/speed;
  float settle=mix(.324,.017,snow);
  float cycle=t/(descent+settle)+seed.z;
  float age=fract(cycle)*(descent+settle);
  float y=max(0.,top-speed*age);
  float landing=(age-descent)/settle;
  float r=fract(seed.z*7.134+seed.w*1.287);
  vec2 lattice=seed.xy+floor(cycle)*vec2(.3549,.7247);
  vec2 wind=vec2(.056,-.023)*y;
  if(snow>.5){
    wind*=2.419;
    wind+=vec2(.417*sin(1.34*t+tilt)+.121*sin(2.04*t+seed.y*33.1),
               .348*cos(.859*t+tilt)+.197*sin(.531*t+seed.x*41.9));
  }
  vec2 eye=cameraPosition.xz;
  vec2 drift=mod(lattice*(radius*2.)-eye-wind+radius,radius*2.)-radius;
  vec2 spot=eye+drift;
  float horizontal=length(drift);
  float strength=1.-smoothstep(.716*radius,radius,horizontal);
  strength*=1.-smoothstep(top-2.71,top,y);
  if(radius>16.)strength*=.24+.76*smoothstep(4.,9.,horizontal);
  vec4 roof=texture2D(canopy,(spot-region.xy)*region.zw);
  strength*=1.-smoothstep(.19,.765,roof.g);
  bool onBridge=abs(spot.x)<width && spot.y>bridge && spot.y<bridge+span;
  bool water=spot.y>waterStart && spot.y<waterEnd && !onBridge;
  float grade=onBridge?.024+curve(spot.y):water?.055:roof.a*.255;
  vec3 center=vec3(spot.x,grade+y,spot.y);
  // A real canopy intercepts a drop along its sloping path before it
  // reaches the paving. Its own run-off falls from the bamboo tips.
  if(snow<.5&&radius<16.){
    for(int i=0;i<${rainShades};i++){
      vec4 shade=paper[i];
      if(shade.w>.03&&center.y<shade.y){
        vec2 hit=center.xz-(shade.y-center.y)*vec2(.056,-.023)-shade.xz;
        strength*=smoothstep(shade.w*.79,shade.w,length(hit));
      }
    }
  }
  vec3 offset=center-cameraPosition;
  float distanceToEye=length(offset);
  strength*=smoothstep(1.111,3.208,distanceToEye);
  st=position.xy;
  ring=vec2(-1.,0.);
  vec3 tint=mix(vec3(.763,.869,.967),vec3(.951,.971,1.),snow);
  tint*=mix(1.,.526,climate.z)*(.834+.19*r);
  if(strength<.012 || (snow>.5 && y<.01)){
    light=vec4(0.);
    gl_Position=vec4(0.,0.,2.,1.);
    return;
  }
  if(landing>=0.){
    // The landing and the travelling streak are the same instance.
    // Follow the camber of the bridge on both sides of its crest.
    float ext=(water?.279:.146)*(.827+.264*r);
    vec2 stride=st*ext;
    center.xz+=stride;
    center.y+=.008+float(onBridge)*(curve(center.z)-curve(spot.y));
    ring=vec2(landing,float(water));
    strength*=(.548+.294*float(water))*(1.-landing)*(1.-smoothstep(11.,23.,distanceToEye));
    gl_Position=projectionMatrix*viewMatrix*vec4(center,1.);
  }else if(snow>.5){
    float rot=.937*t*(r>.5?1.:-1.)+tilt;
    mat2 roll=mat2(cos(rot),sin(rot),-sin(rot),cos(rot));
    float size=(.024+.039*r*r)*(.89+.11*sin(1.091*t+tilt))+.00087*distanceToEye;
    vec4 mv=viewMatrix*vec4(center,1.);
    mv.xy+=roll*st*size;
    gl_Position=projectionMatrix*mv;
    strength*=(.751+.203*r)*smoothstep(.018,.344,y);
  }else{
    // Project a vertical length of the fall. The narrow axis always
    // faces the eye, even when looking east along a cloister.
    vec3 line=normalize(vec3(-.056,1.,.023));
    vec3 across=cross(offset,line);
    across=across*inversesqrt(.0001+dot(across,across));
    float thick=.0093+.00093*distanceToEye;
    vec3 p=center+min(speed*(.0091+.0065*r),y)*st.y*line+thick*st.x*across;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    strength*=(.192+.223*r)*smoothstep(.006,.064,y);
  }
  light=vec4(tint,strength);
}`;
const fragment=`
varying vec2 st;
varying vec4 light;
varying vec2 ring;
uniform vec3 climate;
void main(){
  float a=1.;
  if(ring.x>=0.){
    float d=length(st),tt=min(1.,ring.x);
    float w=clamp(fwidth(d)*.692,.027,.264);
    float radius=.093+.746*(1.-pow(1.-tt,1.44));
    float first=1.-smoothstep(.026,.052+w,abs(d-radius));
    float second=1.-smoothstep(.011,.032+w,abs(d-.635*radius));
    float core=(1.-smoothstep(.11,.22,d))*(1.-smoothstep(.018,.428,tt));
    a=(.78*first+ring.y*.417*second+core)*min(1.,.131/w);
  }else if(climate.y>.5){
    float d=length(st);
    float blur=min(.96,fwidth(d)*.45);
    float crystal=0.;
    if(blur<.182){
      float hex=abs(sin(3.*atan(st.y,st.x)));
      float branch=(1.-smoothstep(.057,.174+blur,d*hex))*(1.-smoothstep(.568,.947,d));
      crystal=branch*(.883+.081*cos(22.*d));
    }
    float core=1.-smoothstep(.16,.593+blur*.12,d);
    a=mix(max(core,crystal),1.-smoothstep(.087,.982,d),.257+.743*smoothstep(.079,.312,blur));
    a*=.97-.31*blur;
  }else{
    a=(1.-smoothstep(.13,1.,abs(st.x)))*(1.-smoothstep(.031,.994,abs(st.y)));
  }
  gl_FragColor=vec4(light.rgb,a*light.a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const near=657,distant=1881;
export function courtWeather(studio:Studio,atmosphere:PainterlyAtmosphereUniforms){
  const shelter=new RainWalk(studio,atmosphere);
  let noise=0xd8c45;
  const random=()=>{
    noise=(Math.imul(noise,1664525)+1013904223)>>>0;
    return noise/4294967296;
  };
  const geometry=studio.track(new T.InstancedBufferGeometry());
  geometry.setAttribute("position",new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
  geometry.setIndex([0,1,2,0,2,3]);
  geometry.instanceCount=near+distant;
  const seeds=new Float32Array(geometry.instanceCount*4);
  const ranges=new Float32Array(geometry.instanceCount*2);
  for(let i=0;i<geometry.instanceCount;i++){
    for(let k=0;k<4;k++)seeds[i*4+k]=random();
    ranges[i*2]=i<near?11.442:29.57;
    ranges[i*2+1]=(i<near?13.614:24.861)+random()*4.111;
  }
  geometry.setAttribute("seed",new T.InstancedBufferAttribute(seeds,4));
  geometry.setAttribute("field",new T.InstancedBufferAttribute(ranges,2));
  const material=studio.track(new T.ShaderMaterial({
    vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{
      paper:{value:shelter.roofs},canopy:{value:studio.floor.map},region:{value:studio.floor.rect},
      climate:atmosphere.uClimate,elapsed:atmosphere.uTime
    },
  }));
  material.forceSinglePass=true;
  const air=new T.Mesh(geometry,material);
  air.frustumCulled=false;
  air.name="Rain and snow under the open sky";
  air.visible=false;
  air.renderOrder=6;
  studio.root.add(air);
  studio.onMove((_,motion)=>{
    const c=atmosphere.uClimate.value;
    air.visible=motion>0&&(c.x>.5||c.y>.5);
  });
  return shelter;
}
