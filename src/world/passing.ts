import {CompanionGuide} from "./companionGuide";
import {type OpenWorldNavGrid,sampleGroundElevation,type WorldPoint} from "./navGrid";

// Scene coordinates per second. Each walker receives the positions of those
// who have already moved, with the local visitor always having right of way.
// The adjustments never change a shared pose or its navigation destination.
interface Track extends WorldPoint { dx:number; dz:number; radius:number }
const distance=(x:number,z:number)=>Math.sqrt(x*x+z*z);
const sq=(v:number)=>v*v;
const ramp=(t:number)=>t<=0?0:t>=1?1:t*t*(3-2*t);
const axes=Array.from({length:16},(_,n)=>{
  const a=n*Math.PI/8;
  return [Math.sin(a),Math.cos(a)] as const;
});
export class FootTraffic{
  readonly people:Track[]=[];
  private count=0;
  private previous=0;
  guide?:WorldPoint;
  private readonly sweep=new Float64Array(16);
  speed=0;
  ending=false;
  // Predict the curved path to the next destination. A fast visitor
  // can continue for one more stride before choosing where to stop.
  private trace(hero:Track,path?:readonly WorldPoint[]){
    const step=.1,speed=this.speed=distance(hero.dx,hero.dz);
    if(speed<.63)return;
    let x=hero.x,z=hero.z,index=0,roll=0;
    for(let k=0;k<this.sweep.length;k+=2){
      if(path?.length){
        let left=step*speed;
        while(left>0&&index<path.length){
          const p=path[index],dx=p.x-x,dz=p.z-z,d=distance(dx,dz);
          if(d<=left+.0001){
            x=p.x;z=p.z;left-=d;index++;
          }else{x+=dx*left/d;z+=dz*left/d;break}
        }
        // A second point can be chosen immediately. Keep space to
        // continue for one step, without extending through the courtyard.
        if(index===path.length&&left>0&&speed>3.64){
          // The last six tenths of a second allow one full sidestep.
          if(k<12)this.ending=true;
          const drift=Math.min(1.691-roll,left*.634);
          x+=hero.dx*drift/speed;z+=hero.dz*drift/speed;roll+=drift;
        }
      }else{x+=hero.dx*step;z+=hero.dz*step}
      this.sweep[k]=x;this.sweep[k+1]=z;
    }
  }
  risk(x:number,z:number,vx:number,vz:number,reach:number){
    // Evaluate a walk to an actual stopping place. Near the wall it is
    // important that we can brake rather than extrapolate through stone.
    let fromX=x-this.people[0].x,fromZ=z-this.people[0].z;
    let cost=0;
    for(let k=0;k<this.sweep.length;k+=2){
      const t=.1*(1+k/2);
      const age=Math.min(t,reach);
      const dx=x+vx*age-this.sweep[k],dz=z+vz*age-this.sweep[k+1];
      const d=nearest(fromX,fromZ,dx-fromX,dz-fromZ,1);
      const edge=1.108-.094*t;
      cost+=sq(Math.max(0,edge-d))*(1-.76*t);
      fromX=dx;fromZ=dz;
    }
    return cost;
  }
  // A turn near a doorway need not point along the average heading.
  // Compare the path in short segments rather than cutting the corner.
  curved=false;
  passing(x:number,z:number,dx:number,dz:number,view:number){
    let bx=this.people[0].x,bz=this.people[0].z;
    let closest=Infinity;
    for(let i=0;i<6&&view>0;i+=2){
      const vx=(this.sweep[i]-bx)*10,vz=(this.sweep[i+1]-bz)*10;
      closest=Math.min(closest,nearest(x-bx,z-bz,dx-vx,dz-vz,Math.min(.1,view)));
      x+=dx*.1;z+=dz*.1;bx=this.sweep[i];bz=this.sweep[i+1];view-=.1;
    }
    return closest;
  }
  private pvx=0;
  private pvz=0;
  private px=Infinity;
  private pz=Infinity;
  begin(x:number,z:number,dt:number,path?:readonly WorldPoint[]){
    this.previous=this.count;
    this.ending=false;
    this.guide=undefined;
    this.count=0;
    this.add(x,z,this.px,this.pz,dt,.506);
    this.trace(this.people[0],path);
    // A curved approach to a narrow gate changes heading before it changes
    // lateral position. Anticipate the turn, bounded to a fraction of a step.
    const hero=this.people[0],vx=hero.dx,vz=hero.dz;
    const speed=distance(vx,vz);
    if(path?.length&&speed>.22){
      const lead=.389;
      let rx=x,rz=z,left=lead*speed;
      for(const goal of path){
        const dx=goal.x-rx,dz=goal.z-rz,d=distance(dx,dz);
        if(left<d){
          rx+=dx*left/d;rz+=dz*left/d;
          left=0;
          break;
        }
        left-=d;rx=goal.x;rz=goal.z;
      }
      // A runner can choose another destination in the very next
      // frame. Keep an escape lane on approach to the last paving
      // stone, even when the remaining path is only a few centimetres.
      const stride=Math.hypot(rx-x,rz-z);
      const coast=speed>3.64&&left>0&&stride>.01?left*.689:0;
      const scale=coast?1+coast/stride:1;
      hero.dx=(rx-x)*scale/lead;hero.dz=(rz-z)*scale/lead;
    }else if(speed>3.1&&dt>.001&&this.pvx*vx+this.pvz*vz>speed*speed*.633){
      const turn=Math.atan2(this.pvx*vz-this.pvz*vx,this.pvx*vx+this.pvz*vz);
      const theta=Math.max(-.657,Math.min(.657,turn*.18/dt));
      hero.dx=vx*Math.cos(theta)-vz*Math.sin(theta);
      hero.dz=vx*Math.sin(theta)+vz*Math.cos(theta);
    }
    this.curved=speed>4.449&&!!path?.length&&!this.ending&&
      sq((this.sweep[0]-x)*10-hero.dx)+sq((this.sweep[1]-z)*10-hero.dz)>.51;
    this.pvx=vx;this.pvz=vz;
    this.px=x;
    this.pz=z;
  }
  add(x:number,z:number,previousX:number,previousZ:number,dt:number,radius=.482){
    const a=this.people[this.count]??={x,z,dx:0,dz:0,radius};
    this.count++;
    const dx=x-previousX,dz=z-previousZ;
    const continuous=dt>0&&dx*dx+dz*dz<(dt*7.8)**2;
    a.x=x;a.z=z;
    a.dx=continuous?dx/dt:0;
    a.dz=continuous?dz/dt:0;
    a.radius=radius;
  }
  // Match the preceding positions to the order in which the current
  // group will move. An outgoing walker can overtake a seated visitor
  // in the queue, without either body disappearing from the prediction.
  arrange(index:number,x:number,z:number){
    const place=this.count+index;
    const point=this.people[place]??={x,z,dx:0,dz:0,radius:.482};
    point.x=x;point.z=z;
    this.previous=place+1;
  }
  get length(){return this.count}
  get waiting(){return this.previous}
}

