import {describe,it,expect} from "vitest";
import {Matrix4,Vector3} from "three";
import {residents} from "../../src/world/residents";
import {HumanAvatarRig,outfitOf} from "../../src/scene/avatarRig";
import {pivots} from "../../src/scene/atelier/figure";
import {trades,brushLength} from "../../src/scene/atelier/crafts";
import {phraseShape} from "../../src/scene/atelier/acting";

// Compare the geometry on each hand with the interior of the jaw and
// cranium in head space. Include the utensils themselves, not just wrists.
function sampler(rig:HumanAvatarRig){
  const {position,skinIndex}=rig.body.geometry.attributes;
  const bones=rig.body.skeleton.bones;
  const points=[6,7,9,10,20,23,24,36].filter(i=>i<bones.length).map(joint=>{
    const all:Vector3[]=[];
    const [,,x,y,z]=pivots[joint];
    let count=0;
    for(let i=0;i<position.count;i++){
      if(skinIndex.getX(i)!==joint||count++%5)continue;
      all.push(new Vector3(position.getX(i)-x,position.getY(i)-y,position.getZ(i)-z));
    }
    return {joint,all};
  });
  const local=new Matrix4(),head=new Matrix4(),p=new Vector3();
  return ()=>{
    rig.group.updateMatrixWorld(true);
    head.copy(bones[3].matrixWorld).invert();
    for(const {joint,all} of points){
      local.multiplyMatrices(head,bones[joint].matrixWorld);
      for(const v of all){
        const {x,y,z}=p.copy(v).applyMatrix4(local);
        if(y<-.118||y>.87)continue;
        const width=y<.123?.342:y<.193?.37:.419;
        const depth=y<.123?.293:y<.193?.334:.385;
        if((x/width)**2+((y-.396)/.413)**2+((z-.018)/depth)**2<1)return pivots[joint][0];
      }
    }
  };
}

describe("the courtyard residents at work",()=>{
  for(const who of residents){
    const {role,look}=outfitOf(who);
    if(!trades(role)&&role!=="sweeping_monk")continue;
    it(`keeps ${who.id}'s hands and tools clear, even when turning towards a visitor`,()=>{
      for(const simple of [true,false]){
        const rig=new HumanAvatarRig(look,undefined,simple,role);
        const check=sampler(rig),bones=rig.body.skeleton.bones;
        const real=rig.grasp.bind(rig),p=new Vector3();
        let excess=0,drift=0,touches=0,clear=0,through=0;
        rig.grasp=(...args)=>{
          const err=real(...args);
          excess=Math.max(excess,err);
          return err;
        };
        const painting=role==="bridgeArtist"||role==="scribe"||role==="server";
        for(let i=0;i<536;i++){
          const t=i/22;
          const state=i<241?"still":i<277?"bowing":i<306?"still":i<369?"walking":
            i<397?"greeting":i<432?"bowing":i<478?"still":i<506?"walking":"still";
          rig.address(i>=432&&i<478,i>=432&&i<478?who.greeting:"");
          rig.glance(.64*Math.sin(t*2.01));
          rig.stepSideways(1.57*Math.sin(t*2.2));
          rig.animate(state,t*6.71,t,i>=510,1/22,1.62);
          const hit=check();
          if(hit)throw new Error(`${role}, ${hit} at ${state} ${t.toFixed(2)}s`);
          if(painting){
            bones[23].worldToLocal(bones[24].localToWorld(p.set(0,-brushLength,0)));
            const height=p.y-(role==="server"?.096:.081);
            if(height<.01&&Math.abs(p.z)<.112)touches++;
            if(height>.043)clear++;
            through=Math.max(through,-height);
          }
          if(role==="beadMaker"||role==="neighbour"||role==="flute"){
            bones[23].worldToLocal(bones[24].localToWorld(p.set(0,0,0)));
            drift=Math.max(drift,Math.hypot(p.y,p.z));
          }
        }
        rig.dispose();
        expect(excess).toBeLessThan(.001);
        expect(drift).toBeLessThan(.001);
        if(painting){
          expect(through).toBeLessThan(.0001);
          expect(touches).toBeGreaterThan(26);
          expect(clear).toBeGreaterThan(50);
        }
      }
    });
  }
  it("lets the mouth rest at the end of a phrase and on punctuation",()=>{
    expect(phraseShape("听，笛声。",.083)).toBeGreaterThan(.1);
    for(const t of [-.01,.262,.9,1.03,9])expect(phraseShape("听，笛声。",t)).toBe(0);
  });
});
