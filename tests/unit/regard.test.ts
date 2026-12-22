import {describe,expect,it} from "vitest";
import {Regard,blinkAt} from "../../src/scene/atelier/acting";
import {HumanAvatarRig,outfitOf} from "../../src/scene/avatarRig";
import {residents} from "../../src/world/residents";
import {createDefaultPublicLook} from "../../src/state/avatarStudio";

function uniforms(actor:HumanAvatarRig){
  const material=actor.body.material;
  const shader={vertexShader:"",fragmentShader:"",uniforms:{}} as Parameters<typeof material.onBeforeCompile>[0];
  material.onBeforeCompile(shader,undefined as never);
  return shader.uniforms;
}

describe("the eyes move before the chin",()=>{
  it("holds a chosen point, looks again and returns to centre without rolling past the lids",()=>{
    const look=new Regard();
    for(let n=0;n<20;n++){
      const seed=n*.314;
      let changes=0,held=0,peak=0,episode=false,lead=0,centred=0;
      let previous=0,y=0;
      const hz=120;
      for(let j=0;j<90*hz;j++){
        look.sample(j/hz,seed);
        if(Math.abs(look.turn)<.00001&&Math.abs(look.across)<.00001){
          episode=false;centred++;
        }else if(!episode&&centred&&Math.abs(look.across)>.217){
          episode=true;
          changes++;
          if(look.turn===0)lead++;
        }
        if(Math.abs(look.turn)>.076&&Math.hypot(previous-look.across,y-look.level)<.00001)held++;
        peak=Math.max(peak,Math.abs(look.across),Math.abs(look.level));
        previous=look.across;y=look.level;
      }
      expect(changes).toBeGreaterThan(19);
      expect(lead).toBe(changes);
      expect(held/hz).toBeGreaterThan(5);
      expect(peak).toBeLessThan(.82);
    }
  });

  it("resolves the same point after seeking or starting a frame early",()=>{
    const one=new Regard(),next=new Regard();
    for(let i=0;i<1000;i++){
      const t=315.279*i+.418,seed=.71*i;
      one.sample(t,seed);
      next.sample(t-.073,seed);next.sample(t,seed);
      if(one.across!==next.across||one.turn!==next.turn||one.level!==next.level)throw Error("phase drift");
    }
  });

  it("changes the interval between blinks and leaves both lids open together",()=>{
    const intervals=new Set<number>();
    for(let k=0;k<12;k++){
      let shut=false,last=-1,closed=0;
      for(let j=0;j<57*60;j++){
        const phase=blinkAt(j/60,.381*k);
        if(phase>.001&&!shut){
          if(last>=0)intervals.add(j-last);
          last=j;
        }
        if(phase===1)closed++;
        shut=phase>.001;
      }
      expect(closed).toBeGreaterThan(52);
    }
    expect(intervals.size).toBeGreaterThan(50);
    expect(Math.max(...intervals)).toBeLessThan(344);
  });

  it("stops automatic eye, brow and lip changes when motion is reduced",()=>{
    const actor=new HumanAvatarRig(createDefaultPublicLook());
    const face=uniforms(actor);
    try{
      actor.inConversation=true;
      actor.reply("你去过桥那边吗？","listen");
      let first:number[]|undefined;
      for(let j=0;j<90;j++){
        actor.animate("still",0,j*.63,true,.1,0);
        const snapshot=[...face.temperament.value.toArray(),...face.response.value.toArray()];
        first??=snapshot;
        expect(snapshot).toEqual(first);
        expect(face.articulation.value.x).toBe(0);
      }
    }finally{actor.dispose()}
  });

  for(const id of ["visitor","bridge_painter","falun_musician","monk_mingchen"]){
    it("keeps the gaze and expression of "+id+" consistent from 24 to 144 Hz",()=>{
      const who=residents.find(a=>a.id===id);
      const {look,role}=who?outfitOf(who):{look:createDefaultPublicLook(),role:undefined};
      const actor=new HumanAvatarRig(look,undefined,false,role);
      const face=uniforms(actor).temperament.value;
      const first:number[]=[];
      let error=0;
      try{
        for(const hz of [60,24,30,90,120,144]){
          actor.animate("still",0,0,true,.1,0,.6491);
          let index=0,hold=0,x=0,y=0;
          for(let j=0;j<17*hz;j++){
            const t=j/hz;
            actor.animate("still",0,t,false,1/hz,0,.6491);
            if(t<1)continue;
            if(hz*Math.hypot(face.y-x,face.z-y)<.023)hold++;
            x=face.y;y=face.z;
            if(j%(hz/3)===0)for(const value of [x,y,face.w]){
              if(hz===60)first.push(value);
              else error=Math.max(error,Math.abs(value-first[index++]));
            }
          }
          if(id==="visitor"){
            expect(hold/hz).toBeGreaterThan(7.5);
            expect(hold/hz).toBeLessThan(13.9);
          }
        }
        expect(error).toBeLessThan(.036);
      }finally{actor.dispose()}
    });
  }
});
