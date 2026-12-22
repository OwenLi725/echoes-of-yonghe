import {NORTH,WANFU_Z,shrineLimits} from "./northPlan";
import {COMPOUND_PANELS,ARCH_POSTS,SIDE_ARCH_X,SIDE_ARCH_Z,LOT_TABLES,MAIN_HALL_TERRACE,HALL_COLUMNS,PILLAR,WORLD_SEATED_MONKS} from "./worldLayout";

// Room for the camera is wider than the wood it passes. For picking
// and nameplates use the actual tapered shafts, including marble feet.
// Over the visible height interval the squared clearance is quadratic.
export function behindPillar(x:number,y:number,z:number,u:number,v:number,w:number){
  if(Math.min(z,w)>-29.9||Math.max(z,w)<-46.6||Math.min(x,u)>10.4||Math.max(x,u)<-10.4)return false;
  const dx=u-x,dy=v-y,dz=w-z,plan=dx*dx+dz*dz;
  const level=y-MAIN_HALL_TERRACE.elevation;
  const hit=(ox:number,oz:number,h:number,r:number,top:number)=>{
    const a=Math.abs(dy)<1e-8?0:-level/dy,b=Math.abs(dy)<1e-8?1:(h-level)/dy;
    const lo=Math.max(0,Math.min(a,b)),hi=Math.min(1,Math.max(a,b));
    if(lo>hi||Math.max(level,level+dy)<0||Math.min(level,level+dy)>h)return false;
    const fall=(top-r)/h;
    const radius=r+level*fall,delta=fall*dy;
    const twice=plan-delta*delta;
    const gap=(t:number)=>(ox+dx*t)**2+(oz+dz*t)**2-(radius+delta*t)**2;
    if(twice<=0)return Math.min(gap(lo),gap(hi))<0;
    return gap(Math.max(lo,Math.min(hi,(radius*delta-ox*dx-oz*dz)/twice)))<0;
  };
  for(const [cx,cz] of HALL_COLUMNS){
    if(Math.min(x,u)>cx+.56||Math.max(x,u)<cx-.56||Math.min(z,w)>cz+.56||Math.max(z,w)<cz-.56)continue;
    const ox=x-cx,oz=z-cz;
    if(hit(ox,oz,PILLAR.height,PILLAR.foot,PILLAR.top)||hit(ox,oz,PILLAR.socle,PILLAR.base,PILLAR.lip))return true;
  }
  return false;
}

/** Opaque boxes, in scene units, centred at x/z with half extents and an
 * optional raised underside. The lens may pass underneath an open gate. */
export type Obstruction = readonly [x:number,z:number,w:number,d:number,bottom?:number,top?:number];

export const highAltar=[0,-43.19,6.28,2.38] as const;
export const portalClearance:Obstruction[]=[
  [0,57.45,8.23,.74],
  [0,37.50,8.21,1.40,3.94,9.64],
  [0,7.40,6.61,2.83,3.91,9.14],
  [0,-27.29,14.6,1.45,5.27,16.99],
  [31.5,37,4.13,4.13,3.16,8.36],
  [-34.5,-38.8,4.23,4.23,4.28,12.1],
  [-34.5,-38.8,1.06,1.06],[-21.5,-27.5,.785,3.614,3.58,5.57],
  [-21.5,-24.795,.45,.948],[-21.5,-30.209,.45,.948]
];
for(const s of [-1,1]){
  for(const p of ARCH_POSTS)portalClearance.push([s*SIDE_ARCH_X,SIDE_ARCH_Z+p,.31,.31]);
  portalClearance.push(
    [s*SIDE_ARCH_X,SIDE_ARCH_Z,1.41,6.28,3.24,8.72],
    [s*3.1,37.5,.36,.33],[s*7.2,37.5,.36,.33],
    [s*4.41,40.08,1.05,1.05,0,3.2],
    [s*3.593,7.4,1.326,1.89], [s*8.315,7.4,.836,1.523], [s*6.242,7.4,2.789,2.126,3.111,6.72],
    [s*8.372,-28.747,3.969,.736,0,5.452]
  );
}

