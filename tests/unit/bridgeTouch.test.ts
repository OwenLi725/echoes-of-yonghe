import * as T from "three";
import {expect,it} from "vitest";
import {gatherings} from "../../src/world/companions";
import {ResidentWalk} from "../../src/world/procession";
import {FootTraffic} from "../../src/world/passing";
import {OpenWorldNavGrid} from "../../src/world/navGrid";
import {WORLD_NPCS} from "../../src/world/worldLayout";
import {paving} from "../../src/world/footing";
import {HumanAvatarRig,outfitOf} from "../../src/scene/avatarRig";
import {pivots} from "../../src/scene/atelier/figure";
import {bridgeTouch,linkSleeves} from "../../src/scene/atelier/linkedSleeves";

it("keeps the wrist beads on the wrist when the other strand turns",()=>{
  const {look,role}=outfitOf(WORLD_NPCS.find(p=>p.id==="lin_uncle")!);
  for(const light of [false,true]){
    const rig=new HumanAvatarRig(look,undefined,light,role);
    const bare=new HumanAvatarRig({...look,braceletColor:""},undefined,light,role);
    const {body}=rig,p=body.geometry.attributes.position,dry=bare.body.geometry.attributes.position;
    // The wrist string is the only insert between the two matching meshes.
    let first=0;
    while(first<dry.count&&p.getX(first)===dry.getX(first)&&p.getY(first)===dry.getY(first)&&
      p.getZ(first)===dry.getZ(first))first++;
    const count=p.count-dry.count,after=first+count;
    expect(count).toBeGreaterThan(300);
    expect(p.getY(after)).toBeCloseTo(dry.getY(first),6);
    const wrist=body.skeleton.bones[7],anchor=new T.Vector3(),position=new T.Vector3();
    const inverse=new T.Matrix4(),bias=new T.Vector3();
    let worst=0;
    for(let i=0;i<18;i++){
      rig.animate(i<9?"walking":"still",.78*i,.23*i,false,1/24,i<9?1.38:0);
      rig.group.updateMatrixWorld(true);
      inverse.copy(wrist.matrixWorld).invert().multiply(body.matrixWorld);
      const [,,x,y,z]=pivots[7];
      bias.set(x,y,z);
      for(let j=first;j<after;j++){
        body.getVertexPosition(j,position).applyMatrix4(inverse);
        anchor.fromBufferAttribute(p,j).sub(bias);
        worst=Math.max(worst,position.distanceTo(anchor));
      }
    }
    rig.dispose();bare.dispose();
    expect(worst).toBeLessThan(.00001);
  }
},12000);

const grid=new OpenWorldNavGrid();
const make=(actor:ResidentWalk,small:boolean)=>{
  const {look,role}=outfitOf(actor.def);
  return new HumanAvatarRig(look,undefined,small,role,!small&&actor.def.id==="pilgrim_zhou_court");
};
const position=new T.Vector3();
function edges(rig:HumanAvatarRig,side:number){
  const g=rig.body.geometry,bones=g.attributes.skinIndex,ix=g.index!,hair=new Set<number>();
  for(let i=g.drawRange.start;i<Math.min(ix.count,g.drawRange.start+g.drawRange.count);i++){
    const j=ix.getX(i),k=bones.getX(j);
    if(k===3||k===4||k===21||k===22||k>=37&&k<=40)hair.add(j);
  }
  expect(hair.size).toBeGreaterThan(300);
  return ()=>{
    let nearest=-Infinity;
    for(const j of hair){
      rig.body.getVertexPosition(j,position).applyMatrix4(rig.body.matrixWorld);
      nearest=Math.max(nearest,side*position.x);
    }
    return nearest;
  };
}

