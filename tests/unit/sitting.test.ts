import {digitOf} from "../../src/scene/atelier/fingers";
import {afterEach,beforeEach,describe,it,expect,vi} from "vitest";
import * as T from "three";
import {createDefaultPublicLook,HAIR_STYLE_OPTIONS,OUTFIT_STYLE_OPTIONS} from "../../src/state/avatarStudio";
import type {AvatarPublicLook} from "../../src/types/sanctuary";
import {guests} from "../../src/data/reunions";
import {SittingRoom} from "../../src/scene/atelier/sitting";
import {HumanAvatarRig} from "../../src/scene/atelier/walker";
import {TempleCatRig} from "../../src/scene/atelier/cat";
import {SKIN} from "../../src/scene/atelier/wardrobe";
import {relief} from "./palmSurface";

const bodies=["balanced","petite","slim","tall"] as const;
const cats=guests.filter(g=>"coatKind" in g.subject).map(g=>g.subject);
const base=createDefaultPublicLook();
const dummy={} as T.WebGLRenderer;
const full=process.env.YONGHE_CROWDS==="full";
const bench=new Set<SittingRoom>();

// Keep the real pose, rig, lens and gesture changes. Substitute only
// the paper and the WebGL draw, covered separately by reunions.mjs.
beforeEach(()=>{
  vi.stubGlobal("document",{createElement:()=>({getContext:()=>({
    createRadialGradient:()=>({addColorStop(){}}),fillRect(){},
  })})});
});
afterEach(()=>{
  for(const room of bench)room.dispose();
  bench.clear();
  vi.unstubAllGlobals();
});

function open(look:AvatarPublicLook,subject=cats[0],hz=60,together=true){
  const room=new SittingRoom();
  bench.add(room);
  const lens=room["camera"];
  const canvas=Object.assign(new EventTarget(),{isConnected:true,removeAttribute(){},setAttribute(){}}) as unknown as HTMLCanvasElement;
  let purr=0,clock=0;
  canvas.addEventListener("sitting-purr",()=>purr++);
  const paper=new T.Texture();
  room["dress"]=()=>{room["papers"].set(0,paper);room["scene"].background=paper};
  room["plate"].draw=(_,scene,camera)=>{
    scene.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
  };
  const frame=(gesture:number,frames=1,turn=0,close=false,reduced=false)=>{
    room.set({canvas,subject,together,season:0,turn,close,gesture},look);
    for(let i=0;i<frames;i++)room.draw(dummy,clock+=1/hz,reduced);
  };
  frame(0,20);
  return {room,lens,canvas,frame,person:room["self"]!,visitor:room["visitor"]!,bond:room["bond"],
    purr:()=>purr,close:()=>{room.dispose();bench.delete(room)}};
}

const cloud=new T.Vector3(),lens=new T.Matrix4(),reg=new T.Matrix4();
function points(mesh:T.SkinnedMesh,above:boolean){
  const g=mesh.geometry,{position,skinIndex,surface}=g.attributes;
  const xyz=new Float32Array(position.count*3).fill(NaN);
  reg.multiplyMatrices(lens,mesh.matrixWorld);
  for(let i=0;i<position.count;i++){
    const bone=skinIndex.getX(i);
    if(above?bone!==1:!(bone===10||digitOf(-1,bone)>=0)||surface.getZ(i)!==SKIN)continue;
    mesh.getVertexPosition(i,cloud).applyMatrix4(reg);
    xyz[3*i]=-cloud.z;
    xyz[3*i+1]=cloud.x-.0385;
    xyz[3*i+2]=-cloud.y;
  }
  return relief(g,xyz,!above);
}
function jawGap(person:HumanAvatarRig,cat:TempleCatRig){
  lens.copy(person.body.skeleton.bones[10].matrixWorld).invert();
  const hand=points(person.body,false),head=points(cat.body,true);
  let min=10,area=0;
  for(let j=0;j<hand.length;j++){
    const gap=head[j]-hand[j];
    min=Math.min(gap,min);
    if(gap<.005)area++;
  }
  return {min,area};
}

