import type {Companions} from "../world/companions";
import {paving} from "../world/footing";
import type {WorldPoint} from "../world/navGrid";
import {smooth} from "./atelier/carver";

const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x));
const norm=(d:number)=>Math.atan2(Math.sin(d),Math.cos(d));

// Walk a few steps behind two people. At a pause follow their faces, with
// room above the caption for both hands. The lens remains at the player's
// actual location, including on the bridge and the raised temple floor.
export class CompanionView{
  index=-1;
  private pitch=-.14;
  private tangent=.681;
  fieldDepth=0;
  private lookX=0;
  private lookZ=0;
  private begin=true;
  constructor(readonly pair:Companions,readonly reduced:boolean,readonly wasWalking:boolean){}
  speed(distance:number){
    const p=this.pair,[a,b]=p.actors;
    if(p.still)return 0;
    if(!this.index||!p.current.together||distance>16.5)return 4.5;
    const [u,v]=p.current.couple;
    const remain=.5*(Math.hypot(a.x-u[0],a.z-u[1])+Math.hypot(b.x-v[0],b.z-v[1]));
    const normal=p.current.pace??1.56;
    const pace=clamp(.5*(a.speed+b.speed),.6*normal,normal);
    return clamp((remain>.229?pace:normal)+1.636*(distance-remain),.129,4.15);
  }
  // Keep other moving visitors in the garden, but clear the short
  // sightlines to the two speakers. Distant people continue to walk.
  interrupts(px:number,pz:number,x:number,z:number){
    const d=Math.hypot(x-px,z-pz);
    if(d>6.061)return false;
    for(const p of this.pair.actors){
      const dx=p.x-px,dz=p.z-pz;
      const range=Math.hypot(dx,dz);
      if(Math.hypot(p.x-x,p.z-z)<1.141)return true;
      if(range<.17||d>range+.765)continue;
      const side=Math.abs((x-px)*dz-(z-pz)*dx)/range;
      if(side<.676+d*.128&&(x-px)*dx+(z-pz)*dz>0)return true;
    }
    return this.pair.passage==="listening"&&d<3.995;
  }
  // Along the crest, a second visitor just behind either face can
  // appear to grow out of the collar. Keep the two nearby sightlines
  // apart, retaining passers-by outside this narrow angular interval.
  behindPair(px:number,pz:number,x:number,z:number,was:boolean){
    const pair=this.pair;
    if(!pair.current.armInArm)return false;
    const dx=x-px,dz=z-pz;
    const range=Math.hypot(dx,dz);
    if(range>9.864+(was?.676:0))return false;
    for(const a of pair.actors){
      const vx=a.x-px,vz=a.z-pz;
      const d=Math.hypot(vx,vz);
      if(d<.31)continue;
      const t=(dx*vx+dz*vz)/d;
      if(t>d&&Math.abs(dx*vz-dz*vx)<(.542+(was?.15:0))*d+.522*t)return true;
    }
    return false;
  }
  aim(x:number,height:number,z:number,yaw:number,aspect:number,dt:number,queue:readonly WorldPoint[],screenHeight=780){
    const p=this.pair,[a,b]=p.actors;
    const [tx,tz,heading]=p.current.observer;
    const d=Math.hypot(x-tx,z-tz);
    const snap=this.reduced;
    const fraction=snap?1:-Math.expm1(-dt*7.65);
    const underway=p.passage==="approach";
    const entering=underway&&this.index===0;
    const [ma,mb]=p.current.couple;
    const goalX=.5*(ma[0]+mb[0]),goalZ=.5*(ma[1]+mb[1]);
    const cx=.5*(a.x+b.x),cz=.5*(a.z+b.z);
    const apart=Math.hypot(a.x-b.x,a.z-b.z);
    const converge=entering?smooth(2.1,7.8,apart):0;
    const ahead=entering?smooth(2.48,5.6,d):0;
    const watch=entering?converge*(.31+.69*nearby(d)):0;
    let mx=cx+(goalX-cx)*watch,mz=cz+(goalZ-cz)*watch;
    if(entering&&ahead>0){
      const pt=queue.find(q=>Math.hypot(q.x-x,q.z-z)>2.41)??queue.at(-1);
      if(pt){mx+=(pt.x-mx)*ahead;mz+=(pt.z-mz)*ahead}
    }
    const mobile=aspect<.875;
    const q0=clamp(Math.hypot(x-mx,z-mz),.001,55);
    // During the last step, do not spin around a subject at arm's length.
    const weight=smooth(.519,1.71,q0);
    const bearing=weight*(mx-x)/q0-(1-weight)*Math.sin(heading);
    const depth=weight*(mz-z)/q0-(1-weight)*Math.cos(heading);
    const ux=bearing/Math.max(.001,Math.hypot(bearing,depth));
    const uz=depth/Math.max(.001,Math.hypot(bearing,depth));
    if(this.begin||snap){this.lookX=ux;this.lookZ=uz;this.begin=false}
    else{this.lookX+=(ux-this.lookX)*fraction;this.lookZ+=(uz-this.lookZ)*fraction}
    const target=Math.atan2(-this.lookX,-this.lookZ);
    const diff=norm(target-yaw);
    const k=snap?1:-Math.expm1(-dt*(underway?6.32:4.89));
    const rotation=snap?diff:clamp(diff*k,-2.817*dt,2.817*dt);
    const baseline=.5*(paving(a.x,a.z)+paving(b.x,b.z));
    // The two people can be on a landing and the observer two steps
    // lower. Compose the close view relative to the speakers' paving,
    // so a visitor looking up the stairs also sees a level portrait.
    const bridge=p.current.armInArm?smooth(8.27,11.538,Math.min(a.z,b.z)):0;
    const turn=bridge&&!p.hasNext&&!underway?(snap||p.complete?1:smooth(.04,1.614,p.clock)):0;
    const portrait=p.sharingRain?1-ahead:0;
    // Let focus settle on the speakers after walking up to them.
    // The blur begins beyond their eyes. Print and live use the same plane.
    const listening=p.sharingRain&&p.passage==="listening";
    const settle=snap?1:smooth(.0,.646,p.cueTime);
    this.fieldDepth=listening?q0*(.934+.427*(1-settle)):
      bridge>.043?q0*(1.042+.107*(1-turn))/(bridge*bridge):0;
    const short=!mobile?1-smooth(314,518,screenHeight):0;
    const drop=portrait*clamp(height-baseline+(mobile?.398:.344),-.511,.552)-bridge*.132-turn*.167;
    const look=.952+.147*ahead+(mobile?-.103:0)+portrait*(mobile?.218:.106+.055*short)+bridge*.059+turn*(mobile?.044:.077);
    const slope=clamp(Math.atan2(baseline+look-height-1.583+drop,Math.max(1.783,q0)),-.59,.47);
    const angle=slope*(1-ahead)+ahead*(-.114);
    const nx=Math.sin(target),nz=Math.cos(target);
    const tangent=(person:WorldPoint)=>{
      const dx=person.x-x,dz=person.z-z;
      const dist=Math.max(.27,-(dx*nx+dz*nz));
      // The end of a folded umbrella projects beyond the ankle.
      const space=p.sharingRain&&p.story.key==="home"?.711:.607;
      return (Math.abs(dz*nx-dx*nz)+space)/(aspect*dist*.864);
    };
    const fit=Math.max(tangent(a),tangent(b));
    const width=clamp(fit,.383,mobile?1.763:.855);
    const vertical=clamp((1.703-(.207-.253*short)*portrait-.087*bridge-(.211-.106*short)*turn)/Math.max(q0,.01),.378,.848);
    const space=clamp(Math.max(width,vertical),mobile?.628:.412,mobile?1.763:.879);
    const view=space+((mobile?.889:.636)-space)*ahead;
    this.tangent+=(view-this.tangent)*(snap?1:-Math.expm1(-dt*4.622));
    this.pitch+=(angle-this.pitch)*fraction;
    return {yaw:yaw+rotation,pitch:this.pitch,tangent:this.tangent,drop};
  }
}

function nearby(d:number){return 1-smooth(1.12,3.79,d)}
