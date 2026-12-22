import {digitOf} from "../../src/scene/atelier/fingers";
import {it,expect} from "vitest";
import {Matrix4,PerspectiveCamera,Vector3} from "three";
import {WalkingPair} from "../../src/scene/atelier/walkingPair";
import {TempleCatRig} from "../../src/scene/atelier/cat";
import {HumanAvatarRig} from "../../src/scene/atelier/walker";
import {CheekRub} from "../../src/scene/atelier/cheekRub";
import {createSharedAtmosphereUniforms} from "../../src/scene/celShaders";
import {createDefaultPublicLook} from "../../src/state/avatarStudio";
import {SKIN} from "../../src/scene/atelier/wardrobe";
import {handDistance,meetingStones,CatVisit,watchingStone} from "../../src/world/catVisit";
import {GardenCat} from "../../src/world/gardenCat";
import {OpenWorldNavGrid} from "../../src/world/navGrid";
import {WORLD_CATS} from "../../src/world/worldLayout";
import {FootTraffic,PassingLane} from "../../src/world/passing";
import {paving} from "../../src/world/footing";
import {softenRoute} from "../../src/world/walk";
import {bankEye} from "../../src/world/portraitBearing";
import {aisleFov} from "../../src/world/approachFraming";

const grid=new GardenCat(new OpenWorldNavGrid()).grid;
const rates=[5,7,10,15,24,30,45,60,90,120,144];
const sizes=["petite","balanced","slim","tall"] as const;
const garments=["newChinese","hanfuCape","trenchCoat","imperialBroca","zenRobe"] as const;
const wrap=(x:number)=>Math.atan2(Math.sin(x),Math.cos(x));

it("waits for a level patch outside without crossing a hall or a garden border",()=>{
  let found=0;
  for(const cat of WORLD_CATS){
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12;
      const self={x:cat.x+1.941*Math.sin(a),z:cat.z+1.941*Math.cos(a)};
      if(!grid.isWalkable(self.x,self.z))continue;
      const marks=meetingStones(grid,self,cat);
      if(!marks)continue;
      found++;
      const {cat:q,person:p,yaw}=marks;
      expect(Math.abs(paving(p.x,p.z)-paving(q.x,q.z))).toBeLessThan(.044);
      expect(Math.hypot(p.x-q.x,p.z-q.z)).toBeCloseTo(handDistance,9);
      expect(grid.hasLineOfSight(p.x,p.z,q.x,q.z)).toBe(true);
      expect(grid.hasLineOfSight(cat.x,cat.z,q.x,q.z)).toBe(true);
      for(const hz of rates)for(const side of [1,-1] as const){
        const visit=new CatVisit(marks);
        let turn=-a,peak=0;
        for(let n=0;n<2.1*hz;n++){
          const next=visit.face(turn,1/hz,false,side);
          peak=Math.max(peak,Math.abs(wrap(next-turn))*hz);
          turn=next;
        }
        expect(visit.turn?.ready).toBe(true);
        expect(Math.abs(wrap(turn-yaw-.175*side))).toBeLessThan(.0001);
        expect(peak).toBeLessThan(3.84);
      }
    }
  }
  expect(found).toBeGreaterThan(37);
  expect(meetingStones(grid,{x:0,z:-36},{x:0,z:-32})).toBeUndefined();
  expect(meetingStones(grid,{x:0,z:13},WORLD_CATS[0])).toBeUndefined();
});

it("approaches the pond from the open bank without walking over a waiting cat",()=>{
  const stones=new OpenWorldNavGrid();
  const cat=WORLD_CATS.find(c=>c.id==="yinxing")!;
  const start={x:-13.991,z:5.668};
  const {person:p}=meetingStones(grid,start,cat,stones)!;
  const path=softenRoute(stones,start,stones.findPath(start.x,start.z,p.x,p.z));
  let prev=start,clear=30;
  for(const q of path){
    expect(stones.hasLineOfSight(prev.x,prev.z,q.x,q.z)).toBe(true);
    for(let i=0;i<=200;i++){
      const t=i/200;
      clear=Math.min(clear,Math.hypot(cat.x-prev.x-t*(q.x-prev.x),cat.z-prev.z-t*(q.z-prev.z)));
    }
    prev=q;
  }
  expect(path.length).toBeGreaterThan(0);
  expect(clear).toBeGreaterThan(.987);
  expect(bankEye(-13.78,9.12,-17.78,13.58)).toBeGreaterThan(2.42);
  expect(bankEye(-12,10,-10.9,14)).toBe(0);
});

