import * as T from "three";
import type {AvatarPublicLook} from "../../types/sanctuary";
import type {Resident} from "../../data/reunions";
import {outfitOf} from "../avatarRig";
import {HumanAvatarRig} from "./walker";
import {catStool,seatHeight} from "./catStool";
import {TempleCatRig} from "./cat";
import {SittingMotion} from "./sittingMotion";
import {frameSitting} from "./sittingLens";
import {createSharedAtmosphereUniforms} from "../celShaders";
import {PortraitPlate} from "./portraitPlate";
import {PortraitSet} from "./portraitSet";

const ease=T.MathUtils.lerp;

export type PortraitPair={
  canvas:HTMLCanvasElement;
  subject:Resident;
  together:boolean;
  season:number;
  gesture:number;
  turn:number;
  close:boolean;
};
type Actor=HumanAvatarRig|TempleCatRig;
const aspect=6/5;

// A miniature studio with real skinned bodies and a shadow-catching floor.
// The landscape never moves with a blink, turn or change of pose.
export class SittingRoom extends PortraitSet<PortraitPair>{
  private readonly motion=new SittingMotion();
  private readonly bond=this.motion.bond;
  private seat?:ReturnType<typeof catStool>;
  private armRoom=0;
  private self?:HumanAvatarRig;
  private visitor?:Actor;
  private first=0;
  private progress=0;
  private angle=0;
  private side=0;
  private lens=0;
  constructor(){super(aspect)}

  set(view:PortraitPair|null,look:AvatarPublicLook){
    const prior=this.view;
    const change=prior?.subject.id!==view?.subject.id||prior?.together!==view?.together||prior?.canvas!==view?.canvas;
    if(change||!view){
      this.motion.clear();
      for(const rig of [this.self,this.visitor])if(rig){
        this.scene.remove(rig.group);
        rig.dispose();
      }
      this.visitor=this.self=undefined;
      if(this.seat)this.seat.visible=false;
    }
    if(!view){
      this.view=undefined;this.plate.release();this.scene.background=null;this.published=false;
      return;
    }
    this.view={...view};
    if(change){
      if(view.together){
        this.self=new HumanAvatarRig(look,undefined,false,undefined,"coatKind" in view.subject?"gathered":false);
        this.self.address(true);
        this.scene.add(this.self.group);
      }
      const person=view.subject;
      if("coatKind" in person){
        if(view.together){
          if(!this.seat)this.scene.add(this.seat=catStool());
          this.seat.visible=true;
        }
        this.visitor=new TempleCatRig(person.id,person.coatKind,createSharedAtmosphereUniforms());
        this.visitor.portrait=true;
        this.bond.meet(person.id);
      }else{
        const guest=outfitOf(person);
        this.visitor=new HumanAvatarRig(guest.look,undefined,false,guest.role);
        this.visitor.address(true);
      }
      this.scene.add(this.visitor.group);
      this.prior=-1;this.first=0;this.angle=0;
      this.side=this.armRoom=0;this.lens=+view.close;
      this.time=0;
    }
    if(!prior||prior.season!==view.season)this.dress(view.season);
    if(change||prior?.gesture!==view.gesture||prior.close!==view.close||prior.season!==view.season){
      this.published=false;this.focus=false;this.progress=0;
      view.canvas.removeAttribute("data-ready");
    }
  }

  private position(who:Actor,visitor:boolean,dt:number,reduced:boolean){
    const cat=who instanceof TempleCatRig;
    const paired=!!this.self,otherIsCat=this.visitor instanceof TempleCatRig;
    const side=visitor?-1:1;
    const gap=otherIsCat?.533:.564;
    const spot=paired?(gap+(otherIsCat?.039:.077)*this.side)*side:0;
    const head=paired?this.side:0;
    const facing=-side*(paired?.192:0)-side*head*(cat?.868:.644)+this.angle;
    const g=who.group;
    g.position.set(spot-(paired?.014:0),cat&&paired?seatHeight:0,
      cat&&paired?.094:visitor?.019:0);
    if(cat){
      g.scale.setScalar(paired?1.228:1.67);
      g.rotation.y=facing+.156;
      if(paired)this.bond.position(who,true,this.angle);
      if(paired)this.seat!.position.set(g.position.x,0,g.position.z+.018);
      const lookHeight=1.604*(this.self?.robeHeight??1)-seatHeight-.573;
      who.animate(this.time,this.armRoom*.8+this.bond.pleasure,false,dt,reduced,paired?head*1.822-1.26:-.263,.358+head*lookHeight*6.1);
      return;
    }
    g.rotation.y=facing;
    const toward=this.bond.turn;
    if(otherIsCat)this.bond.position(who,false,this.angle);
    who.steppingCloser(otherIsCat?this.bond:undefined);
    who.glance(ease(side*.117-this.angle*.692-side*head*.601,-.606,toward));
    const other=(visitor?this.self:this.visitor);
    const dy=other instanceof HumanAvatarRig?1.536*(who.robeHeight-other.robeHeight):1.555*who.robeHeight-seatHeight-.592;
    const line=Math.atan2(dy,Math.max(.711,1.62*gap));
    const chin=Math.atan2(1.548*who.robeHeight-1.337,.711);
    who.lookAtLevel(ease(line*head,chin,toward));
    who.animate(this.motion.action,0,this.time,reduced,dt,0,undefined,{amount:this.motion.hands,waveHand:visitor?-1:1});
    if(otherIsCat){
      const b=who.body.skeleton.bones;
      b[1].rotation.y-=.271*head;b[2].rotation.y-=.303*head;
    }
  }

