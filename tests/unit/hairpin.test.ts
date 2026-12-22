import {describe,expect,it} from "vitest";
import {Matrix4,Triangle,Vector3,type BufferGeometry} from "three";
import {createDefaultPublicLook} from "../../src/state/avatarStudio";
import type {AvatarHairStyle} from "../../src/types/sanctuary";
import {HumanAvatarRig} from "../../src/scene/atelier/walker";
import {pivots} from "../../src/scene/atelier/figure";
import {Hairpins,mountsFor,pin} from "../../src/scene/atelier/hairpin";
import {HAIR,FACE,SILK,GOLD} from "../../src/scene/atelier/wardrobe";

const styles:AvatarHairStyle[]=["bun","twinBuns","bob","lowCoil","longFlow","ponytail"];
function create(hairStyle:AvatarHairStyle,simple=false,tall=false){
  return new HumanAvatarRig({...createDefaultPublicLook(),hairStyle,
    body:tall?"tall":"petite",expression:tall?"aloof":"crescent"},undefined,simple);
}
function animate(rig:HumanAvatarRig,i:number,dt:number){
  const t=i*dt;
  rig.group.rotation.y=t*1.34+Math.sin(t*4.3);
  rig.glance(.65*Math.sin(t*3.6));
  rig.animate(t<3||t>5.6?"walking":t<4.87?"bowing":"still",t*10.3,t,false,dt,3.7,0);
  rig.group.updateMatrixWorld(true);
}

// Read the actual first ring at the start of each gold thread. Its
// centre, after skinning, must coincide with the fixed bead on the head.
function socket(g:BufferGeometry,joint:number){
  const {position,skinIndex,surface}=g.attributes;
  let first=0;
  while(first<position.count&&(skinIndex.getX(first)!==joint||surface.getZ(first)!==GOLD))first++;
  expect(first).toBeLessThan(position.count);
  const point=new Vector3(),centre=new Vector3();
  let n=0;
  for(;n<12;n++){
    centre.add(point.fromBufferAttribute(position,first+n));
    if(surface.getX(first+n+1)>.99)break;
  }
  expect(n).toBeGreaterThanOrEqual(3);
  expect(n).toBeLessThan(10);
  return centre.multiplyScalar(1/(n+1));
}

describe("Hairpins and ear chains",()=>{
  it("keeps each individual mount fixed through a run, a turn, a bow and a stop",()=>{
    let measures=0,worst=0;
    const skull=new Matrix4(),jewel=new Matrix4(),onHead=new Vector3(),onPin=new Vector3();
    for(const hair of styles)for(const simple of [true,false]){
      const rig=create(hair,simple,simple);
      try{
        const {bones,boneInverses}=rig.body.skeleton,g=rig.body.geometry;
        const pins=mountsFor(g).map(m=>({...m,ring:socket(g,m.joint)}));
        expect(new Set(pins.map(p=>p.joint)).size).toBe(pins.length);
        expect(pins.length).toBe(hair==="bob"||hair==="lowCoil"?1:hair==="longFlow"||hair==="ponytail"?4:6);
        for(let i=0;i<300;i++){
          animate(rig,i,1/36);
          skull.multiplyMatrices(bones[3].matrixWorld,boneInverses[3]);
          for(const {anchor,ring,joint} of pins){
            jewel.multiplyMatrices(bones[joint].matrixWorld,boneInverses[joint]);
            onHead.copy(anchor).applyMatrix4(skull);
            onPin.copy(ring).applyMatrix4(jewel);
            worst=Math.max(worst,onHead.distanceTo(onPin));
            measures++;
          }
        }
      }finally{rig.dispose()}
    }
    expect(measures).toBe(13200);
    expect(worst).toBeLessThan(.000001);
  });

  it("uses the new eyelets after changing a look, including while distant",()=>{
    const a=create("bun"),b=create("bun");
    try{
      expect(a.body.geometry).toBe(b.body.geometry);
      for(const hairStyle of [...styles,"shortModern","braids","bun"] as const){
        a.applyLook({...a.getLook(),hairStyle});
        const mounts=mountsFor(a.body.geometry);
        expect(mounts.length>0).toBe(styles.includes(hairStyle));
        a.frameHeight(83);
        animate(a,42,1/30);
        const {bones,boneInverses}=a.body.skeleton;
        const project=(i:number,p:Vector3)=>p.clone().applyMatrix4(boneInverses[i]).applyMatrix4(bones[i].matrixWorld);
        for(const {joint,anchor} of mounts){
          const ring=socket(a.body.geometry,joint);
          expect(project(joint,ring).distanceTo(project(3,anchor))).toBeLessThan(1e-6);
        }
      }
      expect(b.body.skeleton.bones[pin.back].quaternion.w).toBe(1);
    }finally{a.dispose();b.dispose()}
  });
  it("settles after a turn at phone and desktop frame rates",()=>{
    const a=create("bun"),bones=a.body.skeleton.bones;
    try{
      for(const hz of [18,30,60,120]){
        const state=new Hairpins();
        state.dress(a.body.geometry,pivots,bones,.8);
        const ornament=bones[pin.short];
        const still=ornament.quaternion.clone().identity();
        for(let i=0;i<hz;i++)state.frame(bones,i*2.7/hz,1,10*i/hz,false,1/hz);
        let peak=0,ring=0;
        for(let i=0;i<3*hz;i++){
          state.frame(bones,2.7,0,0,false,1/hz);
          const angle=still.angleTo(ornament.quaternion);
          peak=Math.max(angle,peak);
          if(i>hz*1.6)ring=Math.max(angle,ring);
        }
        expect(peak).toBeGreaterThan(.007);
        expect(ring).toBeLessThan(.003);
      }
    }finally{a.dispose()}
  });

  it("keeps the first step continuous and respects reduced motion",()=>{
    const a=create("twinBuns"),b=create("twinBuns");
    const joint=pin.back;
    const read=(rig:HumanAvatarRig)=>rig.body.skeleton.bones[joint].quaternion;
    try{
      const turn=read(a).clone();
      for(let i=0;i<180;i++){
        a.group.rotation.y=.531*Math.sin(i/31);
        a.animate("walking",i/6,i/60,false,1/60,3.1,0);
      }
      const moved=turn.angleTo(read(a));
      expect(moved).toBeGreaterThan(.006);
      const reset=read(a).clone();
      a.animate("still",0,3,false,1/60,0,0);
      expect(reset.angleTo(read(a))).toBeLessThan(.031);
      for(let i=0;i<240;i++){
        a.group.rotation.y=.527;
        a.animate("walking",i,3+i/60,true,1/60,3,0);
        b.animate("walking",-i,3+i/60,true,1/60,3,0);
      }
      expect(read(a).angleTo(read(b))).toBeLessThan(1e-6);
    }finally{a.dispose();b.dispose()}
  });
});

