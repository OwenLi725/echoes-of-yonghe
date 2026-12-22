import {Matrix4,Quaternion,Vector3,type Bone,type Group,type Vector4} from "three";
import {mix,smooth} from "./carver";
import type {gait} from "./steps";
import {Walkway} from "../../world/avenue";
import type {StoneSurface} from "./treads";

// Sole, welt and the widest ring of the upper in ankle coordinates.
// Three rings cover the lining, trim and running fold.
const border:number[]=[];
for(const r of [.356,.5,.608])for(let i=0;i<16;i++)
  border.push(r*Math.sin(Math.PI*i/8),r*Math.cos(Math.PI*i/8));
// Keep the samples on exactly the same longitudes as the stitched shoe.
const rim:number[]=[];
for(const [width,y,depth,z] of [[.013,-.1,.15,.069],[.093,-.096,.181,.064],[.107,-.065,.194,.067],
    [.106,-.061,.193,.068],[.105,-.057,.193,.067],[.107,-.051,.194,.067],
    [.11,-.02,.192,.067],[.102,.003,.191,.064]]){
  for(let i=0;i<20;i++)rim.push(width*Math.sin(i*Math.PI/10),y,z+depth*Math.cos(i*Math.PI/10));
}
rim.push(0,-.1,.069);
// The sewn band sweeps just outside the leather at the toes. Include
// the two knots when grazing the upright side of a marble edging.
for(const s of [-1,1])for(let i=0;i<8;i++){
  rim.push(s*.082+.007*Math.cos(Math.PI*.25*i),-.016,.188+.007*Math.sin(Math.PI*.25*i));
}
// Test the two bottom rings of the finished boot, after ankle roll and
// hip balance. A swinging sole can still be high at the start of a beat.
export function soleGap(matrix:Matrix4,ground:number,surface?:StoneSurface,support?:Vector3){
  const m=matrix.elements;
  let gap=Infinity;
  for(let i=0;i<120;i+=3){
    const u=rim[i],v=rim[i+1],w=rim[i+2];
    const y=m[1]*u+m[5]*v+m[9]*w+m[13];
    const x=m[0]*u+m[4]*v+m[8]*w+m[12],z=m[2]*u+m[6]*v+m[10]*w+m[14];
    const floor=surface?surface.height(x,z):ground;
    if(y-floor<gap){
      gap=y-floor;
      support?.set(x,floor,z);
    }
  }
  return gap;
}

const limit=(n:number,r:number)=>Math.max(-r,Math.min(r,n));
const up=new Vector3(0,1,0),across=new Vector3(1,0,0);

// The grade followed by the hips deliberately spans several joints.
// At rest the shoe instead follows the face of just one of the stones.
// Reject differences across a riser, and take the gentler side at a bevel.
function tangent(low:number,y:number,high:number){
  const u=(y-low)/.032,v=(high-y)/.032;
  const g=Math.abs(u-v)<.16?(u+v)*.5:Math.abs(u)<Math.abs(v)?u:v;
  return Math.abs(g)>.89?0:limit(g,.708);
}

const pad:number[]=[];
for(let i=-2;i<=2;i++)for(let j=-4;j<=4;j++)if(i*i/4+j*j/16<=1)pad.push(i*.041,.064+j*.04);

class Rest {
  readonly ankle=new Vector3();
  readonly shoe=new Quaternion();
  tracked=false;
  readonly last=new Vector3();
  readonly angle=new Quaternion();
  ready=false;
  readonly anchor=new Vector3();
  readonly axes=new Quaternion();
}

