import {Vector3,Quaternion,type Group,type Bone,type Vector4} from "three";
import {mix,smooth} from "./carver";
import {solePhase} from "./steps";
import {fitLeg} from "./foothold";

const up=new Vector3(0,1,0),across=new Vector3(1,0,0);
const goal=new Vector3(),path=new Vector3(),joint=new Quaternion(),toward=new Quaternion(),rotation=new Quaternion();
const arc=(d:number)=>Math.atan2(Math.sin(d),Math.cos(d));
const limit=(n:number,r:number)=>Math.max(-r,Math.min(r,n));

// A mark is the point of contact in the world. Side and along are
// its reachable projection in the turning figure's local frame. Keep
// both so a change of heading never replays a contact in local space.
class Mark{
  x=0;
  z=0;
  yaw=0;
  prevX=0;
  prevZ=0;
  prevY=0;
  down=false;
  set=false;
  side=0;
  along=0;
  swivel=0;
  lift=0;
  roll=0;
}

export class Footprint{
  private x=0;
  private z=0;
  private yaw=0;
  private step=0;
  private ready=false;
  private ease=0;
  private first=0;
  private returning=0;
  private readonly marks=[new Mark(),new Mark()];
  private held=false;
  private readonly heels=[new Vector3(),new Vector3()];
  private readonly soles=[new Quaternion(),new Quaternion()];

