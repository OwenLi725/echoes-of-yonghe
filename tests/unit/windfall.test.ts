import {expect,it} from "vitest";
import {Vector3} from "three";
import {residents} from "../../src/world/residents";
import {HumanAvatarRig,outfitOf} from "../../src/scene/avatarRig";
import {sweep,scatter,windfallHome,walkLeaves,sweepLeaves,type Windfall} from "../../src/world/windfall";

function leaf(x:number,z:number):Windfall{
  return {x,y:.063,z,vx:0,vy:0,vz:0,spin:0,settled:true};
}
it("reaches the leaves under the broom at all six stops at different frame rates",()=>{
  const elder=residents.find(p=>p.id==="monk_mingchen")!;
  const {look,role}=outfitOf(elder);
  const actor=new HumanAvatarRig(look,undefined,true,role);
  const a=new Vector3(),b=new Vector3();
  for(const spot of elder.patrol!){
    actor.group.position.set(spot.x,.055,spot.z);
    actor.group.rotation.y=spot.face??0;
    actor.onPaving();
    for(const hz of [15,30,90]){
      const leaves=Array.from({length:sweepLeaves},(_,k)=>{
        const {x,z}=windfallHome(walkLeaves+k);
        return leaf(x,z);
      });
      let hit=0;
      for(let i=0;i<4*hz;i++){
        actor.animate("still",0,i/hz,false,1/hz);
        actor.broomTip(b);
        if(i>0)hit+=sweep(leaves,a,b,1/hz);
        a.copy(b);
      }
      expect(hit).toBeGreaterThanOrEqual(5);
      expect(leaves.filter(l=>!l.settled)).toHaveLength(hit);
    }
  }
  actor.dispose();
});

it("does not sweep while lifting, skipping a frame across the court, or brushing air",()=>{
  const leaves=[leaf(0,.1),leaf(0,-.204)];
  const a={x:-.033,y:.073,z:0},b={x:.032,y:.071,z:0};
  expect(sweep(leaves,a,{...b,y:.167},.046)).toBe(0);
  expect(sweep(leaves,{...a,x:-7},b,.035)).toBe(0);
  expect(sweep(leaves,a,b,.431)).toBe(0);
  expect(sweep(leaves,a,b,1/30)).toBe(1);
  expect(leaves[0].vx).toBeGreaterThan(0);
  expect(leaves[0].vy).toBeGreaterThan(0);
  expect(leaves[0].vz).toBeGreaterThan(0);
  expect(sweep(leaves,b,a,1/30)).toBe(0);
  expect(leaves[1].settled).toBe(true);
});

it("leaves a fluttering leaf alone when the visitor keeps walking through it",()=>{
  const leaves=[leaf(0,0),leaf(-.716,.024),leaf(.075,1.231)];
  expect(scatter(leaves,0,0,.77,3)).toBe(2);
  const old=leaves.map(l=>({...l}));
  for(let i=0;i<60;i++)expect(scatter(leaves,0,0,.77,3)).toBe(0);
  expect(old).toEqual(leaves);
  expect(scatter(leaves,0,0,3,1)).toBe(1);
});

it("trails the handle, fans out on a stroke, and lifts the brush shadow on a step",()=>{
  const {look,role}=outfitOf(residents.find(p=>p.id==="monk_mingchen")!);
  for(const simple of [false,true]){
    const actor=new HumanAvatarRig(look,undefined,simple,role);
    const {body}=actor,b=body.skeleton.bones;
    const {position,skinWeight,skinIndex}=body.geometry.attributes;
    const ends:number[]=[];
    for(let i=0;i<position.count;i++){
      if(skinIndex.getY(i)===35&&skinWeight.getY(i)>.99&&position.getY(i)<-.077)ends.push(i);
    }
    expect(ends.length).toBeGreaterThan(50);
    const p=new Vector3(),tip=new Vector3(),shade=new Vector3();
    const contact=actor["brushShade"]!;
    actor.group.position.set(-2.87,.055,41.2);actor.group.rotation.y=1.251;
    let low=1,touch=0,steps=0,spread=0,miss=0,back=0,forth=0;
    for(let i=0;i<320;i++){
      const walking=i>=235;
      actor.animate(walking?"walking":"still",i*.078,i/60,false,1/60);
      actor.group.updateMatrixWorld(true);
      actor.broomTip(tip);
      contact.getWorldPosition(shade);
      b[20].localToWorld(p.set(0,-.828,0)).sub(tip);
      const offset=p.x*Math.cos(actor.group.rotation.y)-p.z*Math.sin(actor.group.rotation.y);
      back=Math.min(back,offset);forth=Math.max(forth,offset);
      if(contact.visible){
        miss=Math.max(miss,Math.hypot(shade.x-tip.x,shade.z-tip.z));
        spread=Math.max(spread,contact.scale.x);
      }
      if(walking&&!contact.visible)steps++;
      let current=1;
      for(const j of ends){
        body.getVertexPosition(j,p).applyMatrix4(body.matrixWorld);
        current=Math.min(current,p.y-actor.group.position.y);
      }
      low=Math.min(low,current);
      if(!walking&&contact.visible&&current<.009)touch++;
    }
    expect(miss).toBeLessThan(.0001);
    expect(spread).toBeGreaterThan(.366);
    expect(low).toBeGreaterThan(-.0001);
    expect(touch).toBeGreaterThan(28);
    expect(steps).toBeGreaterThan(55);
    expect(back).toBeLessThan(-.018);
    expect(forth).toBeGreaterThan(.018);
    actor.dispose();
  }
});