// Reuse the same matrices for both legs. Only on a flight of stairs or
// beside a raised landing does the actual slab differ from the path.
export class Foothold {
  private root=new Matrix4();
  private foot=new Matrix4();
  private delta=new Quaternion();
  private normal=new Vector3();
  private surface!:StoneSurface;
  private height=1;
  private blend=1;
  private vertical=new Vector3();
  private feet=[new Rest(),new Rest()];
  private current?:Rest;
  private centre=new Vector3(Infinity);
  private directionY=0;
  private span=0;
  private hipTurn=new Quaternion();
  private forward=new Quaternion();
  private reverse=new Quaternion();
  private walk=0;
  private distance=0;
  private dt=0;
  // No cached step can survive a trip off the flight, even if a
  // visitor comes back to the same stone from the other direction.
  leave(){this.centre.x=Infinity;}
  prepare(surface:StoneSurface,group:Group,scale:Vector3,hip:Bone,dt:number,walk:number){
    this.distance=this.centre.distanceTo(group.position);
    this.walk=walk;
    this.dt=this.distance<.42&&this.height===scale.y&&this.span===scale.x?dt:0;
    this.forward.multiplyQuaternions(group.quaternion,hip.quaternion);
    this.reverse.copy(this.forward).invert();
    if(this.surface!==surface||this.centre.distanceToSquared(group.position)>1e-10||
      Math.abs(this.directionY-group.rotation.y)>.0001||this.height!==scale.y||this.span!==scale.x){
      this.feet[0].ready=this.feet[1].ready=false;
      this.centre.copy(group.position);this.directionY=group.rotation.y;this.span=scale.x;
    }
    this.hipTurn.copy(hip.quaternion);
    this.surface=surface;
    this.height=scale.y;
    this.blend=surface.blend(group.position.x,group.position.z);
    group.updateMatrix();
    hip.updateMatrix();
    this.vertical.copy(up).applyQuaternion(this.delta.copy(hip.quaternion).invert());
    this.root.copy(group.matrix).scale(scale).multiply(hip.matrix);
    this.inverse.copy(this.root).invert();
    this.c=Math.cos(group.rotation.y);this.s=Math.sin(group.rotation.y);
  }
  private locate(leg:Bone,knee:Bone,shoe:Bone){
    leg.updateMatrix();knee.updateMatrix();shoe.updateMatrix();
    this.foot.copy(this.root).multiply(leg.matrix).multiply(knee.matrix).multiply(shoe.matrix);
  }
  orient(leg:Bone,knee:Bone,shoe:Bone,roll:number,walk:number,lift:number,turning=false,stride=false){
    this.stride=stride;
    const place=this.feet[+(leg.position.x>0)];
    if(walk>.017||lift>.0001||turning){
      place.ready=false;this.current=undefined;
    }else{
      this.current=place;
      if(place.ready)return;
    }
    this.locate(leg,knee,shoe);
    const e=this.foot.elements,s=this.surface;
    const x=e[12]-.095*e[4]+.062*e[8],z=e[14]-.095*e[6]+.062*e[10];
    // Use the stone on each side of the foot. The whole body may already be
    // above the next tread. Keep the deliberate heel strike and toe roll.
    const r=.117;
    let dx=limit((s.height(x+r,z,true)-s.height(x-r,z,true))/(2*r),.552);
    let dz=limit((s.height(x,z+r,true)-s.height(x,z-r,true))/(2*r),.552);
    this.riseX=dx;this.riseZ=dz;
    if(Math.hypot(dx,dz)<.005&&walk<.69){
      this.riseX=(s.height(x+.23,z)-s.height(x-.23,z))/.46;
      this.riseZ=(s.height(x,z+.23)-s.height(x,z-.23))/.46;
    }
    this.pivot=turning;
    this.weight=(1-smooth(.036,.69,walk))*(1-smooth(.001,.029,lift))*smooth(.08,.71,this.blend);
    if(walk<.69){
      const blend=1-smooth(.036,.69,walk);
      const here=s.height(x,z);
      dx=mix(dx,tangent(s.height(x-.032,z),here,s.height(x+.032,z)),blend);
      dz=mix(dz,tangent(s.height(x,z-.032),here,s.height(x,z+.032)),blend);
    }
    const n=this.normal.set(e[1]-dx*e[0]-dz*e[2],e[5]-dx*e[4]-dz*e[6],e[9]-dx*e[8]-dz*e[10]).normalize();
    const weight=this.blend*(1-smooth(.012,.14,lift));
    const before=this.delta.setFromUnitVectors(up,n);
    before.multiply(this.turn.setFromAxisAngle(across,roll));
    const a=before.angleTo(this.identity);
    if(a>.001)before.slerp(this.identity,1-weight*Math.min(1,mix(.611,.309,walk)/a));
    shoe.quaternion.multiply(before);
  }
  private weight=0;
  private pivot=false;
  private stride=false;
  private riseX=0;
  private riseZ=0;
  private horizontal=new Vector3();
  private displacement=new Vector3();
  private inverse=new Matrix4();
  private c=1;
  private s=0;
  // Allow the ankle to retract over a lip. Prefer a wide patch of
  // support, then the smallest possible displacement from the idle pose.
  // Never send the two shoes across each other or beyond the knee's reach.
  private findStone(leg:Bone){
    const e=this.foot.elements,s=this.surface,dir=Math.sign(leg.position.x);
    const fall=Math.hypot(this.riseX,this.riseZ);
    if(fall<.005||this.weight<.001)return;
    const c=this.c,t=this.s;
    const side=dir*(c*this.riseX-t*this.riseZ)/fall;
    const along=(t*this.riseX+c*this.riseZ)/fall;
    const hip=this.direction.copy(leg.position).applyMatrix4(this.root);
    const scale=this.height;
    const inv=this.inverse.elements;
    const middle=dir*(c*(e[12]-this.centre.x)-t*(e[14]-this.centre.z));
    const inward=Math.min(0,(this.pivot?.165:.1325)*this.span-middle);
    let cost=Infinity;
    for(let i=0;i<25;i++){
      const move=.0111*Math.ceil(i/2)*(i%2?-1:1);
      const u=dir*Math.min(.0705,Math.max(inward,side*move)),v=along*move;
      const x=u*c+v*t,z=v*c-u*t;
      const px=e[12]+x,pz=e[14]+z;
      let top=-Infinity;
      for(let j=0;j<rim.length;j+=3){
        const r=rim[j],h=rim[j+1],b=rim[j+2];
        const ax=px+r*e[0]+h*e[4]+b*e[8],az=pz+r*e[2]+h*e[6]+b*e[10];
        top=Math.max(top,s.height(ax,az)-r*e[1]-h*e[5]-b*e[9]);
      }
      const dx=px-hip.x,dy=top+.004*scale-hip.y,dz=pz-hip.z;
      const reach=Math.hypot(dx*inv[0]+dy*inv[4]+dz*inv[8],dx*inv[1]+dy*inv[5]+dz*inv[9],dx*inv[2]+dy*inv[6]+dz*inv[10]);
      const over=Math.max(0,reach-.843);
      let misses=0;
      for(let j=0;j<pad.length;j+=2){
        const r=pad[j],b=pad[j+1];
        const ax=px+r*e[0]-.098*e[4]+b*e[8],az=pz+r*e[2]-.098*e[6]+b*e[10];
        const dh=top+r*e[1]-.098*e[5]+b*e[9]-s.height(ax,az);
        misses+=smooth(.006,.0185,dh);
      }
      const lost=misses/(pad.length/2);
      const penalty=lost*lost+.18*lost+1.45*Math.hypot(x,z)+156*over;
      if(penalty<cost){
        cost=penalty;
        this.horizontal.set(x,0,z);
      }
      if(cost<.055)break;
    }
    this.horizontal.multiplyScalar(this.weight);
    const {x,z}=this.horizontal;
    this.displacement.set(x*inv[0]+z*inv[8],x*inv[1]+z*inv[9],x*inv[2]+z*inv[10]);
  }
  private turn=new Quaternion();
  private identity=new Quaternion();
  adjust(leg:Bone,knee:Bone,shoe:Bone,lift:number,roll:number){
    this.locate(leg,knee,shoe);
    const e=this.foot.elements;
    this.horizontal.set(0,0,0);this.displacement.set(0,0,0);
    this.findStone(leg);
    let gap=Infinity,air=Infinity,edge=Infinity;
    const leaving=smooth(.038,.197,roll);
    for(let i=0;i<rim.length;i+=3){
      const x=rim[i],y=rim[i+1],z=rim[i+2];
      const px=e[12]+this.horizontal.x+e[0]*x+e[4]*y+e[8]*z;
      const py=e[13]+e[1]*x+e[5]*y+e[9]*z;
      const pz=e[14]+this.horizontal.z+e[2]*x+e[6]*y+e[10]*z;
      gap=Math.min(gap,py-this.surface.height(px,pz));
      if(lift>.0001||leaving>0){
        air=Math.min(air,py-this.surface.height(px,pz,true));
        edge=Math.min(edge,py-this.surface.height(px,pz,"clear"));
      }
    }
    if(lift<=.0001&&!leaving)return .004-gap/this.height;
    // The top of a tall plinth beyond the side of the stairs can
    // influence the advance field. Keep the lead local to this step.
    edge=Math.max(edge,Math.min(air,gap)-.115);
    const guide=mix(gap,air,this.stride?smooth(.012,.036,lift):smooth(.001,.018,lift));
    const lead=Math.min(.017,(gap-edge)*.235)*leaving;
    const safe=mix(gap-lead,edge,this.stride?smooth(.008,.025,lift):smooth(.0001,.006,lift));
    const step=this.surface instanceof Walkway?Math.min(lift*.91,.044):0;
    return Math.max(.004-safe/this.height,.004+lift-guide/this.height,.004+step-gap/this.height);
  }
  private track=new Vector3();
  private aim=new Quaternion();
  private step=new Vector3();
  private trial=new Quaternion();
  private local=new Quaternion();
  private minHeight(point:Vector3,angle:Quaternion){
    this.local.multiplyQuaternions(this.reverse,angle);
    const e=this.foot.makeRotationFromQuaternion(this.local).premultiply(this.root).elements;
    let h=-Infinity;
    for(let i=0;i<rim.length;i+=3){
      const x=rim[i],y=rim[i+1],z=rim[i+2];
      const px=point.x+x*e[0]+y*e[4]+z*e[8],pz=point.z+x*e[2]+y*e[6]+z*e[10];
      h=Math.max(h,this.surface.height(px,pz)-x*e[1]-y*e[5]-z*e[9]);
    }
    return h+.004*this.height;
  }
  // An optimum can change from one stone to the next within a few
  // millimetres. Raise the shoe before it crosses the lip and control
  // its descent after the heel clears. Carry the ankle and toe together.
  private pass(leg:Bone,lift:number){
    const place=this.feet[+(leg.position.x>0)],ankle=this.endpoint;
    const dest=this.track.copy(ankle).add(leg.position).applyMatrix4(this.root);
    const aim=this.aim.multiplyQuaternions(this.forward,this.turn);
    const prev=place.last,q=place.angle;
    const dt=this.dt;
    // Keep the same speed limit through the last part of a start. A
    // delayed foot at a high riser still needs time to finish its arc.
    if(dt&&place.tracked){
      const brisk=smooth(.2,.934,this.walk);
      const edge=this.surface instanceof Walkway;
      const running=smooth(.126,.298,Math.max(this.walk,this.distance*2/dt));
      const swing=smooth(.001,.021,lift)*mix(1.107,10.15,running);
      const carry=Math.max(smooth(.24,.81,this.walk),smooth(.39,1.08,this.distance/dt),smooth(.002,.021,lift));
      const free=this.stride?(1-smooth(.067,.711,this.blend))*carry:0;
      // Release this constraint on the flat so the next heel strike
      // starts at the same place on either side of the transition.
      const range=edge&&this.stride?
        mix(Math.min(dt*10.447,dt*(.847+swing)+this.distance*.46),dt*12.438,free):
        edge?dt*(1.04+brisk*9.911)+this.distance*.044:
        dt*(1.59+brisk*2.087)+this.distance*1.029;
      const span=Math.hypot(dest.x-prev.x,dest.z-prev.z);
      if(span>range){
        dest.x=mix(prev.x,dest.x,range/span);
        dest.z=mix(prev.z,dest.z,range/span);
      }
      const angle=q.angleTo(aim),rate=9.25+brisk*5.91;
      const grip=this.stride?this.blend*(1-smooth(.0001,.009,lift)):0;
      const arc=mix(dt*rate,Math.min(dt*rate,.222),grip);
      if(angle>arc)aim.slerp(q,1-arc/angle);
      const up=dt*(1.62+brisk*2.493),down=dt*(1.428+brisk*2.392);
      const high=prev.y+up,low=prev.y-down;
      const floor=this.minHeight(dest,aim);
      if(floor>high){
        let a=0,b=1;
        for(let i=0;i<5;i++){
          const t=(a+b)*.5;
          const safe=this.minHeight(this.step.lerpVectors(prev,dest,t),this.trial.slerpQuaternions(q,aim,t));
          if(safe>high)b=t;else a=t;
        }
        dest.lerp(prev,1-a);aim.slerp(q,1-a);
        dest.y=high;
      }else dest.y=Math.max(low,floor,Math.min(high,dest.y));
      ankle.copy(dest).applyMatrix4(this.inverse).sub(leg.position);
      this.turn.multiplyQuaternions(this.reverse,aim);
    }
    // Recover a trailing toe along the leg when the ground is clear.
    // If that would pull it into the vertical face of the next stone,
    // take the extra height first and keep the toe on its own side.
    const length=ankle.length();
    if(length>.855){
      const target=this.step.copy(ankle).multiplyScalar(.855/length).add(leg.position).applyMatrix4(this.root);
      if(target.y>=this.minHeight(target,aim)){
        dest.copy(target);ankle.multiplyScalar(.855/length);
      }else{
        const fall=-ankle.dot(this.vertical);
        const reach=Math.sqrt(Math.max(0,.855*.855-length*length+fall*fall));
        ankle.addScaledVector(this.vertical,fall-reach);
        dest.y+=(fall-reach)*this.height;
      }
    }
    prev.copy(dest);q.copy(aim);place.tracked=true;
  }
  private endpoint=new Vector3();
  private direction=new Vector3();
  // Move straight up. Adjusting the bend alone would also move the toe
  // sideways and sometimes change which of two stairs is underneath it.
  settle(leg:Bone,knee:Bone,shoe:Bone,motion:Pick<ReturnType<typeof gait>,"lift"|"roll">){
    const ankle=this.endpoint,place=this.current;
    if(place?.ready){
      // A breathing hip must not choose a different tread. Solve back
      // from the same world point and shoe angle until the next step.
      ankle.copy(place.anchor).applyMatrix4(this.inverse).sub(leg.position);
      this.turn.copy(this.hipTurn).invert().multiply(place.axes);
    }else{
      const dy=this.adjust(leg,knee,shoe,motion.lift,motion.roll);
      const rise=dy>0?dy:dy*this.blend;

      ankle.copy(shoe.position).applyQuaternion(knee.quaternion).add(knee.position)
        .applyQuaternion(leg.quaternion).addScaledVector(this.vertical,rise).add(this.displacement);
      this.turn.copy(leg.quaternion).multiply(knee.quaternion).multiply(shoe.quaternion);
      if(place){
        place.ready=true;
        place.anchor.copy(ankle).add(leg.position).applyMatrix4(this.root);
        place.axes.copy(this.hipTurn).multiply(this.turn);
      }
    }
    this.pass(leg,motion.lift);
    const legEnd=this.feet[+(leg.position.x>0)];
    legEnd.ankle.copy(ankle);legEnd.shoe.copy(this.turn);
  }