function sequence(hz:number,seed:number,detail:string){
  const people=WORLD_NPCS.map((n,i)=>new ResidentWalk(n,grid,i));
  const visit=gatherings(people).get("home")!;
  const [a,b]=visit.actors,r=make(a,detail==="small"),s=make(b,detail==="small");
  if(detail==="far"){r.frameHeight(64);s.frameHeight(64)}
  const left=paired(r,s,1),right=paired(r,s,-1);
  const hairA=edges(r,1),hairB=edges(s,-1);
  const traffic=new FootTraffic();
  const arm=r.body.skeleton.bones,other=s.body.skeleton.bones;
  const dt=1/hz;
  const wrist=new T.Vector3(),elbow=new T.Vector3(),fingers=new T.Vector3(),q=new T.Quaternion();
  const chest=new T.Matrix4(),hand=new T.Matrix4(),after=new T.Matrix4();
  const inBody=(dest:T.Matrix4,k:number)=>{
    chest.copy(other[2].matrixWorld).invert();
    return dest.multiplyMatrices(chest,other[k].matrixWorld);
  };
  let parting=false,walk=0,stopped=0,unlace=0,reach=0,slide=0,angle=0;
  let gap=0,handGap=Infinity,cuff=Infinity,hair=Infinity,error=0,apart=Infinity;
  visit.start(true,false,true);
  for(let i=0;i<60*hz;i++){
    const t=i/hz;
    visit.update(dt,15,45,false,false,true);
    traffic.begin(15,45,dt);
    for(const actor of people){
      const {x,z}=actor;
      if(visit.playing&&visit.posing&&visit.contains(actor))visit.poseForPhoto(actor,dt);
      else actor.step(dt,t+seed,15,45,false,false,traffic);
      traffic.add(actor.x,actor.z,x,z,dt);
      if(visit.index<3||actor!==a&&actor!==b)continue;
      const rig=actor===a?r:s;
      rig.group.position.set(actor.x,paving(actor.x,actor.z),actor.z);
      rig.group.rotation.y=actor.yaw;
      rig.stepSideways(actor.lateral);
      rig.glance(actor.gaze);
      rig.address(visit.passage==="listening"||!!visit.line,visit.words(actor));
      rig.animate(actor.action,actor.phase,t+seed,false,dt,actor.speed);
    }
    if(!visit.current.armInArm){
      if(parting)break;
      continue;
    }
    apart=Math.min(apart,Math.hypot(a.x-b.x,a.z-b.z));
    slide=Math.max(slide,Math.abs(a.x-a.at.x),Math.abs(b.x-b.at.x));
    const contact=bridgeTouch(visit),weight=Math.abs(contact);
    const atRest=contact<0,k=atRest?8:5,grip=atRest?23:24;
    s.group.updateMatrixWorld(true);inBody(hand,grip);
    const excess=linkSleeves(r,s,contact);
    s.group.updateMatrixWorld(true);inBody(after,grip);
    for(let j=0;j<16;j++)error=Math.max(error,Math.abs(after.elements[j]-hand.elements[j]));
    if(weight>=.9999){
      if(atRest)stopped+=dt;else walk+=dt;
      reach=Math.max(reach,excess);
    }
    if(visit.parting){
      parting=true;
      if(weight>0&&weight<1)unlace+=dt;
    }
    if(weight&&(weight<1||i%Math.max(1,Math.floor(hz*.164))===0)){
      const [cloth,...palm]=(atRest?right:left)();
      const near=Math.min(...palm);
      cuff=Math.min(cuff,cloth);
      handGap=Math.min(handGap,near);
      if(weight>=.9999)gap=Math.max(gap,near);
      if(i%5===0)hair=Math.min(hair,-hairA()-hairB());
      arm[k+2].getWorldQuaternion(q).normalize();
      arm[k+2].getWorldPosition(wrist);arm[k+1].getWorldPosition(elbow);
      fingers.set(0,-.106,.016).applyQuaternion(q);
      angle=Math.max(angle,wrist.sub(elbow).angleTo(fingers));
    }
    if(visit.complete&&visit.observer)visit.leave();
  }
  r.dispose();s.dispose();
  return {walk,stopped,unlace,reach,slide,apart,handGap,cuff,hair,gap,angle,error};
}

for(const [hz,seed,detail] of [[60,13,"near"],[24,4,"far"],[12,2,"small"]] as const){
  it("supports, turns and releases without losing the sleeve at "+hz+" fps ("+detail+")",()=>{
    const result=sequence(hz,seed,detail);
    const {walk,stopped,unlace,reach,slide,apart,handGap,cuff,hair,gap,angle,error}=result;
    expect(walk).toBeGreaterThan(3.12);
    expect(stopped).toBeGreaterThan(6.7);
    expect(unlace).toBeGreaterThan(1);
    expect(reach).toBeLessThan(.0001);
    expect(slide).toBeLessThan(.006);
    expect(apart).toBeGreaterThan(1.05);
    expect(handGap).toBeGreaterThan(-.25);
    expect(cuff).toBeGreaterThan(0);
    expect(hair).toBeGreaterThan(.015);
    expect(gap).toBeLessThan(detail==="near"?4:6);
    expect(angle).toBeLessThan(.72);
    expect(error).toBeLessThan(1e-6);
  },14000);
}