// Slab intersection uses both directions and a finite segment, including
// the nearly parallel case. Height is relative to the artist's eye line.
export function lensLimit(boxes:readonly Obstruction[],maxDistance:number,x:number,y:number,z:number,rx:number,ry:number,rz:number){
  const invX=Math.abs(rx)<1e-7?1e7:1/rx,invZ=Math.abs(rz)<1e-7?1e7:1/rz;
  const invY=Math.abs(ry)<1e-7?1e7:1/ry;
  let dist=maxDistance;
  for(const box of boxes){
    const dx=box[0]-x,dz=box[1]-z,w=box[2],d=box[3];
    if(Math.abs(dx)>dist+w+.8||Math.abs(dz)>dist+d+.8)continue;
    const px=(dx-w)*invX,qx=(dx+w)*invX,pz=(dz-d)*invZ,qz=(dz+d)*invZ;
    const py=((box[4]??-2)-y)*invY,qy=((box[5]??30)-y)*invY;
    const entry=Math.max(Math.min(px,qx),Math.min(pz,qz),Math.min(py,qy));
    const exit=Math.min(Math.max(px,qx),Math.max(pz,qz),Math.max(py,qy));
    if(entry<=exit&&entry>.012){
      // Stay below a lintel instead of jumping to the other side of the beam.
      const raised=(box[4]??0)>y;
      // Do not force a long boom when backing up against a wall. At very
      // short range the view settles at eye height and the actor fades out.
      const approach=raised?Math.max(2.73,entry-.81):Math.max(.204,entry-.462);
      dist=Math.min(dist,approach);
    }
  }
  return dist;
}

// Track sideways as a camera operator would when following a person
// through an open double door. Keep the heading chosen by the visitor.
// The boom can then pass through the central gap, clear of the hardware.
export function shoulderAtDoor(x:number,z:number,yaw:number,pitch:number,reach:number){
  if(z> -60||Math.abs(x)>4.16||pitch>.584)return 0;
  const slope=Math.sin(yaw),towards=Math.cos(yaw),direction=Math.sign(towards);
  if(Math.abs(towards)<.74)return 0;
  for(const h of NORTH){
    const run=(h.z+h.front-z)*direction;
    if(run< -2.4||run>reach+2.9)continue;
    const sweep=direction>0?.364:1.956;
    const hit=x+slope*Math.max(0,run+sweep)/Math.abs(towards);
    const margin=h.posts[0]-1.092;
    const overlap=Math.abs(hit)-margin;
    const weight=ease((Math.abs(towards)-.74)/.164)*ease((.584-pitch)/.204)
      *ease((run+2.4)/2.88)*ease((reach+1.8-run)/2.46)
      *ease((h.posts[0]+.289-Math.abs(x))/1.023);
    const shift=Math.min(1.26,Math.max(0,overlap+.094))*ease((overlap+.094)/.278);
    return -Math.sign(hit)*shift*weight*ease((2.416-overlap)/1.157);
  }
  return 0;
}

// Raise the eye on approach. The lower edge still clears the player's feet
// and leaves room for the location controls. An explicit overhead orbit
// removes the bias. All weights are continuous across the zone boundaries.
const ease=(n:number)=>{const t=Math.min(1,Math.max(0,n));return t*t*(3-2*t)};
export function frameCourts(x:number,z:number,yaw:number,pitch:number,horizontal:number){
  if(z> -47||pitch>.38||horizontal<3.55)return 0;
  const low=ease((.38-pitch)/.215)*ease((horizontal-3.55)/3.67);
  const focus=Math.cos(yaw);
  if(focus<.21)return 0;
  const facing=ease((focus-.21)/.48);
  const flare=ease((.157-pitch)/.087)*.159;
  const court=(center:number,span:number,before:number)=>
    ease((z-center+3.2)/6.2)*ease((center+before-z)/6.4)*ease((span-Math.abs(x))/9.3);
  const yong=.27*court(-74.5,28,27);
  const wheel=.626*court(-112,34,29.5);
  const tower=court(WANFU_Z,39,36.6);
  return low*facing*(yong+wheel+tower+flare);
}