function nearest(x:number,z:number,dx:number,dz:number,time:number){
  const t=Math.max(0,Math.min(time,-(x*dx+z*dz)/Math.max(.00001,dx*dx+dz*dz)));
  return distance(x+t*dx,z+t*dz);
}

// Smaller paws can use the strip of stone inside the rail, where an adult
// would strike a post. Test both ends and the entire swept segment.
function sill(x:number,z:number){
  return x> -26.04&&x< -14.96&&z>=8.504&&z<=10.632;
}
export function canPass(grid:OpenWorldNavGrid,x:number,z:number,px:number,pz:number,cat:boolean){
  if(grid.hasLineOfSight(x,z,px,pz))return true;
  if(!cat||!sill(x,z)&&!sill(px,pz))return false;
  const steps=Math.ceil(distance(x-px,z-pz)*14);
  for(let i=0;i<=steps;i++){
    const t=steps>0?i/steps:0,u=x+(px-x)*t,v=z+(pz-z)*t;
    if(!sill(u,v)&&!grid.isWalkable(u,v))return false;
  }
  return true;
}

// The centre of a regular patrol or an arriving companion is kept separate
// from the temporary passing lane. Look ahead far enough to step aside before
// a running visitor reaches us, and use the same lane until they have passed.
export class PassingLane{
  private x=0;
  private z=0;
  private homeX=Infinity;
  private homeZ=Infinity;
  private offsetX=0;
  private offsetZ=0;
  private hold=0;
  private passX=0;
  private passZ=0;
  private guideX=0;
  private guideZ=0;
  private offset=0;
  private guests:Track[]=[];
  private rejoin:WorldPoint[]=[];
  private around?:OpenWorldNavGrid;
  private guide?:CompanionGuide;
  // Only for the matched steps of an assigned pair. Read after the
  // earlier walker has taken this step, never from a planned waypoint.
  alongside?:()=>Readonly<WorldPoint>;
  private replan=0;
  private strideRoom=1;
  private lastStep=0;
  private depth=0;
  moving=false;
  arrived=false;
  dx=0;
  dz=0;
  get shifted(){return Math.abs(this.offsetX)+Math.abs(this.offsetZ)>.018||this.moving}
  constructor(private grid:OpenWorldNavGrid,private cat=false){}
  place(x:number,z:number){
    this.x=this.homeX=x;this.z=this.homeZ=z;
    this.rejoin.length=0;this.around=undefined;this.replan=0;
    this.dx=this.dz=this.offsetX=this.offsetZ=this.hold=this.offset=this.passX=this.passZ=0;
    this.strideRoom=1;
    this.moving=false;
  }

  // Start the arc before collision avoidance needs to make a sharp
  // correction. Hold the same side until the walker clears the observer.
  // Never move the shared destination, or divert a transverse crossing.
  private passingCurve(eye:Readonly<WorldPoint>|undefined,hero:Track,x:number,z:number,
    vx:number,vz:number,dt:number){
    let ox=0,oz=0;
    if(eye&&hero){
      const ax=eye.x-hero.x,az=eye.z-hero.z;
      const arm=distance(ax,az),pace=distance(vx,vz);
      if(arm>2.91&&pace>.217){
        const fx=ax/arm,fz=az/arm;
        const along=(x-hero.x)*fx+(z-hero.z)*fz;
        const lateral=(x-hero.x)*fz-(z-hero.z)*fx;
        const end=Math.min(13.71,arm+2.053);
        if(along>-3.481&&along<end&&Math.abs(lateral)<2.091){
          const prior=(this.x-hero.x)*fz-(this.z-hero.z)*fx;
          const sign=Math.sign(Math.abs(prior)>.061?prior:lateral)||1;
          const moving=ramp((Math.abs(vx*fx+vz*fz)/pace-.584)/.334);
          const span=1.185+.828*ramp((along-1.64)/Math.max(3.55,arm-3.63));
          const shift=sign*Math.min(2.148,Math.max(0,span-sign*lateral))*
            ramp((along+3.481)/2.287)*ramp((end-along)/2.248)*moving;
          ox=fz*shift;oz=-fx*shift;
        }
      }
    }
    const dx=ox-this.passX,dz=oz-this.passZ;
    const t=Math.min(-Math.expm1(-12*dt),dt*1.72/Math.max(.0001,distance(dx,dz)));
    ox=this.passX+dx*t;oz=this.passZ+dz*t;
    while(Math.abs(ox)+Math.abs(oz)>.001){
      const q=x+ox,u=z+oz;
      if(Math.abs(sampleGroundElevation(q,u)-sampleGroundElevation(x,z))<.255&&
        this.grid.hasLineOfSight(x,z,q,u)&&this.grid.hasLineOfSight(this.x,this.z,q,u)){
        this.passX=ox;this.passZ=oz;return;
      }
      ox*=.68;oz*=.68;
    }
    this.passX=this.passZ=0;
  }

