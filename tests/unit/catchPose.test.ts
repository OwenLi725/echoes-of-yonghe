import {digitOf} from "../../src/scene/atelier/fingers";
import {pitch,size,originX,originZ,relief} from "./palmSurface";
import {describe,expect,it} from "vitest";
import * as T from "three";
import {HumanAvatarRig} from "../../src/scene/atelier/walker";
import {CatchPose} from "../../src/scene/atelier/catchPose";
import {UmbrellaStand} from "../../src/scene/atelier/oilPaper";
import {createSharedAtmosphereUniforms} from "../../src/scene/celShaders";
import {FourGifts} from "../../src/scene/atelier/fourGifts";
import {Model,type Studio} from "../../src/scene/atelier/studio";
import {SKIN} from "../../src/scene/atelier/wardrobe";
import {createDefaultPublicLook,OUTFIT_STYLE_OPTIONS} from "../../src/state/avatarStudio";
function workbench(){
  const parts:{dispose:()=>void}[]=[];
  const track=<A extends {dispose:()=>void}>(v:A)=>{parts.push(v);return v};
  const painter={track,workshop:{afterglow:0},shape(_key:string,build:(g:Model)=>void){
    const g=new Model();build(g);return track(g.geometry(true));
  }};
  return {studio:painter as unknown as Studio,clear:()=>{for(const p of parts)p.dispose()}};
}
const v=new T.Vector3(),w=v.clone(),local=new T.Matrix4(),hand=new T.Quaternion(),last=hand.clone();
function skin(geo:T.BufferGeometry){
  const {position,skinIndex,surface}=geo.attributes;
  const list=[];
  for(let i=0;i<position.count;i++){
    const bone=skinIndex.getX(i);
    if((bone===7||digitOf(1,bone)>=0)&&surface.getZ(i)===SKIN)list.push(i);
  }
  return list;
}
function surfaceUnder(rig:HumanAvatarRig,pose:CatchPose,knuckles:number[],cloud:Float32Array){
  const mesh=rig.body;
  rig.group.updateMatrixWorld(true);
  local.copy(rig.group.matrixWorld).invert().multiply(mesh.matrixWorld);
  const p=mesh.geometry.attributes.position;
  for(const n of knuckles){
    mesh.applyBoneTransform(n,v.fromBufferAttribute(p,n)).applyMatrix4(local);
    v.sub(pose.palm).toArray(cloud,3*n);
  }
  return relief(mesh.geometry,cloud,true);
}
function surfaceAbove(gifts:FourGifts,pose:CatchPose,season:"spring"|"summer"|"autumn"|"winter"){
  gifts.display(pose,season,false);
  const piece=gifts.root.children.find(n=>n.visible) as T.Mesh;
  piece.updateWorldMatrix(true,false);
  const g=piece.geometry;
  local.copy(gifts.root.parent!.matrixWorld).invert().multiply(piece.matrixWorld);
  const p=g.attributes.position;
  const xyz=new Float32Array(p.count*3);
  for(let n=0;n<p.count;n++){
    v.fromBufferAttribute(p,n).applyMatrix4(local).sub(pose.palm).toArray(xyz,n*3);
  }
  return relief(g,xyz,false);
}
function gap(skin:Float32Array,gift:Float32Array){
  let minimum=Infinity,dips=0,j=0;
  for(let i=0;i<skin.length;i++){
    const d=gift[i]-skin[i];
    if(d<minimum){minimum=d;j=i}
    if(d<0)dips++;
  }
  const x=(j%size)*pitch+originX,z=Math.floor(j/size)*pitch+originZ;
  return {minimum,x,z,dips};
}
const seasons=["spring","summer","autumn","winter"] as const;
function model(rig:HumanAvatarRig,pose:CatchPose,elapsed:number,dt:number){
  rig.group.rotation.y=Math.PI+pose.travel;
  rig.glance(pose.glance());rig.lookAtLevel(pose.pitch());
  rig.animate("still",0,elapsed,false,dt,0,4.2);
}