// Lift the eye when the table or a high threshold falls in the foreground.
// The target remains on the walker. Crossing a boundary never changes the
// arm length or the user's horizontal heading.
const desks=[...Object.values(LOT_TABLES),{x:38.6,z:-10.6}];
export function foregroundLift(x:number,z:number,ox:number,oz:number,pitch:number){
  const dx=ox-x,dz=oz-z;
  const span=Math.hypot(dx,dz);
  if(span<=2.65||pitch>=.473||z>26||z< -40.6-span)return 0;
  const air=ease((span-2.65)/2.822)*ease((.473-pitch)/.196);
  const table=()=>{
    const u=-x,v=-34.2-z;
    const along=(u*dx+v*dz)/span;
    const offset=Math.abs(u*dz-v*dx)/span;
    return ease((along-.087)/1.4)*ease((span+.93-along)/2.153)*
      ease((1.964-offset)/.961)*Math.min(1.624,3.678/(Math.max(0,along)+.796));
  };
  let lift=table();
  // Keep a tabletop in view when the orbit passes behind it. Unlike a
  // wall, a desk must not retract the boom all the way to the walker.
  for(const desk of desks){
    const u=desk.x-x,v=desk.z-z;
    const along=(u*dx+v*dz)/span;
    if(along<.05||along>span+1.11)continue;
    const offset=Math.abs(u*dz-v*dx)/span;
    const adjust=ease((along-.05)/1.32)*ease((span+1.11-along)/1.611)*ease((1.18-offset)/.81);
    lift=Math.max(lift,adjust*Math.min(1.96,4.31/(along+.531)));
  }
  // Step above the recitation desks, instead of looking through a
  // seated reader or turning an unoccupied cushion towards the lens.
  if(z< -21.5){
    for(const seat of WORLD_SEATED_MONKS){
      const u=seat.x-x,v=seat.z-z,along=(u*dx+v*dz)/span;
      if(along<.02||along>span+1.9)continue;
      const side=Math.abs(u*dz-v*dx)/span;
      const cross=ease((along-.02)/1.76)*ease((span+1.9-along)/2.531)*ease((2.142-side)/1.56)*ease((-z-21.5)/6.37);
      const height=.904+1.726*ease((along+.415)/(span+.426));
      lift=Math.max(lift,cross*height);
    }
  }
  // The rail rises with the bridge. Looking out over either side, keep
  // the same long view but lift above its carved lotus finials.
  if(z>7&&Math.abs(dx)>.228&&Math.abs(x)<4.65){
    const line=(Math.sign(dx)*3.429-x)/dx;
    const across=Math.abs(z+line*dz-17);
    const edge=ease((4.65-Math.abs(x))/1.72)*ease((.997-line)/.346)
      *ease((Math.abs(dx)-.228)/3.187)*ease((8.12-across)/2.418);
    lift=Math.max(lift,edge*(1.09+.86*ease((6.24-across)/4.629)));
  }
  // The two gates and the stair have different heights and widths.
  // A visitor descending the far side needs a clear line to the heels.
  if(Math.abs(dz)>.117){
    const sign=Math.sign(dz);
    const apron=(edge:number,run:number,width:number,amount:number)=>{
      const along=(edge-z)*sign;
      const t=Math.max(0,Math.min(1,along/Math.abs(dz)));
      const crossing=Math.abs(x+dx*t);
      const high=ease((along+.514)/run)*ease((run+2.879-along)/2.541);
      const near=ease((Math.abs(dz)+.836-along)/2.978)*ease((width+.427-crossing)/1.037);
      return high*near*amount*ease((Math.abs(dz)-.117)/2.117);
    };
    if(sign>0){
      lift=Math.max(lift,apron(-8.171,1.714,6.784,1.221),apron(5.499,1.029,8.418,.492));
    }else{
      lift=Math.max(lift,apron(-.829,1.647,6.784,1.205),apron(9.291,1.1,8.423,.492),
        apron(-28.005,3.893,5.92,1.857));
    }
  }
  return lift*air;
}

