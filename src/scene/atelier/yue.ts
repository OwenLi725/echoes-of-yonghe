import * as T from "three";
import {Carver,mix,smooth,tau} from "./carver";
import {marks} from "../../rituals/waterMusic";

export const radius=[.169,.151,.16,.148,.142] as const;
export const bowlY=.18;
export const lip=(i:number)=>radius[i]*.889;
const inside=[[.864,.958],[.819,.948],[.747,.931],[.658,.901],[.536,.85],[.419,.791],[.318,.726],[.252,.661],[.211,.604],[.195,.556]];
const heightAt=(depth:number)=>.194+.61*depth;
export const waterline=(i:number,depth:number)=>radius[i]*heightAt(depth);
export const base=(i:number)=>{
  const a=(i-2)*.694;
  return {x:.659*Math.sin(a),z:.61*Math.cos(a)};
};
export const clay=["#fff3d4","#96dbc2","#2e75b2","#52afa5","#b64341"] as const;
const cream="#fceabb",gilt="#eeb657",ink="#143e5f";
const modes=[6,8,5,8,6];
const glsl=String.raw;

const vertex=glsl`
attribute vec3 surface;
varying vec3 eye,face,art,local,tint;
void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  eye=-p.xyz;face=normalMatrix*normal;art=surface;
  local=position;tint=color;
  gl_Position=projectionMatrix*p;
}`;
const finish=glsl`
varying vec3 eye,face,art,local,tint;
uniform float time,touch,ready,call,dim,aim;
uniform vec3 seat;
uniform float span;
const float tau=6.28318530718;
float band(float x,float w){
  float j=clamp(fwidth(x),.0001,.12);
  return 1.-smoothstep(w-j,w+j,abs(x));
}
vec3 sky(vec3 r){
  float day=smoothstep(-.4,.64,r.y);
  vec3 b=mix(vec3(.032,.024,.021),vec3(.166,.172,.143),day);
  float eaves=.19+.06*sin(r.x*4.);
  float panels=smoothstep(.03,.25,abs(sin(r.x*41.7)));
  b+=vec3(.172,.084,.041)*smoothstep(.09,.18,r.y)*(1.-smoothstep(.26,.43,r.y))*(.5+.5*panels);
  b+=vec3(.57,.72,.81)*smoothstep(eaves+.023,eaves+.1,r.y)*(.9+.16*panels);
  float hot=max(0.,dot(r,normalize(vec3(-.61,.52,.78))));
  return b*(1.-dim*.643)+vec3(1.,.876,.65)*(pow(hot,128.)*1.86+pow(hot,18.)*.413)*(1.-dim*.7);
}
// Compare the reflected ray to the two paper lanterns in the frame
// of the tray. A lifted bowl sees a different side of each lamp.
float lamp(vec3 ray,vec3 p,float side){
  vec3 to=vec3(side*1.019,.428,-.013)-p;
  float t=max(.0,dot(ray,to));
  vec3 miss=(to-t*ray)*vec3(1.,.91,1.);
  float a=dot(miss,miss);
  float near=1./(.31+dot(to,to));
  float ribs=.823+.177*cos((miss.x*side+miss.z)*72.);
  return (.49*exp(-7.3*a)+1.85*exp(-61.*a)*ribs)*near*(.53+.47*dim);
}
vec3 world(vec3 v){
  return (vec4(v,0.)*viewMatrix).xyz;
}
vec3 compress(vec3 c){
  float value=dot(c,vec3(.2126,.7152,.0722));
  float white=max(0.,value-.374);
  return c*((min(.374,value)+white/(1.+white*2.8))/max(.0001,value));
}
`;
const ceramic=finish+glsl`
uniform sampler2D pattern;
uniform float petals,size,floral,plate;
void main(){
  float code=art.z;
  vec3 n=normalize(face)*(gl_FrontFacing?1.:-1.);
  vec3 eyeRay=normalize(eye);
  float edge=pow(1.-clamp(dot(n,eyeRay),0.,1.),2.73);
  vec3 ray=world(reflect(-eyeRay,n));
  vec3 reflection=sky(ray);
  vec3 gold=vec3(1.,.599,.138);
  vec3 blue=vec3(.009,.058,.116);
  vec3 c=tint;
  float metal=step(1.5,code)*(1.-step(2.5,code));
  float angle=art.x*tau;
  float v=art.y;
  // Incised lotus petals under the glaze, followed by two rows of
  // stamens. The pointed ends meet the waist of the foot ring.
  if(code<.5){
    float petal=cos(2.*petals*angle);
    float s=.57-.43*cos(v*3.141592);
    float trace=band(s-.055-.74*pow(.5+.5*petal,.45),.013);
    float vein=band(petal-.999,.003)*(1.-smoothstep(.67,.781,v));
    float lobe=band(s-.026-.654*pow(.5+.5*petal,.44),.008);
    c*=.81+.22*s+.14*petal;
    c=mix(c,blue,.347*lobe);
    metal=max(metal,.72*max(trace,vein));
    metal=max(metal,band(v-.842,.014));
    float dew=band(v-.916-.042*cos(angle*petals*2.),.012);
    c=mix(c,vec3(.875,.871,.615),dew*.742);
    metal=max(metal,dew*.53);
  }else if(code>2.5&&code<3.5){
    float count=petals*2.;
    float crest=.5+.5*cos(angle*count);
    float curve=band(v-.885-.037*cos(angle*count),.009);
    float centre=band(v-.919,.017);
    float leaf=band(v-.799+.115*crest,.012);
    float seed=band(v-.744+.12*crest,.011);
    metal=max(curve,centre*.553);
    float shortLine=band(sin(angle*petals),.049)*smoothstep(.122,.631,v)*(1.-smoothstep(.69,.806,v));
    c=mix(c,blue,(.458*leaf+.387*seed+.47*shortLine)*(.383+.617*floral));
    c*=.739+.217*smoothstep(.14,.752,v)+.042*crest;
  }else if(code>3.5&&code<4.5){
    vec2 p=local.xz/(size*.56);
    vec2 uv=vec2((plate+.5+.497*p.x)*.2,.5+.497*p.y);
    vec4 print=texture2D(pattern,uv);
    c=mix(c,print.rgb,print.a*.926);
    metal=.217*band(length(p)-.954,.011);
  }
  c=mix(c,gold,metal);
  float l=.538+.439*max(0.,dot(n,normalize(vec3(-.532,.77,.482))));
  float bounce=smoothstep(.15,.487,local.y/size);
  l*=.57+.43*bounce;
  vec3 lit=c*l*mix(vec3(1.,.965,.931),vec3(.907,.796,.741),dim);
  lit+=reflection*mix(vec3(.035+edge*.268),gold*.836,metal);
  lit+=gold*metal*.063;
  vec3 p=seat+local;
  float candle=lamp(ray,p,-1.)+lamp(ray,p,1.);
  vec3 norm=world(n);
  vec3 nearby=vec3(sign(p.x)*1.019,.428,-.013)-p;
  float amber=(.24+.76*max(.0,dot(norm,normalize(nearby))))/(.428+dot(nearby,nearby));
  lit+=vec3(1.,.62,.26)*(.196*candle+.137*amber*(.27+.73*dim)*c);
  float strip=pow(max(0.,dot(ray,normalize(vec3(.24,.57,-.854)))),163.);
  lit+=vec3(.714,.856,.956)*(strip*.515+.26*pow(max(0.,ray.y),12.))*(1.-.815*dim);
  float pottery=pow(clamp(.506+.494*sin(v*126.+.09*sin(11.*angle)),0.,1.),2.);
  lit*=.983+pottery*.026;
  if(code>2.5)lit*=.821+.181*smoothstep(.15,.826,local.y/size)+.13*local.x/size;
  // The actual water mark is fired into the inside of the bowl.
  float fired=code>2.5&&code<3.5?band(local.y/size-aim,.008):0.;
  float strike=.182*call+.418*touch;
  lit+=gold*(fired*(.22+.79*ready)+strike*(.28+metal*.76+edge*.56));
  lit+=gold*call*.35*pow(smoothstep(.76,.924,local.y/size),2.);
  gl_FragColor=vec4(compress(lit),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const pool=finish+glsl`
