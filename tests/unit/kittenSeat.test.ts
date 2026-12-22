import {describe,it,expect} from "vitest";
import {Vector3} from "three";
import {TempleCatRig} from "../../src/scene/atelier/cat";
import {createSharedAtmosphereUniforms} from "../../src/scene/celShaders";
import {WORLD_CATS} from "../../src/world/worldLayout";
import {paving} from "../../src/world/footing";

for(const who of WORLD_CATS)describe(who.id+" beside a resting visitor",()=>{
  const rig=()=>new TempleCatRig(who.id,who.coatKind,createSharedAtmosphereUniforms());

  it("only folds on level ground, gets up on an interruption and resets for a portrait",()=>{
    const cat=rig();
    try{
      const cycle=(x:number,z:number,n:number,linger=true,quiet=false)=>{
        cat.group.position.set(x,paving(x,z),z);
        for(let i=0;i<n;i++){
          cat.onPaving();
          cat.animate(i/60,0,false,1/60,quiet,0,.7,0,linger);
        }
        return cat.seat.amount;
      };
      expect(cycle(0,14.2,280)).toBe(0);
      expect(cycle(1.41,43.84,340,false)).toBe(0);
      expect(cycle(1.41,43.84,99)).toBe(0);
      expect(cycle(1.41,43.84,171)).toBe(1);
      expect(cycle(1.41,43.84,8,false)).toBeGreaterThan(.8);
      expect(cycle(1.41,43.84,40,false)).toBe(0);
      expect(cycle(1.41,43.84,283)).toBe(1);
      expect(cycle(1.41,43.84,1,true,true)).toBe(0);
      expect(cycle(1.41,43.84,283)).toBe(1);
      cat.settleForPortrait();
      expect(cycle(1.41,43.84,280)).toBe(0);
      const b=cat.body.skeleton.bones;
      expect(b[21].scale.y).toBe(1);
      expect(b[24].scale.y).toBe(1);
    }finally{cat.dispose()}
  });

  it("plants four paws, folds the tail onto the stones and keeps the bell round",()=>{
    const cat=rig(),mesh=cat.body,b=mesh.skeleton.bones;
    const g=mesh.geometry,skin=g.getAttribute("skinIndex"),verts=g.getAttribute("position");
    const x=1.41,z=43.84,y=paving(x,z),v=new Vector3(),tip=new Vector3(),point=new Vector3();
    const feet=[6,8,10,12],groups:number[][]=[[],[],[],[],[],[]];
    let worst=0,peak=0,ground=1,belly=1,lift=0,bells=0,resting=0,frames=0;
    for(let i=0;i<verts.count;i++){
      const k=skin.getX(i);
      if(k>=2&&k<=4)groups[4].push(i);
      else if(k===0&&verts.getY(i)<.235)groups[5].push(i);
      else if(feet.includes(k)&&verts.getY(i)<.009)groups[feet.indexOf(k)].push(i);
    }
    const lowest=(indices:number[])=>{
      let n=1;
      for(const i of indices){
        mesh.getVertexPosition(i,v);
        n=Math.min(n,v.applyMatrix4(mesh.matrixWorld).y-y);
      }
      return n;
    };
    try{
      for(const hz of [15,60,144]){
        const dt=1/hz;
        for(const start of [-6.78,-1.05,3.47]){
          cat.seat.reset();
          cat.group.position.set(x,y,z);
          let previous=0;
          for(let i=0;i<=Math.ceil(hz*5.14);i++){
            cat.onPaving();
            cat.animate(start+i*dt,0,false,dt,false,0,.731,0,i<4.2*hz);
            cat.group.updateMatrixWorld(true);
            const t=cat.seat.amount;
            b[4].localToWorld(point.set(.155,.005,.048));
            if(i&&(t||previous))peak=Math.max(peak,tip.distanceTo(point)/dt);
            tip.copy(point);
            if(!t&&!previous)continue;
            const check=previous===0||t===0;
            previous=t;
            const size=b[24].getWorldScale(v);
            bells=Math.max(bells,Math.abs(size.y-size.x),Math.abs(size.y-size.z));
            // Include the first and last moving frames in the full mesh check.
            if(!check&&i%Math.ceil(hz/18)&&t>0&&t<1)continue;
            frames++;
            const tail=lowest(groups[4]);
            ground=Math.min(ground,tail);
            belly=Math.min(belly,lowest(groups[5]));
            for(let k=0;k<4;k++)worst=Math.max(worst,Math.abs(lowest(groups[k])));
            if(t===1){lift=Math.max(lift,tail);resting++}
          }
          expect(cat.seat.amount).toBe(0);
        }
      }
      expect(frames).toBeGreaterThan(290);
      expect(resting).toBeGreaterThan(240);
      expect(peak).toBeLessThan(3.47);
      expect(worst).toBeLessThan(.0001);
      expect(ground).toBeGreaterThan(0);
      expect(belly).toBeGreaterThan(0);
      expect(lift).toBeLessThan(.0092);
      expect(bells).toBeLessThan(.00003);
    }finally{cat.dispose()}
  },30000);
});
