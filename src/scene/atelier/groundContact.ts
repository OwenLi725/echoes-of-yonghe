import {Matrix4,Vector3,Vector4,type PerspectiveCamera} from "three";
import type {HumanAvatarRig} from "./walker";

// Keep one projected footprint in the depth grade. The receiving surface
// can be a tile, a curved ramp, an individual step or snow. Painting at its
// measured depth avoids both a floating quad and a dark cut across a riser.
export class GroundContact {
  readonly view=new Matrix4();
  readonly region=new Vector4();
  readonly ends=[new Vector3(),new Vector3(),new Vector3(),new Vector3()];
  readonly size=new Vector4();
  private readonly origin=new Vector3();
  private readonly corner=new Vector3();
  private readonly clip=new Matrix4();

  read(walker:Pick<HumanAvatarRig,"soleContact"|"body"|"group"|"robeHeight">|undefined,
    lens:PerspectiveCamera){
    const bounds=this.region;
    bounds.set(2,2,-1,-1);
    if(!walker?.group.visible||walker.body.material.opacity<.001)return;
    const o=this.origin.copy(walker.group.position);
    const height=walker.robeHeight;
    let extent=.74*height,high=.31*height,low=-.46*height;
    // Use the real ankle frame, including toe roll, the fitted cant and
    // the backward step when turning around. Both tips are inside the welt.
    for(let i=0;i<4;i+=2){
      const a=this.ends[i],b=this.ends[i+1];
      walker.soleContact(i===0?-1:1,a,b);
      b.sub(a);a.sub(o);
      const reach=this.corner.copy(b);
      b.multiplyScalar(.827).add(a);
      a.addScaledVector(reach,-.707);
      extent=Math.max(extent,Math.abs(a.x)+.31,Math.abs(b.x)+.31,
        Math.abs(a.z)+.31,Math.abs(b.z)+.31);
      high=Math.max(high,a.y+.081,b.y+.081);
      low=Math.min(low,a.y-.32,b.y-.32);
    }
    this.size.set(walker.body.material.opacity,1/height,height,extent);
    // Build both transforms from the active lens. A print can centre an
    // asymmetric live preview without refreshing projectionMatrixInverse.
    const m=this.clip.makeTranslation(o.x,o.y,o.z)
      .premultiply(lens.matrixWorldInverse).premultiply(lens.projectionMatrix);
    this.view.copy(m).invert();
    for(let x=-1;x<=1;x+=2)for(let y=0;y<2;y++)for(let z=-1;z<=1;z+=2){
      const p=this.corner.set(x*extent,y?high:low,z*extent);
      const w=m.elements[3]*p.x+m.elements[7]*p.y+m.elements[11]*p.z+m.elements[15];
      if(w<=.001){bounds.set(0,0,1,1);return}
      p.applyMatrix4(m);
      const u=.5+.5*p.x,v=.5+.5*p.y;
      bounds.set(Math.min(bounds.x,u),Math.min(bounds.y,v),
        Math.max(bounds.z,u),Math.max(bounds.w,v));
    }
  }
}

// Four nearby pairs of shoes share the existing depth pass. Keep the
// atlas in fixed storage and reject the four rectangles together before
// doing any reconstruction. A distant visitor keeps their broad shadow.
export class GroundCompany{
  private readonly spots=Array.from({length:4},()=>new GroundContact());
  readonly views=this.spots.map(s=>s.view);
  readonly sizes=this.spots.map(s=>s.size);
  readonly ends=this.spots.flatMap(s=>s.ends);
  readonly left=new Vector4();
  readonly bottom=new Vector4();
  readonly right=new Vector4();
  readonly top=new Vector4();
  private readonly sorted:HumanAvatarRig[]=[];
  private readonly point=new Vector3();

