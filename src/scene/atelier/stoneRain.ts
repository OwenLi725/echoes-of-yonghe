import * as T from "three";
import {paving} from "../../world/footing";
import type {PainterlyAtmosphereUniforms} from "../celShaders";
import {mouthWidth} from "./stoneMouth";
import type {Studio} from "./studio";

// Find the centre and gauge of the opening in the finished stone.
// Roof drips start almost still. A drain discharges horizontally and
// carries its stream past the moulding at the foot of the terrace.
export function catchments(root:T.Object3D){
  const sites:number[]=[],landings:number[]=[];
  const a=new T.Vector3(),b=new T.Vector3();
  root.traverse(object=>{
    if(!(object instanceof T.Mesh))return;
    const stone=object.geometry;
    const ids=stone.userData.mouths as readonly number[]|undefined;
    if(!ids)return;
    object.updateWorldMatrix(true,false);
    for(let i=0;i<ids.length;i+=2){
      const read=(k:number,v:T.Vector3)=>v.fromBufferAttribute(stone.attributes.position,k).applyMatrix4(object.matrixWorld);
      read(ids[i],a);read(ids[i+1],b);
      const size=a.distanceTo(b)*.5/mouthWidth;
      const {x,y,z}=a.lerp(b,.5);
      const floor=paving(x,z+.24)+.013;
      if(y<=floor)continue;
      sites.push(x,y,z,size);
      landings.push(floor,Math.sqrt((y-floor)/4.905),.291*x+1.64*z);
    }
  });
  return {sites,landings};
}

