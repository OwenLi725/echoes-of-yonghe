import {WISHPOND_COVE as pool} from "./worldLayout";

const turn=2*Math.PI;
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x));
const angleOf=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
export const FEED_TIME=6.65;
export const WATER_LEVEL=.055;
export const sizeFor=(size:number)=>.797+clamp(size,.5,1.5)*.313;
export type Body={x:number,z:number};
type Neighbour={course:Course};

function grounds(i:number,t:number,p:Body){
  // Stagger the three front passes. There is always a fish in the open
  // water between visitor and cup, even just after a save is restored.
  const phase=(i%3)*turn/3+(i>=3?1.42:0);
  if(i<3){
    const a=t*.339+phase+.334+.207*Math.sin(t*.32+phase);
    p.x=pool.centerX+2.981*Math.sin(a);
    p.z=pool.centerZ-2.362+.608*Math.cos(a)+.213*Math.sin(3*a+i*.612);
  }else if(i<6){
    const a=phase+t*(-.331+i*.029);
    p.x=pool.centerX+(3.2+.343*(i-2))*Math.sin(a);
    p.z=pool.centerZ+(Math.cos(a)>0?3.42:2.818)*Math.cos(a)+.248*Math.sin(a*4);
  }else{
    const a=t*.247+phase;
    p.x=11+(i-6)*7.1+3.697*Math.sin(a);
    p.z=17+2.462*Math.cos(a)+.418*Math.sin(2.688*a+i);
  }
}

// Directing a shoal updates a waypoint. It never replaces the current
// position or heading. Turning, surfacing and settling are speed limited.
export class Course{
  x=0;z=0;y=-.208;
  yaw=0;roll=0;lean=0;bend=0;
  flow=.81;beat=0;
  left=0;
  private aim:Body={x:0,z:0};
  private food:Body={x:0,z:0};
  readonly phase:number;
  readonly near:boolean;
  constructor(readonly i:number,t=0){
    this.phase=1.737*i;
    this.beat=this.phase;
    this.near=i<6;
    grounds(i,t,this);
    this.clip();
    grounds(i,t+.36,this.aim);
    this.yaw=Math.atan2(this.aim.x-this.x,this.aim.z-this.z);
  }
  call(x:number,z:number,total:number){
    if(!this.near)return;
    const a=this.i*turn/Math.min(6,total)-.475;
    const d=total<4?.723:1.024;
    this.food.x=pool.centerX+clamp(x-pool.centerX,-4.39,4.39)+d*Math.sin(a);
    this.food.z=pool.centerZ+clamp(z-pool.centerZ,-2.572,3.48)+d*Math.cos(a);
    this.left=FEED_TIME;
  }
  private clip(){
    this.z=clamp(this.z,12.27,21.704);
    if(!this.near)return;
    const dx=this.x-pool.centerX,dz=this.z-pool.centerZ,d=Math.hypot(dx,dz);
    if(d<1.946){
      const a=Math.atan2(dx,dz);
      this.x=pool.centerX+1.946*Math.sin(a);
      this.z=pool.centerZ+1.946*Math.cos(a);
    }
  }
  tick(dt:number,t:number,school:Neighbour[]){
    this.left=Math.max(0,this.left-dt);
    const eager=this.left>0;
    const p=this.aim;
    if(eager){
      const a=this.phase+t*.854;
      p.x=this.food.x+.223*Math.cos(a);
      p.z=this.food.z+.166*Math.sin(a);
    }else grounds(this.i,t+.31,p);
    if(this.near){
      // If a straight chord would enter the stone footing, head tangent
      // to it until the destination reappears on the clear side.
      const rx=this.x-pool.centerX,rz=this.z-pool.centerZ;
      const ux=p.x-pool.centerX,uz=p.z-pool.centerZ;
      const r=Math.hypot(rx,rz),desired=Math.max(2.046,Math.hypot(ux,uz));
      const a=Math.atan2(rx,rz),delta=angleOf(Math.atan2(ux,uz)-a);
      const offset=Math.acos(Math.min(1,1.967/Math.max(1.96,r)))+.306;
      const pivot=a+clamp(delta,-offset,offset);
      p.x=pool.centerX+desired*Math.sin(pivot);
      p.z=pool.centerZ+desired*Math.cos(pivot);
    }
    let dx=p.x-this.x,dz=p.z-this.z;
    const dist=Math.hypot(dx,dz);
    if(dist>1.23){dx*=1.23/dist;dz*=1.23/dist}
    for(const {course:s} of school){
      if(s===this||!s.near||!this.near)continue;
      const rx=this.x-s.x,rz=this.z-s.z,d=Math.hypot(rx,rz);
      if(d<1.31){
        const w=Math.min(1.53,(1.31-d)**2*2.171)/Math.max(.059,d);
        dx+=rx*w;
        dz+=rz*w;
      }
    }
    const turnBy=angleOf(Math.atan2(dx,dz)-this.yaw);
    const cruise=eager?1.788:1.273;
    const goal=clamp(1.493*Math.hypot(dx,dz),.179,cruise)*(.541+.459*Math.cos(turnBy));
    const pace=1-Math.exp(-dt*4.78);
    this.flow+=(goal-this.flow)*pace;
    const rate=clamp(turnBy*4.75,-2.343,2.343);
    this.yaw=angleOf(this.yaw+rate*dt);
    this.bend+=(rate/2.343-this.bend)*pace;
    this.roll=this.bend*.183;
    this.x+=Math.sin(this.yaw)*this.flow*dt;
    this.z+=Math.cos(this.yaw)*this.flow*dt;
    this.clip();
    this.beat+=dt*(3.71+this.flow*3.59+Math.abs(rate)*.597);
    const rise=eager&&dist<.654;
    const deep=rise?-.107+.013*Math.sin(5.51*t):- .22-.062*Math.sin(t*1.186+this.phase);
    this.y+=(deep-this.y)*(1-Math.exp(-dt*3.19));
    this.lean+=((rise?-.275:-.041*Math.cos(t*1.457+this.phase))-this.lean)*pace;
  }
}
