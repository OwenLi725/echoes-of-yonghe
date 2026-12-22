import {describe,expect,it} from "vitest";
import {PerspectiveCamera,Vector3} from "three";
import {GroundCompany,GroundContact} from "../../src/scene/atelier/groundContact";
import {HumanAvatarRig} from "../../src/scene/atelier/walker";
import {createDefaultPublicLook} from "../../src/state/avatarStudio";

describe("shoe shadows on the depth of the visible courtyard",()=>{
  it("uses the nearest visible pairs, including over a curb, and clears the batch on exit",()=>{
    const c=new PerspectiveCamera(43,1.31,.1,240);
    const group=new GroundCompany();
    const actors=Array.from({length:7},()=>new HumanAvatarRig(createDefaultPublicLook()));
    try{
      c.position.set(0,1.91,4.52);c.lookAt(0,.66,0);c.updateMatrixWorld(true);
      for(const [i,a] of actors.entries()){
        a.group.position.set(i%2?.28:-.28,i===1?.12:0,-i*2);
        a.body.material.opacity=.97-i*.1;
        a.animate("walking",i*.732,6,false);
      }
      expect(group.read(actors,c)).toBe(4);
      for(let i=0;i<4;i++){
        expect(group.left.getComponent(i)).toBeLessThan(group.right.getComponent(i));
        expect(group.sizes[i].x).toBeCloseTo((.97-i*.1)*.893,5);
      }
      actors[0].body.visible=false;
      actors[1].group.visible=false;
      actors[2].body.material.opacity=0;
      actors[3].group.position.z=30;
      actors[4].group.position.z=-31;
      actors[5].group.position.x=100;
      expect(group.read(actors,c)).toBe(1);
      // The last guest is already in the outer 1.53 metres of the light.
      const weight=(18-actors[6].group.position.distanceTo(c.position))/1.53;
      expect(group.sizes[0].x).toBeCloseTo(.37*.893*weight*weight*(3-2*weight),7);
      actors[6].group.position.z=-8;
      expect(group.read(actors,c)).toBe(1);
      expect(group.sizes[0].x).toBeCloseTo(.37*.893,7);
      actors[6].group.position.z=-14;
      expect(group.read(actors,c)).toBe(0);
      actors[6].group.position.z=-8;
      expect(group.read(actors,c)).toBe(1);
      expect(group.read([],c)).toBe(0);
      for(let i=0;i<4;i++){
        expect(group.left.getComponent(i)).toBeGreaterThan(group.right.getComponent(i));
      }
    }finally{actors.forEach(a=>a.dispose())}
  });

  it("finds the heel and toe in the finished plate even when its centre differs from the preview",()=>{
    const contact=new GroundContact(),camera=new PerspectiveCamera(38,1,.25,340);
    const o=new Vector3(),p=new Vector3(),toe=new Vector3(),q=new Vector3(),ray=new Vector3();
    let seen=0,mismatch=0,miss=0,error=0,uncovered=0;
    for(const body of ["balanced","slim","petite","tall"] as const){
      const actor=new HumanAvatarRig({...createDefaultPublicLook(),body});
      actor.useGroundContact();
      try{
        for(let i=0;i<48;i++){
          const angle=i*Math.PI/12;
          const x=14*Math.cos(i),z=51-i*4.43;
          actor.group.position.set(x,Math.sin(i*.14)*.59+.69,z);
          actor.group.rotation.y=angle+.73;
          actor.animate("walking",i*.493,i*.117,false,.052,[1.32,2.61,4.12,6.32][i%4]);
          o.copy(actor.group.position);
          for(const [w,h,dist] of [[320,568,5.7],[844,390,3.8],[1680,1050,6.9]]){
            camera.aspect=w/h;
            camera.near=i%2?.054:.25;
            camera.updateProjectionMatrix();
            camera.projectionMatrix.elements[8]=.13;
            camera.projectionMatrix.elements[9]=i%3===0?0:-.12;
            camera.position.set(dist*Math.cos(angle),1.5+Math.cos(i)*.83,dist*Math.sin(angle)).add(o);
            camera.lookAt(q.copy(o).add(new Vector3(0,.9,0)));
            camera.updateMatrixWorld();
            contact.read(actor,camera);
            let k=0;
            for(const side of [-1,1]){
              actor.soleContact(side,p,toe);
              toe.sub(p);
              for(const fraction of [-.707,.827]){
                q.copy(p).addScaledVector(toe,fraction);
                ray.copy(q).project(camera);
                const u=ray.x*.5+.5,v=ray.y*.5+.5,rect=contact.region;
                if(u>=0&&u<=1&&v>=0&&v<=1)seen++;
                if(u<rect.x||u>rect.z||v<rect.y||v>rect.w)miss++;
                q.sub(o);
                mismatch=Math.max(mismatch,q.distanceTo(contact.ends[k++]));
                error=Math.max(error,q.distanceTo(ray.applyMatrix4(contact.view)));
                if(Math.max(Math.abs(q.x),Math.abs(q.z))+.29>contact.size.w)uncovered++;
              }
            }
          }
        }
      }finally{actor.dispose()}
    }
    expect(seen).toBeGreaterThan(1800);
    expect(mismatch).toBeLessThan(1e-10);
    expect(error).toBeLessThan(1e-9);
    expect(miss).toBe(0);
    expect(uncovered).toBe(0);
  });
  it("leaves no shadow in the hall view, an empty plate or a first-person lens",()=>{
    const c=new PerspectiveCamera(40,1,.18,220),rig=new HumanAvatarRig(createDefaultPublicLook());
    const contact=new GroundContact();
    c.position.set(1,2,4);c.lookAt(0,0,0);c.updateMatrixWorld();
    try{
      contact.read(rig,c);expect(contact.region.x).toBeLessThan(contact.region.z);
      rig.group.visible=false;contact.read(rig,c);
      expect(contact.region.z).toBeLessThan(0);
      rig.group.visible=true;rig.body.material.opacity=0;contact.read(rig,c);
      expect(contact.region.z).toBeLessThan(0);
      rig.body.material.opacity=.48;contact.read(rig,c);expect(contact.size.x).toBe(.48);
      contact.read(undefined,c);expect(contact.region.z).toBeLessThan(0);
    }finally{rig.dispose()}
  });
});
