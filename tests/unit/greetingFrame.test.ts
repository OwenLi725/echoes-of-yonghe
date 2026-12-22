import {it,expect} from "vitest";
import {PerspectiveCamera,Matrix4} from "three";
import {GreetingFrame,greetingView,type GuestMark} from "../../src/scene/atelier/greetingFrame";

const avenue=[
  {x:-1.183,z:-3.054,resident:true},
  {x:-2.853,z:-.794,resident:false}
];
const stall=[{x:-.039,z:-2.822,resident:true}];
const sizes=[[320,568],[391,844],[844,390],[1260,734],[1440,900]];

function view(marks:GuestMark[],width:number,height:number,allow=true){
  const reach=(marks===avenue?6.381:5.36)*Math.cos(.168);
  const focal=height/((width<=844?.51:.404)*width);
  const yaw=marks===avenue?-.284:-.216;
  const shot=greetingView(marks,Math.PI,yaw,reach,focal,()=>allow,width<500?1-134/width:.851);
  const a=Math.sin(yaw+shot.arc),b=Math.cos(yaw+shot.arc);
  const spans=[{x:0,z:0},...marks].map(({x,z})=>{
    const f=focal/shot.width/(reach-a*x-b*z);
    const mid=(b*x-a*z)*f+shot.offset,r=.39*f;
    return {start:mid-r,end:mid+r};
  });
  return {shot,spans};
}

it("makes room for three faces on the avenue and clears the counter behind the visitor",()=>{
  for(const [w,h] of sizes)for(const cast of [avenue,stall]){
    const {shot,spans}=view(cast,w,h);
    for(const [i,s] of spans.entries()){
      expect(s.start).toBeGreaterThan(-.936);
      expect(s.end).toBeLessThan(w<500?1-129/w:.88);
      for(const b of spans.slice(i+1))expect(Math.min(s.end-b.start,b.end-s.start)).toBeLessThan(.003);
    }
    expect(Math.abs(shot.arc)).toBeLessThan(.418);
    expect(shot.width).toBeLessThan(1.59);
    if(w>650)expect(shot.width).toBe(1);
    expect(view(cast,w,h,false).shot.arc).toBe(0);
  }
  expect(view([{x:0,z:2,resident:true}],391,844).shot).toEqual({arc:0,offset:0,width:1,glance:0});
  expect(greetingView(stall,Math.PI,0,1.8,4,()=>true).arc).toBe(0);
});

it("blends back into the original perspective after the greeting, even when interrupted",()=>{
  const {shot}=view(avenue,391,844);
  const camera=new PerspectiveCamera(54,391/844,.043,325),unit=new Matrix4();
  const base=camera.projectionMatrix.clone();
  for(const hz of [24,30,60,120])for(const stop of [.071,.277,.732,1.126,2.52,3.073,3.3,10]){
    const lens=new GreetingFrame();
    lens.open(shot,2.467,.21);
    let angle=0,offset=0,jump=0,delta=0,used=false;
    for(let i=0;i<hz*4.4;i++){
      lens.restore(camera);
      lens.advance(1/hz,i/hz>stop);
      if(lens.active)lens.frame(camera);
      const mid=camera.projectionMatrix.elements[8];
      used||=Math.abs(mid)>.02;
      jump=Math.max(jump,Math.abs(angle-lens.orbit)*hz);
      delta=Math.max(delta,Math.abs(mid-offset)*hz);
      angle=lens.orbit;offset=mid;
      const back=unit.multiplyMatrices(camera.projectionMatrix,camera.projectionMatrixInverse).elements;
      if(back.some((v,i)=>Math.abs(v-(i%5===0?1:0))>1e-10))throw Error("picking ray");
    }
    if(stop>.2)expect(used).toBe(true);
    expect(lens.active).toBe(false);
    expect(jump).toBeLessThan(.84);
    expect(delta).toBeLessThan(2.08);
    expect(camera.projectionMatrix.elements).toEqual(base.elements);
  }
});