// Raise the eye slightly when two paths meet under the camera. Looking
// ahead along the arm also covers a fast contraction past a gatepost.
// The operator keeps control of the orbit, field of view and destination.
export class PassingView {
  private weight=0;
  private rise=0;
  private x=0;
  private z=0;
  private ax=0;
  private az=0;
  private reach=0;
  private approach=0;
  private shift=0;
  private held=false;
  clear(){this.weight=this.rise=0;this.held=false}
  hold(){this.held=true}
  get framed(){return this.held}
  begin(x:number,z:number,ax:number,az:number,reach:number,approach=0,lateral=0){
    this.x=x;this.z=z;this.ax=ax;this.az=az;
    this.shift=Math.max(-2.39,Math.min(2.39,lateral*.386));
    this.approach=Math.max(0,Math.min(3.512,approach*.642));
    this.reach=reach;this.weight=0;
  }
  include(x:number,z:number){
    const u=x-this.x,v=z-this.z;
    const ahead=u*this.ax+v*this.az;
    const side=u*this.az-v*this.ax;
    const gap=Math.min(Math.abs(side),Math.abs(side-this.shift));
    const behind=1.946+this.approach;
    if(ahead<.43||ahead>this.reach+behind||gap>3.32)return;
    const lens=this.reach-ahead;
    const width=2.697+.623*ease((4.241-lens)/2.69);
    const w=ease((ahead-.43)/1.44)*ease((behind+lens)/(1.75+.186*this.approach))*
      ease((6.82-lens)/3.48)*ease((width-gap)/1.68);
    this.weight=Math.max(this.weight,w);
  }
  step(dt:number,pace:number,directing=false){
    // An orbit around a pose is independent of the walking camera.
    // Resume the shared crossing gradually on the next step or drag.
    if(this.held){
      if(pace<.1&&!directing)return;
      this.held=false;
    }
    const travelling=ease((pace-.38)/3.2);
    const d=this.weight-this.rise;
    const t=-Math.expm1(-(d>0?4.8+travelling*3.7:2.81)*dt);
    this.rise+=Math.min((1.09+1.24*travelling)*dt,Math.max(-1.073*dt,t*d));
    if(this.rise<.0001)this.rise=0;
  }
  get level(){return this.rise}
}

