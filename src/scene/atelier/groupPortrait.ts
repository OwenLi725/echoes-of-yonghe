import * as T from "three";
import {arrange,groupLimit,type Mark,type Company,type Pose} from "../../data/together";
import {outfitOf} from "../avatarRig";
import {createSharedAtmosphereUniforms} from "../celShaders";
import {catStool,seatHeight} from "./catStool";
import {TempleCatRig} from "./cat";
import {HumanAvatarRig} from "./walker";
import {SittingMotion} from "./sittingMotion";
import {PortraitSet} from "./portraitSet";
import {PortraitPlate} from "./portraitPlate";
import {farRow,nearRow,rise,groupRiser} from "./groupRiser";

export type GroupView={
  canvas:HTMLCanvasElement;
  people:readonly Company[];
  poses:readonly Pose[];
  assignment?:readonly number[];
  season:number;
  scenery?:HTMLCanvasElement;
  lighting?:number;
};
type Model={
  person:Company;
  rig:HumanAvatarRig|TempleCatRig;
  stool?:ReturnType<typeof catStool>;
  motion:SittingMotion;
  cue?:{to:Pose;wait:number};
  mark:Mark;
};
const distance=14.16;
// The sitter who called everyone together moves first. A neighbour
// answers before someone on the back step, with a different rhythm on
// the way down. Single-person touches always get an immediate response.
const lift=[0,.114,.174,.059,.269,.392,.218,.323];
const settle=[0,.086,.036,.159,.119,.191,.063,.217];
export const groupAspect=8/5;

export class GroupPortrait extends PortraitSet<GroupView>{
  private models:Model[]=[];
  private stand?:ReturnType<typeof groupRiser>;
  private waiting=0;
  private displayHeight=3;
  private aim=1.4;

  constructor(){super(groupAspect,true)}

  private actor(person:Company,mark:Mark):Model{
    const motion=new SittingMotion();
    const local=person.kind==="resident"?person.subject:undefined;
    if(local&&"coatKind" in local){
      const {id,coatKind}=local;
      const rig=new TempleCatRig(id,coatKind,createSharedAtmosphereUniforms());
      rig.settleForPortrait();
      const stool=catStool();
      this.scene.add(stool,rig.group);
      return {person,rig,stool,motion,mark};
    }
    const costume=person.kind!=="resident"?{look:person.look,role:undefined}:
      outfitOf(local!);
    const rig=new HumanAvatarRig(costume.look,undefined,false,costume.role,costume.role?"formal":false);
    rig.address(true);
    this.scene.add(rig.group);
    return {person,rig,motion,mark};
  }

  private takeDown(member:Model){
    const {rig,stool}=member;
    this.scene.remove(rig.group);rig.dispose();
    if(stool){
      this.scene.remove(stool);stool.material.dispose();stool.geometry.dispose();
    }
  }
  private clearStep(){
    const wood=this.stand;if(!wood)return;
    this.scene.remove(wood);wood.material.dispose();wood.geometry.dispose();
    this.stand=undefined;
  }

  private cameraFor(count:number){
    const front=count>4;
    const c=this.camera;
    this.displayHeight=count===8?4.511:count===7?4.316:front?4.196:count===4?3.535:count===3?2.985:2.79;
    this.aim=front?1.546:1.162;
    c.position.set(0,front?2.473:1.497,distance);
    c.fov=2*Math.atan(this.displayHeight/(2*distance))*180/Math.PI;
    c.lookAt(0,this.aim,0);c.updateProjectionMatrix();c.updateMatrixWorld(true);
  }

