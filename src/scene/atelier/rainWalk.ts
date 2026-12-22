import * as T from "three";
import {MAX_RENDERED_PEERS} from "../../state/coPresenceSim";
import {LENS_BLOCKERS} from "../../world/cameraPaths";
import {enclosedAt} from "../../world/northPlan";
import {lightCourt} from "../../world/lightHall";
import {isInsideMainHallCutaway} from "../../world/navGrid";
import type {AvatarAction,OilPaper as Paper} from "../../types/sanctuary";
import type {Studio} from "./studio";
import type {HumanAvatarRig} from "./walker";
import {UmbrellaStand,type Umbrella} from "./oilPaper";
import type {PainterlyAtmosphereUniforms} from "../celShaders";

// The stave tilts out to the right as the runner slides down. The whole
// stroke (not just the open disc) fits inside a cylinder beside the walker.
// Use the same walls, raised lintels and door gaps as the moving lens.
export const stroke={x:-.904,z:.112,r:1.646};
export const lower=.515,raise=.663;
export function umbrellaSpace(x:number,y:number,z:number,yaw:number){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const u=x+stroke.x*c+stroke.z*s,v=z-stroke.x*s+stroke.z*c;
  let square=9;
  for(const b of LENS_BLOCKERS){
    if((b[4]??0)>y+2.89||(b[5]??20)<y+1.216)continue;
    const dx=Math.abs(u-b[0])-b[2];
    if(dx>3)continue;
    const dz=Math.abs(v-b[1])-b[3];
    if(dz>3)continue;
    square=Math.min(square,Math.max(0,dx)**2+Math.max(0,dz)**2);
    if(square<=stroke.r*stroke.r)return 0;
  }
  return Math.sqrt(square)-stroke.r;
}

// Each participant carries the umbrella on their own free hand. A brush,
// bowl, flute, broom, or two-handed strand always has first claim on it.
const guests=new Map<string,Paper>([
  ["pilgrim_zhou_court","pine"],["pilgrim_su_willow","honey"],["north_path","pine"],
  ["novice_yuan","honey"],["florist_qiao","vermilion"],["falun_keeper","pine"],
  ["wanfu_carpenter","honey"]
]);
export const offersPaper=(id:string)=>guests.has(id);
export const rainShades=guests.size+1+MAX_RENDERED_PEERS;

// The first reservation belongs to the player. Keep a place through
// the closing stroke so another visitor cannot open into the same space.
export class OpenPaper{
  private readonly places=new Float64Array(2*rainShades);
  private end=0;
  private x=0;
  private z=0;
  reset(){this.end=0}
  gap(x:number,z:number,yaw:number){
    const a=Math.cos(yaw),b=Math.sin(yaw);
    const u=this.x=x+a*stroke.x+b*stroke.z,v=this.z=z-b*stroke.x+a*stroke.z;
    let room=49;
    for(let k=0;k<this.end;k+=2)room=Math.min(room,(u-this.places[k])**2+(v-this.places[k+1])**2);
    return Math.sqrt(room)-2*stroke.r;
  }
  hold(){
    this.places[this.end++]=this.x;
    this.places[this.end++]=this.z;
  }
}
type Visitor={owner:HumanAvatarRig;ink:Paper;item?:Umbrella;roof:T.Vector4;
  passer?:{action?:AvatarAction}};
function match(look:ReturnType<HumanAvatarRig["getLook"]>):Paper{
  switch(look.outfitColor){
    case "giltAmber":case "cinnabar":return "honey";
    case "lapis":case "celadon":return "pine";
    default:return "vermilion";
  }
}
export class RainWalk{
  readonly roofs=Array.from({length:rainShades},()=>new T.Vector4(0,0,0,0));
  private readonly rolls=new Map<HumanAvatarRig,Visitor>();
  private readonly stand:UmbrellaStand;
  private readonly lane=new OpenPaper();
  constructor(private readonly studio:Studio,sky:PainterlyAtmosphereUniforms){
    this.stand=studio.track(new UmbrellaStand(sky));
  }
  private automatic=true;
  get paper(){
    const visitor=this.roofs[0];
    return Math.min(1,visitor.w/.973);
  }
  choose(player:HumanAvatarRig,paper:Paper,allow:boolean){
    const guest=this.rolls.get(player);
    this.automatic=allow;
    if(guest&&guest.ink!==paper){
      guest.ink=paper;
      if(guest.item)guest.item.mesh.material.uniforms.plum.value=this.stand.ink(paper);
    }
  }
  register(owner:HumanAvatarRig,id?:string){
    const ink=id?guests.get(id):"vermilion";
    if(ink)this.rolls.set(owner,{owner,ink,roof:this.roofs[this.rolls.size]});
  }
  reserve(owner:HumanAvatarRig){
    this.rolls.set(owner,{owner,ink:match(owner.getLook()),roof:this.roofs[this.rolls.size],passer:{}});
  }
  // A slot can change owners. Do not lend the preceding passer's gesture
  // to a new arrival, or assign simulated actions to a real guest.
  passing(owner:HumanAvatarRig,arrival:boolean,action?:AvatarAction){
    const v=this.rolls.get(owner)!;
    v.passer!.action=action;
    if(!arrival)return;
    if(v.item?.inHand)owner.carry(v.item,false,0,true);
    if(action){
      v.ink=match(owner.getLook());
      if(v.item)v.item.mesh.material.uniforms.plum.value=this.stand.ink(v.ink);
    }
  }
  frame(rain:boolean,quiet:boolean,dt:number,player:HumanAvatarRig,action:AvatarAction,
    people:readonly {rig:HumanAvatarRig,action:AvatarAction}[],filming:boolean){
    const floor=this.studio.floor;
    this.lane.reset();
    for(const v of this.rolls.values()){
      const {owner,roof}=v;
      roof.w=0;
      const folded=owner.withFoldedPaper;
      if(!rain&&!v.item?.inHand&&!folded)continue;
      const me=owner===player;
      const act=me?action:v.passer?v.passer.action:people.find(n=>n.rig===owner)?.action;
      const handsFree=(act==="walking"||act==="still"||act==="greeting")&&owner.freeForPaper;
      const {x,y,z}=owner.group.position;
      const inHall=isInsideMainHallCutaway(x,z)||enclosedAt(x,z)||lightCourt(x,z);
      const hidden=filming||!owner.group.visible;
      const yaw=owner.group.rotation.y;
      const gap=this.lane.gap(x,z,yaw);
      const room=Math.min(gap,umbrellaSpace(x,y,z,yaw));
      const outside=rain&&(!me||this.automatic)&&!hidden&&handsFree&&!inHall&&
        floor.shelter(x,z)<(v.item?.raised?.842:.566)&&room>(v.item?.raised?lower:raise);
      if(!outside&&!v.item?.inHand&&!folded)continue;
      if(!v.item){
        v.item=this.stand.borrow(v.ink);
        v.item.mesh.material.uniforms.carrier.value=me?1:0;
      }
      // Tighten the last part of a fold during a sprint or a sharp turn.
      owner.carry(v.item,outside,dt,quiet||!folded&&hidden,inHall?0:Math.min(1,room/lower),!handsFree);
      v.item.shade(roof,owner.body.material.opacity);
      if(v.item.raised&&!folded)this.lane.hold();
    }
  }
}