describe("A visitor with the courtyard cats",()=>{
  for(const body of bodies)it("keeps the jaw against the open palm, "+body,()=>{
    let low=Infinity,high=-Infinity,smallest=Infinity,count=0;
    for(const {id:outfit} of OUTFIT_STYLE_OPTIONS)for(const cat of cats){
      const o=open({...base,body,outfit},cat,30);
      o.frame(4,39);
      const n=full?26:10;
      for(let j=0;j<n;j++){
        if(j===1||j%9===6)o.room.stroke();
        o.frame(4,7,.27*Math.sin(j*1.572),j%2===1);
        // The chin rests on a flat palm even after a second stroke.
        expect(o.person.body.skeleton.bones.slice(49).every(b=>Math.abs(b.rotation.z)<1e-5)).toBe(true);
        const {min,area}=jawGap(o.person,o.visitor as TempleCatRig);
        low=Math.min(low,min);high=Math.max(high,min);smallest=Math.min(smallest,area);count++;
      }
      o.close();
    }
    expect(count).toBe(OUTFIT_STYLE_OPTIONS.length*cats.length*(full?26:10));
    expect(low).toBeGreaterThan(0);
    expect(high).toBeLessThan(.0035);
    expect(smallest).toBeGreaterThan(420);
  },65000);

  it("supports the step with one fixed sole while reaching and on a reversal",()=>{
    let slip=0,air=0,speed=0,clearance=1,spread=1;
    const a=new T.Vector3(),b=a.clone(),p=a.clone(),palm=a.clone();
    const left=a.clone(),right=a.clone(),hand=a.clone();
    for(const body of bodies)for(const hz of [24,30,60]){
      const o=open({...base,body},cats[1],hz),bones=o.person.body.skeleton.bones;
      const at=(joint:T.Bone,v:T.Vector3)=>joint.localToWorld(v.set(0,-.1,.069));
      for(const [pose,time] of [[0,.22],[4,2.24],[1,2.17],[4,.97],[2,1.836],[4,1.849],[3,1.934],[4,.5],[1,.682],[4,1.345],[0,1.366]]){
        for(let i=0;i<time*hz;i++){
          at(bones[13],left);at(bones[16],right);
          bones[10].localToWorld(hand.set(.0385,-.05,.014));
          o.frame(pose);
          at(bones[13],a);at(bones[16],b);
          bones[10].localToWorld(palm.set(.0385,-.05,.014));
          speed=Math.max(speed,hand.distanceTo(palm)*hz);
          spread=Math.min(spread,Math.hypot(a.x-b.x,a.z-b.z));
          air=Math.max(air,Math.min(a.y,b.y));
          clearance=Math.min(clearance,a.y,b.y);
          slip=Math.max(slip,Math.min(Math.hypot(a.x-left.x,a.z-left.z),Math.hypot(b.x-right.x,b.z-right.z)));
          if(!o.bond.active){
            // A wave on the inside went straight through the near ear.
            (o.visitor as TempleCatRig).body.skeleton.bones[1].localToWorld(p.set(0,.098,.078));
            if(p.distanceTo(palm)<.35)throw Error("hand in the cheek during a change of pose");
          }
        }
      }
      o.close();
    }
    expect(speed).toBeLessThan(5);
    expect(air).toBeLessThan(.002);
    expect(clearance).toBeGreaterThan(-.00001);
    expect(slip).toBeLessThan(.00012);
    expect(spread).toBeGreaterThan(.21);
  },30000);

  it("puts the hand back down before turning, even after a wave or a prayer",()=>{
    for(const subject of [cats[1],guests[0].subject]){
      const o=open(base,subject,30);
      const arm=o.person.body.skeleton.bones;
      const v=new T.Vector3();
      for(const raised of [1,3]){
        o.frame(raised,46);
        expect(arm[7].getWorldPosition(v).y).toBeGreaterThan(1.02);
        o.frame(2,54);
        for(const k of [7,10])expect(arm[k].getWorldPosition(v).y).toBeLessThan(.843);
      }
      o.close();
    }
  });

  it("picks actual fur through the cropped view, preserves a held pose, and leaves room to turn",()=>{
    const signs=new Set<string>();
    for(const cat of cats){
      const o=open(base,cat,30);
      const animal=o.visitor as TempleCatRig;
      const neck=animal.body.skeleton.bones[1],ear=animal.body.skeleton.bones[15];
      o.frame(4,21);
      expect(o.purr()).toBe(0);
      o.frame(4,43);
      expect(o.purr()).toBe(1);
      const point=new T.Vector3(),path=[];
      for(const [turn,near] of [[-.27,true],[0,false],[.27,true]] as const){
        o.frame(4,26,turn,near);
        neck.localToWorld(point.set(0,.098,.078)).project(o.lens);
        expect(o.room.stroke(.82,.26)).toBe(false);
        expect(o.room.stroke(.5+.5*point.x,.5-.5*point.y)).toBe(true);
        o.room.stroke();
        o.frame(4,16,turn,near);
        path.push(ear.rotation.x.toFixed(3),neck.rotation.y.toFixed(3));
      }
      signs.add(path.join("/"));
      expect(o.purr()).toBe(4);
      o.frame(4,83);
      // A blink may fall on any single frame. A full look must follow.
      let openFrames=0;
      for(let f=0;f<40;f++){
        o.frame(4);
        if(animal.body.skeleton.bones[13].scale.y>.78)openFrames++;
      }
      expect(openFrames).toBeGreaterThan(30);
      o.frame(0,41);
      expect(o.bond.active).toBe(false);
      o.frame(4,30,0,false,true);
      const still=neck.matrixWorld.clone();
      o.room.stroke();o.frame(4,30,0,false,true);
      expect(still.equals(neck.matrixWorld)).toBe(true);
      o.room.stroke();
      expect(o.purr()).toBe(7);
      o.close();
    }
    expect(signs.size).toBe(3);
    const alone=open(base,cats[0],30,false);
    expect(alone.room.stroke()).toBe(false);
  });
});