  set(view:GroupView){
    const prior=this.view,n=view.people.length;
    if(n<1||n>groupLimit||n!==view.poses.length||view.season===4&&!view.scenery)throw Error("Invalid place");
    if(!prior||prior.people.length!==n||prior.people.some((p,i)=>view.people[i]!==p||
      view.assignment?.[i]!==prior.assignment?.[i])){
      if(prior?.people.length!==n){
        this.clearStep();
        if(n>4){this.stand=groupRiser(n);this.scene.add(this.stand)}
        this.cameraFor(n);
      }
      const marks=arrange(view.people,view.assignment);
      for(const model of this.models)if(!view.people.includes(model.person))this.takeDown(model);
      this.models=view.people.map((person,i)=>{
        const member=this.models.find(p=>p.person===person)??this.actor(person,marks[i]);
        member.mark=marks[i];
        return member;
      });
      this.prior=-1;
    }
    if(prior){
      const changed=this.models.filter((member,i)=>{
        const was=prior.people.indexOf(member.person);
        return was>=0&&prior.poses[was]!==view.poses[i];
      });
      for(const member of changed){
        const place=member.mark.place,to=view.poses[place];
        const from=prior.poses[prior.people.indexOf(member.person)];
        const delay=changed.length>1&&(from===1||to===1)?(to===1?lift:settle)[place]:0;
        member.cue=delay&&!member.motion.ready(to)?{to,wait:delay}:undefined;
      }
    }
    this.view={...view,poses:[...view.poses],people:[...view.people],assignment:view.assignment?.slice()};
    if(!prior||prior.season!==view.season||view.scenery!==prior.scenery||
       this.scene.background!==this.papers.get(view.season))this.dress(view.season,view.scenery,view.lighting);
    this.waiting=0;this.published=this.focus=false;
    view.canvas.removeAttribute("data-ready");
  }

  private pose(model:Model,dt:number,reduced:boolean){
    const {rig,stool,mark,motion}=model;
    const {x,row,place,companion,wave}=mark;
    const gesture=this.view!.poses[place];
    const other=this.models[companion];
    const g=rig.group,pet=rig instanceof TempleCatRig;
    const z=this.models.length<5?0:row?farRow:nearRow;
    const y=row*rise;
    const sight=Math.atan2(-x,distance-z),across=other.mark.x-x;
    const turn=Math.sign(across);
    const gaze=turn||-wave;
    let elapsed=dt;
    const cue=model.cue;
    if(cue&&!reduced&&gesture===cue.to){
      elapsed-=cue.wait;
      cue.wait=Math.max(0,-elapsed);
    }
    if(elapsed>0||reduced){
      model.cue=undefined;
      motion.advance(gesture,elapsed,reduced);
    }
    const face=motion.face;
    g.position.set(x,y+(stool?seatHeight:0),z);
    // Feet point a little toward the person they will turn to. Divide
    // the remaining angle between the shoulders and neck. A glance is
    // a target for the rig's integrator, never an offset on last frame.
    const bias=turn?turn*(.178+.077*Math.sin(1.43*place)):-wave*.057;
    const eye=pet?1.248:rig.standingEyes;
    const partner=other.rig instanceof TempleCatRig?1.248:other.rig.standingEyes;
    const level=Math.atan2(eye+y-this.camera.position.y,distance-z);
    if(pet){
      g.scale.setScalar(1.217);
      stool!.position.set(x,y,z+.012);
      g.rotation.y=sight+.132*gaze;
      const pray=motion.action==="chanting"?motion.hands:0;
      rig.animate(this.time,.69*pray,false,dt,reduced,
        gaze*(1.343*face-.118),.15+face*(partner-eye)-level*1.72);
      const b=rig.body.skeleton.bones;
      const lifted=motion.wave;
      const near=wave>0?7:5;
      const beat=reduced?.52:Math.sin(4.36*this.time+place*1.74);
      for(const j of [5,7]){
        const raise=j===near?lifted:0;
        b[j].rotation.set(-.747*raise,.162*wave*raise,wave*(1.037+.103*beat)*raise);
        b[j+1].rotation.set((-1.457+.109*beat)*raise,-wave*.131*raise,wave*.234*raise);
      }
      b[1].rotation.z+=.112*wave*lifted;
    }else{
      const dip=turn?Math.atan2(eye-partner,Math.abs(across)):0;
      g.rotation.y=sight+bias;
      const centre=-bias+.054*Math.cos(.17+place*1.27);
      const turnTo=gaze*(turn?1.124:.974)-g.rotation.y;
      const neck=T.MathUtils.clamp(turnTo*.568,-.697,.697);
      const spine=T.MathUtils.clamp(turnTo-neck,-.584,.584);
      rig.glance(T.MathUtils.lerp(centre,neck,face));
      rig.lookAtLevel(T.MathUtils.lerp(level*.819,dip,face));
      rig.animate(motion.action,0,this.time,reduced,dt,0,place*2.375+.76,{amount:motion.hands,waveHand:wave,phase:place*2.412});
      // Let the shoulders turn after the glance without swivelling the
      // planted shoes of either neighbour across the stone.
      const bones=rig.body.skeleton.bones,head=bones[3];
      bones[1].rotation.y+=face*spine*.442;
      bones[2].rotation.y+=face*spine*.558;
      head.rotation.z+=.081*Math.cos(.92+place*2.35);
    }
    this.feet(rig,stool);
  }

