import {Quaternion,Vector3,type Bone,type BufferGeometry,type Group} from "three";
import {paving} from "../../world/footing";
import {Walkway} from "../../world/avenue";
import {StonePatch,type StoneSurface,type Treads} from "./treads";
import {BRIDGE_BOUNDS,STEPPING_STONES_BOUNDS} from "../../world/worldLayout";
import {smooth} from "./carver";
import {PawShade} from "./pawShade";

function slopeSpan(x:number,z:number){
  for(const a of [BRIDGE_BOUNDS,STEPPING_STONES_BOUNDS]){
    if(x>=Math.floor(a.minX)&&x<Math.ceil(a.maxX)&&z>a.minZ+.048&&z<a.maxZ-.048)return true;
  }
  return false;
}
type Floor=Pick<StoneSurface,"height">;
const yawAxis=new Vector3(0,1,0);
const shortest=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
const lerp=(a:number,b:number,u:number)=>a+(b-a)*u;

// Start slowing before the leading paw reaches the edge, including
// approaches parallel to a curb which turn across it at the last moment.
export function pawRise(strip:StoneSurface|undefined,x:number,z:number){
  if(!strip)return 0;
  let lo=Infinity,hi=-Infinity;
  for(let side=-2;side<=2;side++)for(let fore=-2;fore<=2;fore++){
    const h=strip.height(x+side*.208,z+fore*.208,true);
    lo=Math.min(lo,h);hi=Math.max(hi,h);
  }
  return smooth(.018,.083,hi-lo);
}