describe("four things held in the hand",()=>{
  for(const body of ["balanced","slim","petite","tall"] as const){
    it("touches the skin without crossing a finger in all five outfits, "+body,()=>{
      const bench=workbench();
      for(const {id:outfit} of OUTFIT_STYLE_OPTIONS){
        const tag=body+" "+outfit;
        const rig=new HumanAvatarRig({...createDefaultPublicLook(),body,outfit});
        const pose=new CatchPose();
        const gifts=new FourGifts(bench.studio,rig.group);
        const mesh=rig.body;
        const palm=mesh.skeleton.bones[7];
        const vertices=skin(mesh.geometry);
        expect(vertices.length).toBeGreaterThan(1000);
        const cloud=new Float32Array(mesh.geometry.attributes.position.count*3);cloud.fill(NaN);
        let omega=0,speed=0,base=1,clearance=1,reach=0;
        const prior=new T.Vector3();
        const grasp=rig.grasp.bind(rig);
        rig.grasp=(...args)=>{
          const extra=grasp(...args);
          reach=Math.max(reach,extra);
          return extra;
        };
        rig.receiving(pose);
        pose.open(Math.PI,0);
        const dt=1/60;
        for(let i=0;i<384;i++){
          if(i===300)pose.release();
          pose.advance(dt,false);
          model(rig,pose,2.1+i*dt,dt);
          rig.group.updateMatrixWorld(true);
          palm.getWorldQuaternion(hand).normalize();
          palm.getWorldPosition(v);
          if(i){
            omega=Math.max(omega,hand.angleTo(last)/dt);
            speed=Math.max(speed,v.distanceTo(prior)/dt);
          }
          last.copy(hand);prior.copy(v);
          for(const j of [13,16]){
            mesh.skeleton.bones[j].localToWorld(v.set(0,-.104,.052));
            clearance=Math.min(clearance,v.y);
          }
          if(i<127||i>299)continue;
          base=Math.min(base,w.set(-1,0,0).applyQuaternion(hand).y);
          if(i>145&&i%13)continue;
          const below=surfaceUnder(rig,pose,vertices,cloud);
          for(const season of seasons){
            const above=surfaceAbove(gifts,pose,season);
            const c=gap(below,above);
            const where=tag+" "+season+" at frame "+i+" "+JSON.stringify(c);
            expect(c.dips,where).toBe(0);
            if(i>=131)expect(c.minimum,where).toBeLessThan(.002);
          }
        }
        expect(omega,tag).toBeLessThan(7.5);
        expect(speed,tag).toBeLessThan(2.56);
        expect(base,tag).toBeGreaterThan(.961);
        expect(reach,tag).toBeLessThan(.0001);
        expect(clearance,tag).toBeGreaterThan(-.003);
        expect(pose.live).toBe(false);
        rig.dispose();
      }
      bench.clear();
    },18000);
  }
  it("holds the same frame and keeps all four subjects at rest in reduced motion",()=>{
    const pose=new CatchPose();
    const rig=new HumanAvatarRig(createDefaultPublicLook());
    const bench=workbench();
    const gifts=new FourGifts(bench.studio,rig.group);
    pose.open(0,Math.PI);
    rig.receiving(pose);
    pose.advance(.017,true);
    expect(pose.ready).toBe(true);
    rig.animate("still",0,7,true,1/60);
    const origin=pose.palm.clone();
    const count=gifts.root.children.length;
    for(let i=0;i<90;i++){
      pose.advance(i%3?.016:.024,true);
      rig.animate("still",0,i,true,1/60);
      gifts.display(pose,seasons[i%4],true);
      expect(gifts.root.visible).toBe(true);
      expect(gifts.root.children.length).toBe(count);
      expect(gifts.root.children.filter(c=>c.visible)).toHaveLength(1);
      expect(gifts.root.position.distanceTo(origin)).toBeLessThan(.00001);
    }
    pose.release();pose.advance(.026,true);
    expect(pose.live).toBe(false);
    gifts.display(pose,"spring",true);
    expect(gifts.root.visible).toBe(false);
    rig.dispose();bench.clear();
  });
  it("protects the full rim in print, keeps a still lens and releases the near plane",()=>{
    const stand=new UmbrellaStand(createSharedAtmosphereUniforms());
    const sizes=[[320,568,.214],[391,844,.234],[568,320,.225],[844,390,.18],[1260,792,.122],[1920,794,.114]];
    const cameras=[[2.92,2.073],[4.32,1.38],[4.81,1.38],[5.53,1.78],[8.93,2.088],[13.2,2.439]];
    const eye=new T.PerspectiveCamera(54,1,.25,260),p=new T.Vector3(),roof=new T.Vector4();
    const errors:string[]=[];
    for(const body of ["balanced","slim","petite","tall"] as const){
      const rig=new HumanAvatarRig({...createDefaultPublicLook(),body},undefined,false,undefined,true);
      const item=stand.borrow("vermilion");
      const pose=new CatchPose();
      pose.open(Math.PI,0);pose.advance(.1,true);pose.cover(1,.1,true);
      rig.receiving(pose);
      expect(pose.lowPitch(.92)).toBeCloseTo(.192,6);
      expect(pose.lowPitch(.117)).toBe(.117);
      const mid:number[]=[];
      for(let t=0;t<3;t++){
        const dt=1/60;
        for(let k=0;k<57;k++){
          pose.advance(dt,false);
          model(rig,pose,3.8+(t*57+k)*dt,dt);
          rig.carry(item,true,dt,false);
        }
        rig.group.updateMatrixWorld(true);
        item.shade(roof,1);
        const {surface,position}=item.mesh.geometry.attributes;
        const taken:number[]=[];
        for(const [w,h,rail] of sizes)for(const [away,y] of cameras){
          const tag=[body,t,w,h,away,y].join(" ");
          eye.position.set(0,y,away);
          eye.fov=54;eye.aspect=w/h;
          eye.lookAt(0,1.52,0);
          eye.updateProjectionMatrix();eye.updateMatrixWorld(true);
          const projection=eye.projectionMatrix.clone();
          pose.compose(eye,rig,rail);
          eye.updateMatrixWorld(true);
          const m=eye.projectionMatrix.elements;
          taken.push(eye.fov,m[8],m[9],m[10]);
          const border=(1-Math.min(1,.796/eye.aspect))*.5;
          let from=1,to=0,top=1,bottom=0,depth=1;
          for(let i=0;i<position.count;i++){
            if(surface.getZ(i)===4)continue;
            p.fromBufferAttribute(position,i).applyMatrix4(item.mesh.matrixWorld).project(eye);
            from=Math.min(from,(1+p.x)*.5);
            to=Math.max(to,(1+p.x)*.5);
            top=Math.min(top,(1-p.y)*.5);
            bottom=Math.max(bottom,(1-p.y-m[9])*.5);
            depth=Math.min(depth,p.z);
          }
          if(from<border+.003||to>.997-border||top<.04||bottom>.95||depth< -1)
            errors.push([tag,from,to,border,top,bottom,depth].join(" "));
          pose.restoreLens(eye);
          eye.fov=54;eye.updateProjectionMatrix();
          expect(eye.near).toBe(.25);
          expect(eye.projectionMatrix.equals(projection)).toBe(true);
        }
        // Repeat all the shots one second apart without a breathing zoom.
        if(t===0)mid.push(...taken);
        else expect(taken).toEqual(mid);
      }
      rig.dispose();
    }
    stand.dispose();
    expect(errors.slice(0,5)).toEqual([]);
  });
  it("takes a partial turn into the next stride and faces the new lens on a quick retake",()=>{
    for(const hz of [24,60,120])for(const age of [.41,1.21,2.7]){
      const pose=new CatchPose();
      pose.open(0,-2.14);
      for(let i=0;i<hz*age;i++)pose.advance(1/hz,false);
      expect(pose.walkAway()).toBe(0);
      pose.release();
      const last=pose.travel;
      expect(pose.walkAway()).toBe(last);
      expect(Math.abs(pose.travel)).toBe(0);
      expect(pose.walkAway()).toBe(0);
      pose.advance(1/hz,false,true);
      const hand=pose.handle;
      const face=last+.203;
      pose.open(face,2.39);
      expect(Math.abs(pose.travel)).toBe(0);
      expect(pose.handle).toBe(hand);
      for(let i=0;i<3*hz;i++)pose.advance(1/hz,false);
      expect(pose.ready).toBe(true);
      expect(Math.sin((face+pose.travel-2.438)*.5)).toBeCloseTo(0,6);
    }
  });
  it("keeps turning and lifting continuous through interrupted takes",()=>{
    for(const hz of [24,30,60,120])for(const direction of [-1,1]){
      const pose=new CatchPose();
      const dt=1/hz;
      let spin=0,raise=0,view=0;
      for(let tick=0;tick<9*hz;tick++){
        if(tick===0||tick===Math.round(hz*1.7)||tick===Math.round(hz*3.1))pose.open(.26,2.943*direction);
        if(tick===Math.round(hz*1.417)||tick===Math.round(hz*2.7)||tick===Math.round(hz*7.4))pose.release();
        pose.advance(dt,false);
        expect(Math.abs(pose.travel-spin)/dt).toBeLessThan(5.58);
        expect(Math.abs(pose.handle-raise)/dt).toBeLessThan(2.22);
        expect(Math.abs(pose.focus-view)/dt).toBeLessThan(1.47);
        spin=pose.travel;raise=pose.handle;view=pose.focus;
      }
      expect(pose.live).toBe(false);
    }
  });
});