// Put the moving face and individual locks in the coordinates of each
// swinging bead, then scale by its three radii. A surface entering the
// resulting unit sphere is a real intersection, even between vertices.
function clearance(rig:HumanAvatarRig){
  const g=rig.body.geometry,{bones,boneInverses}=rig.body.skeleton;
  const {position,skinIndex,skinWeight,surface}=g.attributes;
  const index=g.index!.array;
  const drops=mountsFor(g).map(({joint,tip})=>{
    const ear=joint===pin.left||joint===pin.right;
    const rear=joint===pin.back||joint===pin.second;
    const radius=ear?new Vector3(.017,.028,.016):rear?new Vector3(.022,.039,.022):
      joint===pin.short&&mountsFor(g).length===1?new Vector3(.018,.034,.019):new Vector3(.021,.031,.018);
    return {joint,tip,radius,at:new Vector3(),map:new Matrix4()};
  });
  const points=Array.from({length:position.count},()=>new Vector3());
  const dynamic:number[]=[],triangles:number[]=[];
  for(let i=0;i<position.count;i++){
    const j=skinIndex.getX(i);
    points[i].fromBufferAttribute(position,i);
    if(j===4||j===21||skinWeight.getY(i)>0&&j===3)dynamic.push(i);
  }
  for(let i=0;i<index.length;i+=3){
    const j=index[i],s=surface.getZ(j);
    if(s===HAIR||s>=FACE&&s<SILK)triangles.push(index[i],index[i+1],index[i+2]);
  }
  const matrices=bones.map(()=>new Matrix4());
  const origin=new Vector3(),near=new Vector3(),helper=new Vector3(),axis=new Vector3();
  const head=new Matrix4(),triangle=new Triangle();
  const support=(d:typeof drops[number])=>{
    const m=matrices[d.joint].elements,{x,y,z}=axis,r=d.radius;
    return Math.hypot((m[0]*x+m[1]*y+m[2]*z)*r.x,(m[4]*x+m[5]*y+m[6]*z)*r.y,(m[8]*x+m[9]*y+m[10]*z)*r.z);
  };
  return ()=>{
    head.multiplyMatrices(bones[3].matrixWorld,boneInverses[3]).invert();
    for(let i=0;i<bones.length;i++){
      matrices[i].multiplyMatrices(bones[i].matrixWorld,boneInverses[i]).premultiply(head);
    }
    for(const v of dynamic){
      const p=points[v].fromBufferAttribute(position,v).applyMatrix4(matrices[skinIndex.getX(v)]);
      const w=skinWeight.getY(v);
      if(w)p.lerp(helper.fromBufferAttribute(position,v).applyMatrix4(matrices[skinIndex.getY(v)]),w);
    }
    for(let j=0;j<drops.length;j++){
      const d=drops[j],r=d.radius,m=matrices[d.joint],at=d.at.copy(d.tip).applyMatrix4(m);
      for(let k=0;k<j;k++){
        const other=drops[k];
        axis.subVectors(at,other.at);
        const gap=axis.length();
        axis.normalize();
        if(gap<support(d)+support(other))throw Error("overlapping beads "+d.joint+"/"+other.joint);
      }
      const inverse=d.map.copy(m).invert();
      const l=at.x-.04,h=at.x+.04,b=at.y-.04,t=at.y+.04,f=at.z-.04,w=at.z+.04;
      for(let i=0;i<triangles.length;i+=3){
        const a=points[triangles[i]],p=points[triangles[i+1]],c=points[triangles[i+2]];
        if(a.x<l&&p.x<l&&c.x<l||a.x>h&&p.x>h&&c.x>h||
           a.y<b&&p.y<b&&c.y<b||a.y>t&&p.y>t&&c.y>t||
           a.z<f&&p.z<f&&c.z<f||a.z>w&&p.z>w&&c.z>w)continue;
        triangle.a.copy(a).applyMatrix4(inverse).sub(d.tip).divide(r);
        triangle.b.copy(p).applyMatrix4(inverse).sub(d.tip).divide(r);
        triangle.c.copy(c).applyMatrix4(inverse).sub(d.tip).divide(r);
        const sq=triangle.closestPointToPoint(origin,near).lengthSq();
        if(sq<1)throw Error("bead "+d.joint+" touches "+surface.getZ(triangles[i])+" at "+sq);
      }
    }
  };
}

it.each(styles)("holds the jewels clear of the face and moving locks on %s",style=>{
  for(const simple of [false,true]){
    const rig=create(style,simple,simple);
    try{
      const check=clearance(rig);
      for(let i=0;i<73;i++){
        animate(rig,i,1/9);
        check();
      }
    }finally{rig.dispose()}
  }
});