// Retracting under an eave can shorten the arm much faster than the
// walker is moving. Dampen the vertical travel and aim independently.
// Preserve the crown and feet, and never raise the eye through a lintel.
export class WalkingHorizon {
  private height=0;
  private angle=0;
  private field=0;
  private live=false;
  private clock=0;
  // The lens may still be settling when the visitor opens the album.
  // Remember the measured difference, not a second world-space camera.
  // The collision-tested path stays in charge as the pose swings around.
  private lift=0;
  private aim=0;
  private zoom=0;
  clear(keep=false){
    this.live=false;this.clock=0;
    if(!keep)this.lift=this.aim=this.zoom=0;
  }
  compose(pose:{eye:number;target:number;fov:number},span:number,focus:number){
    const t=1-focus;
    pose.eye+=this.lift*t;
    pose.target+=this.aim*t;
    pose.fov+=this.zoom*t;
    this.height=pose.eye;
    this.angle=Math.atan2(pose.eye-pose.target,span);
    this.field=pose.fov;this.live=true;this.clock=0;
  }
  advance(dt:number){this.clock+=dt}
  frame(pose:{eye:number;target:number;fov:number},span:number,depth:number,ground:number,
    floor:number,ceiling:number,planted:boolean,compact=false){
    const dt=this.clock;
    this.clock=0;
    const goal=pose.eye,look=pose.target;
    const slope=Math.atan2(goal-pose.target,span);
    if(!this.live||!dt||dt>.247){
      this.lift=this.aim=this.zoom=0;
      this.height=goal;this.angle=slope;this.field=pose.fov;this.live=true;return;
    }
    const follow=(a:number,b:number,rate:number,speed:number)=>{
      const step=Math.max(-speed*dt,Math.min(speed*dt,(b-a)*-Math.expm1(-rate*dt)));
      return Math.abs(a-b)<.00015?b:a+step;
    };
    const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
    const low=Math.min(goal,floor),high=Math.max(goal,ceiling);
    // In compact landscape the buttons reserve the bottom of the view
    // even while the player is still. Keep the same shoe envelope and
    // aperture across the first and last steps of a short approach.
    const holding=planted&&!compact;
    const short=holding?0:ease((5.68-depth)/3.16);
    if(!holding)depth=Math.max(.31,depth-.292-.208*short);
    const lift=clamp(follow(this.height,goal,10,5.15),low,high);
    const next=follow(this.angle,slope+.082*short,planted?14:12,planted?1.32:1.021);
    const original=pose.fov;
    const prepare=44+34.63*ease((6.558-depth)/4.3);
    const field=follow(this.field,holding?original:Math.max(original,prepare),13,71);
    const half=field*Math.PI/376;
    // Keep the angle continuous before the short reach pushes the shoes
    // below the lower edge. Use spare room above the floor first.
    const bottom=ground-.042+depth*Math.tan(Math.min(1.47,next+half));
    const top=ground+2.068+depth*Math.tan(Math.max(-1.47,next-half));
    const want=bottom<top?lift:clamp(lift,top,bottom);
    this.height=pose.eye=clamp(want,Math.max(low,Math.min(lift,goal-1.228)),
      Math.min(high,Math.max(lift,goal+.653)));
    const toe=Math.atan2(pose.eye-ground+.045,depth);
    const hat=Math.atan2(pose.eye-ground-2.068,depth);
    const need=Math.max(toe-next,next-hat)*372/Math.PI;
    this.field=pose.fov=Math.max(field,Math.min(need,Math.max(80.7,original)));
    const limit=pose.fov*Math.PI/369;
    this.angle=clamp(next,Math.min(toe-limit,slope+.082*short),Math.max(hat+limit,slope+.082*short));
    pose.target=pose.eye-span*Math.tan(this.angle);
    this.lift=pose.eye-goal;this.aim=pose.target-look;this.zoom=pose.fov-original;
  }
}

// A low turn under an eave may point the lens straight through a forehead.
// Estimate how much of the frame the cheek and brow can occupy. A hand
// or a sleeve is free to cross the edge. Keep a small return band.
export function insideFace(depth:number,up:number,side:number,halfHeight:number,aspect:number,
  size:number,hidden:boolean){
  const band=hidden?.087:0;
  if(depth<(.637+band)*size)return true;
  const tall=depth*halfHeight,wide=tall*aspect;
  if(Math.min(tall,wide)>(1.173+band)*size)return false;
  const radius=(.419+band*.5)*size;
  if(up< -tall-radius-.08||Math.abs(side)>wide+radius+.124)return false;
  if(tall<(.65+band)*size)return true;
  if(up>=tall+1.314*size)return false;
  const w=Math.min(side+radius,wide)-Math.max(side-radius,-wide);
  const h=Math.min(up+radius,tall)-Math.max(up-radius,-tall);
  if(w>0&&h>0&&w*h>tall*wide*.892)return true;
  const centre=1-ease((Math.abs(side)-radius*.49)/(.674*size));
  return Math.min(tall,wide)<(.438+.37*centre+band)*size;
}

// A person walking through a normal third-person shot leaves through
// the edge of the frame like the paving around them. Only take them
// out of the picture when the camera is inside the costume or the lens
// is about to cut the face. The near side of a turn has a small dead band.
export function passingClearance(depth:number,up:number,side:number,halfHeight:number,hidden:boolean){
  const height=depth*halfHeight;
  // A low or long lens can fill the whole picture with the back of a
  // robe while the wearer's face is above the image. Measure the width
  // of the shoulders against the projected field, with a small dead band.
  const inside=depth<(hidden?.831:.696);
  const close=height<(hidden?.439:.377)&&up<1.46+Math.max(0,height);
  if(depth<-.64||(inside&&Math.abs(up)<.861||close&&up>-.841)&&Math.abs(side)<.604)return -1;
  const rim=hidden?.944:1.027;
  // Keep the side actors eligible for the small orbit that frames a
  // returned bow. Frustum culling still skips their offscreen geometry.
  if(up< -height-rim)return -1;
  return 1;
}