it("lets two other cats wait at separate stones outside the offered hand",()=>{
  const person={x:0,z:47.5},cat={x:0,z:47.5-handDistance};
  const marks={person,cat,yaw:Math.PI};
  for(const side of [1,-1]){
    const bearing=side*Math.PI/2;
    const reserved:{x:number;z:number}[]=[];
    for(const z of [48.41,45.62]){
      const other={x:side*1.424,z};
      const landing=watchingStone(grid,marks,bearing,other,cat,reserved);
      expect(landing).toBeDefined();
      const p=landing!;
      expect(grid.hasLineOfSight(other.x,other.z,p.x,p.z)).toBe(true);
      for(const q of [person,cat,...reserved]){
        expect(Math.hypot(p.x-q.x,p.z-q.z)).toBeGreaterThan(.987);
      }
      const lane=p.x*side;
      expect(lane<=-.792||Math.abs(p.z-46.994)>1.325-.267*lane).toBe(true);
      reserved.push(p);
    }
    expect(watchingStone(grid,marks,bearing,{x:0,z:39},cat,reserved)).toBeUndefined();
  }
});

it("keeps a leading cheek inside a short portrait lens without moving its eye",()=>{
  const pair=new WalkingPair();
  for(const aspect of [391/844,320/568,1.56]){
    const lens=new PerspectiveCamera(66,aspect,.075,300);
    lens.position.set(0,1.53,2.146);
    lens.updateMatrixWorld();
    const before=lens.projectionMatrix.clone();
    for(const side of [1,-1,1]){
      const mark=new Vector3(.94*side,1.53,0);
      if(aspect<.48)expect(Math.abs(mark.clone().project(lens).x)).toBeGreaterThan(1);
      pair.centre(lens,.633*side,0,.633*side,1.53,0,1);
      expect(Math.abs(mark.clone().project(lens).x)).toBeLessThan(.78);
      expect(lens.position.toArray()).toEqual([0,1.53,2.146]);
      expect(mark.clone().project(lens).unproject(lens).distanceTo(mark)).toBeLessThan(1e-10);
      if(aspect>1)expect(lens.projectionMatrix.equals(before)).toBe(true);
      pair.restore(lens);
      expect(lens.projectionMatrix.equals(before)).toBe(true);
    }
  }
});

it("leaves enough room to tap a neighbouring prayer mat from a narrow aisle",()=>{
  for(const width of [320,360,391,412,430]){
    const aspect=width/(width===320?568:844);
    const fov=aisleFov(67.93,4.68,-70.1,2.146,aspect);
    const half=4.61*Math.tan(fov*Math.PI/360)*aspect;
    const inset=width*.5*(1-1.35/half);
    expect(inset).toBeGreaterThan(46);
    expect(fov).toBeLessThan(94);
  }
  expect(aisleFov(47,4.68,-70.1,2.146,1.42)).toBe(47);
  expect(aisleFov(54,4.68,-70.1,6.32,.462)).toBe(54);
});

it("takes the final step without recoiling or shortening a passing visitor's stride",()=>{
  const self={x:.4,z:46.34};
  for(let i=0;i<16;i++)for(const beside of [true,false])for(const hz of rates){
    const t=i*Math.PI/8;
    const target=(d:number)=>({x:self.x+Math.sin(t)*d,z:self.z+Math.cos(t)*d});
    let q=target(1.415);
    const dt=1/hz,traffic=new FootTraffic(),lane=new PassingLane(grid,true);
    lane.place(q.x,q.z);
    let minimum=2,peak=0;
    for(let j=1;j<=hz*1.6;j++){
      const d=Math.max(handDistance,1.415-j*dt*1.367);
      traffic.begin(self.x,self.z,dt);
      const p=lane.step(target(d),traffic,dt,false,false,{yaw:t+Math.PI,leading:true,pace:1.425,beside,welcome:true});
      peak=Math.max(peak,Math.hypot(q.x-p.x,q.z-p.z)*hz);
      minimum=Math.min(minimum,Math.hypot(p.x-self.x,p.z-self.z));
      q=p;
    }
    expect(peak).toBeLessThan(1.426);
    expect(minimum).toBeGreaterThan(.974);
    expect(Math.hypot(q.x-target(handDistance).x,q.z-target(handDistance).z)).toBeLessThan(.002);
  }
});

