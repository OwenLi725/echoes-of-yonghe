import {describe,expect,it} from "vitest";
import {Bone,Group,Matrix4,Skeleton,SkinnedMesh,Vector3 as V} from "three";
import {SedgeField} from "../../src/scene/atelier/sedgeField";
import {windflower} from "../../src/scene/atelier/windflower";

const plant=(x=0,z=0,h=.38)=>new Matrix4().makeScale(h,h,h).setPosition(x,.002,z);
const at=(field:SedgeField,i=0)=>[field.bytes[4*i]-128,field.bytes[4*i+1]-128];
function person(x=0,z=0){
  const group=new Group(),body=new SkinnedMesh();
  const bones=Array.from({length:17},()=>new Bone());
  body.add(...bones);group.add(body);
  bones[13].position.set(.139,.086,-.097);
  bones[16].position.set(-.139,.086,-.097);
  body.skeleton=new Skeleton(bones);
  group.position.set(x,0,z);
  return {group,body};
}

describe("pressure in the avenue beds",()=>{
  it("hears the same stems even with animation off, and leaves distant stone alone",()=>{
    const f=new SedgeField([plant(.088,.063,.425),plant(.17,.067,.381)]);
    expect(f.brush(0,0)).toBeCloseTo(.92,1);
    expect(f.brush(.5,.2)).toBe(0);
    f.touch(0,0,0,.4,1);
    f.advance(.068);
    const before=f.brush(.08,.121);
    expect(before).toBeGreaterThan(.8);
    f.advance(.068,true);
    expect(f.active).toBe(0);
    expect(f.brush(.08,.121)).toBe(before);
  });
  it("finds negative coordinates across a bin seam and addresses the second row",()=>{
    const roots=Array.from({length:65},(_,i)=>plant(-1.111,-99+i));
    roots.push(plant(-1.093,-1.014),plant(-1.397,-1.008));
    const a=new SedgeField(roots);
    expect(a.height).toBe(2);
    a.touch(-.948,.053,-.999,.35,1);
    expect(a.advance(.1)).toBe(true);
    expect(a.active).toBe(1);
    expect(at(a,65)[0]).toBeLessThan(-65);
    expect(at(a,65)[1]).toBeLessThan(0);
    expect(at(a,64)).toEqual([0,0]);expect(at(a,66)).toEqual([0,0]);
  });
  it("follows a covered root and carries through its centre without snapping backwards",()=>{
    const a=new SedgeField([plant()]);
    for(let i=0;i<32;i++){
      const x=-.167+.01*i;
      a.touch(x,.03,0,.341,1,x-.01,0);
      a.advance(1/60);
      expect(at(a)[0]).toBeGreaterThan(0);
      expect(at(a)[1]).toBe(0);
    }
    const b=new SedgeField([plant()]);
    b.touch(0,0,0,.318,1);
    b.advance(.08);
    expect(Math.hypot(...at(b))).toBeGreaterThan(80);
  });
  it("finds a swept toe between frames but never sweeps a teleport, floor above, or paused frame",()=>{
    const a=new SedgeField([plant()]);
    a.touch(.176,.03,0,.11,1,-.216,0);
    a.advance(.05);
    expect(at(a)[0]).toBeGreaterThan(42);
    a.advance(.05,true);expect(a.active).toBe(0);expect(at(a)).toEqual([0,0]);
    a.touch(.576,.03,0,.212,1,-.442,0);
    a.touch(0,.676,0,.213,1);
    expect(a.advance(.05)).toBe(false);
    expect(a.active).toBe(0);
  });
  it("uses the most direct touch when a coat and two shoes overlap",()=>{
    const run=(order:number[])=>{
      const a=new SedgeField([plant()]);
      for(let f=0;f<18;f++){
        for(const power of order)a.touch(power>.9?.041:-.037,.04,0,.342,power);
        a.advance(1/60);
      }
      const flex=at(a);
      expect(a.active).toBe(1);
      expect(a.advance(1/60)).toBe(true);
      for(let i=0;i<80;i++)a.advance(1/60);
      expect(at(a)).toEqual([0,0]);expect(a.active).toBe(0);
      expect(a.advance(.037)).toBe(false);
      return flex;
    };
    expect(run([.659,.78,1])).toEqual([-126,0]);
    expect(run([1,.659,.78])).toEqual([-126,0]);
  });
  it("rings once on release and follows wall time at 24, 30, 60, 120 and 144 fps",()=>{
    for(const hz of [24,30,60,120,144]){
      const a=new SedgeField([plant()]);
      for(let i=0;i<hz/3;i++){
        a.touch(0,.03,.044,.341,1);a.advance(1/hz);
      }
      expect(at(a)).toEqual([0,-126]);
      for(let i=0;i<hz/6;i++)a.advance(1/hz);
      expect(at(a)[1]).toBeGreaterThan(3);
      expect(at(a)[1]).toBeLessThan(8);
      for(let i=0;i<hz;i++)a.advance(1/hz);
      expect(a.active).toBe(0);
    }
  });
  it("reads actual shoe transforms, visible people and cats, and clears all traces on reduced motion",()=>{
    const a=new SedgeField([plant(.188,0),plant(3.21,0),plant(6.165,0),plant(9.08,0)]);
    const actor=person(),local=person(3),other=person(6),cat=person(9);
    const frame=(quiet=false,inUse=true)=>a.frame(.068,quiet,actor,[{rig:local}],[{rig:other,inUse}],[{rig:cat}]);
    frame();
    expect(a.active).toBe(4);
    for(const id of [0,1,2])expect(at(a,id)[0]).toBeGreaterThan(83);
    expect(at(a,3)[0]).toBeGreaterThan(47);
    expect(frame(true)).toBe(true);expect(a.active).toBe(0);
    actor.body.skeleton.bones[13].position.set(.59,.04,0);
    local.group.visible=cat.group.visible=false;
    frame(false,false);
    expect(a.active).toBe(1);
    expect(at(a)[0]).toBeLessThan(61);
    expect(at(a,2)).toEqual([0,0]);
  });
});

