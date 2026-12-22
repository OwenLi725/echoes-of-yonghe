import {it,expect} from "vitest";
import type {Studio} from "../../src/scene/atelier/studio";
import {createSharedAtmosphereUniforms} from "../../src/scene/celShaders";
import {HumanAvatarRig} from "../../src/scene/atelier/walker";
import {createDefaultPublicLook} from "../../src/state/avatarStudio";
import {RainWalk,OpenPaper,stroke,rainShades,offersPaper} from "../../src/scene/atelier/rainWalk";
import {MAX_RENDERED_PEERS} from "../../src/state/coPresenceSim";
import {WORLD_NPCS} from "../../src/world/worldLayout";

it("reserves the whole descending stroke through a two-way turn",()=>{
  const lane=new OpenPaper();
  const angle=Math.PI/32;
  for(let a=0;a<64;a++)for(let b=0;b<64;b++){
    lane.reset();
    lane.gap(4.24,1.173,a*angle);
    lane.hold();
    const k=lane.gap(6.075,3.042,b*angle);
    const x=1.835+stroke.x*(Math.cos(b*angle)-Math.cos(a*angle))+stroke.z*(Math.sin(b*angle)-Math.sin(a*angle));
    const z=1.869-stroke.x*(Math.sin(b*angle)-Math.sin(a*angle))+stroke.z*(Math.cos(b*angle)-Math.cos(a*angle));
    const distance=Math.hypot(x,z);
    if(k>0&&distance<=stroke.r*2||k<0&&distance>=stroke.r*2)throw Error("wrong side of contact");
  }
  expect(rainShades).toBe(1+WORLD_NPCS.filter(n=>offersPaper(n.id)).length+MAX_RENDERED_PEERS);
});

it("gives the player clearance and never transfers a local actor's umbrella to a remote arrival",()=>{
  const resources:{dispose:()=>void}[]=[];
  const studio={track:(v:{dispose:()=>void})=>{resources.push(v);return v},floor:{shelter:()=>0}} as unknown as Studio;
  const sky=createSharedAtmosphereUniforms(),weather=new RainWalk(studio,sky);
  const look=createDefaultPublicLook("peer");
  const hand=()=>new HumanAvatarRig(look,sky,false,undefined,true);
  const hero=hand(),guest=hand(),second=hand();
  weather.register(hero);
  weather.reserve(guest);
  weather.reserve(second);
  weather.passing(guest,true,"walking");
  weather.passing(second,true,"walking");
  const roof=(x:number,other:number,wet=true,instant=true)=>{
    for(const [i,a] of [hero,guest,second].entries()){
      a.group.position.set([0,x,other][i],0,48);
      a.animate("walking",1.412,2,false,1/30,2);
    }
    weather.frame(wet,instant,1/30,hero,"walking",[],false);
    return weather.roofs.slice(0,3).map(v=>v.w>.46);
  };
  expect(roof(4.4,-4.4)).toEqual([true,true,true]);
  expect(roof(3.26,-4.4)).toEqual([true,false,true]);
  expect(roof(4.4,4.62)).toEqual([true,true,false]);
  weather.choose(hero,"pine",false);
  expect(roof(2.4,-2.4)).toEqual([false,true,true]);
  weather.passing(guest,true);
  expect(roof(4.4,-4.4)).toEqual([false,false,true]);
  expect(guest.body.geometry.drawRange.start).toBe(0);
  expect(second.body.geometry.drawRange.start).toBeGreaterThan(0);
  weather.passing(guest,true,"bowing");
  expect(roof(4.4,-4.4)).toEqual([false,false,true]);
  weather.passing(guest,false,"still");
  expect(roof(4.4,-4.4)).toEqual([false,true,true]);
  weather.choose(hero,"pine",true);
  for(let i=0;i<180;i++){
    const x=5.6*Math.cos(i*.037);
    roof(x,-4.4,true,false);
    const papers=weather.roofs.filter(a=>a.w>.1);
    for(let j=0;j<papers.length;j++)for(let k=j+1;k<papers.length;k++){
      const a=papers[j],b=papers[k];
      if(a.w+b.w>=Math.hypot(a.x-b.x,a.z-b.z))throw Error("overlap");
    }
  }
  expect(roof(0,0,false)).toEqual([false,false,false]);
  for(const visitor of [hero,guest,second])visitor.dispose();
  for(const item of resources)item.dispose();
});