  read(walkers:readonly HumanAvatarRig[],lens:PerspectiveCamera){
    const queue=this.sorted,o=lens.position;
    queue.length=0;
    for(const walker of walkers){
      if(!walker.group.visible||!walker.body.visible||walker.body.material.opacity<.01)continue;
      const p=walker.group.position;
      if(p.distanceToSquared(o)>18**2)continue;
      const mid=this.point.copy(p).applyMatrix4(lens.matrixWorldInverse);
      if(mid.z>=.12)continue;
      const rim=1.42/Math.max(.18,-mid.z);
      mid.applyMatrix4(lens.projectionMatrix);
      if(Math.abs(mid.x)>1+rim*lens.projectionMatrix.elements[0]||
         Math.abs(mid.y)>1+rim*lens.projectionMatrix.elements[5])continue;
      queue.push(walker);
    }
    queue.sort((a,b)=>a.group.position.distanceToSquared(o)-b.group.position.distanceToSquared(o));
    const limit=queue[4]?Math.min(18,queue[4].group.position.distanceTo(o)):18;
    this.left.setScalar(2);this.right.setScalar(-1);
    this.bottom.setScalar(2);this.top.setScalar(-1);
    const count=Math.min(4,queue.length);
    for(let i=0;i<count;i++){
      const actor=queue[i],spot=this.spots[i];
      spot.read(actor,lens);
      const box=spot.region;
      const edge=limit-actor.group.position.distanceTo(o);
      const fade=Math.min(1,Math.max(0,edge/1.53));
      spot.size.x*=.893*fade*fade*(3-2*fade);
      this.left.setComponent(i,box.x);this.bottom.setComponent(i,box.y);
      this.right.setComponent(i,box.z);this.top.setComponent(i,box.w);
    }
    return count;
  }
}

export const shadeBySole=/* glsl */ `
  uniform mat4 uStepView;
  uniform vec4 uStepRegion;
  uniform vec4 uStepSize;
  uniform vec3 uStepEnds[4];
  float oneStep(vec3 p,vec3 a,vec3 b,float scale){
    vec3 run=b-a;
    float t=clamp(dot(p.xz-a.xz,run.xz)/max(.0001,dot(run.xz,run.xz)),0.,1.);
    vec3 gap=(a+t*run-p)*scale;
    float radius=length(gap.xz);
    // Separate the crisp contact edge from the broader penumbra. A lifted
    // heel softens into it instead of leaving a second planted footprint.
    float close=(1.-smoothstep(.056,.139,radius))*(1.-smoothstep(.007,.082,abs(gap.y)));
    float loose=(1.-smoothstep(.027,.286,radius))*(1.-smoothstep(.015,.226,abs(gap.y)));
    return (.53*close+.39*loose)*smoothstep(-.032,-.004,gap.y);
  }
  uniform mat4 uVisitorView[4];
  uniform vec4 uVisitorSize[4];
  uniform vec3 uVisitorEnds[16];
  uniform vec4 uVisitorLeft,uVisitorBottom,uVisitorRight,uVisitorTop;
  float visitShadow(vec3 p,vec4 size,vec3 a,vec3 b,vec3 c,vec3 d){
    if(max(abs(p.x),abs(p.z))>=size.w||abs(p.y)>.71)return 0.;
    float left=oneStep(p,a,b,size.y);
    float right=oneStep(p,c,d,size.y);
    float cloth=(1.-smoothstep(.067,.623,length(p.xz)*size.y))*.464;
    cloth*=1.-smoothstep(.045,.344,abs(p.y)*size.y);
    return size.x*(1.-(1.-cloth)*(1.-left)*(1.-right));
  }
  float footShade(vec2 uv,float depth){
    vec4 clip=vec4(vec3(uv,depth)*2.-1.,1.);
    float shade=0.;
    if(all(greaterThanEqual(uv,uStepRegion.xy))&&all(lessThanEqual(uv,uStepRegion.zw))){
      vec4 point=uStepView*clip;
      shade=visitShadow(point.xyz/max(.000001,point.w),uStepSize,uStepEnds[0],uStepEnds[1],uStepEnds[2],uStepEnds[3]);
    }
    vec4 edge=min(min(vec4(uv.x)-uVisitorLeft,uVisitorRight-uv.x),
      min(vec4(uv.y)-uVisitorBottom,uVisitorTop-uv.y));
    if(all(lessThan(edge,vec4(0.))))return shade;
    for(int i=0;i<4;i++){
      if(edge[i]<0.)continue;
      vec4 pos=uVisitorView[i]*clip;
      vec3 p=pos.xyz/max(.000001,pos.w);
      int n=4*i;
      shade=max(shade,visitShadow(p,uVisitorSize[i],uVisitorEnds[n],uVisitorEnds[n+1],uVisitorEnds[n+2],uVisitorEnds[n+3]));
    }
    return shade;
  }
`;
