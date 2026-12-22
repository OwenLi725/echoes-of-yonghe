import {it,expect} from "vitest";
import {Matrix4,Vector3} from "three";
import {HumanAvatarRig,outfitOf} from "../../src/scene/avatarRig";
import {residents} from "../../src/world/residents";
import {createDefaultPublicLook} from "../../src/state/avatarStudio";
import {SKIN,FACE,SILK} from "../../src/scene/atelier/wardrobe";

const cast=[
  ...residents.map(r=>({name:r.id,...outfitOf(r)})),
  ...(["petite","balanced","tall","slim"] as const).map(body=>({
    name:body,look:{...createDefaultPublicLook(),body},role:undefined
  }))
];

it("fits the skin inside the full turn of the collar, leaving room for a nod",()=>{
  const v=new Vector3(),frame=new Matrix4();
  for(const {name,look,role} of cast){
    const person=new HumanAvatarRig(look,undefined,false,role);
    const body=person.body,{skinIndex,skinWeight,surface,position}=body.geometry.attributes;
    const rings:number[][]=[];
    let outer=0,inner=0,chin=-1,top=-1,collar=-1;
    // Both ends of the segment of skin inside the folded rim should
    // have a smaller radius than the outer lip and clear the inner lip.
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i),k=surface.getZ(i);
      if(skinIndex.getX(i)===3&&k>=FACE&&k<SILK&&(chin<0||position.getY(chin)>y))chin=i;
      if(skinIndex.getX(i)===2&&k===SKIN){
        if(top<0||position.getY(top)<y)top=i;
        if(y<1.56||y>1.657)continue;
        if(rings.at(-1)?.[0]!==y)rings.push([y,0,0]);
        const r=rings.at(-1)!;
        r[1]=Math.max(r[1],Math.abs(x));r[2]=Math.max(r[2],Math.abs(z));
      }
      if(k===0&&skinIndex.getY(i)===2&&skinWeight.getY(i)===1){
        if(Math.abs(y-1.606)<.0001)outer=Math.max(outer,Math.abs(z));
        if(Math.abs(y-1.601)<.0001)inner=Math.max(inner,Math.abs(z));
        if(Math.abs(y-1.61)<.0001&&Math.abs(x)<.001&&z>.108)collar=i;
      }
    }
    expect(rings.length,name).toBeGreaterThanOrEqual(2);
    expect(outer,name).toBeGreaterThan(.111);
    expect(inner,name).toBeGreaterThan(.08);
    for(const [,w,d] of rings){
      expect(Math.max(w,d),name).toBeLessThan(outer-.002);
      expect(Math.min(w,d),name).toBeGreaterThan(inner+.002);
    }
    expect(Math.min(chin,top,collar),name).toBeGreaterThan(-1);
    const [,,chest]=body.skeleton.bones;
    let smallest=Infinity,highest=-Infinity,rest=0;
    // Recover the actual chin and neck positions after skinning, in
    // chest space so the bow itself cannot hide a detached head.
    for(let i=0;i<96;i++){
      const t=i/24;
      person.animate(i<24?"still":i<56?"bowing":"walking",t*6,t,true,1/24);
      person.group.updateMatrixWorld(true);
      frame.copy(chest.matrixWorld).invert().multiply(body.matrixWorld);
      const y=(j:number)=>body.getVertexPosition(j,v).applyMatrix4(frame).y;
      const gap=y(chin)-y(collar),overlap=y(top)-y(chin);
      if(i===23)rest=gap;
      smallest=Math.min(smallest,overlap);
      highest=Math.max(highest,gap);
    }
    expect(rest,name).toBeGreaterThan(.016);
    expect(highest,name).toBeLessThan(.146);
    expect(smallest,name).toBeGreaterThan(.028);
    person.dispose();
  }
});