class Pad{
  readonly side:number;
  readonly fore:number;
  readonly bind:Vector3;
  readonly bend:Vector3;
  readonly ankle:Vector3;
  readonly points:number[]=[];
  x=0;z=0;a=0;lift=0;
  fromX=0;fromZ=0;fromA=0;
  private atX=0;private atZ=0;private atA=0;
  private clearance=-Infinity;
  contactX=0;contactZ=0;
  press=0;
  constructor(readonly index:number,geometry:BufferGeometry,ankle:Vector3,shin:Vector3,top:Vector3){
    this.side=(index%2?1:-1)*.098;
    this.fore=index<2?.177:-.133;
    const floor=index<2?.0012:.003;
    const origin=new Vector3(this.side,floor,this.fore);
    this.bend=shin.clone().sub(top).normalize();
    this.ankle=shin.sub(origin);
    this.bind=origin.sub(ankle);
    // Keep the undersides of the toes as well as the pad. When a paw
    // hangs over the edge of a raised stone, its centre can be in air.
    const skin=geometry.getAttribute("skinIndex"),p=geometry.getAttribute("position");
    for(let i=0;i<skin.count;i++)if((skin.getX(i)===6+index*2||skin.getY(i)===6+index*2)&&p.getY(i)<.107){
      this.points.push(p.getX(i)-this.side,p.getY(i)-floor,p.getZ(i)-this.fore);
    }
  }
  keep(){this.fromX=this.x;this.fromZ=this.z;this.fromA=this.a;this.clearance=-Infinity}
  // Aim for the top of a kerb, or leave enough room for the hock
  // on the lower side. Once planted, this paw stays at that spot.
  private land(strip:Floor,angle:number,stance?:readonly Pad[]){
    if(!(strip instanceof StonePatch))return;
    for(const lane of strip.paths){
      const curb=lane.curb;
      if(!curb)continue;
      const dx=this.atX-lane.x,dz=this.atZ-lane.z;
      const across=Math.abs(dx)-curb.x;
      const side=Math.abs(across)-curb.width*.5;
      const end=Math.abs(dz)-curb.depth*.5;
      const gap=Math.max(side,end);
      if(gap<=.029||gap>=.137||slopeSpan(this.atX,this.atZ))continue;
      if(Math.abs(strip.height(this.atX,this.atZ)-curb.h)<.072)continue;
      const nx=side>=end?Math.sign(dx*across):0,nz=side>=end?0:Math.sign(dz);
      let offset=(gap<.082?.029:.137)-gap;
      if(stance){
        const along=stance[this.index^2],other=stance[this.index^1];
        const c=Math.cos(angle),s=Math.sin(angle);
        const dir=this.index<2?1:-1,sign=Math.sign(this.side);
        const space=(d:number)=>{
          const x=this.atX+nx*d,z=this.atZ+nz*d;
          return Math.min(dir*((x-along.x)*s+(z-along.z)*c)-.179,
            sign*((x-other.x)*c-(z-other.z)*s)-.142);
        };
        const before=space(offset),far=(offset>0?.029:.137)-gap;
        if(before<0&&space(far)>before)offset=far;
      }
      this.atX+=nx*offset;
      this.atZ+=nz*offset;
    }
  }
  place(x:number,z:number,a:number,reach:number,amount=1,retarget=true,spread=0,
    stance?:readonly Pad[],angle=a,strip?:Floor,phase=1){
    const c=Math.cos(a),s=Math.sin(a);
    const u=this.side*(1+(this.index<2?-.049:.148)*reach+.427*spread);
    const v=this.fore+(this.index<2?.044:-.054)*reach;
    if(retarget){
      this.atX=x+u*c+v*s;this.atZ=z+v*c-u*s;this.atA=this.fromA+shortest(a-this.fromA);
      if(stance){
        const same=stance[this.index^1],along=stance[this.index^2];
        const ca=Math.cos(angle),sa=Math.sin(angle);
        const side=Math.sign(u),end=this.index<2?1:-1;
        const across=(this.atX-same.x)*ca-(this.atZ-same.z)*sa;
        const length=(this.atX-along.x)*sa+(this.atZ-along.z)*ca;
        const wide=side*Math.min(.083,Math.max(0,.156-side*across));
        // Reserve the ankle gap before touchdown. At high frame rates
        // the hock can already be nearly down when the other foot lifts.
        const forward=end*Math.min(.087,Math.max(0,.188-end*length));
        this.atX+=wide*ca+forward*sa;
        this.atZ+=forward*ca-wide*sa;
      }
      if(strip)this.land(strip,angle,stance);
    }
    if(strip&&phase<1&&!(slopeSpan(this.fromX,this.fromZ)&&slopeSpan(this.atX,this.atZ))){
      // Check the lip between the two footholds. Lift before crossing
      // its edge. When descending, wait until the heel has cleared it.
      const ax=this.fromX,az=this.fromZ,aa=this.fromA;
      const bx=this.atX,bz=this.atZ,ba=this.atA;
      const start=this.floor(strip,ax,az,aa);
      const end=this.floor(strip,bx,bz,ba);
      const high=Math.max(start,end,this.floor(strip,(ax+bx)/2,(az+bz)/2,(aa+ba)/2));
      const up=smooth(.009,.058,high-start),down=smooth(.009,.058,high-end);
      amount=smooth(.232*up,1-.232*down,phase);
      this.clearance=lerp(start,high,smooth(0,.492,phase))+(end-high)*smooth(.508,1,phase);
    }
    else this.clearance=-Infinity;
    this.x=lerp(this.fromX,this.atX,amount);
    this.z=lerp(this.fromZ,this.atZ,amount);
    this.a=lerp(this.fromA,this.atA,amount);
  }
  pass(c:number,s:number,pads:readonly Pad[]){
    if(this.lift<.0031)return;
    // The chest can turn after the leading foot selected a landing.
    // Carry a swinging foot around its planted neighbour, leaving the
    // toes in contact with stone exactly where they were.
    const near=pads[this.index^1],far=pads[this.index^2];
    const side=Math.sign(this.side),end=this.index<2?1:-1;
    const across=(this.x-near.x)*c-(this.z-near.z)*s;
    const along=(this.x-far.x)*s+(this.z-far.z)*c;
    const dx=side*Math.max(0,.134-side*across);
    const dz=end*Math.max(0,.169-end*along);
    this.x+=dx*c+dz*s;this.z+=dz*c-dx*s;
  }
  y=0;
  surface(strip?:Floor){
    this.contactX=this.x;this.contactZ=this.z;
    const ground=this.floor(strip,this.x,this.z,this.a,true);
    const rise=Math.max(0,this.clearance-ground)+this.lift;
    this.press=1-smooth(.002,.063,rise);
    return Math.max(ground,this.clearance);
  }
  private floor(strip:Floor|undefined,x:number,z:number,a:number,keep=false){
    const points=this.points;
    if(strip instanceof Walkway){
      if(strip.distance(x,z)>.112)return strip.height(x,z);
    }else if(!strip)return paving(x,z);
    const c=Math.cos(a),s=Math.sin(a);
    let floor=-Infinity;
    for(let i=0;i<points.length;i+=3){
      const u=points[i],v=points[i+2];
      const px=x+c*u+s*v,pz=z+c*v-s*u;
      const y=strip.height(px,pz)-points[i+1];
      if(y>floor){
        floor=y;
        if(keep){this.contactX=px;this.contactZ=pz}
      }
    }
    return floor;
  }
}

