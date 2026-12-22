import {describe,test,expect} from "vitest";
import * as T from "three";
import {gatherings} from "../../src/world/companions";
import {ResidentWalk} from "../../src/world/procession";
import {rainVisits,scent} from "../../src/data/promenades";
import {OpenWorldNavGrid} from "../../src/world/navGrid";
import {WORLD_NPCS} from "../../src/world/worldLayout";
import {canPass,FootTraffic} from "../../src/world/passing";
import {HumanAvatarRig,outfitOf} from "../../src/scene/avatarRig";

const grid=new OpenWorldNavGrid();
const troupe=()=>WORLD_NPCS.map((n,i)=>new ResidentWalk(n,grid,i));

describe("A short conversation out of the rain",()=>{
  for(const hz of [15,30,60])test("waits under the roof at "+hz+" Hz and never changes a dry story",()=>{
    const dt=1/hz;
    for(const key of ["home","willow","magnolia"] as const){
      const people=troupe();
      const pair=gatherings(people).get(key)!;
      const scene=rainVisits[key],[x,z]=scene.observer;
      const traffic=new FootTraffic(),words:string[]=[];
      let finish=false,cross=0,stood=0,approach=0;
      for(const spot of [scene.observer,...scene.couple,scent])expect(grid.isWalkable(spot[0],spot[1])).toBe(true);
      for(let n=0;n<72*hz;n++){
        const t=n*dt;
        pair.update(dt,x,z,false,false,true,true);
        if(pair.line&&words.at(-1)!==pair.line[2])words.push(pair.line[2]);
        traffic.begin(x,z,dt);
        for(const p of people){
          const ox=p.x,oz=p.z;
          p.weather(true,dt,false);
          p.step(dt,t,x,z,false,false,traffic);traffic.add(p.x,p.z,ox,oz,dt);
          if(!pair.contains(p))continue;
          if(!canPass(grid,p.x,p.z,ox,oz,false))cross++;
          if((p.def.id==="lin_uncle"||p.def.id==="bridge_painter")&&t>12&&p.underEaves)stood++;
        }
        if(key==="magnolia"&&pair.passage==="listening"&&pair.clock>=8.99&&pair.clock<10.05){
          const p=pair.actors[1];
          if(Math.hypot(p.x-scent[0],p.z-scent[1])<.14)approach++;
        }
        if(!pair.active&&words.length){finish=true;break}
      }
      expect(words,key).toEqual(scene.lines!.map(v=>v[2]));
      expect(finish,key).toBe(true);expect(cross,key).toBe(0);
      if(key==="magnolia")expect(approach).toBeGreaterThan(.87*hz);
      else expect(stood).toBeGreaterThan(3.7*hz);
      expect(pair.blossom).toBe(false);
    }
  });
  test("bends to the spray without trapping a blossom in either face",()=>{
    const visit=gatherings(troupe()).get("magnolia")!;
    const [a,b]=visit.actors.map(n=>{
      const {look,role}=outfitOf(n.def);
      return new HumanAvatarRig(look,undefined,false,role);
    });
    const [q]=rainVisits.magnolia.couple;
    a.group.position.set(q[0],0,q[1]);b.group.position.set(scent[0],0,scent[1]);
    a.group.rotation.y=q[2];b.group.rotation.y=scent[2];
    const {position,skinIndex}=a.body.geometry.attributes;
    const twig=a.body.skeleton.bones[36];
    const tips:T.Vector3[]=[];
    for(let j=0;j<position.count;j++)if(skinIndex.getX(j)===36)
      tips.push(new T.Vector3().fromBufferAttribute(position,j).sub(new T.Vector3(.283,.745,.083)));
    expect(tips.length).toBeGreaterThan(100);
    const mat=new T.Matrix4(),pt=new T.Vector3(),tip=new T.Vector3(),nose=new T.Vector3();
    let min=Infinity,max=0,own=100,other=100,miss=0;
    let nc=Infinity,far=0;
    const grasp=a.grasp.bind(a);
    a.grasp=(...args)=>{const v=grasp(...args);miss=Math.max(miss,v);return v};
    for(let run=0;run<7;run++){
      const hz=run===1?60:24,dt=1/hz;
      for(let i=0;i<=hz*6;i++){
        const t=5.58+dt*i;
        for(const r of [a,b]){
          const guest=r===b;
          r.address(true,guest?"":"Please look");
          r.exchange("magnolia",t,guest);
          const target=Math.atan2((guest?a:b).group.position.x-r.group.position.x,
            (guest?a:b).group.position.z-r.group.position.z)-r.group.rotation.y;
          r.glance(target*.621);
          r.animate("still",0,t+run*2.986,false,dt,0);
          r.group.updateMatrixWorld(true);
        }
        if(t<6.8)continue;
        const face=b.body.skeleton.bones[3];
        pt.set(0,.231,.395).applyMatrix4(face.matrixWorld);
        tip.set(.051,.421,.026).applyMatrix4(twig.matrixWorld);
        if(t>=8.96&&t<9.62){min=Math.min(min,pt.distanceTo(tip));max=Math.max(max,pt.distanceTo(tip))}
        for(const r of [a,b]){
          mat.copy(r.body.skeleton.bones[3].matrixWorld).invert().multiply(twig.matrixWorld);
          let d=4,breath=100;
          for(const p of tips){
            const {x,y,z}=nose.copy(p).applyMatrix4(mat);
            const dist=(x/.417)**2+((y-.394)/.416)**2+((z-.017)/.394)**2;
            if(r===b&&t>=8.96&&t<9.62)
              breath=Math.min(breath,pt.distanceToSquared(nose.copy(p).applyMatrix4(twig.matrixWorld)));
            if(dist<d)d=dist;
          }
          if(r===b&&t>=8.96&&t<9.62){nc=Math.min(nc,Math.sqrt(breath));far=Math.max(far,Math.sqrt(breath))}
          if(r===a)own=Math.min(own,d);else other=Math.min(other,d);
        }
      }
    }
    a.dispose();b.dispose();
    expect(nc).toBeGreaterThan(.054);
    expect(far).toBeLessThan(.133);
    expect(own).toBeGreaterThan(1);
    expect(other).toBeGreaterThan(1);
    expect(min).toBeGreaterThan(.088);
    expect(max).toBeLessThan(.244);
    expect(miss).toBeLessThan(.013);
  });
});
