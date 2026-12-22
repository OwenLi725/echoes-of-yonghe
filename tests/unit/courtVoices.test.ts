import {expect,it} from "vitest";
import {Vector3} from "three";
import {conversation,type Beat} from "../../src/data/courtVoices";
import {HumanAvatarRig,outfitOf} from "../../src/scene/avatarRig";
import {holding} from "../../src/scene/atelier/holding";
import {residents} from "../../src/world/residents";

it("gives each resident two different answers and keeps late visits distinct",()=>{
  const unique=new Set<string>();
  const pairs=[...residents.map(r=>conversation(r.id)),
    conversation("hermit_qimen",true),conversation("monk_qingfeng_court",false,true)];
  for(const pair of pairs){
    expect(pair).toHaveLength(2);
    expect(pair![0][0]).not.toBe(pair![1][0]);
    for(const [question,line] of pair!){
      expect(question).toMatch(/^.+？$/);
      expect(line.length).toBeGreaterThan(12);
      expect(unique.has(line)).toBe(false);
      unique.add(line);
    }
  }
  expect(unique.size).toBe(2*(residents.length+2));
  expect(conversation("__proto__")).toBeUndefined();
  expect(conversation("toString")).toBeUndefined();
});

function visitor(id:string){
  const {role,look}=outfitOf(residents.find(r=>r.id===id)!);
  const rig=new HumanAvatarRig(look,undefined,false,role);
  rig.inConversation=true;
  rig.glance(-.112);
  return {rig,role};
}
function perform(rig:HumanAvatarRig,hz:number,beat?:Beat,reduced=false){
  const sample=[];
  const b=rig.body.skeleton.bones;
  rig.address(true);
  for(let i=0;i<180;i++)rig.animate("still",0,i/60,reduced,1/60);
  rig.reply("昨天在桥上，有人替我拾起了掉在地上的一颗珠子。",beat);
  let yaw=0;
  for(let i=1;i<=4*hz;i++){
    rig.animate("still",0,3+i/hz,reduced,1/hz);
    yaw=Math.max(yaw,Math.abs(b[3].rotation.y));
    if(i%(hz/2))continue;
    rig.group.updateMatrixWorld(true);
    const face=rig["expression"].value;
    const {x,y,z}=b[3].rotation;
    sample.push({head:new Vector3(x,y,z),mood:new Vector3(face.y,face.z,face.w),
      left:b[7].getWorldPosition(new Vector3()),right:b[10].getWorldPosition(new Vector3())});
  }
  expect(yaw).toBeLessThan(.44);
  return sample;
}

it("keeps a reply in the same pose and looking at the listener at 24 to 120 Hz",()=>{
  // Replay on the same actor to preserve their individual breathing phase.
  const {rig}=visitor("pilgrim_zhou_court");
  try{
    for(const beat of ["smile","recall","listen","show"] as const){
      const base=perform(rig,120,beat);
      for(const hz of [24,30,60,90]){
        const poses=perform(rig,hz,beat);
        for(const key of ["head","mood","left","right"] as const){
          const errors=poses.map((pose,i)=>pose[key].distanceTo(base[i][key]));
          expect(Math.max(...errors),[hz,beat,key].join(" ")).toBeLessThan(key==="mood"?.057:.033);
        }
      }
    }
    const rest=perform(rig,60,undefined,true);
    for(const beat of ["smile","recall","listen","show"] as const)
      expect(perform(rig,60,beat,true)).toEqual(rest);
  }finally{rig.dispose()}
});

it("gestures only with a free hand, then returns that arm to its rest pose",()=>{
  for(const id of ["monk_mingchen","pilgrim_zhou_court","falun_reader","falun_musician","pilgrim_lin_tea"]){
    const {rig,role}=visitor(id);
    try{
      const rest=perform(rig,60),show=perform(rig,60,"show");
      for(const [key,side] of [["left",1],["right",-1]] as const){
        const free=!holding(role,side)&&(side===1||holding(role,1));
        const error=rest.map((p,i)=>p[key].distanceTo(show[i][key]));
        const hand=id+" "+key;
        if(free)expect(error[1],hand).toBeGreaterThan(.18);
        else expect(Math.max(...error),hand).toBeLessThan(.0001);
        expect(error.at(-1),hand).toBeLessThan(.001);
      }
    }finally{rig.dispose()}
  }
});
