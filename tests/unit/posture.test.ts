import {digitOf} from "../../src/scene/atelier/fingers";
import {expect,it} from "vitest";
import {Vector3,Matrix4} from "three";
import {reciting,seatedLook} from "../../src/scene/atelier/choir";
import {readsFolio} from "../../src/scene/atelier/likeness";
import {FACE,SKIN} from "../../src/scene/atelier/wardrobe";
import {HumanAvatarRig} from "../../src/scene/atelier/walker";
import {WORLD_SEATED_MONKS} from "../../src/world/worldLayout";

it("keeps the fingertips off the chin throughout the response at each desk",()=>{
  const point=new Vector3(),toChest=new Matrix4();
  const readers=[],faces=new Set<string>();
  for(const [desk,seat] of WORLD_SEATED_MONKS.entries()){
    const look=seatedLook(desk),rig=new HumanAvatarRig(look,undefined,false,"chorister");
    const {body}=rig;
    if(readsFolio(look))readers.push(desk);
    faces.add(look.expression);
    try{
      const {position,skinIndex,surface}=body.geometry.attributes;
      const jaw:number[]=[],hands:number[]=[],cloth:number[]=[];
      for(let j=0;j<position.count;j++){
        const material=surface.getZ(j),bone=skinIndex.getX(j);
        if(bone===3&&material>=FACE&&material<FACE+6&&position.getY(j)<1.86)jaw.push(j);
        if(material===SKIN&&(bone===7||bone===10||digitOf(-1,bone)>=0||digitOf(1,bone)>=0))hands.push(j);
        if(bone===0&&position.getY(j)<1.06)cloth.push(j);
      }
      expect(jaw.length).toBeGreaterThan(300);
      expect(hands.length).toBeGreaterThan(100);
      expect(cloth.length).toBeGreaterThan(450);
      let margin=2,under=10,reach=-10,near=2,base=1,top=0;
      for(let i=0;i<96;i++){
        const t=i/48;
        rig.sing(reciting(t-.25,seat.phase*.037));
        rig.animate("chanting",0,t+seat.phase*.23,false,1/48);
        rig.group.updateMatrixWorld(true);
        toChest.copy(body.skeleton.bones[2].matrixWorld).invert().multiply(body.matrixWorld);
        const here=(j:number)=>body.applyBoneTransform(j,point.fromBufferAttribute(position,j)).applyMatrix4(toChest);
        // A separating plane through the space between the fingertips
        // and the underside of the chin also checks every triangle edge.
        let low=2,high=-2;
        for(const j of jaw){
          const p=here(j);
          low=Math.min(low,.8*p.y-.6*p.z);
        }
        for(const j of hands){
          const p=here(j);
          high=Math.max(high,.8*p.y-.6*p.z);
        }
        margin=Math.min(margin,low-high);
        if(i%12===0){
          for(const j of cloth){
            const p=body.getVertexPosition(j,point).applyMatrix4(body.matrixWorld);
            under=Math.min(under,p.y);reach=Math.max(reach,p.z);
            near=Math.min(near,p.z);base=Math.min(base,p.x);top=Math.max(top,p.x);
          }
        }
      }
      expect(margin,"fingertips at desk "+desk).toBeGreaterThan(.023);
      // The hem rests inside the padded roll, well behind the desk.
      expect(under).toBeGreaterThan(-.069);
      expect(under).toBeLessThan(-.022);
      expect(base).toBeGreaterThan(-.576);expect(base).toBeLessThan(-.386);
      expect(top).toBeGreaterThan(.386);expect(top).toBeLessThan(.576);
      expect(reach).toBeLessThan(.534);expect(near).toBeGreaterThan(-.293);
      const nearFigure=body.geometry;
      rig.frameHeight(117);
      const farFigure=body.geometry;
      expect(farFigure.index!.count).toBeLessThan(nearFigure.index!.count*.7);
      const release=rig.openForPhoto();
      expect(body.geometry).toBe(nearFigure);
      release();
      expect(body.geometry).toBe(farFigure);
      rig.frameHeight(242);
      expect(body.geometry).toBe(nearFigure);
    }finally{rig.dispose()}
  }
  expect(readers).toEqual([1,2,4]);
  expect(faces.size).toBe(6);
},30000);
