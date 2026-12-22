import {Matrix4,Quaternion,Vector3,type Bone,type Vector4} from "three";
import {mix,smooth} from "./carver";
import {flex} from "./fingers";
import {fitLeg} from "./foothold";
import type {HumanAvatarRig} from "./walker";
import type {TempleCatRig} from "./cat";
import type {CatId} from "../../types/sanctuary";

const up=new Vector3(0,1,0);
const roll=new Vector3(0,0,1);
const grip=new Vector3(0,-.106,.016);
const pads=[new Vector3(.0107,-.0972,.0007),new Vector3(-.0107,-.0972,.0007)];

// A visitor first waits with an open hand. The cat decides the last
// step. The cheek, ear and collar keep moving under the curved fingers.
export class CheekRub {
  private phase=0;
  private clock=0;
  private quick=false;
  private release=0;
  private answer=5;
  private sway=0;
  private lift=0;
  private p=new Vector3();
  private aim=new Vector3();
  private direction=new Quaternion();
  private wrist=new Quaternion();
  private heel=new Quaternion();
  private normal=new Vector3();
  private tangent=new Vector3();
  private seam=new Vector3();
  private basis=new Matrix4();
  // Face the open side of the path. Switching arms is a change of joint
  // and finger targets. The character and its ornaments are never flipped.
  side:1|-1=1;
  constructor(private readonly cat:CatId){}
  get active(){return this.phase>0}
  get retiring(){return this.quick}
  // Clear the chin first. A short shuffle can begin immediately, the
  // next full stride follows when the trunk is over the leading shoe.
  get departure(){return this.quick?.409+.591*smooth(.124,.348,this.release):1}
  get turn(){return this.quick?.384+.238*smooth(0,.162,this.release)+.378*smooth(.261,.348,this.release):1}
  get swing(){return this.quick?smooth(.106,.348,this.release):1}
  withdraw(){this.quick=true}
  reply(){this.answer=0}
  get dip(){return smooth(.033,.684,this.phase)*(1-smooth(0,.348,this.release))}
  get hold(){return smooth(.19,.674,this.phase)*(1-smooth(0,.309,this.release))}
  get close(){return smooth(.722,1.197,this.phase)}
  get touch(){return !this.quick&&this.phase>=1.195}
  get ready(){return this.phase>=.702}
  advance(active:boolean,near:boolean,dt:number,still=false){
    if(this.quick){
      this.release+=dt*.711;
      if(this.release>.149){
        const q=Math.exp(-24*Math.min(dt,(this.release-.149)/.711));
        this.lift*=q;this.sway*=q;
      }
      if(still||this.release>=.348)this.phase=0;
      return;
    }
    const limit=near?1.26:.706;
    if(still)this.phase=active?limit:0;
    else this.phase=active&&this.phase<limit?Math.min(limit,this.phase+dt):
      Math.max(active?limit:0,this.phase-dt*1.295);
    if(!this.phase)this.clock=0;
    else if(!still)this.clock+=dt;
    this.answer+=dt;
    const ginger=this.cat==="yinxing",ink=this.cat==="xuanmo";
    const turn=this.clock*(ink?2.16:ginger?3.07:2.79);
    const strength=still?0:this.close;
    this.sway=strength*Math.sin(turn+(ink?.4:.18));
    this.lift=strength*Math.sin(turn*(ginger?2.19:1.425));
    const reply=smooth(.008,.231,this.answer)*(1-smooth(.416,1.103,this.answer))*strength;
    this.lift=mix(this.lift,.894,reply);
    this.sway=mix(this.sway,-.871,reply);
  }

  posture(b:Bone[],face:Vector4,height:number){
    const t=this.phase,a=this.dip,w=smooth(.117,.828,t)*(1-smooth(0,.311,this.release));
    const lean=smooth(.109,.863,t)*(1-smooth(.01,.348,this.release));
    const hip=b[0],back=b[1],chest=b[2],head=b[3];
    // Bring the pelvis back while both soles stay on the same stones.
    const short=1-height,k=this.side;
    hip.position.y-=a*(.375-.514*short)+.004*this.lift;
    hip.position.z-=a*.021;
    hip.position.x=mix(hip.position.x,-.012*k,a);
    hip.rotation.y*=1-.92*a;hip.rotation.z*=1-.86*a;
    back.rotation.x+=.476*lean;
    back.rotation.y+=.079*w*k;
    chest.rotation.x+=(.249-.169*short)*lean+.012*this.lift;
    chest.rotation.y+=.191*w*k;
    const attention=smooth(0,.468,t)*(1-smooth(0,.341,this.release));
    head.rotation.x=mix(head.rotation.x,.384-.257*lean+.035*this.lift,attention);
    head.rotation.y=mix(head.rotation.y,k*(-.026-.137*lean+.055*this.sway),attention);
    head.rotation.z=mix(head.rotation.z,k*(-.071*w+.042*this.sway),attention);
    face.w=mix(face.w,1.48+.134*this.close,w);
    face.z=mix(face.z,-.845,w);
    face.y=mix(face.y,k*(-.19+.078*this.sway),w);
  }