  draw(renderer:T.WebGLRenderer,t:number,reduced:boolean){
    const v=this.view,w=this.visitor;
    if(!v||!w||!v.canvas.isConnected||this.scene.background!==this.papers.get(v.season))return;
    const fresh=this.prior<0;
    const animate=this.bond.active||!this.motion.ready(v.gesture)||this.progress<.402;
    if(!fresh&&t-this.prior<(animate?.012:.027)&&Math.abs(this.angle-v.turn)<.025)return;
    const dt=fresh?1/30:Math.min(.068,t-this.prior);
    this.prior=t;
    const k=reduced||fresh?1:-Math.expm1(-11*dt);
    this.first+=dt;
    this.progress+=dt;
    this.angle=ease(this.angle,v.turn,k);
    const contact=this.bond.ready;
    this.motion.advance(v.gesture,dt,reduced);
    this.side=this.motion.face;
    this.armRoom=this.motion.wave;
    this.lens=ease(this.lens,+v.close,k*.875);
    if(!reduced)this.time+=dt;
    this.position(w,true,dt,reduced);
    if(this.self)this.position(this.self,false,dt,reduced);
    if(this.self&&w instanceof TempleCatRig&&this.bond.active){
      this.bond.stroke(this.self,w);
      if(!contact&&this.bond.ready)v.canvas.dispatchEvent(new Event("sitting-purr"));
    }
    this.contact.count=0;
    this.feet(w,this.seat);
    if(this.self)this.feet(this.self);
    this.contact.instanceMatrix.needsUpdate=true;

    const height=Math.max(this.self?.robeHeight??0,w instanceof HumanAvatarRig?w.robeHeight:0);
    frameSitting(this.camera,v.subject,!!this.self,height,this.lens,this.side,this.armRoom,this.bond.turn);
    this.plate.draw(renderer,this.scene,this.camera,v.canvas);
    this.focus=this.motion.ready(v.gesture)&&this.first>.236&&this.progress>.362&&Math.abs(this.angle-v.turn)<.023;
    if(!this.published&&this.focus){
      this.published=true;
      v.canvas.setAttribute("data-ready","");
      v.canvas.dispatchEvent(new Event("sitting-ready"));
    }
  }

  // Pick against the posed mesh, in the untrimmed canvas coordinates.
  // Also used without a point by the keyboard and the pose button.
  stroke(x?:number,y?:number){
    const c=this.visitor,v=this.view;
    if(!(c instanceof TempleCatRig)||!v||!this.self||this.prior<0)return false;
    let side=0;
    if(x!==undefined&&y!==undefined){
      const p=new T.Vector2(2*x-1,1-2*y);
      this.picker.setFromCamera(p,this.camera);
      const hit=this.picker.intersectObject(c.body,false)[0];
      if(!hit)return false;
      const head=c.body.skeleton.bones[1].localToWorld(new T.Vector3(0,.098,.078)).project(this.camera);
      side=p.x>head.x?1:-1;
    }
    if(v.gesture===4&&this.bond.reply(side))v.canvas.dispatchEvent(new Event("sitting-purr"));
    return true;
  }

  expose(renderer:T.WebGLRenderer,target:HTMLCanvasElement){
    if(!this.view||!this.visitor||!this.focus||Math.abs(this.angle-this.view.turn)>.024)return false;
    if(this.self&&!this.self.eyesClear||this.visitor instanceof HumanAvatarRig&&!this.visitor.eyesClear)return false;
    if(this.visitor instanceof TempleCatRig){
      const lid=this.visitor.body.skeleton.bones[13].scale.y;
      if(lid<.916&&(!(this.view.gesture===1||this.bond.ready)||lid>.136))return false;
    }
    const page=new PortraitPlate();
    try{
      page.expose(renderer,this.scene,this.camera,target);
      return true;
    }finally{page.dispose()}
  }

  override dispose(){
    for(const rig of [this.self,this.visitor])rig?.dispose();
    this.view=undefined;
    this.seat?.geometry.dispose();this.seat?.material.dispose();
    super.dispose();
  }
}
