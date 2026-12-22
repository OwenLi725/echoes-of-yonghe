import type {Courtesy} from "../../world/courtesy";
import {courtesyStep,plantTurn,planting,type PlantingTurn} from "./courtesyStep";
import {HemClearance} from "./hemClearance";
import {Footprint} from "./footprint";
import {Foothold,soleGap} from "./foothold";
import type {StoneSurface,Treads} from "./treads";
import {Walkway} from "../../world/avenue";
import {greeting,Salutation} from "./greeting";
import {GestureMotion} from "./gestureMotion";
import type {CheekRub} from "./cheekRub";
import type {Nuzzle} from "./nuzzle";
import type {CatchPose} from "./catchPose";
import type {Expression} from "../../world/passingLooks";
import type {Umbrella} from "./oilPaper";
import {holding,mountFingers,playFingers,paperGrip} from "./holding";
import {bends,flex} from "./fingers";
import * as T from "three";
import {FluteSilk} from "./fluteSilk";
import {Hairpins} from "./hairpin";
import {likeness,readsFolio} from "./likeness";
import {aureole} from "./aureole";
import {incline} from "../../world/footing";
import {blinkAt,CraftGesture,phraseShape,Regard} from "./acting";
import {offering,type Stroll} from "../../data/promenades";
import type {Beat} from "../../data/courtVoices";
import {trades} from "./crafts";
import {gait,hipRise} from "./steps";
import type { AvatarAction, AvatarPublicLook as Look } from "../../types/sanctuary";
import {publicLooksEqual} from "../../state/avatarStudio";
import {createSoftRadialTexture,type PainterlyAtmosphereUniforms} from "../celShaders";
import {makeWalker, monkRole, pivots, type Role} from "./figure";
import {robeDepth,wardrobe} from "./wardrobe";
import {gauss,mix,sat,smooth,tau} from "./carver";
import {garmentShadow} from "./sunCasts";
import {SKYLINE_SHADOW} from "../groveVisibility";

// Two or more visitors with the same public look can share a single vertex
// buffer. They always have independent joint matrices and private expressions.
type Pattern={shape:T.BufferGeometry,distant?:T.BufferGeometry,shade?:T.BufferGeometry,
  wet?:{near:T.BufferGeometry,far:T.BufferGeometry,shade?:T.BufferGeometry},users:number};
const patterns=new Map<string,Pattern>();
const retain=(look:Look,simple:boolean,role?:Role,sleeve:boolean|"gathered"|"formal"=false)=>{
  const key=[simple,role,sleeve,...Object.keys(look).sort().map(k=>look[k as keyof Look])].join(":");
  let entry=patterns.get(key);
  if(!entry){
    const distant=simple?undefined:new T.BufferGeometry();
    const wet=sleeve===true?{near:new T.BufferGeometry(),far:new T.BufferGeometry()}:undefined;
    entry={shape:makeWalker(look,simple,role,distant,wet,sleeve==="gathered",sleeve==="formal"),distant,wet,users:0};
    patterns.set(key,entry);
  }
  entry.users++;
  return {shape:entry.shape,distant:entry.distant,wet:entry.wet,
    sunlight:(raised=false)=>raised&&entry.wet?
      (entry.wet.shade??=garmentShadow(entry.distant?entry.wet.far:entry.wet.near)):
      (entry.shade??=garmentShadow(entry.distant??entry.shape)),
    release:()=>{
      entry.users--;
      if(entry.users===0){
        patterns.delete(key);entry.shade?.dispose();entry.distant?.dispose();entry.shape.dispose();
        entry.wet?.shade?.dispose();entry.wet?.near.dispose();entry.wet?.far.dispose();
      }
    }};
};
let shadowShape:T.PlaneGeometry,shadowMat:T.MeshBasicMaterial;
export function contactShadow(){
  shadowShape??=new T.PlaneGeometry(1.41,1.11).rotateX(-Math.PI/2);
  shadowMat??=new T.MeshBasicMaterial({transparent:true,opacity:.80,depthWrite:false,polygonOffset:true,
    polygonOffsetUnits:-2,polygonOffsetFactor:-1,color:0x21160f,
    map:typeof document==="undefined"?null:createSoftRadialTexture("rgba(255,255,255,.99)","rgba(255,255,255,.47)","rgba(255,255,255,0)")});
  const mesh=new T.Mesh(shadowShape,shadowMat);mesh.position.y=.02;mesh.renderOrder=1;
  return mesh;
}

const prayerTargets=(s:number)=>{
  const bend=(a:number[],target:number[])=>new T.Quaternion().setFromUnitVectors(
    new T.Vector3(...a).normalize(),new T.Vector3(...target).normalize());
  const upper=bend([s*.057,-.32,.018],[s*.045,-.241,.218]);
  const lower=bend([s*.007,-.30,.049],[-s*.209,.167,.148]);
  const hand=new T.Quaternion().setFromEuler(new T.Euler(-2.925,0,-.151*s));
  return [upper,upper.clone().invert().multiply(lower),lower.clone().invert().multiply(hand)];
};
const joined=[prayerTargets(-1),prayerTargets(1)];
const up=new T.Vector3(0,1,0),groundAxis=new T.Vector3();
export function groundTilt(group:T.Group,base:T.Object3D,strip?:StoneSurface){
  const {x,z}=group.position,yaw=group.rotation.y;
  const slope=incline(x,z,yaw);
  if(strip){
    const r=.196,c=Math.cos(yaw),s=Math.sin(yaw);
    const dx=(strip.height(x+r,z,true)-strip.height(x-r,z,true))/(2*r);
    const dz=(strip.height(x,z+r,true)-strip.height(x,z-r,true))/(2*r);
    const u=strip.blend(x,z);
    slope.forward=mix(slope.forward,dx*s+dz*c,u);
    slope.side=mix(slope.side,dx*c-dz*s,u);
  }
  groundAxis.set(-slope.side,1,-slope.forward).normalize();
  base.quaternion.setFromUnitVectors(up,groundAxis);
  return slope;
}
const downward=new T.Vector3(0,-1,0),roll=new T.Vector3(0,0,1),pitch=new T.Vector3(1,0,0);