  draw(renderer:T.WebGLRenderer,t:number,reduced:boolean){
    const v=this.view;
    if(!v||!v.canvas.isConnected||this.scene.background!==this.papers.get(v.season))return;
    const first=this.prior<0;
    if(!first&&t-this.prior<(this.focus?.027:.012))return;
    const dt=first?1/30:Math.min(.07,t-this.prior);
    this.prior=t;
    if(!reduced)this.time+=dt;
    this.waiting+=dt;
    this.contact.count=0;
    if(this.stand){
      const size=v.people.length===8?3.5:v.people.length===7?3.147:v.people.length===6?2.794:2.331;
      const stamp=this.footprint;
      stamp.position.set(0,.002,.362);
      stamp.rotation.y=0;
      stamp.scale.set(size*3.47,1,.927);
      stamp.updateMatrix();this.contact.setMatrixAt(this.contact.count++,stamp.matrix);
      for(const s of [-1,1]){
        stamp.position.set(s*(size+.116),.002,.418);
        stamp.scale.set(.893,1,.726);
        stamp.updateMatrix();this.contact.setMatrixAt(this.contact.count++,stamp.matrix);
      }
    }
    for(const member of this.models)this.pose(member,dt,reduced);
    this.contact.instanceMatrix.needsUpdate=true;
    this.plate.draw(renderer,this.scene,this.camera,v.canvas);
    this.focus=this.waiting>.279&&this.models.every(m=>m.motion.ready(v.poses[m.mark.place]));
    if(this.focus&&!this.published){
      this.published=true;
      v.canvas.setAttribute("data-ready","");
      v.canvas.dispatchEvent(new Event("sitting-ready"));
    }
  }

  point(index:number){
    const who=this.models[index];
    if(!who||this.prior<0)return;
    const cat=!!who.stool;
    const joint=who.rig.body.skeleton.bones[cat?1:3];
    const pos=new T.Vector3(0,cat?.123:.354,cat?.157:.125);
    joint.localToWorld(pos).project(this.camera);
    return {x:.5+pos.x*.5,y:.5-pos.y*.5};
  }
  pick(x:number,y:number){
    if(!this.view||this.prior<0)return -1;
    this.picker.setFromCamera(new T.Vector2(2*x-1,1-2*y),this.camera);
    const hit=this.picker.intersectObjects(this.models.map(m=>m.rig.body),false)[0];
    return hit?this.models.findIndex(m=>m.rig.body===hit.object):-1;
  }

  expose(renderer:T.WebGLRenderer,target:HTMLCanvasElement){
    if(!this.focus||!this.view||renderer.getContext().isContextLost())return false;
    const reset:(()=>void)[]=[];
    const paper=new PortraitPlate();
    try{
      for(const {rig} of this.models){
        if(rig instanceof HumanAvatarRig)reset.push(rig.openForPhoto());
        else{
          const lid=rig.body.skeleton.bones[13].scale.y;
          if(lid>.126&&lid<.935)return false;
        }
      }
      paper.expose(renderer,this.scene,this.camera,target);
      return true;
    }finally{
      for(const undo of reset)undo();
      paper.dispose();
    }
  }
  override dispose(){
    this.view=undefined;
    for(const member of this.models)this.takeDown(member);
    this.models.length=0;this.clearStep();
    super.dispose();
  }
}