  private lift=0;
  // Share the climb between both legs. Just before a running heel
  // strike both feet may clear the next step at once. Let the body rise
  // with them instead of folding a knee through the sash. A trailing
  // heel on the lower tread always limits the available rise.
  balance(bones:Bone[],cloth:Vector4[]){
    let room=.234,need=0;
    for(const leg of this.feet){
      const a=leg.ankle,down=-a.dot(this.vertical);
      const side=a.lengthSq()-down*down;
      room=Math.min(room,Math.sqrt(Math.max(0,.852*.852-side))-down);
      const dz=.407-a.z;
      const below=Math.sqrt(Math.max(0,.413*.413-dz*dz));
      need=Math.max(need,.174+below-down);
    }
    const goal=need*smooth(.031,.72,this.walk);
    const previous=this.dt?this.lift:goal;
    const rise=Math.max(0,Math.min(room-.004,Math.max(previous-this.dt*1.467,Math.min(previous+this.dt*2.15,goal))));
    this.lift=rise;
    bones[0].position.y+=rise;
    this.bend(0,bones[14],bones[15],bones[16],cloth[0]);
    this.bend(1,bones[11],bones[12],bones[13],cloth[1]);
    return rise;
  }
  // A diagonal tread may rise behind a heel or catch the lower lining
  // on the other side of a planted foot. Sample the swept edge in the
  // moving frame of the waistband. Raise only what the slope and the
  // existing fold do not already cover, then let the cloth settle.
  private tuck=0;
  liftBorder(seam:Bone,plane:Vector4,edge:number){
    if(this.surface instanceof Walkway||this.walk<.002){this.tuck=0;return}
    seam.updateMatrix();
    const e=this.foot.multiplyMatrices(this.root,seam.matrix).elements;
    const seamY=e[13]+this.height*this.lift;
    let need=0;
    for(let i=0;i<border.length;i+=2){
      const x=border[i],z=border[i+1];
      const rise=Math.max(0,plane.x*x+plane.y*z+plane.z);
      const y=edge+rise-1.03;
      const X=e[12]+e[0]*x+e[4]*y+e[8]*z;
      const Z=e[14]+e[2]*x+e[6]*y+e[10]*z;
      const Y=seamY+e[1]*x+e[5]*y+e[9]*z;
      // The centre-line grade softens stair joints. A narrow edge
      // stone can stand above that grade even between two samples.
      const grade=this.surface.height(X,Z,true);
      const stone=this.surface.height(X,Z);
      const lip=Math.max(stone,Math.min(grade+.034,this.surface.height(X,Z,"clear")));
      need=Math.max(need,(lip+.027-Y)/Math.max(.35,e[5]));
    }
    const lift=smooth(.018,.61,this.walk)*Math.min(.276,need)*(.53+.47*this.blend);
    // The hem has less time to rise during a long running stride.
    const climbing=Math.max(this.dt*2.78,Math.min(this.dt*4.16,this.distance*.586));
    this.tuck=this.dt?Math.max(this.tuck-this.dt*.873,Math.min(lift,this.tuck+climbing)):lift;
    plane.z+=this.tuck;
  }
  private bend(i:number,leg:Bone,knee:Bone,shoe:Bone,cloth:Vector4){
    const target=this.feet[i],ankle=target.ankle.addScaledVector(this.vertical,-this.lift);
    fitLeg(leg,knee,shoe,cloth,ankle,target.shoe);
  }
}