  feet(b:Bone[],cloth:Vector4[],sideGrade:number,grade:number){
    const hip=b[0],inv=this.direction.copy(hip.quaternion).invert();
    for(let i=0;i<2;i++){
      const side=i?1:-1,k=i?11:14;
      const x=.154*side,z=.039*side*this.side;
      const q=this.heel.setFromAxisAngle(up,side*.063).premultiply(inv);
      const p=this.p.set(x,.104+x*sideGrade+z*grade,z).sub(hip.position).applyQuaternion(inv).sub(b[k].position);
      fitLeg(b[k],b[k+1],b[k+2],cloth[i],p,q);
    }
  }

  brace(person:HumanAvatarRig){
    const weight=smooth(.194,.725,this.phase)*(1-smooth(0,.294,this.release));
    if(!weight)return;
    const b=person.body.skeleton.bones;
    const scale=person.body.parent!.scale;
    const p=this.p.set(.082*this.side,.071,.074);
    b[this.side===1?12:15].localToWorld(p);
    person.group.worldToLocal(p);
    flex(b,this.side,0,0,.393*weight,this.sway);
    person.grasp(this.side,p.x+.032*scale.x*this.side,p.y+.052*scale.y,p.z,-.45*this.side,weight,-.79);
  }

  stroke(person:HumanAvatarRig,cat:TempleCatRig){
    const c=this.close,a=this.hold;
    const k=this.side,armSide=k===1?-1:1;
    if(!a)return 0;
    const b=cat.body.skeleton.bones,head=b[1];
    if(this.quick){
      const p=this.p.copy(this.aim);
      const ease=smooth(.011,.27,this.release);
      p.z-=.239*ease;p.x-=.056*ease*this.side;p.y+=.179*ease;
      flex(person.body.skeleton.bones,armSide,0,0,a*(.873+.105*this.lift),this.sway);
      return person.grasp(armSide,p.x,p.y,p.z,0,a,0,this.wrist);
    }
    // The ear turns first, then the chin tips into the hollow of the hand.
    const s=this.sway,l=this.lift;
    head.rotation.set(mix(head.rotation.x,-.34-.057*l,c),mix(head.rotation.y,k*(-.246+.067*s),c),
      mix(head.rotation.z,k*(-.053-.075*s),c));
    b[k===1?16:15].rotation.z-=k*c*(.175+.079*s);
    b[k===1?15:16].rotation.x+=c*(.085+.059*l);
    const scale=person.body.parent!.scale;
    const normal=this.normal.set(.834,-.25+.063*l,.58+.062*s).normalize();
    const nx=normal.x,ny=normal.y,nz=normal.z;
    // Choose the foremost tangent of the cheek and the round head.
    const large=Math.hypot(.226*nx,.191*ny,.182*nz);
    const small=Math.hypot(.124*nx,.107*ny,.107*nz);
    const cheek=.107*nx-.046*ny+.047*nz+small;
    const p=this.p;
    if(cheek>large)p.set(.107+nx*.124**2/small,.052+ny*.107**2/small,.125+nz*.107**2/small);
    else p.set(nx*.226**2/large,.098+ny*.191**2/large,.078+nz*.182**2/large);
    p.addScaledVector(normal,-.00145);
    p.x*=k;normal.x*=k;
    head.localToWorld(p);
    person.group.worldToLocal(p);
    head.getWorldQuaternion(this.direction);
    this.direction.premultiply(person.group.getWorldQuaternion(this.wrist).invert());
    normal.negate().applyQuaternion(this.direction).multiply(scale).normalize();
    const along=this.tangent.set(-.31*k,.453,.963).applyQuaternion(this.direction).divide(scale);
    along.addScaledVector(normal,-normal.dot(along)).normalize();
    normal.multiplyScalar(k);
    this.seam.crossVectors(normal,along);
    this.wrist.setFromRotationMatrix(this.basis.makeBasis(normal,along,this.seam));
    // Touch with the middle fingertip, allowing the embroidered cuff to
    // hang free of the face even on a wider winter sleeve.
    this.wrist.multiply(this.direction.setFromAxisAngle(roll,.394*k));
    const arm=person.body.skeleton.bones,finger=arm[k===1?32:27];
    flex(arm,armSide,0,0,a*(.873+.105*l),s);
    const aim=this.aim.copy(pads[+(k<0)]).applyQuaternion(finger.quaternion).add(finger.position);
    aim.subVectors(grip,aim).applyQuaternion(this.wrist).multiply(scale).add(p);
    const ease=smooth(.69,1.172,this.phase);
    aim.x=mix(-.391*scale.x*k,aim.x,ease);
    aim.y=mix(.748*scale.y,aim.y,ease);
    aim.z=mix(.523*scale.z,aim.z,ease);
    return person.grasp(armSide,aim.x,aim.y,aim.z,0,a,0,this.wrist);
  }
}