// A diagonal pair carries the chest while its opposite pair passes.
// Foot placements are in courtyard coordinates, including yaw. A held
// paw has no dependence on the sway of the back or the approach speed.
export class PawSteps{
  readonly shade=new PawShade();
  private readonly pads:Pad[];
  private falls=0;
  private x=NaN;
  private z=0;
  private a=0;
  private pair=0;
  private u=0;
  private remaining=0;
  private first=false;
  private amount=0;
  private raised=0;
  private readonly inv=new Quaternion();
  private readonly ankle=new Quaternion();
  private readonly turn=new Quaternion();
  private readonly centre=new Vector3();
  private readonly pivot=new Vector3();
  private readonly aim=new Vector3();
  private readonly offset=new Vector3();
  strip?:StoneSurface;
  private floor?:Floor;
  private readonly patch=new StonePatch();
  private readonly axis=new Quaternion();
  constructor(geometry:BufferGeometry,sockets:readonly [number,number,number,number][]){
    this.pads=Array.from({length:4},(_,i)=>{
      const point=(j:number)=>new Vector3(...sockets[j].slice(1));
      return new Pad(i,geometry,point(6+2*i),point(17+i),point(5+2*i));
    });
  }
  private testedX=NaN;
  private testedZ=NaN;
  private level=false;
  canSit(group:Group){
    if(this.remaining||this.amount>.005)return false;
    const {x,y,z}=group.position;
    if(x===this.testedX&&z===this.testedZ)return this.level;
    this.testedX=x;this.testedZ=z;
    this.level=false;
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
      const a=x+i*.27,b=z+j*.27;
      if(Math.abs((this.floor?this.floor.height(a,b):paving(a,b))-y)>.006)return false;
    }
    this.level=true;
    return true;
  }
  get phase(){return Math.PI*(this.pair+this.u)}
  get effort(){return this.amount}
  grade(group:Group,ground?:Treads){
    const p=group.position;
    this.strip=ground?.at(p.x,p.z);
    const strip=this.strip;
    // Deep within a single tread, bypass the search for neighbouring
    // stones. At the ends of the bridge a pad can touch both surfaces.
    this.floor=strip&&!(strip instanceof Walkway)&&strip.includes(p.x-.784,p.z-.784)&&
      strip.includes(p.x+.784,p.z+.784)?strip:ground?.around(this.patch,p.x,p.z);
    if(strip)p.y=lerp(p.y,strip.height(p.x,p.z,true),strip.blend(p.x,p.z));
    return strip;
  }
  step(group:Group,dt:number,quiet:boolean){
    this.falls=0;
    const {x,z}=group.position,a=group.rotation.y;
    const dx=x-this.x,dz=z-this.z,da=shortest(a-this.a);
    const travel=Math.hypot(dx,dz);
    if(!Number.isFinite(travel)||travel>.463||Math.abs(da)>1.21||quiet){
      for(const pad of this.pads){pad.place(x,z,a,0,1,true,0,undefined,a,this.floor);pad.keep();pad.lift=0}
      this.pair=this.remaining=this.u=this.amount=this.raised=0;
    }else if(dt>0){
      const middle=this.a+.5*da;
      const across=dx*Math.cos(middle)-dz*Math.sin(middle);
      const along=dx*Math.sin(middle)+dz*Math.cos(middle);
      const speed=travel/dt;
      const rush=smooth(1.11,2.52,speed);
      const turning=Math.abs(da);
      const slope=pawRise(this.strip,x,z);
      const length=lerp(.179+.043*rush,.154,slope);
      const advance=Math.hypot(across/.083,along/length)+turning/.486;
      const active=advance>dt*.124;
      if(active){
        if(!this.remaining){
          this.first=true;
          // Lift the leading forepaw first, particularly in a sidestep.
          this.pair=across+.177*da>0?1:0;
        }
        this.remaining=2;
      }
      const beat=Math.min(.886,Math.max(advance,dt*(active?4.6:5.7)));
      const spread=active?smooth(.012,.076,(Math.abs(across)+turning*.189)/beat):0;
      const reach=active?smooth(.203,1.08,speed)*Math.abs(along)/Math.max(travel,.0001)*(1-.68*slope):0;
      const size=active?.035+.021*rush-.01*slope:.024;
      // Split at stance boundaries, even when the viewer loses a frame.
      // Settle each foot in turn if the cat stops halfway through a beat.
      let h=0;
      while(h<1&&this.remaining){
        const rate=this.first?Math.min(.797,beat*1.76):beat;
        const end=Math.min(1,h+(1-this.u)/rate);
        const u=Math.min(1,this.u+(end-h)*rate);
        if(this.u===0)this.raised=size;
        const lead=active?(1.5-u)/beat:0;
        const targetA=this.a+(end+lead)*da;
        const targetX=this.x+(end+lead)*dx,targetZ=this.z+(end+lead)*dz;
        const fade=smooth(0,1,u);
        for(const pad of this.pads){
          if((pad.index===0||pad.index===3?0:1)!==this.pair)continue;
          // Commit to a landing before touching down. If the guide
          // stops suddenly, use a small recovery step instead of dragging
          // a nearly planted paw back under the chest.
          pad.place(targetX,targetZ,targetA,reach,fade,this.u<.62||pad.lift>.008,spread,this.pads,
            targetA-.5*da/beat,this.floor,u);
          pad.lift=this.raised*Math.sin(Math.PI*u);
        }
        h=end;
        this.u=u;
        if(u>=1-1e-8){
          for(const pad of this.pads){
            if(Math.hypot(pad.x-pad.fromX,pad.z-pad.fromZ)>.064)this.falls|=1<<pad.index;
            pad.keep();pad.lift=0;
          }
          this.u=0;this.pair=1-this.pair;this.first=false;
          if(!active)this.remaining--;
        }
      }
      if(active&&this.u>=.647)this.remaining=3;
      if(this.remaining){
        const c=Math.cos(a),s=Math.sin(a);
        for(const pad of this.pads)pad.pass(c,s,this.pads);
      }
      this.amount=lerp(this.amount,active?Math.min(1,(travel+.186*turning)/dt):0,-Math.expm1(-17*dt));
    }
    this.x=x;this.z=z;this.a=a;
  }
  print(write:(x:number,z:number,a:number,side:number,u:number,v:number)=>void){
    if(!this.falls)return;
    for(const p of this.pads)if(this.falls&(1<<p.index)&&!p.lift)
      write(p.x,p.z,p.a,p.index%2?1:-1,p.contactX,p.contactZ);
    this.falls=0;
  }
  pose(group:Group,slope:Quaternion,b:readonly Bone[],seat=0){
    // Solve back from an unrolled sole. Each forearm turns inside the
    // coat, but its toes have their own position and orientation.
    const c=Math.cos(this.a),s=Math.sin(this.a);
    this.shade.stamp(group,this.floor,this.x-.083*seat*s,this.z-.083*seat*c,this.a,.431,.531,true);
    this.axis.copy(group.quaternion).multiply(slope);
    const chest=b[0];
    chest.position.x=0;chest.position.z=-.046*seat;
    this.centre.copy(chest.position).applyQuaternion(this.axis).add(group.position);
    this.inv.copy(this.axis).multiply(chest.quaternion);
    // At a high edge the support diagonal may still be on the landing
    // as the chest starts down. Keep the four ankles within reach and
    // let the shoulder absorb the remaining drop, keeping toes planted.
    let low=-1,high=1;
    for(const pad of this.pads){
      const hip=this.aim.copy(b[5+pad.index*2].position).applyQuaternion(this.inv).add(this.centre);
      pad.y=pad.surface(this.floor)+pad.lift;
      const across=(hip.x-pad.x)**2+(hip.z-pad.z)**2;
      low=Math.max(low,pad.y+.079-hip.y);
      high=Math.min(high,pad.y+Math.sqrt(Math.max(0,.363**2-across))-hip.y);
    }
    const lift=Math.max(low,Math.min(0,high));
    if(lift){
      this.centre.y+=lift;
      chest.position.add(this.aim.set(0,lift,0).applyQuaternion(this.axis.invert()));
    }
    this.inv.invert();
    for(const pad of this.pads){
      const i=5+pad.index*2,leg=b[i],paw=b[i+1];
      this.pivot.set(pad.x,pad.y,pad.z);
      this.pivot.sub(this.centre).applyQuaternion(this.inv).sub(leg.position);
      this.ankle.setFromAxisAngle(yawAxis,pad.a).premultiply(this.inv);
      this.aim.copy(pad.ankle).applyQuaternion(this.ankle).add(this.pivot);
      leg.quaternion.setFromUnitVectors(pad.bend,this.aim.normalize());
      this.turn.copy(leg.quaternion).invert();
      this.offset.copy(pad.bind).applyQuaternion(this.ankle);
      paw.position.copy(this.pivot).sub(this.offset).applyQuaternion(this.turn);
      paw.quaternion.copy(this.turn).multiply(this.ankle);
      // The top and bottom cross-sections rotate together. The bind
      // weights only change their separation, so a bent ankle cannot
      // turn a patch of white fur inside out as it climbs the step.
      b[17+pad.index].quaternion.copy(paw.quaternion).invert();
      const p=pad.press;
      this.shade.stamp(group,this.floor,pad.x,pad.z,pad.a,.125*p,.162*p);
    }
    if(seat>.743){
      const size=smooth(.743,1,seat);
      this.shade.stamp(group,this.floor,this.x+c*.216-s*.373,this.z-s*.216-c*.373,this.a+.698,.153*size,.19*size);
      this.shade.stamp(group,this.floor,this.x+c*.253-s*.197,this.z-s*.253-c*.197,this.a-.036,.131*size,.223*size);
    }
    this.shade.finish();
  }
}