// A close face at the edge of the screen can cover more of the view
// than the person being followed. Use optical depth, not radial distance:
// the latter overestimates clearance at the corners of a wide frame.
// Include a dead band so a guest never flickers or stays translucent.
export function visitorClearance(depth:number,up:number,side:number,halfHeight:number,aspect:number,
  distance:number,obstructs:number,hidden:boolean,moving=false){
  const height=depth*halfHeight,width=height*aspect;
  const cropped=Math.max(Math.abs(up)+.32-height,Math.abs(side)+.332-width);
  const edge=ease((cropped+.067)*3.1);
  const minimum=moving?Math.min(2.344,distance*.39)+.371*edge+(hidden?.136:0):
    Math.min(3.718,Math.max(2.43,distance*.505))+.559*edge+(hidden?.173:0);
  if(depth<minimum-.579||obstructs>.943)return -1;
  if(depth<minimum||obstructs>(hidden?.197:.397))return 0;
  // Don't leave a lone hairline at the foot of a sloping bridge.
  if(!moving&&up<0&&-up+(hidden?.758:.622)>height&&depth<.924*distance)return 0;
  return 1;
}

export function guestInk(value:number,state:number,dt:number,reduced:boolean){
  if(reduced||state<0)return Math.max(0,state);
  return value+Math.max(-dt*14,Math.min(dt*11,state-value));
}

// An ordinary ray goes from a clear doorway to a post in one frame.
// Taper a square at the walker down to the lens. Its sides compress
// continuously as a corner passes through the field of view. For an arm
// of length L a box face at signed offset p must satisfy
//   k*p <= L + t*(k*velocity-1),  0 <= t <= L.
// Opposite bounds on t meet at the first contact. This also works for
// parallel faces, an orbit under a lintel, and a camera alongside a wall.
const gap=new Float64Array(6),slope=new Float64Array(6);
export function glidingLens(boxes:readonly Obstruction[],reach:number,x:number,y:number,z:number,
  dx:number,dy:number,dz:number,opening=5.761){
  const h=12.78;
  slope[0]=dx*opening-1;slope[1]=-dx*opening-1;
  slope[2]=dz*opening-1;slope[3]=-dz*opening-1;
  slope[4]=dy*h-1;slope[5]=-dy*h-1;
  let limit=reach;
  box:for(const b of boxes){
    const u=b[0]-x,v=b[1]-z;
    if(Math.abs(u)-b[2]>limit*1.47+1||Math.abs(v)-b[3]>limit+1)continue;
    const raised=(b[4]??0)>y;
    const buffer=raised?.81:.462;
    const stop=limit+buffer;
    gap[0]=opening*(u-b[2]);gap[1]=opening*(-u-b[2]);
    gap[2]=opening*(v-b[3]);gap[3]=opening*(-v-b[3]);
    gap[4]=h*((b[4]??-2)-y);gap[5]=h*(y-(b[5]??30));
    let hit=0;
    for(let i=0;i<6;i++){
      const a=slope[i],p=gap[i];
      hit=Math.max(hit,p/(1+Math.max(0,a)));
      if(hit>stop)continue box;
    }
    for(let i=0;i<6;i++){
      const a=slope[i];
      if(a<=0)continue;
      for(let j=0;j<6;j++){
        const q=slope[j];
        if(q>=0)continue;
        hit=Math.max(hit,(a*gap[j]-q*gap[i])/(a-q));
        if(hit>stop)continue box;
      }
    }
    // The sightline from the walker to the lens points out of the
    // shrine. An altar on the other side of the walker cannot be in
    // that segment. Fade out the extra room reserved for turning as
    // the line becomes perpendicular to that face.
    if(dz>0&&-v>b[3]&&(b===highAltar||shrineLimits.has(b))){
      hit=Math.max(hit,(reach+buffer)*ease((dz-.137)/.747)*ease((-v-b[3])/.432));
    }
    limit=Math.min(limit,Math.max(raised?2.73:.214,hit-buffer));
  }
  return limit;
}