const wp=new T.Vector3(),clip=new T.Matrix4();
const edges=(visitor:HumanAvatarRig|TempleCatRig,eye:T.PerspectiveCamera,near:boolean)=>{
  const mesh=visitor.body;
  const n=mesh.geometry.attributes.position.count;
  const margin=[1,1,1];
  clip.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse).multiply(mesh.matrixWorld);
  for(let i=0;i<n;i++){
    mesh.getVertexPosition(i,wp).applyMatrix4(clip);
    // The card trims exactly 110 rows above the 1125-row close-up.
    const x=(1+wp.x)*.5;
    const y=near?((1-wp.y)*750-110)/1125:(1-wp.y)*.5;
    margin[0]=Math.min(margin[0],y);
    if(y<=1)margin[1]=Math.min(margin[1],x,1-x);
    if(!near)margin[2]=Math.min(margin[2],1-y);
  }
  return margin;
};
describe("The trimmed portrait and the full plate",()=>{
  for(const body of bodies)it("keeps every high bun and loose ribbon in frame, "+body,()=>{
    const bounds=[1,1,1];
    const sample=(o:ReturnType<typeof open>,near:boolean)=>{
      for(const actor of [o.person,o.visitor]){
        edges(actor,o.lens,near).forEach((m,k)=>bounds[k]=Math.min(bounds[k],m));
      }
    };
    for(const {id:hairStyle} of HAIR_STYLE_OPTIONS){
      const o=open({...base,body,hairStyle},cats[0],30);
      for(const angle of [-.27,.27]){
        o.frame(4,61,angle,false);
        sample(o,false);
        o.frame(4,17,angle,true);
        sample(o,true);
        if(full){
          for(const pose of [1,2,3,0]){
            o.frame(pose,62,angle,true);
            sample(o,true);
            o.frame(pose,28,angle,false);
            sample(o,false);
          }
        }
      }
      o.close();
    }
    expect(bounds[0]).toBeGreaterThan(.031);
    expect(bounds[1]).toBeGreaterThan(.034);
    expect(bounds[2]).toBeGreaterThan(.033);
  },65000);
});