// Compare the posed hand, fingertips and cuff to the actual embroidered sleeve.
const tmp=new T.Vector3(),nearby=new T.Vector3(),normal=new T.Vector3(),delta=new T.Vector3();
const scratch=new T.Triangle();
function sleeve(rig:HumanAvatarRig,side:number){
  const bone=side>0?5:8;
  const g=rig.body.geometry,weights=g.attributes.skinIndex,position=g.attributes.position;
  const ix=g.index!,tri:number[]=[],ids=new Map<number,T.Vector3>();
  const own=(j:number)=>weights.getX(j)===bone||weights.getX(j)===bone+1;
  for(let i=g.drawRange.start;i<Math.min(ix.count,g.drawRange.start+g.drawRange.count);i+=3){
    const j=ix.getX(i);
    if(!own(j)||position.getY(j)<.852)continue;
    for(let n=i;n<i+3;n++){
      const index=ix.getX(n);
      tri.push(index);
      if(!ids.has(index))ids.set(index,new T.Vector3());
    }
  }
  const facets=[] as T.Triangle[],bounds:T.Box3[]=[],boxes:T.Box3[]=[];
  for(let i=0;i<tri.length;i+=3){
    facets.push(new T.Triangle(ids.get(tri[i])!,ids.get(tri[i+1])!,ids.get(tri[i+2])!));
    bounds.push(new T.Box3());
    if(i%72===0)boxes.push(new T.Box3());
  }
  const refresh=()=>{
    rig.group.updateMatrixWorld(true);
    for(const [key,p]of ids)rig.body.getVertexPosition(key,p).applyMatrix4(rig.body.matrixWorld);
    for(const b of boxes)b.makeEmpty();
    for(let i=0;i<facets.length;i++){
      const f=facets[i];
      bounds[i].makeEmpty().expandByPoint(f.a).expandByPoint(f.b).expandByPoint(f.c);
      boxes[Math.floor(i/24)].union(bounds[i]);
    }
  };
  // Skip triangle blocks beyond the nearest surface found so far.
  const away=(p:T.Vector3,b:T.Box3,d:number)=>{
    return p.x<b.min.x-d||p.x>b.max.x+d||p.y<b.min.y-d||p.y>b.max.y+d||p.z<b.min.z-d||p.z>b.max.z+d;
  };
  function distance(p:T.Vector3){
    let best=.046,sign=1;
    for(let h=0;h<boxes.length;h++){
      if(away(p,boxes[h],best))continue;
      for(let i=24*h;i<Math.min(24*(h+1),facets.length);i++){
        if(away(p,bounds[i],best))continue;
        const f=facets[i];
        f.closestPointToPoint(p,nearby);
        const d=nearby.distanceTo(p);
        if(d<best){
          best=d;
          sign=f.getNormal(normal).dot(delta.subVectors(p,nearby))>=0?1:-1;
        }
      }
    }
    return best*sign;
  }
  return {distance,refresh};
}
// Distances below are millimetres. Retain the closest point of the cuff,
// palm and each separate digit, including the thumbnail and wrist string.
function paired(rig:HumanAvatarRig,coat:HumanAvatarRig,side:number){
  const bone=side>0?5:8,first=side>0?25:30;
  const g=rig.body.geometry,weights=g.attributes.skinIndex,position=g.attributes.position;
  const edge=sleeve(coat,-side);
  const ix=g.index!,active=new Set<number>(),groups:number[][]=[[],[],[],[],[],[],[]];
  for(let i=g.drawRange.start;i<Math.min(ix.count,g.drawRange.start+g.drawRange.count);i++)active.add(ix.getX(i));
  for(const j of active){
    const k=weights.getX(j),next=weights.getY(j);
    if(k===bone||k===bone+1)groups[0].push(j);
    if(k===bone+2)groups[next>=first&&next<first+5?next-first+2:1].push(j);
    if(k>=first&&k<first+5)groups[k-first+2].push(j);
  }
  return ()=>{
    rig.group.updateMatrixWorld(true);edge.refresh();
    return groups.map(ids=>{
      let d=.05;
      for(const i of ids){
       const p=rig.body.getVertexPosition(i,tmp).applyMatrix4(rig.body.matrixWorld);
       d=Math.min(d,edge.distance(p));
      }
      return Math.round(d*1e5)*.01;
    })
  }
}
