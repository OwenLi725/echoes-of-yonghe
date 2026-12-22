import * as T from "three";
import type {Studio} from "./studio";
import {type RainWalk,rainShades} from "./rainWalk";
import type {PainterlyAtmosphereUniforms} from "../celShaders";
import {paving} from "../../world/footing";

// Each outlet is the low, forward vertex of a real tile. Collect these
// once from the finished roof, independent of the distant roof drawing.
export function dripSources(root:T.Object3D){
  const points:number[]=[];
  const point=new T.Vector3();
  root.traverse(obj=>{
    if(!(obj instanceof T.Mesh))return;
    const geo=obj.geometry,indices=geo.userData.outlets as number[]|undefined;
    if(!indices)return;
    obj.updateWorldMatrix(true,false);
    for(const index of indices){
      point.fromBufferAttribute(geo.attributes.position,index).applyMatrix4(obj.matrixWorld);
      const {x,y,z}=point;
      points.push(x,y,z,paving(x,z)+.017);
    }
  });
  return points;
}

const vertex=`
attribute vec4 source;
attribute vec3 seed;
uniform vec4 paper[${rainShades}];
uniform vec3 climate;
uniform float elapsed;
varying vec2 uvDrop;
varying vec4 colour;
varying float ripple;

void main(){
  // Each four-vertex quad follows the bead, its splash or its ring.
  vec3 c=source.xyz;
  float part=position.z;
  float range=length(c.xz-cameraPosition.xz);
  gl_Position=vec4(0.,0.,2.,1.);
  uvDrop=position.xy;
  colour=vec4(0.);
  ripple=0.;
  if(range>23.||range<.62)return;
  float h=c.y-source.w;
  float timeToLand=sqrt(h/4.905);
  float pause=.65+1.41*seed.y;
  float period=pause+timeToLand;
  float age=fract(elapsed/period+seed.x)*period-.315;
  float hit=age-timeToLand;
  if(part<.5?hit>0.:hit<0.||hit>.41)return;
  float bead=smoothstep(-.31,.015,age);
  float t=clamp(age,0.,timeToLand);
  float dim=(1.-smoothstep(11.,23.,range))*smoothstep(.62,1.64,range);
  float u=seed.z;
  // The drop leaves the tip nearly at rest. Stretch its highlight by
  // the distance travelled during a short shutter interval.
  c.y-=4.905*t*t;
  c.x+=.051*t*t*(.749+.425*u);
  c.z+=.039*t*t*sign(u-.5);
  vec2 size=vec2(.0114+.0029*u,.018+.091*t)*bead;
  float opacity=.504+.16*u;
  if(part>1.5){
    float a=u*57.142+part*2.517;
    float vy=.76+.547*fract(part*46.164+seed.y);
    float y=hit*(vy-4.905*hit);
    if(y<0.)return;
    c.xz+=vec2(cos(a),sin(a))*hit*.616;
    c.y+=y;
    size=vec2(.009,.015);
    opacity=.449*(1.-smoothstep(.12,.239,hit));
  }else if(part>.5){
    ripple=.64+.263*smoothstep(.0,.41,hit);
    c.xz+=position.xy*(.031+hit*.406);
    opacity=.419*(1.-smoothstep(.061,.41,hit));
  }
  // A canopy takes the drop first. Do not splash through to the floor.
  for(int i=0;i<${rainShades};i++){
    vec4 o=paper[i];
    if(o.w>.04&&c.y<o.y&&distance(o.xz,c.xz)<o.w*.98)return;
  }
  vec4 mv=viewMatrix*vec4(c,1.);
  if(mv.z>-.6)return;
  if(ripple==0.){
    mv.xy+=position.xy*size;
    mv.x-=position.y*size.y*.035;
  }
  colour=vec4(mix(vec3(.858,1.141,1.347),vec3(.762,.726,.529),climate.z),
          opacity*dim*bead);
  gl_Position=projectionMatrix*mv;
}`;
const fragment=`
varying vec2 uvDrop;
varying vec4 colour;
varying float ripple;
void main(){
  float d=length(uvDrop);
  float a=1.-smoothstep(.18,.975,d);
  if(ripple>0.){
    float width=max(.044,fwidth(d));
    a=1.-smoothstep(.0,width*1.6,abs(d-ripple));
  }
  float gleam=1.-smoothstep(0.,.28,length(uvDrop+vec2(.036,.13)));
  gl_FragColor=vec4(colour.rgb*(1.+gleam*.28),a*colour.a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function tileRain(studio:Studio,shelter:RainWalk,air:PainterlyAtmosphereUniforms){
  const sources=dripSources(studio.root);
  if(!sources.length)return;
  const geo=studio.track(new T.InstancedBufferGeometry()),p:number[]=[],triangles:number[]=[];
  for(let k=0;k<5;k++){
    const i=p.length/3;
    p.push(-1,-1,k,1,-1,k,1,1,k,-1,1,k);
    triangles.push(i,i+1,i+2,i,i+2,i+3);
  }
  geo.setAttribute("position",new T.Float32BufferAttribute(p,3));
  geo.setIndex(triangles);
  geo.instanceCount=sources.length/4;
  const seeds=new Float32Array(geo.instanceCount*3);
  let q=73271;
  for(let j=0;j<seeds.length;j++){
    q=(Math.imul(q,1664525)+1013904223)>>>0;
    seeds[j]=q/4294967296;
  }
  geo.setAttribute("seed",new T.InstancedBufferAttribute(seeds,3));
  geo.setAttribute("source",new T.InstancedBufferAttribute(new Float32Array(sources),4));
  const mat=studio.track(new T.ShaderMaterial({
    vertexShader:vertex,fragmentShader:fragment,transparent:true,side:T.DoubleSide,depthWrite:false,
    uniforms:{climate:air.uClimate,elapsed:air.uTime,paper:{value:shelter.roofs}}
  }));
  mat.forceSinglePass=true;
  const drops=new T.Mesh(geo,mat);
  drops.name="Rain from the tile mouths";
  drops.visible=false;
  drops.frustumCulled=false;
  drops.renderOrder=6;
  studio.root.add(drops);
  studio.onMove((_,motion)=>{drops.visible=motion>0&&air.uClimate.value.x>.5});
}