const oval=(x:number,y:number,z:number,a:number,b:number,c:number)=>
  (Math.sqrt(x*x/(a*a)+y*y/(b*b)+z*z/(c*c))-1)*Math.min(a,b,c);
// Evaluate the actual skin and cuff vertices in the head frame. A palm
// anchor alone can succeed while the hem of a broad sleeve covers an eye.
function facialClearance(p:Vector3){
  const x=Math.abs(p.x),y=p.y+.38,z=p.z+.202;
  return Math.min(oval(x,y-.478,z-.28,.226,.191,.182),
    oval(x-.107,y-.432,z-.327,.124,.107,.107),
    oval(x-.044,y-.42,z-.439,.061,.046,.039),
    oval(x-.174,y-.554,z-.275,.09,.078,.073));
}

it("rests a moving fingertip on all three cheeks without striking the ear with a wide cuff",()=>{
  const cats=WORLD_CATS.map(c=>new TempleCatRig(c.id,c.coatKind,createSharedAtmosphereUniforms()));
  const p=new Vector3(),q=new Matrix4();
  let deep=9,high=-9,sleeve=9,low=9,air=0,touches=0;
  for(const body of sizes)for(const outfit of garments){
    const actor=new HumanAvatarRig({...createDefaultPublicLook(),body,outfit});
    const {skinIndex,surface,position}=actor.body.geometry.attributes;
    for(const side of [1,-1] as const){
      const hand:number[]=[],cuff:number[]=[];
      for(let i=0;i<position.count;i++){
        const bone=skinIndex.getX(i);
        const joint=side===1?8:5;
        if((bone<joint||bone>joint+2)&&digitOf(-side,bone)<0)continue;
        (surface.getZ(i)===SKIN?hand:cuff).push(i);
      }
      const b=actor.body.skeleton.bones;
      actor.group.position.set(.387,.055,46.499);
      for(const [index,cat] of cats.entries()){
        const rub=new CheekRub(WORLD_CATS[index].id);
        rub.side=side;
        actor.offerHand(rub);
        const yaw=-.546+1.739*index;
        actor.group.rotation.y=yaw+.175*side;
        cat.group.position.copy(actor.group.position);
        cat.group.position.x+=Math.sin(yaw)*handDistance;
        cat.group.position.z+=Math.cos(yaw)*handDistance;
        cat.group.rotation.y=yaw+Math.PI;
        for(let n=0;n<108;n++){
          const dt=1/24,t=n*dt;
          if(n===62)rub.reply();
          rub.advance(n<84,n>=24,dt);
          actor.animate("still",0,t,false,dt,0);
          cat.animate(t,rub.touch?2.16:0,false,dt,false,0,.849);
          const miss=rub.stroke(actor,cat);
          if(n<31)expect(rub.touch).toBe(false);
          if(rub.touch)expect(miss).toBeLessThan(.0001);
          if(n%4)continue;
          actor.group.updateMatrixWorld(true);cat.group.updateMatrixWorld(true);
          q.copy(cat.body.skeleton.bones[1].matrixWorld).invert().multiply(actor.body.matrixWorld);
          let gap=2;
          for(const i of hand)gap=Math.min(gap,facialClearance(actor.body.getVertexPosition(i,p).applyMatrix4(q)));
          for(const i of cuff)sleeve=Math.min(sleeve,facialClearance(actor.body.getVertexPosition(i,p).applyMatrix4(q)));
          deep=Math.min(deep,gap);
          if(rub.touch){
            high=Math.max(high,gap);touches++;
            for(const k of [13,16]){
              const y=p.set(0,-.102,.045).applyMatrix4(b[k].matrixWorld).y-actor.group.position.y;
              low=Math.min(low,y);air=Math.max(air,y);
            }
          }
        }
        expect(rub.active).toBe(false);
        actor.offerHand();
      }
    }
    actor.dispose();
  }
  cats.forEach(cat=>cat.dispose());
  expect(touches).toBeGreaterThan(1280);
  expect(deep).toBeGreaterThan(-.003);
  expect(high).toBeLessThan(.002);
  expect(sleeve).toBeGreaterThan(.024);
  expect(low).toBeGreaterThan(-.003);
  expect(air).toBeLessThan(.005);
},20000);