describe("stalks, folded leaves, corollas and seed in three dimensions",()=>{
  it("keeps every triangle on one branch with finite normals at both distances",()=>{
    for(const detail of [true,false]){
      const flower=windflower(detail),index=flower.getIndex()!;
      const position=flower.getAttribute("position"),dye=flower.getAttribute("stitch");
      const normal=flower.getAttribute("normal");
      const parts=new Set<number>(),ink=new Set<number>();
      const a=new V(),b=new V(),c=new V();
      let smallest=Infinity,short=Infinity,crossed=0;
      expect(position.count).toBe(dye.count);
      expect(index.count%3).toBe(0);
      for(let i=0;i<index.count;i+=3){
        const x=index.getX(i),y=index.getX(i+1),z=index.getX(i+2);
        a.fromBufferAttribute(position,x);
        b.fromBufferAttribute(position,y).sub(a);
        c.fromBufferAttribute(position,z).sub(a);
        smallest=Math.min(smallest,b.cross(c).lengthSq());
        if(dye.getW(x)!==dye.getW(y)||dye.getW(x)!==dye.getW(z))crossed++;
      }
      for(let i=0;i<position.count;i++){
        parts.add(dye.getW(i));ink.add(dye.getX(i));
        short=Math.min(short,a.fromBufferAttribute(normal,i).lengthSq());
      }
      expect(crossed).toBe(0);expect(smallest).toBeGreaterThan(1e-12);
      expect(short).toBeGreaterThan(.9999);
      expect([...parts].sort()).toEqual([0,1,2,3]);
      expect([...ink].sort()).toEqual([0,1,2,3,4]);
      expect(flower.boundingSphere!.radius).toBeGreaterThan(1.02);
      flower.dispose();
    }
  });
});