// The ankle and shoe orientation are given in the hip frame. The same
// knee drives the cloth on a sloping path and on the flat portrait floor.
const link=new Vector3(),unit=new Vector3(),turn=new Quaternion();
export function fitLeg(leg:Bone,knee:Bone,shoe:Bone,cloth:Vector4,ankle:Vector3,angle:Quaternion){
  const upper=knee.position.length(),lower=shoe.position.length();
  const d=Math.min(upper+lower-.00006,Math.max(.04,ankle.length()));
  const bend=Math.acos(limit((d*d-upper*upper-lower*lower)/(2*upper*lower),1));
  const bias=Math.atan2(knee.position.z,-knee.position.y)-Math.atan2(shoe.position.z,-shoe.position.y);
  knee.rotation.x=bend-bias;
  const shaft=link.copy(shoe.position).applyQuaternion(knee.quaternion)
    .add(knee.position).applyQuaternion(leg.quaternion);
  unit.copy(ankle).normalize();
  leg.quaternion.premultiply(turn.setFromUnitVectors(shaft.normalize(),unit));
  shoe.quaternion.copy(turn.copy(leg.quaternion).multiply(knee.quaternion).invert()).multiply(angle);
  shaft.copy(knee.position).applyQuaternion(leg.quaternion);
  cloth.set(shaft.y+.963,shaft.z,ankle.y+.963,ankle.z);
}