  // A slow foreground frame can contain several distinct footfalls.
  // Interpolate the received route, never the temporary sidestep. A
  // teleport still arrives in one piece and cannot sweep through a wall.
  follow(target:WorldPoint,traffic:FootTraffic,duration:number,instant:boolean){
    const fromX=this.homeX,fromZ=this.homeZ;
    const dx=target.x-fromX,dz=target.z-fromZ;
    if(instant||duration<=.08||distance(dx,dz)>6.38)return this.step(target,traffic,duration,instant,true);
    const beforeX=this.x,beforeZ=this.z;
    const parts=Math.ceil(duration/.061),dt=duration/parts;
    for(let i=1;i<parts;i++){
      this.step({x:fromX+dx*(i/parts),z:fromZ+dz*(i/parts)},traffic,dt,false,true);
    }
    const p=this.step(target,traffic,dt,false,true);
    this.dx=p.x-beforeX;this.dz=p.z-beforeZ;
    return p;
  }

  step(target:WorldPoint,traffic:FootTraffic,dt:number,instant=false,companion=false,
       kitten?:{yaw:number;leading:boolean;pace:number;beside?:boolean;welcome?:boolean;detour?:boolean},
       eye?:Readonly<WorldPoint>):WorldPoint{
    const leading=kitten?.leading;
    let {x,z}=target;
    const cat=this.cat;
    const radius=cat?.459:.555;
    // A real visitor can leave a reserved entry stone several metres
    // from the shared coordinate. Close that gap on foot. Only a jump
    // to another location should clear the current stride.
    const reset=instant||(companion?distance(x-this.homeX,z-this.homeZ)>6.38:
      Math.abs(x-this.homeX)+Math.abs(z-this.homeZ)>1.588);
    this.arrived=reset;
    if(reset)this.place(x,z);
    const dtSafe=Math.max(.001,dt);
    const previous=this.lastStep||dtSafe;
    this.lastStep=dtSafe;
    let vx=(x-this.homeX)/dtSafe,vz=(z-this.homeZ)/dtSafe;
    this.homeX=x;this.homeZ=z;
    const oldX=this.x,oldZ=this.z;
    // A passing curve belongs to the planned route, not to the lag
    // left by a detour. Recomputing it from the chase velocity would
    // alternately widen and erase the lane on consecutive steps.
    if(!cat&&!companion&&!reset&&(eye||this.passX||this.passZ)){
      this.passingCurve(eye,traffic.people[0],x,z,vx,vz,dtSafe);
      x+=this.passX;z+=this.passZ;
    }
    // Plan from the moving body when a queue has pulled ahead of it,
    // otherwise somebody passing will be compared to a point metres away.
    const lag=distance(x-oldX,z-oldZ);
    this.replan=Math.max(0,this.replan-dtSafe);
    const guide=companion&&!reset&&lag>.239?(this.guide??=new CompanionGuide(this.grid)).aim(traffic,oldX,oldZ,target,vx,vz):undefined;
    // A returning cat can also get separated from its line by a still
    // resident. Approach their free side before attempting to rejoin.
    const detour=!!kitten?.detour;
    if(!companion&&(!cat||detour)&&lag>(detour?1.416:2.327)&&this.replan===0){
      const still:WorldPoint[]=[];
      for(let i=0;i<traffic.length;i++){
        const other=traffic.people[i];
        if(sq(other.x-oldX)+sq(other.z-oldZ)<4.56**2&&sq(other.dx)+sq(other.dz)<.61**2)
          still.push(other);
      }
      this.around=still.length?this.grid.withNeighbours(oldX,oldZ,x,z,still):undefined;
      this.replan=.747;
      this.rejoin.length=0;
    }else if(lag<(detour?.97:1.66)||!this.replan)this.around=undefined;
    let route=this.around??this.grid;
    if((!cat||detour)&&lag>.712&&!route.hasLineOfSight(oldX,oldZ,x,z)){
      // A traveller can be on the other side of a pier by the time we
      // finish giving way. Route to their real destination first. Routing
      // to a shortened vector can choose a blocked tile on this side.
      const pass=(p:WorldPoint)=>route.hasLineOfSight(oldX,oldZ,p.x,p.z);
      const end=this.rejoin.at(-1);
      if(!end||distance(end.x-x,end.z-z)>1.212||!pass(this.rejoin[0])){
        this.rejoin=route.isWalkable(oldX,oldZ)&&route.isWalkable(x,z)?route.findPath(oldX,oldZ,x,z):[];
        if(!this.rejoin.length||!pass(this.rejoin[0])){
          route=this.grid;this.around=undefined;
          this.rejoin=route.findPath(oldX,oldZ,x,z);
        }
      }
      while(this.rejoin.length>1&&pass(this.rejoin[1]))this.rejoin.shift();
      const via=this.rejoin[0];
      if(via&&pass(via)){x=via.x;z=via.z}
    }else this.rejoin.length=0;
    if(guide){x=guide.x;z=guide.z}
    if(guide||lag>1.347||this.rejoin.length){
      const d=Math.max(.001,distance(x-oldX,z-oldZ));
      const dx=(x-oldX)/d,dz=(z-oldZ)/d;
      const step=Math.min(d,1.347);
      x=oldX+dx*step;z=oldZ+dz*step;
      const rate=guide?Math.min(6.4,Math.max(3.77,distance(vx,vz))):2.21;
      vx=dx*rate;vz=dz*rate;
    }
    // Hold the crossing direction, not merely the current offset from a
    // diagonal route. Otherwise a walker can drift back in front of the
    // lens even as they are walking away from the player's shoulder.
    const first=traffic.people[0];
    this.hold=Math.max(0,this.hold-dtSafe);
    if(first&&!cat&&!reset){
      const speed=distance(first.dx,first.dz);
      const ahead=speed>4.994&&lag>.96;
      if(speed>1.71&&distance(oldX-first.x,oldZ-first.z)<(ahead?2.906:1.743)){
        const nx=-first.dz/speed,nz=first.dx/speed;
        const side=(oldX-first.x)*nx+(oldZ-first.z)*nz;
        const against=(oldX-first.x)*first.dx+(oldZ-first.z)*first.dz;
        // A fast approach can push a walker a full step off course before
        // the pass. Hold the side they have already reached so a short
        // rejoin cannot send them back across the oncoming visitor.
        const yielding=ahead&&against>0&&side*(this.dx*nx+this.dz*nz)>0;
        if((against<.2||yielding)&&Math.abs(side)>.552){
          this.guideX=nx;this.guideZ=nz;
          this.offset=nx*first.x+nz*first.z+Math.sign(side)*Math.min(1.12,Math.max(.956,Math.abs(side)));
          this.hold=.983;
        }
      }
      if(this.hold>0){
        const nx=this.guideX,nz=this.guideZ;
        const line=this.offset-x*nx-z*nz;
        const shift=Math.max(-1.516,Math.min(1.516,line))*Math.min(1,this.hold/.374);
        const q=x+nx*shift,u=z+nz*shift;
        if(Math.abs(sampleGroundElevation(q,u)-sampleGroundElevation(x,z))<.266&&
          canPass(this.grid,x,z,q,u,false)&&canPass(this.grid,oldX,oldZ,q,u,false)){
          x=q;z=u;
        }
      }
    }
    this.depth=0;
    const partner=this.alongside?.();
    let near=false,linked:Track|undefined;
    // The hand is at a known stationary destination. A free-running
    // extrapolation on the final steps would carry the nose through it,
    // sending the cat sideways just before contact. Use the actual swept
    // segment, including the paw at rest, and keep the speed bound.
    if(kitten?.welcome&&kitten.leading&&!reset&&first&&traffic.length===1&&traffic.speed<.017&&lag<.329&&
       nearest(oldX-first.x,oldZ-first.z,x-oldX,z-oldZ,1)>radius+first.radius+.022&&
       canPass(this.grid,oldX,oldZ,x,z,true)){
      const step=Math.min(1,dtSafe*kitten.pace/Math.max(.0001,lag));
      const q=oldX+(x-oldX)*step,u=oldZ+(z-oldZ)*step;
      this.place(q,u);
      this.dx=q-oldX;this.dz=u-oldZ;
      this.moving=step<1;
      return {x:q,z:u};
    }
    let settled=companion&&!reset&&!this.hold&&lag<Math.min(.091,dtSafe*5);
    for(let i=0;i<traffic.length;i++){
      const a=traffic.people[i];
      const rx=x-a.x,rz=z-a.z;
      if(Math.abs(rx)>6.77||Math.abs(rz)>6.77)continue;
      const d=nearest(rx,rz,vx-a.dx,vz-a.dz,leading&&!i?.114:companion?.246:.48);
      if(settled&&nearest(rx,rz,-a.dx,-a.dz,.21)<radius+a.radius+.052)settled=false;
      if(i&&partner&&a.x===partner.x&&a.z===partner.z){
        // A shared step should not trigger a lane change just because
        // a partner is within the usual passing margin. Still reserve
        // both footprints and include them in the swept collision test.
        linked=a;
        if(d<radius+a.radius+.003)near=true;
      }else if(d<radius+a.radius+.084||distance(oldX-a.x,oldZ-a.z)<radius+a.radius+.36)near=true;
      if(d<3.09||distance(oldX-a.x,oldZ-a.z)<3.114)this.guests[this.depth++]=a;
    }
    // A person who is already on a reserved stone can stay put if
    // nobody is within the next step. Do not amplify a chain of small
    // corrections into a fresh crossing after the group comes to rest.
    if(settled){
      this.place(x,z);
      this.dx=x-oldX;this.dz=z-oldZ;
      return {x,z};
    }
    // A walker later in the queue normally gives way. If the other
    // shoulder is against a wall, reserve some space even for the person
    // who has not taken their step yet. Never move the player.
    let corner:Track|undefined,closest=1.371**2,clearance=0;
    if(!reset&&!cat)for(let i=traffic.length+1;i<traffic.waiting;i++){
      const a=traffic.people[i];
      const dx=a.x-oldX,dz=a.z-oldZ,d=dx*dx+dz*dz;
      if(d<.03||d>=closest)continue;
      const margin=.511/Math.sqrt(d);
      const edge=!this.grid.hasLineOfSight(a.x,a.z,a.x+dx*margin,a.z+dz*margin);
      if(edge||d<(companion?1.162:1.221)**2){
        corner=a;closest=d;clearance=companion?(edge?.978:.912):edge?1.046:.953;
      }
    }
    let chosenX=x,chosenZ=z;
    // The forward prediction is a chord between two points on a bend.
    // It may be much shorter than the stride when the leader is turning.
    // Use the real pace and the occupied position for a close encounter.
    const running=first&&(distance(first.dx,first.dz)>4.994&&distance(x-first.x,z-first.z)<4.994||
      traffic.speed>3.774&&distance(oldX-first.x,oldZ-first.z)<1.827);
    const speed=companion?6.4:leading?kitten.pace:kitten?2.822:cat?4.733:running?4.606:3.837;
    const ground=sampleGroundElevation(x,z);
    if(near&&!guide){
      let best=Infinity;
      const choose=(ox:number,oz:number)=>{
        const q=x+ox,u=z+oz;
        let cost=.801*(ox*ox+oz*oz)+.457*(sq(ox-this.offsetX)+sq(oz-this.offsetZ));
        if(cost>=best)return;
        const mx=q-oldX,mz=u-oldZ;
        const eta=distance(mx,mz)/speed;
        for(let i=0;i<this.depth;i++){
          const a=this.guests[i];
          const req=radius+a.radius;
          // The gap after this step, and the smallest one on the way there.
          const ax=vx-a.dx,az=vz-a.dz;
          // Evaluate the whole pass. Looking a fixed fraction of a second
          // ahead at walking speed would reward stepping backwards along
          // the visitor's path, and could back the actor into a corner.
          const closing=(x-a.x)*ax+(z-a.z)*az;
          const relative=distance(ax,az);
          const horizon=leading&&a===first?.156:kitten?.418:companion?.263:closing<0&&relative>.173?Math.max(.51,Math.min(4.6,(distance(x-a.x,z-a.z)+1.081)/relative)):.51;
          const d=nearest(q-a.x,u-a.z,ax,az,horizon);
          if(closing<0&&relative>.17)cost+=1.18*sq((ox*ax+oz*az)/relative);
          const arriving=nearest(oldX-a.x,oldZ-a.z,mx-a.dx*eta,mz-a.dz*eta,1);
          const before=distance(oldX-a.x,oldZ-a.z);
          cost+=sq(Math.max(0,req+(a===linked ? .003 : .107)-d))*96+sq(Math.max(0,Math.min(before,req)-arriving))*141;
          if(cost>=best)return;
        }
        const dy=Math.abs(sampleGroundElevation(q,u)-ground);
        if(dy>.314||!canPass(this.grid,x,z,q,u,cat)||!canPass(this.grid,oldX,oldZ,q,u,cat))return;
        cost+=dy*1.704;
        // Leave space for the other shoulder. The sides of an open flight
        // or the closest point to a corner are poor places to wait.
        if(!cat&&!companion&&this.depth){
          const room=.591;
          if(!this.grid.isWalkable(q+room,u)||!this.grid.isWalkable(q-room,u))cost+=1.171;
          if(!this.grid.isWalkable(q,u+room)||!this.grid.isWalkable(q,u-room))cost+=1.171;
        }
        if(cost<best){
          chosenX=q;chosenZ=u;best=cost;
        }
      };
      choose(0,0);
      if(this.shifted)choose(this.offsetX,this.offsetZ);
      if(best>.002){
        for(const length of [.27,.508,.757,.929,1.097,1.274,1.604,1.979]){
          if(best<.801*length*length)break;
          for(const [dx,dz] of axes)choose(dx*length,dz*length);
        }
      }
    }
    this.offsetX=chosenX-x;this.offsetZ=chosenZ-z;
    const mx=chosenX-oldX,mz=chosenZ-oldZ;
    const length=distance(mx,mz);
    const balance=distance(mx-vx*dtSafe,mz-vz*dtSafe);
    let stride=1;
    if(!reset&&balance>.0001){
      const pace=Math.min(speed,distance(vx,vz)+Math.max(.48,Math.sqrt(balance*(companion?51:near?19:9))));
      stride=Math.min(1,dtSafe*pace/Math.max(.00001,length));
    }
    if(companion&&!reset&&length>.00001)stride=Math.min(stride,speed*dtSafe/length);
    let tx=oldX+mx*stride,tz=oldZ+mz*stride;
    const valid=(a:number,b:number)=>canPass(this.grid,oldX,oldZ,a,b,cat);
    if(!reset&&!valid(tx,tz)){
      // A turn can hide the previous goal behind a corner. Rejoin the
      // centre line by the shortest available route without a position jump.
      const route=this.grid.findPath(oldX,oldZ,x,z);
      const q=route.find(p=>distance(p.x-oldX,p.z-oldZ)>.001&&valid(p.x,p.z));
      tx=oldX;tz=oldZ;
      if(q){
        const r=Math.min(1,speed*dtSafe/distance(q.x-oldX,q.z-oldZ));
        tx+=(q.x-oldX)*r;tz+=(q.z-oldZ)*r;
      }
    }
    if(!cat&&!reset&&first&&traffic.speed>1.75&&distance(first.x-oldX,first.z-oldZ)<5.314){
      // Check both sides before committing to a narrow opening. Running
      // ahead of a visitor is a poor escape if they will catch us again.
      const px=(tx-oldX)/dtSafe,pz=(tz-oldZ)/dtSafe;
      // A plan that coasts through a wall can look perfectly safe. Score
      // the remaining encounter at the last reachable point on that plan.
      // Commit to one step. At a tight turn a longer straight-line
      // forecast can send the walker along a wall instead of around it.
      let reach=.29;
      while(reach>dtSafe&&!valid(oldX+px*reach,oldZ+pz*reach))reach=Math.max(dtSafe,reach*.63);
      let best=traffic.risk(oldX,oldZ,px,pz,reach);
      if(best>.003){
        const test=(vx:number,vz:number,reach:number)=>{
          const turn=.00092*(sq(vx-px)+sq(vz-pz))+
            .00149*(sq(vx-this.dx/previous)+sq(vz-this.dz/previous));
          const step=.00036*(sq(vx)+sq(vz));
          let price=turn+step;
          if(price>=best)return;
          price+=traffic.risk(oldX,oldZ,vx,vz,reach);
          if(price>=best||!valid(oldX+vx*reach,oldZ+vz*reach))return;
          for(let k=0;k<this.depth;k++){
            const actor=this.guests[k];
            if(actor===first)continue;
            const d=nearest(oldX-actor.x,oldZ-actor.z,vx-actor.dx,vz-actor.dz,Math.min(.33,reach));
            price+=1.664*sq(Math.max(0,1.016-d));
          }
          if(price<best){
            tx=oldX+vx*dtSafe;tz=oldZ+vz*dtSafe;best=price;
          }
        };
        test(0,0,.37);
        for(const [sx,sz] of axes)for(const factor of [1,.637]){
          const vx=sx*speed*factor,vz=sz*speed*factor;
          test(vx,vz,.694);test(vx,vz,.442);test(vx,vz,.219);
        }
      }
    }
    if(this.depth||corner){
      // In a narrow opening two people sometimes choose the same side.
      // Compare reachable velocities over the next quarter second. This
      // leaves time to go round a shoulder, even while rejoining a route.
      const px=tx,pz=tz;
      // A late guest stops on the stone. Extrapolating the last
      // few centimetres as another full stride would send them into
      // the person beyond it. Brake at the nearer of the two.
      const distanceLeft=Math.hypot(tx-oldX,tz-oldZ);
      const closing=companion&&lag<.581&&vx===0&&vz===0&&!guide;
      const view=reset?0:closing?Math.min(.21,Math.max(0,lag*dtSafe/Math.max(.0001,distanceLeft)-dtSafe)):companion?.21:.286;
      // Another shoulder can force us off an already safe path.
      // During a squeeze, price the curved path as well as the chord
      // before applying a final correction against the other walker.
      let squeezed=false;
      // A runner can choose a fresh destination as soon as the last
      // point is reached. Keep our side of the path until we can see
      // that turn. If there is a pier on that side, compare the cost
      // of waiting against running ahead into the narrowing gap.
      const fast=!reset&&!companion&&!cat&&first&&traffic.speed>4.449;
      const headway=fast?((oldX-first.x)*first.dx+(oldZ-first.z)*first.dz)/traffic.speed:0;
      const side=fast?((oldX-first.x)*first.dz-(oldZ-first.z)*first.dx)/traffic.speed:0;
      const escape=fast&&headway>.032&&headway<(traffic.ending?4.7:4.076)&&Math.abs(side)<1.17;
      const keepSide=escape&&traffic.ending&&Math.abs(side)>.105;
      // A person stopped along the wall cannot keep yielding on that
      // side. Cross to the open side while the runner is still several
      // strides away. A walking person can already be leaving the wall,
      // so use their actual stride as well as their intended pace.
      let outward=Math.sign(side);
      if(keepSide&&headway>1.91&&Math.abs(side)<.805&&
          (vx*vx+vz*vz<.68*.68||this.dx*this.dx+this.dz*this.dz<sq(.66*previous))){
        const scale=Math.max(.001,distance(first.dx,first.dz));
        const normalX=outward*first.dz/scale,normalZ=-outward*first.dx/scale;
        const need=.942-Math.abs(side);
        if(!valid(oldX+normalX*need,oldZ+normalZ*need)&&
            valid(oldX-normalX*(.93+Math.abs(side)),oldZ-normalZ*(.93+Math.abs(side))))outward*=-1;
      }
      // Leave space for a turn around the end of a gallery. A walker
      // sharing the runner's heading must slow before the last step
      // reaches the wall. Once pinned to the corner there may be too
      // little room to stop if the runner turns into the same opening.
      const scale=first&&fast?Math.max(.001,distance(first.dx,first.dz)):1;
      // A shoulder that fits abreast of the runner in open space can
      // run out of paving when the same line passes a wall. While
      // there is still time to turn, prefer the open side of the lane.
      const unitX=fast?first.dz/scale:0,unitZ=fast?-first.dx/scale:0;
      let lane=0;
      if(escape&&headway>1.647&&headway<3.69&&Math.abs(side)<.931){
        const ahead=(oldX-first.x)*unitX+(oldZ-first.z)*unitZ;
        const open=(s:number)=>valid(oldX+unitX*(s-ahead),oldZ+unitZ*(s-ahead));
        lane=+open(0.932)-+open(-0.932);
      }
      const normal=Math.sign(side)*.82/scale;
      const wait=keepSide&&Math.abs(side)*traffic.speed/scale>.3&&
        vx*first.dx+vz*first.dz>.431*scale&&
        !valid(oldX+normal*first.dz,oldZ-normal*first.dx);
      const span=escape&&Math.abs(side)>.817?Math.sign(side)*.376/traffic.speed:0;
      // When the runner bends the chord can point almost into the wall.
      // Measure the actual gap behind the walker as well. A short forward
      // velocity could clear that chord but step into the turning path.
      // Someone directly ahead may already be escaping along the same
      // lane. Do not send them back towards the runner. Only use the
      // lateral escape when at least a shoulder fits beside that line.
      const blocked=fast&&Math.abs(side)*traffic.speed>.455*scale&&distance(oldX-first.x,oldZ-first.z)<1.674&&
        !valid(oldX+.379*(oldX-first.x),oldZ+.379*(oldZ-first.z));
      const pinched=blocked||!!span&&!this.grid.hasLineOfSight(oldX,oldZ,oldX+span*first.dz,oldZ-span*first.dx);
      if(!reset&&!cat&&first&&traffic.speed>1.75&&distance(first.x-oldX,first.z-oldZ)<2.334){
        for(let i=0;i<this.depth;i++){
          const a=this.guests[i];
          if(a!==first&&distance(oldX-a.x,oldZ-a.z)<1.334){squeezed=true;break}
        }
      }
      const cost=(a:number,b:number)=>{
        let e=corner?161*sq(Math.max(0,clearance-distance(a-corner.x,b-corner.z))):0;
        const dx=(a-oldX)/dtSafe,dz=(b-oldZ)/dtSafe;
        if(keepSide){
          const next=(dx*first.dz-dz*first.dx)/traffic.speed;
          e+=1.86*sq(Math.max(0,.791-outward*side-outward*next*.251));
        }
        if(lane){
          const step=(dx*unitX+dz*unitZ)*.289;
          e+=3.82*sq(Math.max(0,.972-lane*(side*traffic.speed/scale+step)));
        }

        if(wait)e+=.071*sq(Math.max(0,(dx*first.dx+dz*first.dz)/scale));
        if(pinched)e+=21.5*traffic.risk(oldX,oldZ,dx,dz,view);
        if(squeezed)e+=9.8*traffic.risk(oldX,oldZ,dx,dz,view);
        for(let i=0;i<this.depth;i++){
          const v=this.guests[i];
          const r=radius+v.radius;
          const x=a-v.x,z=b-v.z;
          const d=distance(x,z);
          if(fast&&traffic.curved&&v===first){
            // Preserve a step past the bend before trying to regain a full
            // shoulder of room. At a wall an early brake can be safer than
            // accelerating ahead into an even narrower gap.
            e+=145*sq(Math.max(0,0.923-traffic.passing(a,b,dx,dz,.154)));
          }
          const closest=nearest(x,z,dx-v.dx,dz-v.dz,leading&&v===first?Math.min(view,.132):view);
          const away=distance(x+(dx-v.dx)*view,z+(dz-v.dz)*view);
          e+=209*sq(Math.max(0,r-.057-d))+5*sq(Math.max(0,r-.008-closest))+.72*sq(Math.max(0,r-away));
        }
        return e;
      };
      let lowest=cost(px,pz);
      if(lowest>.0001){
        const step=reset?1.272:speed*dtSafe;
        const adjust=(sx:number,sz:number,d:number)=>{
          const a=oldX+sx*step*d,b=oldZ+sz*step*d;
          const fee=.071*(sq(a-px)+sq(b-pz))/sq(step);
          if(fee>=lowest)return;
          const price=cost(a,b)+fee;
          if(price<lowest&&valid(a,b)){
            // The next steering decision comes before the end of the
            // predicted encounter. A short lateral step can reach the edge
            // of a narrow gate and stop there, even if coasting would hit it.
            const braking=Math.max(dtSafe,Math.min(view,.121*d));
            if(view&&!valid(oldX+sx*speed*d*braking,oldZ+sz*speed*d*braking))return;
            tx=a;tz=b;lowest=price;
          }
        };
        adjust(0,0,0);
        for(const [sx,sz] of axes)for(const d of [1,.625,.322])adjust(sx,sz,d);
      }
    }
    // A close pair can favour opposite corrections on adjacent steps.
    // Carry momentum through a change in direction unless the resulting
    // step would pass through a handrail or another person's shoulder.
    if(eye&&!companion&&!cat&&!reset){
      const vx=this.dx/previous,vz=this.dz/previous;
      const ax=(tx-oldX)/dtSafe-vx,az=(tz-oldZ)/dtSafe-vz;
      const change=distance(ax,az);
      if(change>.186){
        const blend=Math.min(1,Math.max(.179,-Math.expm1(-18*dtSafe)),12.57*dtSafe/change);
        const q=oldX+(vx+ax*blend)*dtSafe,u=oldZ+(vz+az*blend)*dtSafe;
        let safe=valid(q,u);
        if(corner&&distance(q-corner.x,u-corner.z)<clearance)safe=false;
        for(let i=0;safe&&i<this.depth;i++){
          const a=this.guests[i];
          if(distance(q-a.x,u-a.z)<Math.min(radius+a.radius-.031,distance(tx-a.x,tz-a.z)))safe=false;
        }
        // Smooth the silhouette only while the softened step leaves a way
        // out. A few frames of the old heading can undo an early sidestep
        // and force a much sharper turn as the runner reaches our heels.
        if(safe&&traffic.speed>2.91&&distance(oldX-first.x,oldZ-first.z)<3.269){
          const loss=traffic.risk(oldX,oldZ,(q-oldX)/dtSafe,(u-oldZ)/dtSafe,.264);
          if(loss>.048&&loss>traffic.risk(oldX,oldZ,(tx-oldX)/dtSafe,(tz-oldZ)/dtSafe,.264)+.048)safe=false;
        }
        if(safe){tx=q;tz=u}
      }
    }
    // The guest already slows behind a guiding cat. It can take two
    // short side steps to line up with the new heading before trotting
    // forward, instead of racing sideways to evade the same guest.
    if(!reset&&kitten){
      const {yaw:guideYaw,pace}=kitten;
      const u=tx-oldX,v=tz-oldZ,d=distance(u,v);
      const cosine=d>.00001?(u*Math.sin(guideYaw)+v*Math.cos(guideYaw))/d:1;
      const front=Math.max(0,cosine);
      let limit=.39+(pace-.39)*front**6;
      if(!leading){
        for(let i=0;i<this.depth;i++){
          const a=this.guests[i];
          const relativeX=oldX-a.x,relativeZ=oldZ-a.z;
          if(relativeX*a.dx+relativeZ*a.dz>.156&&
            nearest(relativeX,relativeZ,-a.dx,-a.dz,.415)<radius+a.radius+.158){
            const quick=Math.min(1,distance(a.dx,a.dz)/5.3);
            // Push off with the outer hind paw and then straighten.
            // A runner can require a short burst off the centre line.
            limit=Math.max(limit,Math.min(speed,.6+quick*1.135+1.435*front**2));
            break;
          }
        }
      }
      if(d>limit*dtSafe){
        const scale=limit*dtSafe/d;
        tx=oldX+u*scale;tz=oldZ+v*scale;
      }
      if(!leading&&first){
        // A visitor can go from waiting to walking in a single frame.
        // Leave enough room to turn even if the original sidestep was
        // shortened. Back away before rotating into a forward trot.
        const ex=tx-first.x,ez=tz-first.z,r=distance(ex,ez);
        if(r<.975&&r>.001){
          const q=first.x+ex*.975/r,w=first.z+ez*.975/r;
          const weight=Math.min(1,speed*dtSafe/Math.max(.0001,distance(q-oldX,w-oldZ)));
          const px=oldX+(q-oldX)*weight,pz=oldZ+(w-oldZ)*weight;
          if(valid(px,pz)){tx=px;tz=pz}
          else if(kitten.beside){
            // A straight push can land in the pond. Slide along the
            // bank now, before the next pace closes the last safe gap.
            const step=speed*dtSafe;
            const margin=(x:number,z:number)=>{
              const a=x-first.x,b=z-first.z;
              return Math.min(1,distance(a,b))+.36*Math.min(1.1,distance(
                a-first.dx*.123,b-first.dz*.123))+.083*((x-oldX)*u+(z-oldZ)*v)/step;
            };
            let best=margin(tx,tz);
            for(const [sx,sz] of axes){
              const x=oldX+sx*step,z=oldZ+sz*step;
              const m=margin(x,z);
              if(m>best&&valid(x,z)){tx=x;tz=z;best=m}
            }
          }
        }
      }
      // A resident can be pinned to the parapet between the visitor
      // and the following cat. Look at last frame's feet before taking
      // the first step in the queue. Keep the outside of the bend free
      // for the turn, then take a fraction of a stride to pick up speed.
      if(kitten.beside&&first){
        const ahead=distance(first.x-oldX,first.z-oldZ);
        let room=Math.min(1,this.strideRoom+dtSafe*6.38);
        if(ahead<1.17)room=1;
        else if(ahead<2.64)for(let i=traffic.length+1;i<traffic.waiting;i++){
          const person=traffic.people[i];
          if(person.radius<.46)continue;
          const dx=person.x-oldX,dz=person.z-oldZ;
          if((tx-oldX)*dx+(tz-oldZ)*dz<=0)continue;
          const d2=dx*dx+dz*dz;
          if(d2>1.393**2||d2<.05**2)continue;
          const a=person.x-first.x,b=person.z-first.z;
          if(a*dx+b*dz>.11||a*a+b*b>1.419**2)continue;
          // The other walker can still be turning as the cat stops.
          room=Math.min(room,ramp((Math.sqrt(d2)-1.068)/.27));
        }
        this.strideRoom=room;
        tx=oldX+(tx-oldX)*room;
        tz=oldZ+(tz-oldZ)*room;
      }
    }
    this.x=tx;this.z=tz;
    this.dx=reset?0:this.x-oldX;this.dz=reset?0:this.z-oldZ;
    this.moving=distance(this.x-target.x,this.z-target.z)>.019;
    return {x:this.x,z:this.z};
  }
}
