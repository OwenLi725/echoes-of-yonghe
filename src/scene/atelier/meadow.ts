import {
  Color,DataTexture,DoubleSide,InstancedMesh,Matrix4,NearestFilter,RGBAFormat,ShaderMaterial,
  UnsignedByteType, type Group,type Vector3
} from "three";
import type {PainterlyAtmosphereUniforms} from "../celShaders";
import {gradedBed} from "../groveVisibility";
import {windflower} from "./windflower";
import {SedgeField} from "./sedgeField";

type Track=<T extends {dispose:()=>void}>(item:T)=>T;

const v=`
attribute vec4 stitch;
uniform sampler2D pressureField;
uniform vec3 season;
uniform vec3 tint;
uniform vec3 sunward;
uniform vec3 mist;
uniform float time;
uniform float wind;
uniform float frost;
uniform float fogDensity;
varying vec3 pigment;

vec3 petal(float which){
  vec3 colour=mix(vec3(1.,.844,.616),vec3(.989,.326,.047),.94*smoothstep(.367,.772,which));
  colour=mix(colour,mix(vec3(1.,.793,.746),vec3(1.,.319,.428),smoothstep(.475,.896,which)),season.x);
  return mix(colour,mix(vec3(.952,.977,1.),vec3(.33,.216,.96),smoothstep(.224,.646,which)),season.y);
}
void main(){
  vec3 root=instanceMatrix[3].xyz;
  vec3 spread=mat3(instanceMatrix)*position;
  float noise=instanceColor.z;
  float choice=fract(noise*8.371+root.z*.068);
  float winter=season.z;
  float shoot=stitch.w;
  float blossom=.563+.124*season.x-.028*season.y;
  bool spike=choice<.367-.184*(season.x+season.y)||winter>.5;
  if((shoot==1.&&(noise>blossom||winter>.5))||
     (shoot==2.&&(noise>.244||winter>.5))||(shoot==3.&&!spike)){
    gl_Position=vec4(3.,3.,3.,1.);
    pigment=vec3(0.);
    return;
  }
  float t=stitch.z;
  float phase=dot(root.xz,vec2(.52,.441));
  vec2 ground=(texture2D(pressureField,instanceColor.xy).xy*255.-128.)/126.;
  float force=min(1.,length(ground));
  float breeze=sin(phase+time*1.21)+.41*sin(2.07*phase+2.227*time+noise);
  vec2 windmill=vec2(.094*breeze,.037*breeze+.052*sin(phase*1.572-time*.963));
  vec2 flex=ground*(1.357+.08*noise)+windmill*(1.-force*.94)*wind;
  float lean=min(1.465,length(flex));
  vec2 dir=flex/max(length(flex),.00001);
  float turn=lean*smoothstep(0.,.735,t);
  float w=dot(dir,spread.xz),cs=cos(turn),sn=sin(turn);
  // Bend in the world plane of the foot before projecting. The centre
  // of a flower shares the bend of its stalk, including the pale backs.
  spread.xz+=dir*((cs-1.)*w+sn*spread.y);
  spread.y=max(.001,cs*spread.y-w*sn);
  spread.y*=1.-winter*.277;
  vec3 at=root+spread;
  vec3 n=mat3(instanceMatrix)*normal;
  float nw=dot(dir,n.xz);
  n.xz+=dir*((cs-1.)*nw+sn*n.y);
  n.y=cs*n.y-nw*sn;
  n*=inversesqrt(max(dot(n,n),.000001));
  vec3 grass=mix(vec3(.035,.112,.061),vec3(.364,.447,.084),noise);
  grass=mix(grass,mix(vec3(.062,.239,.083),vec3(.481,.678,.116),noise),season.x);
  grass=mix(grass,mix(vec3(.021,.083,.061),vec3(.103,.331,.105),noise),season.y);
  grass=mix(grass,mix(vec3(.339,.202,.084),vec3(.716,.489,.262),noise),winter);
  vec3 hue=stitch.x<.5?grass:stitch.x<1.5?petal(choice):
    stitch.x<2.5?vec3(1.,.464,.038):stitch.x>3.5?grass*vec3(.961,1.22,1.31):mix(vec3(.912,.514,.078),vec3(.934,.812,.549),choice);
  float light=dot(n,sunward);
  float warm=clamp(.374+.364*abs(light)+.269*clamp(n.y,0.,1.),0.,1.);
  float visibility=mix(.22+.39*winter,1.,smoothstep(.013,stitch.x>3.5?.312:.614,t))*(1.-.324*force);
  hue*=mix(vec3(.716,.767,.824),vec3(1.337,1.173,.936),warm)*stitch.y;
  hue=mix(hue,vec3(.934,.975,1.),frost*smoothstep(.071,stitch.x>3.5?.224:.542,t)*(.691+.284*noise));
  float air=clamp(1.-exp(-length(cameraPosition-at)*fogDensity*.62),0.,.86);
  pigment=mix(hue*visibility*tint,mist,air);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(at,1.);
}`;
const f=`
varying vec3 pigment;
void main(){
  gl_FragColor=vec4(pigment,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function meadow(root:Group,patches:Matrix4[],sky:{value:Vector3},tint:Color,
  atmosphere:PainterlyAtmosphereUniforms,track:Track){
  const field=new SedgeField(patches);
  const texture=track(new DataTexture(field.bytes,field.width,field.height,RGBAFormat,UnsignedByteType));
  texture.magFilter=texture.minFilter=NearestFilter;
  texture.needsUpdate=true;
  const mat=track(new ShaderMaterial({
    uniforms:{
      pressureField:{value:texture},sunward:sky,tint:{value:tint},
      season:atmosphere.uSeason,time:atmosphere.uTime,wind:atmosphere.uWindStrength,
      mist:atmosphere.uMistColor,fogDensity:atmosphere.uMistDensity,frost:atmosphere.uFrost
    },side:DoubleSide,vertexShader:v,fragmentShader:f
  }));
  const detail=track(windflower(true)),small=track(windflower(false));
  const mesh=track(new InstancedMesh(detail,mat,patches.length));
  const paint=new Color();
  let seed=8127;
  patches.forEach((m,i)=>{
    const u=(i%field.width+.5)/field.width,v=(Math.floor(i/field.width)+.5)/field.height;
    const h=(seed=Math.imul(seed,16807)>>>0)/4294967296;
    mesh.setMatrixAt(i,m);
    mesh.setColorAt(i,paint.setRGB(u,v,h));
  });
  mesh.name="Wayside · windflowers";
  const horizon=track(gradedBed(mesh,small,13.3));
  root.add(mesh,horizon);
  function stir(...args:Parameters<SedgeField["frame"]>){
    if(field.frame(...args))texture.needsUpdate=true;
  }
  return {stir,brush:(x:number,z:number)=>field.brush(x,z)};
}