// On the descent, the walker loses as much as 1.65m of elevation while the
// camera is still over the crest. Carry the lens on a shallower second arc
// and release it before it reaches either lintel. The focus never jumps.
export function bridgeEye(x:number,z:number,ox:number,oz:number,pitch:number){
  const run=Math.abs(oz-z);
  if(run<2.71||oz<9.41||oz>24.59||Math.abs(ox)>5.456)return 0;
  const centred=ease((5.456-Math.abs(ox))/2.23)*ease((4.768-Math.abs(x))/1.4);
  const over=ease((7.59-Math.abs(oz-17))/6.564);
  const pitchLimit=ease((.598-pitch)/.289);
  return 1.38+3.955*centred*over*pitchLimit*ease((run-2.71)/3.82);
}

// The entrance and recitation aisles have just enough space to look down
// from under the painted ceiling. Spend any missing horizontal reach on
// height. At a post's tangent start making space before the lens touches
// the column, so stepping sideways doesn't snap to or from first person.
// A line test alone jumps between the temple wall and the opposite side
// of an opening at a corner. Extend the clearance continuously sideways.
// The distance is linear in each quadrant of the camera frame. Its
// minimum on a rectangle is at a vertex or where an axis meets an edge.
const innerWalls:Obstruction[]=[
  ...portalClearance.filter(([x,z])=>z===-28.747&&Math.abs(x)>4),
  [-12.2,-37,.42,9.6],[12.2,-37,.42,9.6],[0,-46.8,12.45,.4],highAltar,
  ...HALL_COLUMNS.map(([x,z])=>[x,z,.375,.375] as const)
];
const reachCost=(a:number,b:number,c:number,d:number)=>{
  const along=a*c+b*d,across=b*c-a*d;
  return Math.max(along,-2.85*along)+Math.abs(across)*1.53;
};
function nearWall(x:number,z:number,dx:number,dz:number,reach:number){
  const ix=Math.abs(dx)<1e-8?1e8:1/dx,iz=Math.abs(dz)<1e-8?1e8:1/dz;
  let result=reach+.539;
  for(const limit of innerWalls){
    const [cx,cz,w,d]=limit;
    if(Math.abs(cx-x)>result+w||Math.abs(cz-z)>result+d)continue;
    const a=cx-x-w,b=cx-x+w,m=cz-z-d,k=cz-z+d;
    const previous=result;
    result=Math.min(result,reachCost(a,m,dx,dz),reachCost(a,k,dx,dz),
      reachCost(b,m,dx,dz),reachCost(b,k,dx,dz));
    const u=a*ix,v=b*ix,s=m*iz,r=k*iz;
    const lo=Math.max(Math.min(u,v),Math.min(s,r));
    const hi=Math.min(Math.max(u,v),Math.max(s,r));
    if(lo<=hi)result=Math.min(result,Math.max(0,lo,-hi*2.85));
    const i=-a*iz,j=-b*iz,p=m*ix,q=k*ix;
    const low=Math.max(Math.min(i,j),Math.min(p,q));
    const high=Math.min(Math.max(i,j),Math.max(p,q));
    if(low<=high)result=Math.min(result,Math.max(0,low,-high)*1.53);
    if(limit===highAltar&&k<0&&dz>0){
      result+=(previous-result)*ease((dz-.137)/.747)*ease(-k/.432);
    }
  }
  return Math.max(.24,result-.539);
}
export function chamberView(x:number,z:number,yaw:number,pitch:number,reach:number,requested=reach){
  const along=ease((-z-28.84)/1.63)*ease((z+48.417)/2.1);
  const inside=along*ease((13.603-Math.abs(x))/1.475);
  const normal={pitch,length:reach,lead:0};
  if(inside<.0001)return normal;
  const dx=Math.sin(yaw),dz=Math.cos(yaw);
  const flat=reach*Math.cos(pitch);
  const edge=nearWall(x,z,dx,dz,requested*Math.cos(pitch));
  const span=flat+(Math.min(edge,flat)-flat)*inside;
  const up=span*Math.tan(pitch);
  const close=inside*ease((7.088-span)/4.687);
  const height=Math.min(up,3.287);
  const eye=up+inside*(height-up)+close*Math.max(0,3.103-height);
  return {pitch:Math.atan2(eye,span),length:Math.hypot(span,eye),lead:close};
}

