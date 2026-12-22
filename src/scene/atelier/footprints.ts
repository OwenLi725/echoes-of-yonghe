import * as T from "three";
import {avenues} from "../../world/avenue";
import {paving,incline} from "../../world/footing";
import {BRIDGE_BOUNDS as bridge,RIVER_MIN_Z,RIVER_MAX_Z} from "../../world/worldLayout";
import type {WeatherType} from "../../types/sanctuary";
import type {Studio} from "./studio";
import type {HumanAvatarRig} from "./walker";

// One ring buffer shared by the player, residents, cats and passing
// visitors. Never keep a trail when the weather changes.
const capacity=196;
type Walker=Pick<HumanAvatarRig,"soleCycle"|"soleContact">;
const vertex=`
attribute vec4 foot;
attribute vec4 heading;
attribute vec2 slope;
attribute vec4 pathBounds;
attribute vec4 border;
uniform float now;
uniform float snow;
uniform vec3 deck;
varying vec2 sole;
varying float paw;
varying vec4 course;
varying vec4 lip;
varying float age;
void main(){
  paw=step(1.5,abs(heading.z));
  age=(now-foot.w)/(snow>.5?17.83:.503);
  if(age<0.||age>1.){
    gl_Position=vec4(0.,0.,2.,1.);
    sole=vec2(0.);
    return;
  }
  // A splash may reach across three transverse seams. Distribute
  // five rows over its real extent, placed at the two ends and at
  // each intervening deck joint. Keep the sole coordinates in the
  // original shoe frame when turning the cloth onto those stones.
  vec2 size=heading.w*(snow>.5?mix(vec2(.097,.177),vec2(.079,.092),paw):vec2(.359,.401));
  vec3 p;
  lip=border;
  if(border.w< -1.5){
    float row=(1.+position.y)*2.;
    float z=row<.5?border.x:row>3.5?border.y:
      clamp(min(deck.z,border.z+(row-1.)*deck.x),border.x,border.y);
    float y=row<.5?pathBounds.x:row<1.5?pathBounds.y:
      row<2.5?pathBounds.z:row<3.5?pathBounds.w:slope.x;
    p=vec3(foot.x+position.x*slope.y,y,z);
    vec2 hop=p.xz-foot.xz;
    sole=vec2(dot(hop,vec2(heading.y,-heading.x)),dot(hop,heading.xy))/size;
    sole.x*=sign(heading.z);
    course=vec4(p.x,0.,0.,0.);
  }else{
    vec2 local=position.xy*size;
    vec2 dp=vec2(dot(local,heading.yx),dot(local,vec2(-heading.x,heading.y)));
    p=foot.xyz+vec3(dp.x,dot(slope,local),dp.y);
    course=vec4(pathBounds.xy+dp,pathBounds.zw);
    sole=position.xy*vec2(sign(heading.z),1.);
  }
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
const fragment=`
uniform float snow;
uniform vec3 deck;
varying vec2 sole;
varying float paw;
varying vec4 course;
varying vec4 lip;
varying float age;
uniform float night;
float pawprint(vec2 p){
  // The toe nearest the body sits a little higher. Two lobes round off
  // the heel and a narrow strip of snow separates the four toe pads.
  vec2 q=vec2(abs(p.x),p.y);
  float heel=length((q-vec2(.164,-.284))*vec2(2.84,3.54))-1.;
  float pad=length((q-vec2(0.,-.135))*vec2(2.88,3.46))-1.;
  float inner=length((q-vec2(.203,.475-.054*p.x))*vec2(5.89,4.27))-1.;
  float outer=length((q-vec2(.587,.271))*vec2(6.51,4.88))-1.;
  return .49*min(min(heel,pad),min(inner,outer));
}
float imprint(vec2 p){
  // A slim cloth slipper, rounded at the toe with a hollow under the arch.
  float arch=smoothstep(-.714,-.287,p.y)*(1.-smoothstep(-.282,.218,p.y));
  float center=.096*arch-.077*p.y;
  float breadth=.637+.061*p.y-.119*arch+.03*sin(6.4*p.y);
  vec2 toe=vec2((p.x-center)/breadth,(p.y+.014)/.839);
  return length(toe)-1.+.036*sin(p.y*13.3+3.7*p.x)*sin(18.8*p.x-4.2*p.y);
}
void main(){
  // Determine the topmost slab underneath this pixel. A print belongs
  // only to the face which actually caught the boot. Let the rain ring
  // break against a kerb, including the very end of a stone.
  if(lip.w< -1.5){
    if(abs(course.x)>deck.y||max(abs(sole.x),abs(sole.y))>1.)discard;
  }else if(lip.w>-.5){
    vec2 p=abs(course.xy);
    bool rim=abs(p.x-lip.x)<lip.y&&p.y<lip.z;
    float level=rim?2.:all(lessThan(p,course.zw))?1.:0.;
    if(abs(level-lip.w)>.5)discard;
  }
  if(snow>.5){
    float cut=paw>.5?pawprint(sole):imprint(sole);
    float w=clamp(fwidth(cut)*.73,.081,.689);
    float press=1.-smoothstep(-w,w,cut);
    float lift=(1.-smoothstep(.028,.136+w,cut))*(1.-press);
    float edge=smoothstep(-.54,-.126,cut);
    float accent=clamp(.39+sole.y*.562+sole.x*.427,0.,1.);
    float groove=.5+.5*sin(sole.y*37.+sole.x*4.8);
    vec3 hollow=vec3(.056,.106,.177)*(.787+.16*groove+.346*accent);
    vec3 bank=mix(vec3(.209,.311,.428),vec3(.751,.841,.981),accent);
    vec3 pigment=mix(bank,hollow,press);
    float amount=press*(.371+.097*edge+.026*groove+.141*paw)+.177*lift;
    gl_FragColor=vec4(pigment*(1.-.934*night),amount*(1.-smoothstep(.416,1.,age)));
  }else{
    float r=length(sole);
    float w=clamp(fwidth(r)*.6,.029,.273);
    float edge=.192+.687*(1.-pow(max(0.,1.-age),1.436));
    float ring=1.-smoothstep(.008,.062+w,abs(r-edge));
    float halo=1.-smoothstep(.006,.024+w,abs(r-.665*edge));
    vec3 a=vec3(.681,.781,.836);
    float strength=(.326*ring+.164*halo)*(1.-age)*min(1.,.118/w);
    gl_FragColor=vec4(a*(1.-.626*night),strength);
  }
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export function footprints(studio:Studio){
  const placement=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage);
  const heading=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage);
  const tilt=new T.InstancedBufferAttribute(new Float32Array(capacity*2),2).setUsage(T.DynamicDrawUsage);
  const course=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage);
  const lip=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage);
  const geometry=studio.track(new T.InstancedBufferGeometry());
  const vertices:number[]=[],triangles:number[]=[];
  for(let row=0;row<5;row++){
    const y=row*.5-1,i=2*row;
    vertices.push(-1,y,0,1,y,0);
    if(row)triangles.push(i-2,i-1,i+1,i-2,i+1,i);
  }
  geometry.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  geometry.setIndex(triangles);
  geometry.setAttribute("foot",placement);
  geometry.setAttribute("heading",heading);
  geometry.setAttribute("slope",tilt);
  geometry.setAttribute("pathBounds",course);
  geometry.setAttribute("border",lip);
  geometry.instanceCount=0;
  const panel=(bridge.maxZ-bridge.minZ)/24;
  // Along the south bank, the last sloping stone disappears under
  // the slightly higher avenue. Intersect their actual upper faces.
  const approach=avenues[0];
  const endTop=paving(0,bridge.maxZ);
  const descent=paving(0,bridge.maxZ-panel)-endTop;
  const join=bridge.maxZ-panel*Math.max(0,approach.h-endTop)/descent;
  const deck={value:new T.Vector3(panel,bridge.maxX-.26,join)};
  const now={value:0},snow={value:0},night={value:0};
  const material=studio.track(new T.ShaderMaterial({
    uniforms:{now,snow,night,deck},vertexShader:vertex,fragmentShader:fragment,transparent:true,
    depthWrite:false,side:T.DoubleSide
  }));
  material.forceSinglePass=true;
  const ink=new T.Mesh(geometry,material);
  ink.frustumCulled=false;ink.visible=false;
  ink.name="Footfalls on stone and snow";
  studio.root.add(ink);
  const toe=new T.Vector3(),heel=new T.Vector3(),contact=new T.Vector3();
  let current=0,style=0,visibleUntil=0;
  let last=new WeakMap<Walker,number>();
  function frame(time:number,weather:WeatherType,quiet:boolean){
    const type=quiet?0:weather==="snow"?1:weather==="rain"?2:0;
    if(style!==type){
      current=geometry.instanceCount=0;
      last=new WeakMap();
      visibleUntil=0;
      style=type;snow.value=+(style===1);
    }
    ink.visible=style!==0&&time<visibleUntil;
    now.value=time;
    if(style)night.value=studio.workshop.afterglow;
    return style!==0;
  }
  function touch(rig:Walker,speed:number){
    if(!style||rig.soleCycle===undefined||speed<.197)return;
    const beat=rig.soleCycle;
    const step=Math.floor(beat);
    if(last.get(rig)===step)return;
    last.set(rig,step);
    if(beat-step>.59)return;
    const side=step%2===0?1:-1;
    rig.soleContact(side,heel,toe,style?contact:undefined);
    stamp(side);
  }
  // The player's print and foley share one contact. Keep this clock
  // independent of precipitation, so a change of weather or a quiet
  // frame cannot re-trigger the shoe already resting on the ground.
  let beat=-Infinity,struck=-Infinity;
  function relocate(){beat=struck=-Infinity}
  function strike(rig:HumanAvatarRig,speed:number,time:number){
    const phase=rig.soleCycle;
    if(phase===undefined||speed<.255||time-struck<.152)return;
    // A heel can be in contact a frame before the nominal beat,
    // especially during a pivot on a low refresh-rate display.
    const step=Math.floor(phase+.118);
    if(step===beat||phase-step>.219)return;
    const side=step%2===0?1:-1;
    if(!rig.landed(side))return;
    beat=step;struck=time;
    rig.soleContact(side,heel,toe,style?contact:undefined);
    if(style)stamp(side);
    return {side,x:heel.x,z:heel.z};
  }
  function paw(x:number,z:number,a:number,side:number,u:number,v:number){
    if(!style)return;
    heel.set(x,0,z);toe.set(x+Math.sin(a),0,z+Math.cos(a));contact.set(u,0,v);
    stamp(side*2);
  }
  function stamp(side:number){
    const {x,z}=heel;
    if(studio.floor.shelter(x,z)>.379)return;
    if(z>RIVER_MIN_Z&&z<RIVER_MAX_Z&&Math.abs(x)>bridge.maxX-.13)return;
    const pavingY=paving(x,z);
    const onBridge=z>bridge.minZ&&z<bridge.maxZ&&Math.abs(x)<bridge.maxX;
    if(!onBridge&&pavingY>.078)return;
    toe.sub(heel);
    const yaw=Math.atan2(toe.x,toe.z);
    const cat=Math.abs(side)>1;
    const size=cat?(style===1?1:.451):T.MathUtils.clamp(toe.length()/.118,.723,1.37);
    const n=current;
    const lane=!onBridge&&pavingY<=.0551?avenues.find(a=>a.distance(x,z)<.836):undefined;
    if(lane){
      const curb=lane.curb;
      const y=lane.height(contact.x,contact.z);
      const level=y===curb?.h?2:y===lane.h?1:0;
      // The centre of a shoe can overhang the stone supporting its
      // outer rim. In rain, send the ripple from that actual contact.
      const shift=style===2&&y!==lane.height(x,z);
      const px=shift?contact.x:x,pz=shift?contact.z:z;
      placement.setXYZW(n,px,y+.006,pz,now.value);
      course.setXYZW(n,px-lane.x,pz-lane.z,.5*lane.width,.5*lane.depth);
      lip.setXYZW(n,curb?.x??0,(curb?.width??0)*.5,(curb?.depth??0)*.5,level);
      tilt.setXY(n,0,0);
    }else if(onBridge){
      const u=Math.abs(Math.sin(yaw)),v=Math.abs(Math.cos(yaw));
      const w=size*(style===1?(cat?.079:.097):.359),d=size*(style===1?(cat?.092:.177):.401);
      const half=w*u+d*v;
      const back=Math.max(bridge.minZ,z-half),front=Math.min(bridge.maxZ,z+half);
      const first=bridge.minZ+Math.ceil((back-bridge.minZ)/panel)*panel;
      const stone=(z:number)=>paving(x,Math.min(join,front,z))+.006;
      placement.setXYZW(n,x,stone(z),z,now.value);
      course.setXYZW(n,stone(back),stone(first),stone(first+panel),stone(first+2*panel));
      tilt.setXY(n,stone(front),w*v+d*u);
      lip.setXYZW(n,back,front,first,-2);
    }else{
      const {side:dx,forward:dz}=incline(x,z,yaw);
      placement.setXYZW(n,x,pavingY+.006,z,now.value);
      tilt.setXY(n,dx,dz);
      lip.setW(n,-1);
    }
    heading.setXYZW(n,Math.sin(yaw),Math.cos(yaw),side,size);
    current=(n+1)%capacity;
    geometry.instanceCount=Math.min(capacity,geometry.instanceCount+1);
    placement.needsUpdate=heading.needsUpdate=tilt.needsUpdate=course.needsUpdate=lip.needsUpdate=true;
    visibleUntil=now.value+(style===1?17.83:.503);
    ink.visible=true;
  }
  return {frame,touch,paw,strike,relocate,ink};
}