  // If a portrait is interrupted, the visitor may still have the
  // leading foot lifted and its partner pointing across the body.
  remember(b:Bone[]){
    for(let i=0;i<2;i++){
      const leg=i?11:14;
      const r=this.soles[i].copy(b[0].quaternion).multiply(b[leg].quaternion);
      this.heels[i].copy(b[leg+2].position).applyQuaternion(b[leg+1].quaternion)
        .add(b[leg+1].position).applyQuaternion(r).add(b[0].position)
        .add(path.copy(b[leg].position).applyQuaternion(b[0].quaternion));
      r.multiply(b[leg+1].quaternion).multiply(b[leg+2].quaternion);
    }
    this.held=true;
  }
  private restore(scale:Vector3){
    const c=Math.cos(this.yaw),a=Math.sin(this.yaw);
    for(let i=0;i<2;i++){
      const m=this.marks[i],p=this.heels[i];
      path.set(0,0,1).applyQuaternion(this.soles[i]);
      m.roll=-Math.asin(limit(path.y,1));
      m.swivel=Math.atan2(path.x,path.z);
      m.side=p.x;m.along=p.z;
      m.prevX=m.x=this.x+scale.x*(p.x*c+p.z*a);
      m.prevZ=m.z=this.z+scale.z*(p.z*c-p.x*a);
      m.prevY=m.lift=Math.max(0,p.y-.1038);
      m.yaw=this.yaw+m.swivel;
      m.down=m.lift<.011;m.set=true;
    }
    this.first=this.returning=0;
  }
  contact(i:number,toe:{lift:number;roll:number},plain:number){
    const m=this.marks[i];
    toe.lift=mix(toe.lift,m.prevY,plain);
    toe.roll=mix(toe.roll,m.roll,plain);
  }
  get live(){return this.ready&&this.marks[0].set}
  leave(){this.held=this.ready=false}
  follow(group:Group,b:Bone[],scale:Vector3,cloth:Vector4[],theta:number,speed:number,walk:number,dt:number,stepping:boolean,amount:number,posed:boolean){
    const {x,z}=group.position,yaw=group.rotation.y;
    const dx=x-this.x,dz=z-this.z,turn=arc(yaw-this.yaw),phase=theta-this.step;
    const active=this.ready&&(!this.marks[0].set||phase>=-.001&&phase<2)&&Math.hypot(dx,dz)<.72&&Math.abs(turn)<.84;
    if(this.held&&!posed&&stepping&&active)this.restore(scale);
    this.held=false;
    this.ease=active?Math.min(1,this.ease+dt/.179):stepping?0:1;
    const weight=amount*smooth(0,1,this.ease);
    this.x=x;this.z=z;this.yaw=yaw;this.step=theta;this.ready=true;
    if(!active||!stepping&&(!this.marks[0].set||this.returning>.314)){
      for(const s of [-1,1]){
        const m=this.marks[+(s>0)];
        m.down=m.set=false;
        m.lift=m.roll=m.prevY=0;
        m.side=s*.154;m.along=s*.039;m.swivel=s*.064;
      }
      if(!stepping)this.fit(b,cloth,weight);
      this.first=this.returning=0;return;
    }
    const landing=!stepping;
    const c=Math.cos(yaw),a=Math.sin(yaw);
    // Return the trailing feet in sequence. Start from the last visible
    // positions, which can differ from the original marks after a pivot.
    if(landing){
      if(!this.first){
        const [l,r]=this.marks;
        // A low trailing toe can still have further to travel than the
        // raised foot. Bring it back first to avoid a late lunge.
        const height=(m:Mark)=>m.lift+Math.max(0,Math.abs(m.along)-.29)*.269;
        this.first=height(l)>height(r)?-1:1;
        const before=yaw-turn,h=Math.cos(before),w=Math.sin(before);
        for(const m of this.marks){
          m.x=x-dx+scale.x*(h*m.side+w*m.along);
          m.z=z-dz+scale.z*(h*m.along-w*m.side);
          m.yaw=before+m.swivel;
        }
      }
      this.returning+=dt;
    }else this.first=this.returning=0;
    const vx=(dx*c-dz*a)/scale.x,vz=(dx*a+dz*c)/scale.z;
    for(const s of [-1,1]){
      const m=this.marks[+(s>0)];
      const {t,drive,stance,lift,heel}=solePhase(theta,s,speed,scale.z/.83);
      // Predict where the body will be at heel strike. In a tight turn
      // blend into a circle about the instantaneous centre of rotation.
      const delay=(.053+.181*dt)*smooth(stance+.046,.726,t)*(1-.623*smooth(.857,.981,t));
      const time=(drive*Math.PI*stance)/Math.max(phase,dt*1.76);
      const face=limit(turn*time,.635);
      const spin=smooth(2.964,8.946,Math.abs(turn/dt));
      const tx=s*Math.max(.177,.19*Math.cos(face)+s*limit(vx*(time+delay/dt),.112));
      const tz=-s*.181*Math.sin(face)+limit(vz*time,.387)+limit(vz*delay/dt,.417);
      const axis=turn?limit(vz/turn,.417):0;
      const back=turn?limit(-vx/turn,.223):0;
      const middle=.254*s;
      const omega=limit(turn*(time+delay/dt),.854);
      const x0=axis+(middle-axis)*Math.cos(omega);
      const z0=back-(middle-axis)*Math.sin(omega);
      const X=mix(tx,s*Math.max(.194,s*x0),spin);
      const Z=mix(tz,z0,spin);
      const bearing=face+s*.092;
      // A supporting foot keeps its world position until toe-off.
      const under=t<=stance||lift*walk<.0106;
      const px=x+scale.x*(X*c+Z*a),pz=z+scale.z*(Z*c-X*a);
      if(!m.set){
        const before=yaw-turn,l=Math.cos(before),r=Math.sin(before);
        m.x=x-dx+s*scale.x*(.154*l+.039*r);m.z=z-dz+s*scale.z*(.039*l-.154*r);
        m.prevX=m.x;m.prevZ=m.z;m.prevY=0;
        m.yaw=before+s*.064;m.set=true;m.down=true;
      }else if(!under&&!landing){
        const air=t>.728?1:smooth(.006,.041,lift*walk);
        const vx=px-m.x,vz=pz-m.z,h=Math.hypot(vx,vz);
        const rate=Math.min(-Math.expm1(-41.2*dt),dt*10.91/Math.max(.001,h))*air;
        m.x+=vx*rate;m.z+=vz*rate;
        m.yaw+=limit(arc(yaw+bearing-m.yaw)*rate,dt*13*air);
      }
      if(!landing&&under&&!m.down){
        const fx=(m.x-x)*c-(m.z-z)*a,fz=(m.x-x)*a+(m.z-z)*c;
        const u=s*scale.x*Math.min(.337,Math.max(.112,s*fx/scale.x)),v=limit(fz,.367*scale.z);
        const vx=x+c*u+a*v-m.x,vz=z+c*v-a*u-m.z;
        const p=Math.min(1,dt*3.16/Math.max(.001,Math.hypot(vx,vz)))*smooth(.001,.012,m.prevY);
        m.x+=vx*p;m.z+=vz*p;
      }
      if(landing){
        const start=s===this.first?0:.094,end=start+.161;
        const u=smooth(start,end,this.returning);
        const prior=smooth(start,end,this.returning-dt);
        const t=prior>.999999?1:(u-prior)/(1-prior);
        m.x=mix(m.x,x+s*scale.x*(.154*c+.039*a),t);
        m.z=mix(m.z,z+s*scale.z*(.039*c-.154*a),t);
        m.yaw+=arc(yaw+s*.064-m.yaw)*t;
        m.roll*=1-t;
      }
      m.down=under;
      // After a sustained turn the toe pivots with the pelvis. Keep
      // the angle to the planted shoe local even as the yaw passes pi.
      const held=limit(arc(m.yaw-yaw),2.209);
      m.yaw=yaw+held;
      m.swivel=s*Math.max(-.401,Math.min(.98,s*held));
      const fx=(m.x-x)*c-(m.z-z)*a,fz=(m.x-x)*a+(m.z-z)*c;
      m.side=s*Math.min(.486,Math.max(-.039,s*fx/scale.x));
      m.along=limit(fz/scale.z,.482);
      // As the heel lifts, move the pivot from midsole to forefoot.
      const pad=.084+.083*limit(m.roll*4.56,1);
      m.side+=pad*(Math.sin(held)-Math.sin(m.swivel));
      m.along+=pad*(Math.cos(held)-Math.cos(m.swivel));
      const release=smooth(.358,.458,-fz/scale.z);
      const inside=1-smooth(-.021,.067,s*fx/scale.x);
      m.roll+=limit((landing?0:heel*walk)-m.roll,dt*9.683);
      const u=landing?smooth(0,.161,this.returning-(s===this.first?0:.094)):0;
      const press=t>.82&&under&&walk>.82?.32*lift*walk:lift*walk;
      const space=.039*smooth(.002,.026,press);
      // Ease off a planted heel as its swivel reaches the ankle limit.
      const twist=smooth(.245,.468,Math.abs(m.swivel-held))*(1-smooth(.088,.224,m.along));
      // The leather has the same clearance over stone at every stature.
      const rise=.0081*twist/scale.y;
      const aim=landing?.056*4*u*(1-u):Math.max(space,press,rise,
        .033*smooth(.073,.182,m.roll)*smooth(.084,.316,Math.abs(m.swivel-held)),
        .025*release,.039*inside,.034*smooth(.447,.54,s*fx/scale.x));
      m.lift+=limit(aim-m.lift,dt*2.15);
    }
    // Ease the shoe through the reach limit in world space. Filtering
    // in the hip frame drags a stationary foot across the stone.
    for(const m of this.marks){
      const k=-Math.expm1(-(52+17*(1-smooth(.006,.025,m.lift)))*dt);
      const ox=x+scale.x*(c*m.side+a*m.along),oz=z+scale.z*(c*m.along-a*m.side);
      m.prevX=mix(m.prevX,ox,k);m.prevZ=mix(m.prevZ,oz,k);
      m.prevY=mix(m.prevY,m.lift,-Math.expm1(-98*dt));
      m.side=((m.prevX-x)*c-(m.prevZ-z)*a)/scale.x;
      m.along=((m.prevX-x)*a+(m.prevZ-z)*c)/scale.z;
    }
    const [left,right]=this.marks;
    // Reserve room for the leather welt, especially when toes turn in.
    // Once the first foot settles, only the returning one may move.
    const spread=.304+.05*smooth(.069,.526,left.swivel-right.swivel)-(right.side-left.side);
    if(spread>0){
      const swing=smooth(-.691,.691,Math.cos(theta-.719));
      const share=landing?mix(swing,+(this.first>0),smooth(.078,.158,this.returning)):swing;
      left.side-=spread*share;right.side+=spread*(1-share);
    }
    this.fit(b,cloth,weight);
  }
  private fit(b:Bone[],cloth:Vector4[],weight:number){
    if(weight<=0)return;
    for(const s of [-1,1]){
      const k=s>0?11:14,m=this.marks[+(s>0)],hip=b[0],leg=b[k],knee=b[k+1],shoe=b[k+2];
      const side=m.side,along=m.along,alpha=m.swivel;
      const roll=m.roll,sine=Math.sin(roll),cos=Math.cos(roll);
      const contact=(roll>0?.245:-.117)*(1-cos)+.096*sine;
      const floor=Math.max(.1*cos+.069*sine+.15*Math.abs(sine),.096*cos+.064*sine+.181*Math.abs(sine));
      rotation.copy(hip.quaternion).invert();
      goal.set(side+Math.sin(alpha)*contact,floor+.0038+m.prevY,along+Math.cos(alpha)*contact)
        .sub(hip.position).applyQuaternion(rotation).sub(leg.position);
      // A robe shortens a high forward kick. Preserve the reach of the
      // foot and leave just enough air under its rolled sole for the
      // shin to stay below the sash even while the hips drop.
      const bend=.401-goal.z;
      const descent=.183+Math.sqrt(Math.max(.027,.414*.414-bend*bend));
      goal.y-=Math.min(m.prevY*.879,Math.max(0,goal.y+descent));
      toward.setFromAxisAngle(up,alpha).premultiply(rotation).multiply(rotation.setFromAxisAngle(across,roll));
      // Preserve the ankle position and orientation at both ends of a
      // flight. Interpolating knee angles here would dip a sole below ground.
      if(weight<1){
        path.copy(shoe.position).applyQuaternion(knee.quaternion).add(knee.position).applyQuaternion(leg.quaternion);
        joint.copy(leg.quaternion).multiply(knee.quaternion).multiply(shoe.quaternion);
        goal.lerp(path,1-weight);
        toward.slerp(joint,1-weight);
      }
      fitLeg(leg,knee,shoe,cloth[+(s>0)],goal,toward);
    }
  }
}