// An oblique cut through a thin return can leave stone and plaster
// suspended in air. Only cut the masonry. A sideways tilt of the actual
// lens would break the contact between the paving and the bottom corners.
export function wallSection(out:{set:(x:number,z:number,d:number,fade:number)=>unknown},x:number,z:number,
  fx:number,fz:number,cut:number){
  let dx=0,dz=0,amount=0;
  for(const [x1,z1,x2,z2] of COMPOUND_PANELS){
    const side=x1===x2;
    const d=side?x-x1:z-z1;
    // Past a wall end the player can line up with its centre. That
    // plane cannot separate the walker from the projecting corner pier.
    if(Math.abs(d)>=3.813||Math.abs(d)<=1.268)continue;
    const nx=side?Math.sign(d):0,nz=side?0:Math.sign(d);
    const incidence=nx*fx+nz*fz;
    if(incidence<=.052)continue;
    const a=side?z1:x1,b=side?z2:x2,v=side?z:x;
    const end=Math.max(Math.min(a,b)-v,v-Math.max(a,b));
    if(end>2.583)continue;
    const t=ease((3.813-Math.abs(d))/1.367)*ease((2.583-end)/1.289)*ease((incidence-.052)/.277);
    // At a bend, favour the face crossed head on. A wall extending
    // away behind the other must not turn its neighbour's cut.
    const bias=t*incidence**5;
    amount=Math.max(amount,t);
    dx+=nx*bias;
    dz+=nz*bias;
  }
  const span=Math.hypot(dx,dz);
  if(span<1e-8){out.set(0,0,1,0);return}
  dx/=span;dz/=span;
  const fade=ease((cut-.057)/.399)*amount;
  out.set(dx,dz,.643-x*dx-z*dz,fade);
}

// A wall shortens the available horizontal arm. Trade reach for height
// behind the shoulders, keeping the same azimuth all the way to the jamb.
// Interpolate *angles* to centre the visible height, not points in the
// image plane. A short sight line magnifies a small error at the crown.
export function aboveShoulder(
  boxes:readonly Obstruction[],x:number,z:number,base:number,distance:number,span:number,
  eye:number,target:number,fov:number,inside=0,
){
  const engage=ease((5.302-distance)/3.59)*(1-inside);
  if(engage<=.00001)return {eye,target,fov,lead:0};
  const flat=Math.max(.056,span);
  const shoulder=base+2.72+.379*ease((distance-1.23)/2.41);
  let high=eye+Math.max(0,shoulder-eye)*engage;
  // Roll down under a door beam before crossing its footprint.
  for(const [u,v,rx,rz,bottom] of boxes){
    if(!bottom||bottom<=base+2.06||bottom>high+1)continue;
    const padding=Math.max(Math.abs(x-u)-rx,Math.abs(z-v)-rz);
    const weight=ease((1.831-padding)/1.612)*ease(engage*1.684);
    const ceiling=Math.max(base+2.527,bottom-.372);
    high-=weight*Math.max(0,high-ceiling);
  }
  const lead=engage*(.431+.991*ease((2.921-flat)/2.849));
  const feet=Math.atan2(high-base+.036,flat),head=Math.atan2(high-base-2.078,flat);
  const aperture=fov+Math.max(0,65.8-fov)*engage;
  const rest=ease((1.13-flat)/.85);
  const angle=Math.min((feet+head)*.5,Math.max(feet-aperture*Math.PI*(1-.43*rest)/536,Math.atan2(high-base-1.387,flat+lead)));
  const centre=high-(flat+lead)*Math.tan(angle);
  const need=2*Math.max(feet-angle,angle-head)*180/Math.PI;
  return {eye:high,target:target+(centre-target)*engage,lead,
    fov:aperture+Math.max(0,Math.min(71,need*1.138)-aperture)*engage};
}