const vertex=`
attribute vec4 mouth;
attribute vec3 basin;
uniform float time;
uniform float quiet;
uniform vec4 goblet;
uniform vec3 climate;
varying vec3 shape;
varying vec4 light;
const float tau=6.28318530718;

float velocity(float t){
  return sqrt(mouth.w)*(.686+.081*sin(t*2.081+basin.z)+.037*sin(t*4.86+1.302*basin.z));
}
void main(){
  shape=vec3(0.);
  light=vec4(0.);
  gl_Position=vec4(0.,0.,2.,1.);
  float range=length(mouth.xyz-cameraPosition);
  if(range>20.||range<.041)return;
  float opacity=1.-smoothstep(11.45,19.81,range);
  vec3 water=mix(vec3(.714,.926,1.083),vec3(.476,.496,.535),climate.z);
  bool caught=goblet.w>=0.&&distance(goblet.xyz,mouth.xyz)<.015;
  if(quiet>.5&&!caught)return;
  float flowTime=quiet>.5?0.:time;
  float floorY=caught?goblet.w:basin.x;
  float seed=basin.z,life=caught?sqrt(max(.001,mouth.y-floorY)/4.905):basin.y,part=position.z;
  if(part<.5){
    // Solve the forward distance from the flow at the instant each
    // ring of water left the lip. Conservation of volume thins the jet.
    float flight=position.y*life;
    float start=flowTime-flight;
    float v=velocity(start);
    float vy=9.81*flight;
    float speed=length(vec2(v,vy));
    float lengthwise=position.y;
    float tail=smoothstep(.42,.93,lengthwise);
    float slip=.003*lengthwise*sin(74.8*start+seed)+.002*tail*sin(153.7*start+seed);
    vec3 surface=mouth.xyz+vec3(slip,-4.905*flight*flight,v*flight);
    float a=position.x*tau;
    vec3 normal=vec3(cos(a),sin(a)*v/speed,sin(a)*vy/speed);
    float beads=sin(93.7*start+seed-1.42*sin(41.45*start));
    float surge=.93+.066*sin(32.21*start+seed)+.082*sin(116.93*start-2.*a)+.347*beads*tail;
    float radius=.021*mouth.w*sqrt(v/speed)*surge;
    vec3 eye=normalize(cameraPosition-surface);
    float rim=1.-abs(dot(eye,normal));
    float glint=pow(abs(dot(normal,normalize(eye+vec3(.335,.826,.44)))),13.);
    float nearSide=.5+.5*dot(eye,normal);
    vec3 pos=surface+normal*radius;
    float vein=pow(.5+.5*cos(a*3.+.54*sin(37.1*start)),4.);
    float foam=.41*tail*(beads+1.);
    shape.xy=vec2(start+mod(seed,26.),position.x);
    light=vec4(water*(.438+.167*surge+.072*vein+glint+.51*foam),
      opacity*(.043+.142*rim+.182*glint+.075*vein+.214*foam)*nearSide);
    gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
    return;
  }
  shape=vec3(position.xy,part);
  float angle=part*2.39996+seed;
  float f=fract(sin(24.213*part+seed)*4318.931);
  float interval=.247+.142*f;
  float age=fract(flowTime/interval+seed*.2321+part*.6749)*interval;
  float old=flowTime-life-age;
  vec3 spot=vec3(mouth.x,floorY,mouth.z+life*velocity(old));
  if(caught)age*=.626;
  if(part<3.){
    float size=.023+.343*age;
    spot.xz+=position.xy*size;
    spot.y+=.001;
    light=vec4(water,opacity*.157*(1.-age/interval));
    gl_Position=projectionMatrix*viewMatrix*vec4(spot,1.);
  }else{
    float rise=(.573+f*.687)*age-4.905*age*age;
    if(rise<0.)return;
    spot+=vec3(cos(angle)*.54*age,rise,(.17+.54*sin(angle))*age);
    vec4 pos=viewMatrix*vec4(spot,1.);
    pos.xy+=position.xy*vec2(.006,.011)*(.746+f*.625);
    gl_Position=projectionMatrix*pos;
    light=vec4(water*1.06,opacity*.487*(1.-age/interval));
  }
}`;
const fragment=`
varying vec3 shape;
varying vec4 light;
void main(){
  float edge=length(shape.xy);
  float w=fwidth(edge);
  float impact=1.-smoothstep(.0,.141+w,abs(edge-.778));
  float drop=1.-smoothstep(.134,.992,edge);
  float threads=sin(shape.x*312.+sin(shape.y*37.6991)+.77*sin(shape.x*94.714));
  float alpha=shape.z<.5?.943+.36*threads:shape.z<3.?impact:drop;
  gl_FragColor=vec4(light.rgb,light.a*alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function stoneRain(studio:Studio,air:PainterlyAtmosphereUniforms){
  const {sites,landings}=catchments(studio.root);
  if(!sites.length)return;
  studio.rainSites.push(...sites);
  const g=studio.track(new T.InstancedBufferGeometry());
  const xyz:number[]=[],indices:number[]=[];
  const sides=8,rings=46;
  for(let j=0;j<=rings;j++)for(let i=0;i<=sides;i++){
    const c=xyz.length/3;
    xyz.push(i/sides,j/rings,0);
    if(i&&j)indices.push(c-sides-2,c-sides-1,c,c-sides-2,c,c-1);
  }
  for(let k=1;k<=16;k++){
    const a=xyz.length/3;
    xyz.push(-1,-1,k,1,-1,k,1,1,k,-1,1,k);
    indices.push(a,a+1,a+2,a,a+2,a+3);
  }
  g.setAttribute("position",new T.Float32BufferAttribute(xyz,3));
  g.setAttribute("mouth",new T.InstancedBufferAttribute(new Float32Array(sites),4));
  g.setAttribute("basin",new T.InstancedBufferAttribute(new Float32Array(landings),3));
  g.instanceCount=sites.length/4;
  g.setIndex(indices);
  const surface=studio.track(new T.ShaderMaterial({
    vertexShader:vertex,fragmentShader:fragment,uniforms:{time:air.uTime,quiet:{value:0},climate:air.uClimate,goblet:{value:studio.rainBowl}},
    transparent:true,depthWrite:false,side:T.DoubleSide
  }));
  surface.forceSinglePass=true;
  const rain=new T.Mesh(g,surface);
  rain.name="Rain from the dragon spouts";
  rain.visible=false;rain.renderOrder=5;rain.frustumCulled=false;
  studio.root.add(rain);
  studio.onMove((_,motion)=>{
    rain.visible=false;
    if((motion<=0&&studio.rainBowl.w<0)||air.uClimate.value.x<.5)return;
    surface.uniforms.quiet.value=Number(motion<=0);
    for(let i=0;i<sites.length;i+=4)if(studio.distanceSquared(sites[i],sites[i+2])<=441){
      rain.visible=true;break;
    }
  });
}