uniform float age,feed,seed;
void main(){
  vec3 view=normalize(eye);
  vec2 p=local.xz;
  float d=length(p),a=atan(p.x,p.y+.00001);
  float grain=sin(p.x*17.+time*3.1+seed)*sin(p.y*12.+time*4.6+seed);
  float e=age*3.14;
  float shock=exp(-19.*abs(d-e));
  float beat=touch*(.19*sin(d*22.+a*4.-time*9.)+shock*cos((d-e)*154.));
  float x=.047*grain+beat*.31+.172*feed*sin(d*43.-time*27.)+.017*sin(16.*p.y+time*2.);
  vec3 n=normalize(face)+vec3(p.x*x,.0,p.y*x)+vec3(.006*sin(a+4.),.023*grain,0.);
  n=normalize(n);
  vec3 r=world(reflect(-view,n));
  float rim=1.-clamp(dot(n,view),0.,1.);
  float meniscus=smoothstep(.905,.998,d);
  float light=.18+.49*rim*rim+.28*meniscus;
  vec3 glass=sky(r)*light+vec3(.013,.127,.106);
  float surges=pow(.5+.5*sin(d*46.-time*23.),6.)*feed;
  float fire=max(0.,.398*surges+beat*.893);
  float line=band(d-.927-.012*grain,.018);
  float pearled=smoothstep(.372,.812,cos(a*3.+seed))*.542+.291;
  float ledge=line*pearled;
  vec3 at=seat+vec3(p.x*span,0.,p.y*span);
  float lamps=lamp(r,at,-1.)+lamp(r,at,1.);
  // Broken reflections of the gold eaves and side posts. The roof
  // projects across the five separate surfaces as the eye moves.
  float zoom=.53/max(.09,-r.z);
  vec2 wall=vec2(at.x+r.x*zoom,at.y+r.y*zoom);
  float tiles=abs(fract(wall.x*2.04+.117)-.5);
  float bars=(1.-smoothstep(.013,.109,tiles))*(1.-smoothstep(.41,.84,abs(wall.y-.91)));
  float sun=1.-smoothstep(.026,.191,abs(wall.y-.79));
  float sheen=(.57*bars+.39*sun)*(1.-.697*dim)*(.49+.51*d);
  float caustic=pow(.5+.5*sin(a*4.+time*1.43+grain*.568+seed),6.);
  float firelight=smoothstep(.38,.969,d)*caustic;
  vec3 glow=vec3(1.,.729,.37)*(fire+firelight*.371+ledge*.583+lamps*.741);
  glass+=glow+vec3(.529,.668,.77)*sheen;
  gl_FragColor=vec4(glass,clamp(.107+.31*light+fire*.67+.437*ledge+.284*sheen+.22*firelight+.29*lamps,.086,.95));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function thrown(i:number){
  const n=120,g=new Carver(),m=modes[i],r=radius[i];
  const glaze=clay[i],pale=i===2||i===4?cream:glaze;
  const warp=(a:number)=>.5+.5*Math.cos(a*m);
  function wheel(color:string,code:number,rings:number[][]){
    g.patch(n,rings.length-1,color,code,(u,v,_k,j)=>{
      const [h,x]=rings[j],a=u*tau;
      const petal=warp(a),tip=smooth(.615,.897,h);
      const fluting=(1-Math.cos(a*m*2))*.0052*smooth(.107,.368,h)*(1-smooth(.62,.85,h));
      const d=(x+tip*(petal-.5)*.041-fluting)*r;
      const level=(h-.042*tip*(1-petal)**3)*r;
      return [d*Math.sin(a),level,d*Math.cos(a),.967+.037*petal,u,code===3?1-v:v];
    },true);
  }
  wheel(ink,1,[[0,.03],[0,.443],[.019,.464],[.118,.464]]);
  wheel(gilt,2,[[.038,.465],[.047,.474],[.066,.472],[.075,.465]]);
  wheel(glaze,1,[[.118,.464],[.126,.529],[.155,.587],[.194,.638]]);
  wheel(gilt,2,[[.194,.638],[.203,.659],[.215,.668]]);
  wheel(glaze,0,[[.215,.668],[.271,.731],[.342,.794],[.464,.869],[.581,.923],[.695,.961],[.781,.983],[.834,.993],[.869,.998]]);
  wheel(gilt,2,[[.869,.998],[.881,1.005],[.891,.999],[.894,.981],[.884,.96],[.864,.958]]);
  wheel(pale,3,inside);
  wheel(gilt,2,[[.195,.556],[.196,.532],[.194,.526]]);
  g.patch(n,8,pale,4,(u,v)=>{
    const x=Math.sin(tau*u)*v,z=Math.cos(tau*u)*v;
    return [x*r*.529,(.176+.018*v*v)*r,z*r*.529,.977,x,z];
  },true,true);
  return g.geometry();
}

function disk(){
  const g=new Carver();
  g.patch(100,1,cream,1,(u,v)=>[v*Math.sin(tau*u),0,v*Math.cos(tau*u)],true,true);
  return g.geometry();
}

export function makeBowl(i:number,pattern:T.Texture){
  const root=new T.Group();
  const uniforms={
    plate:{value:i},pattern:{value:pattern},seat:{value:new T.Vector3()},span:{value:0},
    time:{value:0},touch:{value:0},call:{value:0},dim:{value:0},ready:{value:0},
    petals:{value:modes[i]},floral:{value:Number(i===0||i===2||i===4)},size:{value:radius[i]},
    age:{value:9},feed:{value:0},seed:{value:i*7.48},aim:{value:waterline(i,marks[i])/radius[i]},
  };
  const pot=new T.Mesh(thrown(i),new T.ShaderMaterial({
    uniforms,vertexColors:true,side:T.DoubleSide,vertexShader:vertex,fragmentShader:ceramic,
  }));
  const water=new T.Mesh(disk(),new T.ShaderMaterial({
    uniforms,vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false,vertexShader:vertex,fragmentShader:pool,
  }));
  water.renderOrder=4;water.material.forceSinglePass=true;
  root.add(pot,water);
  return {root,uniforms,pot,water};
}
export function reachOfWater(depth:number){
  // Terminate the free surface inside the thickness of the ceramic,
  // including the fluted shoulder. In shallow water the width changes
  // quickly, so follow the same profile that defines the inner wall.
  const h=heightAt(depth);
  for(let j=1;j<inside.length;j++){
    const [y0,r0]=inside[j];
    if(h<y0)continue;
    const [y1,r1]=inside[j-1];
    return mix(r0,r1,Math.min(1,(h-y0)/(y1-y0)))+.019;
  }
  return inside[inside.length-1][1]+.019;
}