const handAngles=new T.Euler(),restDirection=new T.Vector3(),restTwist=new T.Quaternion();
// Frame an invitation with the heel of the hand level and the four
// fingertips opening toward the person listening. Keep the thumb clear.
const invite=([-1,1] as const).map(side=>{
  const y=new T.Vector3(-side*.42,-.283,-.816).normalize();
  const x=new T.Vector3(0,-side,0);
  x.addScaledVector(y,-x.dot(y)).normalize();
  const z=new T.Vector3().crossVectors(x,y);
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));
});
let walkerIndex=0;
export class HumanAvatarRig {
  static reserve(look:Look,sleeve=false,role?:Role){
    return retain(look,false,role,sleeve).release;
  }
  readonly group=new T.Group();
  private pattern:ReturnType<typeof retain>;
  private readonly bones:T.Bone[]=[];
  private readonly jewels=new Hairpins();
  readonly body:T.SkinnedMesh<T.BufferGeometry,T.MeshStandardMaterial>;
  private readonly expression={value:new T.Vector4()};
  private readonly regard=new Regard();
  private readonly response={value:new T.Vector4()};
  private readonly eyes=new T.Vector2();
  private mood=0;
  private readonly outline={value:new T.Vector4(0,0,0,0)};
  private readonly features={value:new T.Vector4()};
  private smile=0;
  private cheekLift=0;
  private manner!:ReturnType<typeof greeting>;
  private readonly welcome=new Salutation();
  private neckHeight=.326;
  private readonly speech={value:new T.Vector4(0,0,0,0)};
  private readonly silk?:FluteSilk;
  private readonly work?:CraftGesture;
  private fluteHeight?:number;
  private fluteNote=0;
  flute(height:number|undefined,note=0){this.fluteHeight=height;this.fluteNote=note}
  private audience=false;
  inConversation=false;
  private thought?:Beat;
  private storytelling=0;
  private opening=0;
  private remembering=0;
  private hearing=0;
  reply(line:string,beat?:Beat){
    this.address(true,line);
    this.elapsed=0;
    this.thought=beat;
  }
  private words="";
  private elapsed=0;
  private attention=0;
  address(watch:boolean,line="",since?:number){
    this.audience=watch;
    if(line!==this.words){this.words=line;this.elapsed=0;this.thought=undefined}
    if(since!==undefined)this.elapsed=since;
  }
  private readonly target=new T.Quaternion();
  private readonly nape=new T.Quaternion();
  private readonly elbow=new T.Quaternion();
  private readonly gripFrame=new T.Quaternion();
  private readonly held=new T.Vector3();
  private readonly toolDirection=new T.Vector3();
  private readonly legs={feet:new HemClearance(),value:[new T.Vector4(),new T.Vector4()],ground:{value:new T.Vector4()}};
  private readonly underfoot=new T.Vector3();
  private readonly hipNormal=new T.Vector3();
  private velocity=0;
  private readonly seed=(++walkerIndex*1.87)%6.283;
  private readonly mark=new T.Mesh(new T.PlaneGeometry(1.638,1.638).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0xffffff,depthWrite:false,transparent:true,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,opacity:.72}));
  private readonly pose=new T.Group();
  private readonly shadow=contactShadow();
  private readonly brushShade?:ReturnType<typeof contactShadow>;
  private entry=0;
  private speed=0;
  private swing=0;
  soleCycle:number|undefined;
  private readonly gesture=new GestureMotion();
  get bowedWithBothHands(){
    return this.gesture.action==="bowing"&&this.gesture.hands>.999&&this.gesture.lean>.813;
  }
  private look:Look;
  private closed=false;
  private gaze=0;
  private inclination=0;
  private wind?:CatchPose;
  receiving(pose?:CatchPose){this.wind=pose}
  private exchangeLook?:Readonly<Expression>;
  meetInPassing(look?:Readonly<Expression>){this.exchangeLook=look}
  private underRoof?:Stroll;
  private sceneTime=0;
  private smelling=false;
  exchange(story?:Stroll,clock=0,second=false){
    this.underRoof=story;
    this.sceneTime=clock;
    this.smelling=second&&story==="magnolia";
  }
  lookAtLevel(pitch:number){this.inclination=T.MathUtils.clamp(pitch,-.48,.832)}
  // Expose a photograph between blinks. Preserve a deliberate bow.
  openForPhoto(){
    const eyes=this.expression.value;
    const blink=eyes.x,previous=this.body.geometry;
    // A blink or a lens transition may be caught between two frames.
    // Expose an entire person or none of them, including props and shade.
    const group=this.group,visible=group.visible,mat=this.body.material,ink=mat.opacity;
    if(ink<.5)group.visible=false;
    mat.opacity=1;
    if(this.speech.value.z<.093)eyes.x=this.cheekLift;
    this.body.geometry=this.paper?.raised&&this.pattern.wet?this.pattern.wet.near:this.pattern.shape;
    return ()=>{
      group.visible=visible;mat.opacity=ink;
      eyes.x=blink;this.body.geometry=previous;
    };
  }
  // A smile can keep the lower lid up for an entire portrait. Only
  // wait for the blink, measured across the remaining open aperture.
  get eyesClear(){return this.expression.value.x<mix(this.cheekLift,1,.088)||this.speech.value.z>.85}
  private along=0;
  private wheel=0;
  private prints?:Footprint;
  turning(speed:number){this.wheel=speed;this.prints??=new Footprint()}
  newTraveler(){
    this.wheel=0;
    this.prints=undefined;this.exchangeLook=undefined;
  }
  stepSideways(heading:number){
    // Move the legs in the direction of travel. Take small backward steps
    // for a retreat instead of twisting the torso through half a turn.
    this.along=Math.atan2(Math.sin(heading),Math.cos(heading));
  }
  private seat=0;
  private recitation=0;
  sing(phrase:number){
    this.recitation=sat(phrase);
  }
  constructor(look:Look,atm?:PainterlyAtmosphereUniforms,private readonly simple=false,private readonly role?:Role,
    private readonly sleeve:boolean|"gathered"|"formal"=false){
    if(sleeve===true&&(holding(role,-1)||simple))throw new Error("A paper umbrella requires a free right hand");
    this.look={...look};
    this.group.name=role||"visitor";
    if(sleeve!=="formal"&&trades(role))this.work=new CraftGesture();
    if(role==="chorister"){this.seat=1;this.gesture.advance("chanting",0,true);this.shadow.visible=false}
    this.shadow.position.y=.029;
    this.pattern=retain(look,simple,role,sleeve);
    this.body=new T.SkinnedMesh(this.pattern.shape,wardrobe(this.expression,this.legs,atm,this.speech,this.features,this.outline,this.response));
    this.body.customDepthMaterial=robeDepth(this.legs);
    this.body.castShadow=true;
    this.body.receiveShadow=true;
    this.body.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),1.7);
    this.body.name="embroidered figure";
    const joints=role?pivots:[...pivots,...bends];
    for(const [label,parent,x,y,z] of joints){
      if(label==="cutting"&&monkRole(role))break;
      const b=new T.Bone();b.name=label;
      if(parent<0){this.body.add(b);b.position.set(x,y,z)}
      else{
        this.bones[parent].add(b);
        const [, ,px,py,pz]=joints[parent];b.position.set(x-px,y-py,z-pz);
      }
      this.bones.push(b);
    }
    if(role==="flute"&&sleeve!=="formal"){
      mountFingers(this.bones);
      this.silk=new FluteSilk(this.bones);
    }
    this.body.updateMatrixWorld(true);
    this.body.bind(new T.Skeleton(this.bones));
    this.pose.add(this.body);
    this.group.add(this.pose,this.mark,this.shadow);
    if(sleeve!=="formal"&&(role==="sweeping_monk"||role==="gardener")){
      this.brushShade=contactShadow();this.group.add(this.brushShade);
    }
    this.mark.position.y=.041;this.mark.renderOrder=2;
    this.adjust();
  }
  private adjust(){
    const o=this.look,b=o.body;
    const face=likeness(o,this.role);
    this.features.value.set(face.tilt,face.aperture,face.brow,face.mark);
    this.outline.value.set(...face.profile);
    this.smile=face.smile;
    this.manner=greeting(o,this.role);
    // A long jaw sits lower, especially over the tea bowl. Leave the
    // scarf clear even then, without lifting the cheeks on a short face.
    this.neckHeight=(b==="petite"?.319:b==="tall"?.334:.326)+.013*Math.max(0,face.chin);
    const height=b==="petite"?.907:b==="tall"?1.07:b==="slim"?1.02:1;
    const w=b==="slim"?.93:b==="tall"?1.05:b==="petite"?.937:1.015;
    this.pose.scale.set(w*.83,height*.793,w*.83);
    this.jewels.dress(this.pattern.shape,pivots,this.bones,this.pose.scale.y);
    this.mark.visible=!!o.aura;
    if(o.aura){
      const mat=this.mark.material;
      mat.map=aureole(o.aura);mat.needsUpdate=true;
    }
  }
  // Use the size of this visitor in the rendered image. The inner
  // threshold includes some slack so an idle breath or slow pan can
  // never cause a rapid sequence of changes. No new vertices on approach.
  frameHeight(pixels:number){
    const {shape,distant,wet}=this.pattern;
    if(!distant)return;
    const holding=wet&&this.paper?.raised;
    if(pixels>202)this.body.geometry=holding?wet.near:shape;
    else if(pixels<159)this.body.geometry=holding?wet.far:distant;
  }
  get withFoldedPaper(){return this.group.visible&&this.sleeve===true&&this.underRoof==="home"}
  private paper?:Umbrella;
  private waving:-1|1=-1;
  get freeForPaper(){
    const action=this.gesture.action;
    return action==="still"||action==="walking"||action==="greeting"&&this.waving===1;
  }
  carry(item:Umbrella,open:boolean,dt:number,quiet:boolean,limit=1,hurry=false){
    const {shape,distant,wet}=this.pattern;
    if(!wet)return;
    if(this.paper!==item){
      this.paper=item;
      this.bones[24].add(item.mesh);
    }
    if(this.withFoldedPaper)item.beside(this.sceneTime,quiet);
    else item.place(open,quiet,dt,this.speed,Math.sin(this.swing+.594),this.bones[0].position.y-.988,limit,hurry);
    const far=this.body.geometry===distant||this.body.geometry===wet.far;
    this.body.geometry=item.raised?(far?wet.far:wet.near):far?distant!:shape;
    if(this.cast?.visible)this.cast.geometry=this.pattern.sunlight(item.raised);
    if(!item.inHand)return;
    const S=this.pose.scale,p=item.grip;
    const hand=this.gripFrame.copy(item.angle).multiply(paperGrip.turn);
    const excess=this.grasp(-1,p.x*S.x,p.y*S.y,p.z*S.z,0,item.weight,0,hand);
    this.bones[24].quaternion.copy(paperGrip.inverse);
    return excess;
  }
  private cast?:T.SkinnedMesh;
  // The eye and the sun can use different indices in a single frame.
  // Both meshes read exactly the same skeleton, centres and cloth waves.
  sunlight(width:number){
    const body=this.body;
    if(width<=1024&&!this.cast){
      const mesh=this.cast=new T.SkinnedMesh(this.pattern.sunlight(this.paper?.raised),body.material);
      mesh.name="Robe in the sun";
      mesh.bind(body.skeleton,body.bindMatrix);
      mesh.boundingSphere=body.boundingSphere;
      mesh.customDepthMaterial=body.customDepthMaterial;
      mesh.layers.set(SKYLINE_SHADOW);
      mesh.castShadow=true;
      body.add(mesh);
    }
    body.castShadow=width>1024;
    if(this.cast){
      this.cast.visible=!body.castShadow;
      if(this.cast.visible)this.cast.geometry=this.pattern.sunlight(this.paper?.raised);
    }
  }
  getLook(){return this.look}
  applyLook(next:Look){
    if(publicLooksEqual(next,this.look))return;
    const old=this.pattern;
    this.pattern=retain(next,this.simple,this.role,this.sleeve);
    const held=this.paper?.raised;
    this.body.geometry=held&&this.pattern.wet?this.pattern.wet.near:this.pattern.shape;
    if(this.cast)this.cast.geometry=this.pattern.sunlight(held);
    old.release();
    this.look={...next};this.adjust();
  }
  glance(angle:number){this.gaze=T.MathUtils.clamp(angle,-.76,.76)}
  focusHands(amount:number){
    this.expression.value.z=mix(0,-.68,sat(amount));
    this.expression.value.y*=(1-amount*.81);
    this.bones[3].rotation.x+=.046+.178*sat(amount);
  }
  private courtesy?:Courtesy;
  private atRest?:PlantingTurn;
  responding(reply?:Courtesy,turn?:PlantingTurn){
    this.courtesy=reply;
    this.atRest=turn;
  }
  private greetingCat?:CheekRub;
  offerHand(rub?:CheekRub){this.greetingCat=rub}
  private approaching?:Nuzzle;
  steppingCloser(steps?:Nuzzle){this.approaching=steps}
  private slope={side:0,forward:0};
  private strip?:StoneSurface;
  private level=1;
  private foothold?:Foothold;
  private readonly lengths=[{lift:0,roll:0},{lift:0,roll:0}];
  onPaving(treads?:Treads){
    const p=this.group.position;
    this.strip=treads?.at(p.x,p.z);
    if(this.prints)this.level=treads?smooth(.363,1.687,treads.approach(p.x,p.z)):1;
    this.slope=groundTilt(this.group,this.shadow,this.strip);
    this.mark.quaternion.copy(this.shadow.quaternion);
  }
  animate(action:AvatarAction,phase:number,t:number,reduced:boolean,dt=1/60,velocity=2.7,offset=this.seed,portrait?:{amount:number;waveHand:-1|1;phase?:number}){
    const b=this.bones,role=this.role;
    const smoothTime=Math.min(.07,Math.max(.0001,dt));
    const rate=(x:number)=>reduced?1:-Math.expm1(-x*smoothTime);
    const active=action==="walking"||action==="still"&&this.wheel>.094;
    this.entry=reduced?+active:sat(this.entry+(active?smoothTime/.162:-smoothTime/.236));
    const walk=this.speed=smooth(0,1,this.entry);
    if(active)this.swing=phase;
    this.velocity=mix(this.velocity,active?velocity:0,rate(12));
    const side=this.along;
    const theta=this.swing+Math.PI*smooth(1.49,2.89,Math.abs(side));
    this.soleCycle=active?theta/Math.PI:undefined;
    const swing=Math.cos(theta+.594),sway=Math.sin(theta+.594);
    const jog=smooth(2.1,5.45,this.velocity);
    const clock=t+offset;
    const craft=this.work;
    const scene=this.underRoof;
    const pause=(a:number,b:number,c:number,d:number)=>smooth(a,b,this.sceneTime)*(1-smooth(c,d,this.sceneTime));
    const breatheIn=this.smelling?pause(7.944,8.812,9.765,10.647):0;
    const showBud=scene==="magnolia"&&!this.smelling?pause(5.406,7.239,10.118,11.378):0;
    const draw=scene==="willow"?pause(8.725,9.873,12.944,13.647):0;
    const idle=reduced?0:(1-walk);
    const breath=idle*Math.sin(clock*1.86);
    const shift=idle*(.79*Math.sin(clock*.99)+.21*Math.cos(clock*1.39));
    const blink=reduced?0:blinkAt(t,offset);
    const feeling=this.smile;
    const face=this.expression.value;
    const aware=this.attention=mix(this.attention,+this.audience,rate(6.447));
    const speaking=this.speech.value;
    const voice=reduced?0:phraseShape(this.words,this.elapsed);
    this.elapsed+=dt;
    speaking.x=mix(speaking.x,Math.min(.94,voice*1.24),rate(26));
    speaking.y=mix(speaking.y,this.words&&this.elapsed<this.words.length/4.93+.16?1:0,rate(7.14));
    const nodWord=speaking.y*(reduced?0:Math.sin(this.elapsed*5.73));
    const meet=aware*(reduced?0:1);
    const quiet=action==="chanting"||action==="bowing"||action==="sitting"||action==="offering";
    // An involuntary blink does not change a smile.
    speaking.z=mix(speaking.z,+quiet,rate(10));
    face.x=mix(blink,1,smooth(0,.67,speaking.z));
    const hold=this.wind;
    const glance=reduced||quiet||hold?undefined:this.exchangeLook;
    const notice=glance?.listening??0;
    if(glance?.softBlink)face.x=mix(face.x,1,.906*glance.softBlink);
    const look=this.regard;
    if(!reduced)look.sample(t,offset);
    const free=reduced||quiet||portrait||hold||this.approaching?0:(1-.974*notice)*(1-.836*aware);
    const wandering=free*(1-.622*walk);
    let eyeAim=.24*this.gaze+(glance?.eyes??0);
    let eyeLift=-(glance?.down??0);
    const paper=this.paper?.inHand;
    const wantsBoth=!active&&action!=="still"&&action!=="greeting";
    const waving=this.gesture.action==="greeting";
    this.gesture.advance(!reduced&&wantsBoth&&paper?"still":action,smoothTime,reduced,portrait?.amount);
    if(!waving&&this.gesture.action==="greeting")this.waving=paper?1:-1;
    const gesture=this.gesture.hands;
    const a=this.gesture.action,greets=a==="greeting",palms=a==="bowing"||a==="chanting"||a==="offering";
    const working=this.sleeve!=="formal"&&(role==="sweeping_monk"||role==="gardener");
    const bows=this.gesture.lean*(craft?.377:working?.586:1);
    this.seat=mix(this.seat,+(action==="sitting"||role==="chorister"),rate(8));
    const sit=this.seat;
    const reach=gesture*+(a==="petting"||a==="lighting"||a==="taking"||a==="spinning"||a==="releasing"||a==="woodfish");
    const verse=role==="chorister";
    const reading=verse&&readsFolio(this.look);
    const nod=reduced?0:verse?
      .029+.023*Math.sin(clock*1.36)+.071*this.recitation:.075*Math.sin(clock*2.7)*gesture*this.gesture.hum;
    const plane=this.slope;
    const strip=sit<.01?this.strip:undefined;
    let lean=Math.abs(plane.forward)*walk*.174+Math.abs(plane.side)*.114;
    if(strip){
      const {x,y,z}=this.group.position;
      const floor=strip.height(x,z,true),size=this.pose.scale.y;
      const yaw=this.group.rotation.y;
      const behind=strip.height(x-.464*Math.sin(yaw),z-.464*Math.cos(yaw),true);
      const edge=this.prints&&strip instanceof Walkway?walk*.026*smooth(.031,.094,floor):0;
      const dip=walk*Math.max(0,floor-behind-.118)*.489+edge;
      const slope=Math.hypot(plane.side,plane.forward);
      // Bend slightly while settling so both shoes can reach adjacent treads.
      const bend=.062*smooth(.018,.19,slope)*(1-smooth(.019,.612,walk));
      lean=mix(lean,(y-floor+dip)/size+slope*(.201+.085*walk)+bend,strip.blend(x,z));
    }
    const reply=!hold&&!reduced&&!sit&&!this.approaching?this.courtesy??this.atRest:undefined;
    const planted=reply&&!strip?planting(reply,walk):0;
    // Support continues through a bow or a wave. A posed heel or a
    // flight of stone steps gradually takes over from the flat path.
    const edging=this.prints&&strip instanceof Walkway&&!reduced&&!this.approaching;
    const plain=this.prints&&(!strip||edging)&&!reduced&&!this.approaching&&sit<.01?
      this.level*(1-smooth(.001,.131,hold?.turn?hold.spin:0))*(edging?1:1-smooth(.002,.035,Math.abs(plane.side)+Math.abs(plane.forward))):0;
    const liftOff=this.greetingCat?.retiring?this.greetingCat.dip:0;
    const hipY=.988-.028*planted-(this.approaching?.dip??0)+.0038*breath+(hipRise(theta,this.velocity)-plain*.033)*walk-.079*bows-.803*sit-lean-.0187*walk*jog;
    const hipTilt=.023*walk;
    const lateral=Math.sin(side)*walk;
    b[0].position.set(.029*sway*walk+.039*shift+(this.approaching?.weight??0),hipY,0);
    b[0].rotation.set(hipTilt,-.107*swing*walk+.033*shift+.754*lateral,-.026*sway*walk-.039*shift-.035*lateral);
    b[1].rotation.set(.113*bows+(.038+.061*jog)*walk+.018*sit,.169*walk*swing-.053*shift-.334*lateral,.044*walk*sway+.072*shift);
    b[2].rotation.set(.59*bows+.025*breath+nod,.062*swing*walk+.042*breath-.153*lateral,.016*breath-.019*shift);
    const focus=working?(1-gesture)*idle*(1-aware):0;
    const looking=(1-.89*(hold?.handle??0))*(1-.92*notice)*(portrait?0:look.turn)*idle*(1-.951*aware)*(craft?.551:1)*(1-.81*focus);
    const actTime=reduced?0:clock;
    craft?.lead(role!,actTime,idle*(1-gesture),aware,this.fluteHeight);
    if(draw&&role==="bridgeArtist"&&craft){
      craft.focus=Math.max(craft.focus,draw);
      craft.look=mix(craft.look,.296,draw);
      craft.turn=mix(craft.turn,-.135,draw);
    }
    const watch=craft?.focus??focus;
    // While the flute is up, the eyes can follow a passer-by but the
    // chin must stay over the embouchure until the arms have lowered.
    const playing=role==="flute"&&craft?smooth(.43,.97,craft.lift):0;
    const hand=portrait?.waveHand??this.waving;
    const occupied=greets&&this.sleeve!=="formal"&&!!holding(role,hand);
    const welcome=greets?this.welcome:undefined;
    welcome?.sample(this.manner,hand,this.gesture.age,gesture,reduced,portrait?.phase);
    const greetingNod=occupied&&!reduced?
      gesture*.172*smooth(.024,.429,this.gesture.age)*smooth(1.04,.491,this.gesture.age):welcome?.chin??0;
    this.cheekLift=welcome?welcome.lid*(1-playing):0;
    face.x=mix(face.x,1,this.cheekLift);
    eyeAim=mix(eyeAim,(craft?.turn??0)*1.53,watch*.73);
    eyeLift=mix(eyeLift,-.751,watch);
    if(craft)face.x=Math.max(face.x,craft.blink);
    if(role==="flute"&&craft){
      speaking.w=playing;
      speaking.x*=1-craft.lift;
      speaking.y*=1-craft.lift;
    }
    if(this.inConversation){
      // Shape the first few syllables, then let attention return to
      // the listener. A new question can interrupt any previous pose.
      const age=this.elapsed;
      const u=reduced?0:smooth(.066,.592,age)*(1-smooth(1.485,2.886,age))*(1-playing);
      const toward=rate(9.36);
      this.storytelling=mix(this.storytelling,this.thought==="smile"?u:0,toward);
      this.remembering=mix(this.remembering,this.thought==="recall"?u:0,toward);
      this.hearing=mix(this.hearing,this.thought==="listen"?u:0,toward);
      this.opening=mix(this.opening,this.thought==="show"?u:0,toward);
      eyeAim+=.214*this.hearing-.324*this.remembering;
      eyeLift+=.218*this.remembering-.312*this.opening;
    }
    // Temporary poses below (holding a cup, reading, meeting a cat)
    // can redirect the gaze for this frame. Keep them out of the state
    // used to find the next point, even when the frame rate changes.
    const target=reduced||quiet?0:eyeAim;
    const elevation=quiet?-.74:reduced?0:eyeLift;
    this.eyes.x=mix(this.eyes.x,target,rate(34));
    this.eyes.y=mix(this.eyes.y,elevation,rate(32));
    // A scheduled look already has a curve in seconds. Applying an
    // extra filter here shifts the point of fixation on slow screens.
    const across=look.across*wandering*(1-watch*.73);
    const levelAt=look.level*wandering*(1-watch);
    face.y=T.MathUtils.clamp(this.eyes.x+across,-.82,.82);
    face.z=T.MathUtils.clamp(this.eyes.y+levelAt,-.89,.86);
    const thought=this.inConversation?this.remembering+this.opening:0;
    const recognition=aware*smooth(.28,.65,aware)*smooth(.999,.67,aware);
    const response=this.response.value;
    const listening=this.inConversation?this.hearing:0;
    const replyAge=this.elapsed;
    const onset=speaking.y*smooth(.037,.223,replyAge)*smooth(.881,.426,replyAge);
    const brighten=reduced||quiet?0:Math.max(look.interest*wandering,recognition,onset,.74*listening);
    const engrossed=(1-aware)*(1-notice)*watch;
    const intent=portrait||quiet||reduced?0:sat(engrossed+.48*thought);
    response.set(brighten, intent, listening, reduced?0:onset);
    // Keep the chosen expression in a portrait. At work a smile can
    // settle, then return as a visitor comes up to the bench.
    const home=feeling-.57*intent*Math.max(0,feeling-.186);
    const rest=mix(home,Math.max(.914,feeling),aware)+.052*breath+.216*recognition;
    const mood=welcome?mix(rest,welcome.smile,smooth(0,.824,gesture)):rest;
    const expression=this.inConversation?mix(mood,1.746,.906*this.storytelling):
      mix(mood,Math.max(mood,1.52),glance?.warmth??0);
    this.mood=mix(this.mood,expression,rate(12));
    face.w=role==="chorister"?3+(reduced?0:this.recitation):this.mood;
    if(this.approaching)face.w=mix(face.w,1.581,this.approaching.smile*.791);
    if(role==="flute"&&craft)face.w=mix(face.w,.067,craft.lift);
    const tilt=this.look.expression==="aloof"?-.044:this.look.expression==="warmSmile"?.015:0;
    b[3].position.y=this.neckHeight;
    const level=glance?.pitch??0;
    b[2].rotation.x+=.22*level;
    const tip=(craft?.look??.199*focus)+.78*level;
    const headTurn=craft?.turn??-(.224+.177*Math.cos(clock*1.82))*focus;
    // Quiet the idle chin motion while bowing. Otherwise the breath peak
    // can stack with the return from a deep bend on one visitor's phase.
    const breathe=(.024*breath-.023*shift)*(1-.53*gesture);
    b[3].rotation.set(tilt-(.068+.061*jog)*walk+.124*bows+breathe-.35*nod+tip+.044*nodWord+greetingNod,
      mix(b[3].rotation.y,(this.gaze+looking+headTurn+(glance?.yaw??0))*(1-.968*playing)-.094*swing*walk-.167*lateral,rate(6.5+11*playing)),
      .037*Math.sin(clock*.76)*idle+.021*sway*walk-.044*meet+.021*nodWord-.048*notice+(occupied?0:welcome?.lean??0));
    if(verse){
      // A few readers follow the illuminated folio on the low desk.
      // Let the others listen with closed eyes. Move from the upper back
      // so the clasped hands and their sleeves travel with the chin.
      const scan=reduced?0:Math.sin(clock*.936+.217*Math.sin(clock*2.38));
      const young=this.look.body==="petite";
      const pitch=reading?(young?.324:.372):this.look.body==="slim"?.102:.056;
      b[2].rotation.x+=pitch*.425;
      b[3].rotation.x+=pitch*.575;
      b[3].rotation.y*=.184;
      b[3].rotation.z*=.38;
      if(reading){
        b[3].rotation.y+=.046*scan;
        face.y=.493*scan;
        face.z=-.9+.153*this.recitation;
        const lid=young?.289:this.look.body==="tall"?.429:.368;
        face.x=mix(lid,1,Math.max(blink,this.recitation*.616));
      }
    }
    if(this.inConversation){
      const bright=this.storytelling;
      b[3].rotation.x+=(.048+.046*Math.cos(this.elapsed*8))*bright-.077*this.remembering+.059*this.opening;
      b[3].rotation.y+=rate(6.5+11*playing)*(.213*this.hearing-.25*this.remembering)*(1-playing);
      b[3].rotation.z+=.139*this.hearing+.079*this.remembering-.047*bright;
    }
    if(breatheIn){
      b[1].rotation.x+=breatheIn*.175;
      b[2].rotation.x+=breatheIn*.171;
      b[3].rotation.x+=breatheIn*.187;
      face.x=Math.max(face.x,pause(8.51,8.868,9.581,10.063));
    }
    if(scene==="magnolia"){
      const glance=this.smelling?pause(6.296,7.912,9.833,10.636):showBud;
      face.z=mix(face.z,-.644,glance);
      b[3].rotation.x+=glance*(this.smelling?.074:.112);
    }
    if(this.inclination){
      // Share vertical attention between the upper back, chin, and eyes.
      // The head turns about the base of the neck, never about the face.
      const pitch=this.inclination;
      b[2].rotation.x+=pitch*.259;
      b[3].rotation.x+=pitch*.451;
      face.z=mix(face.z,pitch>0?-.874:.79,smooth(.006,.29,Math.abs(pitch)));
    }
    if(hold){
      const look=hold.eyeline;
      face.y=mix(face.y,.635,look);
      face.z=mix(face.z,mix(.728,-.824,hold.approach),look);
      face.w=mix(face.w,1.58,hold.smile*.891);
      b[3].rotation.z-=.072*hold.handle;
    }
    const offer=this.greetingCat;
    offer?.posture(b,face,this.robeHeight);
    const hair=this.look.hairStyle;
    const full=hair==="longFlow"||hair==="halfKnot";
    const plait=hair==="braids",pony=hair==="ponytail";
    const swingHair=full?.416:plait?.211:1;
    b[4].position.set(0,.535,-.32);
    b[4].rotation.set(.088*walk-.029*breath+.049*walk*Math.sin(theta*2),.085*swing*walk*(full||plait?.37:1),
      swingHair*(.136*sway*walk+.022*shift));
    if(full||plait||pony){
      // The first centimetres follow the scalp, then the locks slide
      // along the shoulders. Counter-turn about the neck, including
      // the offset of the binding. Turning around a comb behind the head
      // instead would fling the ends into an arm on every sideways step.
      const settle=this.nape.identity().slerp(b[3].quaternion,pony?.683:plait?.967:.921).invert();
      b[4].position.applyQuaternion(settle);
      b[4].quaternion.premultiply(settle);
    }
    // Inertial lag belongs to the loose tips. The crown and comb stay on
    // the head and the second row of weights softens the bend at the nape.
    b[21].rotation.set(.031*breath+.081*walk*Math.sin(theta*2-.84)+.052*walk,
      -.061*sway*walk,.028*shift+swingHair*.184*Math.sin(theta-.531)*walk);
    b[17].rotation.set(.044*breath+.269*walk+.055*Math.sin(2*theta)*walk,.054*swing*walk,-.166*sway*walk);
    this.jewels.frame(b,this.group.rotation.y,walk,theta,reduced,dt);
    b[19].rotation.set(.012*walk+.01*breath-1.02*sit,.042*swing*walk,.022*walk*sway);
    // Express the paving in the skirt bone's coordinates. Waist turn,
    // hip rise and a cambered path all move this plane independently.
    const pavement=this.legs.ground.value;
    const steep=strip?smooth(.036,.265,Math.hypot(plane.side,plane.forward)):0;
    let hipAboveGround=0;
    if(sit>.996)pavement.set(0,0,0,0);
    else{
      const scale=this.pose.scale;
      const n=this.underfoot.set(-plane.side*scale.x/scale.y,1,-plane.forward*scale.z/scale.y);
      const low=n.dot(b[0].position);
      n.applyQuaternion(this.nape.copy(b[0].quaternion).invert());
      this.hipNormal.copy(n);
      hipAboveGround=low;
      const anchor=low+n.dot(b[19].position);
      n.applyQuaternion(this.nape.copy(b[19].quaternion).invert());
      const garment=this.look.outfit;
      const edge=monkRole(role)?.178:garment==="hanfuCape"?.18:
        garment==="newChinese"?.292:garment==="trenchCoat"?.465:.207;
      const flutter=this.prints?(garment==="trenchCoat"?.131:garment==="newChinese"?.198:.168)*walk*plain:0;
      // A long cape or kasaya trails just behind the calf on the last riser.
      const margin=strip&&(monkRole(role)||garment==="hanfuCape")?
        .009*strip.blend(this.group.position.x,this.group.position.z):0;
      const room=.052+margin+flutter+(.071+.028*jog)*walk+.108*steep*(1-.743*walk);
      const z=Math.max(.44,n.y);
      pavement.set(-n.x/z,-n.z/z,1.03-anchor/z+room-edge,1-smooth(.023,.36,sit));
    }
    const stance=strip?(this.foothold??=new Foothold()):undefined;
    if(stance&&strip)stance.prepare(strip,this.group,this.pose.scale,b[0],reduced?0:smoothTime,walk);
    else this.foothold?.leave();
    // Let a free arm follow the seam. The opposite knee raises the
    // front of the robe, so move the elbow in only as it clears the fold.
    // Uncurl the distal joints on the way in, before the jaw reaches
    // the palm. The hip dip subsides while the visitor still holds it.
    const occupiedHands=Math.max(gesture,sit,hold?.handle??0,offer?.dip??0,
      this.approaching?.turn??0,this.paper?.weight??0);
    const relax=role||this.inConversation?0:(1-smooth(0,.41,occupiedHands))*
      (1-smooth(.012,.316,Math.abs(plane.side)+Math.abs(plane.forward)))*
      (1-smooth(.056,.718,Math.abs(lateral)));
    for(const s of [-1,1]){
      const leg=s>0?11:14;
      const stride=s*swing;
      const scale=this.pose.scale;
      const grade=plane.forward*scale.z/scale.y,cross=plane.side*scale.x/scale.y;
      const pivot=reply?courtesyStep(reply,s,walk):undefined;
      const heel=hold?.heel(s)??pivot;
      let motion=gait(theta,s,this.velocity,walk,liftOff?b[0].position.y:hipY,hipTilt,scale.z/.83,grade,cross,0,heel);
      const thigh=b[leg],calf=b[leg+1],shoe=b[leg+2];
      // Leave space for the welt of the other boot when the ankle rolls.
      const arcRoom=hold&&heel?smooth(0,.068,hold.spin)*(1-smooth(.932,1,hold.spin))*smooth(0,.14,Math.abs(hold.turn)):0;
      const turnRoom=.087*Math.abs(heel?.angle??0)+.026*arcRoom+.047*(pivot?.edge??0);
      const width=.026+.41*sit+.028*walk+.016*(stance?1-walk:0)+turnRoom;
      thigh.rotation.set(mix(motion.upper,-1.41,sit),s*(.063+sit*.984),s*width-.012*shift);
      calf.rotation.set(mix(motion.lower,2.04,sit),0,0);
      shoe.rotation.set(mix(motion.ankle,-.51,sit),(heel?.angle??0)*(1-walk),0);
      if(edging){
        const toe=this.lengths[+(s>0)];
        toe.lift=motion.lift;toe.roll=motion.roll;
      }else if(stance){
        stance.orient(thigh,calf,shoe,motion.roll,walk,motion.lift,pivot?.pivot??!!heel);
        stance.settle(thigh,calf,shoe,motion);
      }else if(Math.abs(cross)>.003&&sit<.01){
        // Crossing a hump sideways plants one edge of an otherwise flat
        // shoe inside the stone. Roll about the long axis, then re-solve
        // the knee at the actual contact height of the leather sole.
        const n=this.underfoot.copy(this.hipNormal);
        let clearance=hipAboveGround+n.dot(thigh.position);
        n.applyQuaternion(this.nape.copy(thigh.quaternion).invert());
        clearance+=n.dot(calf.position);
        n.applyQuaternion(this.nape.copy(calf.quaternion).invert());
        clearance+=n.dot(shoe.position);
        n.applyQuaternion(this.nape.copy(shoe.quaternion).invert());
        const bias=smooth(.003,.061,Math.abs(cross));
        shoe.rotation.z=bias*Math.atan2(-n.x,n.y);
        const up=Math.hypot(n.x,n.y);
        clearance+=Math.min(-.1*up+.069*n.z-.15*Math.abs(n.z),
          -.096*up+.064*n.z-.181*Math.abs(n.z));
        const rise=bias*Math.max(-.077,Math.min(.077,motion.lift+.005-clearance));
        motion=gait(theta,s,this.velocity,walk,hipY,hipTilt,scale.z/.83,grade,cross,rise,heel);
        thigh.rotation.x=motion.upper;
        calf.rotation.x=motion.lower;
        shoe.rotation.x=motion.ankle;
      }
      if(!stance){
        const fabric=this.legs.value[s>0?1:0];
        if(pivot&&Math.abs(grade)+Math.abs(cross)<.003)plantTurn(thigh,calf,shoe,fabric,scale,s,pivot);
        else fabric.set(motion.kneeY,motion.kneeZ,motion.footY,motion.footZ);
      }
      const arm=s>0?5:8,slow=working;
      const serve=!!craft;
      const wave=(greets&&!occupied&&s===hand?gesture:0),prayer=+palms*gesture*(slow||serve?0:1);
      const sweep=slow&&s<0?(1-walk)*(1-gesture):0;
      const pick=reach*(s<0?1:.44);
      const receive=hold&&s>0?hold.handle:0;
      // The flautist's six articulating knuckles keep their angles between
      // notes. A free hand would reset them before the next breath.
      if(role!=="flute"||!craft){
        flex(b,s,prayer,wave,Math.max(pick,receive*.79),walk*stride+breath*.49+(wave&&welcome?welcome.fingers:0),role?undefined:relax);
      }
      const high=.025*breath+.036*walk+.021*shift*s;
      const share=prayer+wave+pick;
      const garment=this.look.outfit;
      const ease=monkRole(role)?.181:garment==="trenchCoat"?.125:
        garment==="hanfuCape"?.257:garment==="newChinese"?.203:.159;
      // On a diagonal step the chest stays turned toward the other
      // walker. Clear the raised opposite knee on the inward swing.
      const upperSide=smooth(.022,.247,s*plane.side);
      const reachAround=steep*(.207*(1-walk)+.041*walk)+.124*upperSide*walk+.781*receive*(1-receive);
      // The forward knee raises the silk when the visitor is crossing
      // a slope. Open the elbows a little before reaching over a fold.
      const fan=prayer*(1-prayer);
      const handRoom=garment==="newChinese"&&this.simple?.048*(1-walk)*(1-sat(share)):0;
      const roomForCuff=(.309+.652*steep)*fan+(slow&&s>0?.191*bows:0)+handRoom;
      const carry=this.prints?.046+.172*smooth(-.893,-.207,-stride):0;
      const crossing=carry*walk+reachAround+smooth(.061,.82,s*lateral)*(.101+.054*jog+.023*(garment==="trenchCoat"?1:0));
      const drive=walk*(offer?.swing??1);
      const pendulum=mix(Math.max(0,-stride),.25*(1-stride)*(1-stride),relax);
      const elbow=-.398+.091*shift*s-.219*drive-.157*drive*pendulum;
      const arc=drive*(.352+.147*jog)*stride+.051*breath+.086*s*shift;
      const beat=Math.sin(this.gesture.age*(a==="woodfish"?12:4.6));
      b[arm].rotation.set(
        .096-(slow||serve?.885*bows:0)+arc*(1-.8*sat(share))-pick*(.93+beat*.16)-.14*sweep,
        s*(-.22+.055*breath-.25*pick),
        s*(.169+(ease+crossing)*(1-sat(share))+high+.058*walk-.11*pick+roomForCuff)+.196*sweep*Math.cos(clock*1.82),"ZXY"
      );
      b[arm+1].rotation.set(elbow-pick*(.64-.18*beat),s*.07,s*(-.128+.047*walk+.032*breath),"XYZ");
      b[arm+2].rotation.set(.045+.072*Math.sin(theta-.44)*walk,(.073-(serve||slow?0:.452)*(1-sat(share)))*s,.052*s);
      if(relax>0){
        const inset=garment==="trenchCoat"?.003:garment==="newChinese"?.019:
          garment==="hanfuCape"?.028:.024;
        const forward=.5-.5*stride;
        const beat=s*sway;
        const stand=inset*.49-.027;
        const moving=inset-.031-.049*jog+.071*beat+.005*stride;
        const swingIn=mix(stand,carry+moving,walk)*relax;
        b[arm].rotation.z-=s*swingIn;
        b[arm+1].rotation.y+=s*relax*(.025+.046*walk*forward);
        b[arm+2].rotation.y-=s*relax*(.098+.058*forward*walk);
        b[arm+2].rotation.x+=relax*(.055+.064*walk*beat);
      }
      if(this.inConversation&&!holding(role,s)){
        // A relaxed forearm rolls towards the thigh. Keep the knuckles
        // at a three-quarter angle to the person listening. Never turn
        // the fingers separately from a tool held by that hand.
        b[arm+1].rotation.y-=s*.36;
        b[arm+1].rotation.x-=.088;
        b[arm+2].rotation.y=s*(-.371+.044*shift);
        b[arm+2].rotation.x+=.09;
      }
      if(wave>.002)welcome!.lift(b,arm,this.manner,s,wave);
      if(prayer>.002){
        const target=joined[s>0?1:0];
        for(let i=0;i<3;i++)b[arm+i].quaternion.slerp(target[i],prayer);
        // Keep the elbows open until both palms face one another. Only
        // close the remaining gap after the fingertips point upward.
        const open=s*.356*Math.sin(prayer*Math.PI);
        b[arm].quaternion.premultiply(this.elbow.setFromAxisAngle(up,open));
      }
    }
    if(offer&&!offer.retiring)offer.feet(b,this.legs.value,plane.side*this.pose.scale.x/this.pose.scale.y,plane.forward*this.pose.scale.z/this.pose.scale.y);
    else if(stance&&!edging)pavement.z-=stance.balance(b,this.legs.value);
    else this.approaching?.placeFeet(b,this.pose.scale,this.legs.value);
    this.legs.feet.rest();
    const boot=this.look.outfit==="trenchCoat"||this.look.outfit==="imperialBroca";
    let billow=0;
    if(this.prints){
      if(offer&&!offer.retiring||stance&&!edging||reduced||this.approaching||sit>=.01)this.prints.leave();
      else {
        this.prints.follow(this.group,b,this.pose.scale,this.legs.value,theta,this.velocity,walk,smoothTime,active,plain,!!hold?.turn);
        if(edging&&stance){
          for(let i=0;i<2;i++){
            const k=i?11:14,toe=this.lengths[i];
            this.prints.contact(i,toe,plain);
            stance.orient(b[k],b[k+1],b[k+2],toe.roll,walk,toe.lift,!!hold?.heel(i?1:-1),plain>.01&&!hold?.turn);
            stance.settle(b[k],b[k+1],b[k+2],toe);
          }
          pavement.z-=stance.balance(b,this.legs.value);
        }
        if(hold?.turn)this.prints.remember(b);
        const flow=this.prints.live?plain*smooth(.003,.634,walk):0;
        billow=Math.max(flow,edging&&boot?.548*steep:0);
      }
    }
    // Stair support replaces the footprint on a riser. Keep using the
    // posed shoe as the toe comes up under the fold, including on stairs
    // approached diagonally where one foot is much higher than the other.
    if(stance){
      const skirt=this.look.outfit;
      const border=monkRole(role)?.156:skirt==="trenchCoat"?.443:
        skirt==="newChinese"?.293:skirt==="hanfuCape"?.168:.199;
      stance.liftBorder(b[19],pavement,border);
      const [left,right]=this.legs.value;
      const knee=smooth(.214,.39,Math.max(left.z,right.z))*walk;
      const pivot=hold?.turn?.77*smooth(.002,.126,hold.spin)*(1-smooth(.845,1,hold.spin)):0;
      billow=Math.max(billow,knee,pivot);
    }
    if(offer){
      this.legs.feet.fit(b,boot,offer.dip);
      offer.brace(this);
    }else if(billow>0)this.legs.feet.fit(b,boot,billow);
    if(craft){
      if(role==="flute"){
        // Centre of the flautist’s lip on the portrait surface at v=.177.
        craft.mouth.set(0,.1498,.34967);
        craft.head.identity();
        for(const j of [3,2,1,0]){
          craft.mouth.applyQuaternion(b[j].quaternion).add(b[j].position);
          craft.head.premultiply(b[j].quaternion);
        }
      }
      craft.plan(role!,actTime,walk,reduced,aware,bows,sway*walk,(hipY-.971)*4.72*walk);
      if(role==="florist"){
        this.give(craft);
        if(showBud){
          const l=craft.left;
          l.p.x=mix(l.p.x,.252,showBud);
          l.p.y=mix(l.p.y,1.152,showBud);
          l.p.z=mix(l.p.z,.567,showBud);
          l.q.slerp(this.nape.setFromEuler(handAngles.set(.564,.137,-.042,"YXZ")),showBud);
        }
      }
      if(role==="flute")playFingers(b,this.fluteNote,craft.lift,smoothTime,reduced);
      for(const side of [-1,1] as const){
        const {p,q}=side===1?craft.left:craft.right;
        this.holdHandle(side,p.x*this.pose.scale.x,p.y*this.pose.scale.y,p.z*this.pose.scale.z,
          this.gripFrame.copy(q));
      }
      if(role==="flute"){
        // Turning the lower hand over the pipe pronates the forearm.
        // Share that roll with the wrist. The inverse leaves the flute,
        // the six articulating pads and the mouth exactly in place.
        const axis=restDirection.copy(b[10].position).normalize();
        restTwist.setFromAxisAngle(axis,.651+.733*craft.lift);
        b[9].quaternion.multiply(restTwist);
        b[10].quaternion.premultiply(restTwist.invert());
        // The opposite palm faces up under the tube when carried.
        axis.copy(b[7].position).normalize();
        restTwist.setFromAxisAngle(axis,-.394*(1-craft.lift));
        b[6].quaternion.multiply(restTwist);
        b[7].quaternion.premultiply(restTwist.invert());
        this.silk?.follow(b,smoothTime,reduced);
      }
    }
    if(working){
      // Drive the tip across the paving while allowing the grip to slide
      // along the wooden shaft. A bow cannot send the handle through a face.
      const stroke=reduced?0:Math.cos(clock*1.82)*(1-walk)*(1-gesture);
      const reach=.336+.041*Math.sin(clock*1.82)*idle+.018*gesture;
      const gx=-.44-.12*stroke-.029*walk+.01*gesture,gy=1.021-.024*gesture+.052*walk;
      const dir=this.toolDirection.set(-.44-.493*stroke-.128*walk-.032*gesture-gx,
        .012+.155*walk+.017*stroke*stroke-gy,.811-.182*walk+.046*gesture-.051*stroke*stroke-reach);
      const len=dir.length();
      const shaft=this.gripFrame.setFromUnitVectors(downward,dir.normalize());
      // The loose fan trails the moving handle and recovers at either
      // end of the sweep. The anchor stays on the floor, even on a bow.
      const fan=b[35],pressure=(1-walk)*(1-gesture);
      const flex=reduced?0:-.029*Math.sin(clock*1.82)*pressure;
      fan.quaternion.copy(shaft).invert().slerp(restTwist.identity(),walk*.23);
      fan.position.set(flex,0,.0022*stroke).applyQuaternion(fan.quaternion);
      fan.position.y-=.828;
      fan.scale.x=1+.088*pressure*(1-stroke*stroke);
      this.holdHandle(-1,gx*this.pose.scale.x,gy*this.pose.scale.y,reach*this.pose.scale.z,shaft);
      // The heel of the hand follows the sliding grip. The base of the
      // handle stays a fixed distance from the bristles on the paving.
      b[20].quaternion.copy(b[24].quaternion);
      b[20].position.copy(downward).applyQuaternion(b[20].quaternion)
        .multiplyScalar(len-.828).add(b[24].position);
    }
    if(this.inConversation&&this.opening>.001){
      // Prefer the hand away from the speaker's prop. When both hands
      // are occupied, answer with just the eyes and a dip of the chin.
      const side=holding(role,1)?-1:1;
      if(!holding(role,side)){
        const S=this.pose.scale;
        const weight=this.opening;
        this.grasp(side,(.491+.04*weight)*S.x*side,(1.248+.05*weight)*S.y,.516*S.z,0,weight,0,
          invite[side>0?1:0]);
      }
    }
    if(hold)hold.arm(this,reduced);
    const ink=this.body.material.opacity;
    if(this.mark.visible){
      this.mark.material.opacity=(.865+.083*breath)*ink;
      this.mark.quaternion.copy(this.shadow.quaternion);
      if(!reduced)this.mark.rotateY(clock*.242);
    }
    if(this.brushShade){
      const shade=this.brushShade;
      const p=shade.position.copy(b[35].position);
      for(const i of [20,10,9,8,2,1,0])p.applyQuaternion(b[i].quaternion).add(b[i].position);
      p.multiply(this.pose.scale);
      const stone=p.x*plane.side+p.z*plane.forward;
      const amount=(1-smooth(.021,.116,p.y-stone))*ink;
      shade.visible=amount>.05;
      p.y=stone+.012;
      shade.quaternion.copy(this.shadow.quaternion);
      shade.scale.set(.351*amount*b[35].scale.x,1,.143*amount);
    }
    this.shadow.scale.set((1-.048*walk)*ink,1,(1+.24*swing*swing*walk)*ink);
  }
  private holdHandle(side:-1|1,x:number,y:number,z:number,rotation:T.Quaternion){
    const hand=holding(this.role,side);
    if(!hand)return 0;
    const excess=this.grasp(side,x,y,z,0,1,0,rotation.multiply(hand.turn));
    this.bones[side>0?23:24].quaternion.copy(hand.inverse);
    return excess;
  }
  // The stem is normally part of the traveller. It changes hands once,
  // in the vase, so the empty fingers can withdraw without lifting it.
  private placing=-1;
  offerMagnolia(seconds:number){
    this.placing=seconds;
    this.bones[36].scale.setScalar(seconds>=offering.release?.00001:1);
  }
  private give(craft:CraftGesture){
    const t=this.placing;
    if(t<0)return;
    const down=smooth(.462,1.673,t),letGo=smooth(offering.release,3.496,t);
    const slide=smooth(1.682,2.399,t);
    const carrying=down*(1-letGo);
    const {x,z,grip}=offering;
    const dir=this.group.rotation.y;
    const c=Math.cos(dir),s=Math.sin(dir);
    const dx=x-this.group.position.x,dz=z-this.group.position.z;
    const l=craft.left,a=this.pose.scale;
    const offeredX=dx*c-dz*s,offeredZ=dx*s+dz*c;
    // Rest the open side of the fist against the sash on the way back.
    // Return to the working pose once back at the flower bench.
    const rest=smooth(2.657,3.687,t);
    const lift=.151*smooth(.14,1.04,t)*(1-slide);
    l.p.x=mix(mix(l.p.x,.338,rest),offeredX/a.x,carrying);
    l.p.z=mix(mix(l.p.z,.355,rest),offeredZ/a.z,carrying);
    l.p.y=mix(mix(l.p.y,1.054,rest),grip/a.y,carrying)+(lift+.025*letGo*(1-letGo))/a.y;
    l.q.slerp(this.nape.identity(),down);
  }
  holdKettle(x:number,y:number,z:number,angle:number){
    return this.holdHandle(-1,x,y,z,this.gripFrame.setFromAxisAngle(roll,angle));
  }
  supportLid(x:number,y:number,z:number,angle:number,lift:number){
    const s=smooth(.103,.802,lift);
    const reach=4*s*(1-s);
    // Pass over the spout, settle on the finial, turn with the lid.
    const frame=this.gripFrame.setFromEuler(handAngles.set(.168*(1-s),.734*(1-s),mix(.127,angle,s),"YXZ"));
    return this.holdHandle(1,mix(.303,x,s),mix(.819,y,s)+.173*reach,mix(.368,z,s)+.045*reach,frame);
  }
  useGroundContact(){this.shadow.visible=false}
  landed(side:number){
    const ankle=this.bones[side===1?13:16];
    ankle.updateWorldMatrix(true,false);
    return soleGap(ankle.matrixWorld,this.group.position.y,this.strip)<.013;
  }
  soleContact(side:number,center:T.Vector3,toe:T.Vector3,support?:T.Vector3){
    const ankle=this.bones[side===1?13:16];
    ankle.updateWorldMatrix(true,false);
    center.set(0,-.104,.049).applyMatrix4(ankle.matrixWorld);
    toe.set(0,-.104,.191).applyMatrix4(ankle.matrixWorld);
    if(support){
      if(this.strip instanceof Walkway)soleGap(ankle.matrixWorld,this.group.position.y,this.strip,support);
      else support.copy(center);
    }
  }
  broomTip(out:T.Vector3){
    return this.bones[35].getWorldPosition(out);
  }
  private readonly readyArm=[new T.Quaternion(),new T.Quaternion(),new T.Quaternion()];
  get mantleWidth(){return this.pose.scale.x}
  get canopy(){return this.paper?.raised&&!this.withFoldedPaper?this.paper:undefined}
  get sheltering(){return !!this.paper?.inHand&&!this.withFoldedPaper}
  get robeHeight(){return this.pose.scale.y/.793}
  // Eye centre on the face chart (.407 of the chin-to-crown height).
  get standingEyes(){return this.pose.scale.y*(1.299+this.neckHeight+.326)}
  incenseBow(amount:number,attention:number){
    // Keep the hips over the heels and let the shoulder origin follow the
    // torso before solving for the two hands around the same three sticks.
    this.bones[0].position.y-=.107*amount;
    this.bones[0].position.z+=.15*amount;
    this.bones[0].rotation.x+=.229*amount;
    this.bones[1].rotation.x+=.541*amount;
    this.bones[2].rotation.x+=.661*amount;
    this.focusHands(attention);
  }
  // Two-link arm solver in the shoulder parent's frame. The target is
  // the centre of the grip (not the wrist), expressed in group units.
  grasp(side:-1|1,x:number,y:number,z:number,tilt=0,weight=1,curl=-1.318,orientation?:T.Quaternion){
    const k=side===1?5:8;
    const shoulder=this.bones[k],elbow=this.bones[k+1],palm=this.bones[k+2];
    if(weight<1){
      this.readyArm[0].copy(shoulder.quaternion);this.readyArm[1].copy(elbow.quaternion);this.readyArm[2].copy(palm.quaternion);
    }
    const q=this.target.identity();
    const wrist=this.held.set(x,y,z).divide(this.pose.scale);
    const hand=orientation?this.elbow.copy(orientation):this.elbow.setFromEuler(handAngles.set(curl,.23*side,tilt,"XYZ"));
    const grip=this.toolDirection.set(0,-.106,.016).applyQuaternion(hand);
    wrist.sub(grip);
    for(const j of [0,1,2]){
      const b=this.bones[j];
      q.copy(b.quaternion).invert();
      wrist.sub(b.position).applyQuaternion(q);
      hand.premultiply(q);
    }
    wrist.sub(shoulder.position);
    const u=elbow.position.length(),v=palm.position.length();
    const target=Math.max(.009,wrist.length());
    const d=Math.min(u+v-.001,Math.max(Math.abs(u-v)+.001,target));
    wrist.multiplyScalar(1/target);
    const a=(u*u-v*v+d*d)/(2*d);
    // An outwards elbow bend keeps the sleeve clear of the sash.
    const joint=this.toolDirection.set(side*.50,-1,-.22);
    joint.addScaledVector(wrist,-joint.dot(wrist)).normalize();
    joint.multiplyScalar(Math.sqrt(Math.max(.0001,u*u-a*a))).addScaledVector(wrist,a);
    wrist.multiplyScalar(d).sub(joint);
    shoulder.quaternion.setFromUnitVectors(restDirection.copy(elbow.position).normalize(),joint.normalize());
    q.copy(shoulder.quaternion).invert();
    elbow.quaternion.setFromUnitVectors(restDirection.copy(palm.position).normalize(),wrist.applyQuaternion(q).normalize());
    q.premultiply(restTwist.copy(elbow.quaternion).invert());
    palm.quaternion.multiplyQuaternions(q,hand);
    if(weight<1){
      for(let i=0;i<3;i++)this.bones[k+i].quaternion.slerp(this.readyArm[i],1-weight);
    }
    return target-d;
  }

  dispose(){
    if(this.closed)return;
    this.closed=true;
    this.pattern.release();
    this.body.skeleton.dispose();
    this.body.customDepthMaterial?.dispose();
    this.body.material.dispose();this.mark.geometry.dispose();this.mark.material.dispose();
  }
}
