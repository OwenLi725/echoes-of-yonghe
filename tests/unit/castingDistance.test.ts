import {expect,it} from "vitest";
import * as T from "three";
import {mergeGeometries} from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {carveBronze,castingPanels} from "../../src/scene/bronzeSculpture";
import {ICONS,carveIcon} from "../../src/scene/northSculpture";
import {carveBudai} from "../../src/scene/gateSculpture";
import {Gallery,galleryFigure,galleryTable} from "../../src/scene/castingDistance";

for(const [name,make] of [
  ["gate",()=>carveBudai(1)] as const,
  ...([-1,0,1] as const).map(i=>["age "+i,()=>carveBronze(i)] as const),
  ...ICONS.map(icon=>[icon,()=>carveIcon(icon)] as const)
])it("keeps the patina and the four corners of every patch of "+name,()=>{
  const g=make(),mid=galleryFigure(g),triangles=mid.index!;
  expect(triangles.count).toBeLessThan(g.index!.count*.48);
  expect(triangles.count).toBeGreaterThan(g.index!.count*.24);
  expect(mid.boundingSphere).toBe(g.boundingSphere);
  for(const a of ["position","normal","patina","uv"])expect(mid.attributes[a]).toBe(g.attributes[a]);
  const keep=new Set(triangles.array);
  let missing=0,out=0;
  for(const [start,w,h,profile] of castingPanels(g)!){
    for(const row of profile?Array.from({length:h+1},(_,i)=>i):[0,h]){
      const offset=start+row*(w+1);
      if(!keep.has(offset)||!keep.has(offset+w))missing++;
    }
  }
  for(const id of keep)if(id>=g.attributes.position.count)out++;
  expect([missing,out]).toEqual([0,0]);
  mid.dispose();g.dispose();
});

it("preserves the outward winding of every curved offering and the merged offsets",()=>{
  const parts=[
    new T.SphereGeometry(.2,9,6),
    new T.TorusGeometry(.3,.042,7,78),
    new T.LatheGeometry([.08,.089,.065,.082,.125].map((r,i)=>new T.Vector2(r,i*.07)),32),
    new T.TubeGeometry(new T.LineCurve3(new T.Vector3(),new T.Vector3(1,.12,0)),11,.023,5),
    new T.BoxGeometry(.2,.3,.04),
    new T.CylinderGeometry(.01,.02,.02,6)
  ];
  parts.forEach((g,i)=>g.translate(i*8,0,0));
  const merged=mergeGeometries(parts)!,mid=galleryTable(merged,parts);
  const p=mid.attributes.position,n=mid.attributes.normal,index=mid.index!;
  const a=new T.Vector3(),b=a.clone(),c=a.clone(),normal=a.clone();
  const seen=new Set<number>();
  let reversed=0,split=0;
  for(let i=0;i<index.count;i+=3){
    const u=index.getX(i),v=index.getX(i+1),w=index.getX(i+2);
    a.fromBufferAttribute(p,u);b.fromBufferAttribute(p,v);c.fromBufferAttribute(p,w);
    seen.add(Math.round(a.x/8));
    if(a.distanceTo(b)>2||a.distanceTo(c)>2)split++;
    normal.fromBufferAttribute(n,u);
    if(b.sub(a).cross(c.sub(a)).dot(normal)<-1e-8)reversed++;
  }
  expect([seen.size,split,reversed]).toEqual([parts.length,0,0]);
  expect(index.count).toBeLessThan(merged.index!.count*.6);
  [mid,merged,...parts].forEach(g=>g.dispose());
});

it("keeps the lens stable near a transition, prints in full and returns to the exact walk",()=>{
  const full=new T.PlaneGeometry(),mid=new T.PlaneGeometry();
  const gallery=new Gallery(),subject=new T.Mesh(full,new T.MeshBasicMaterial());
  gallery.add(subject,mid,0,-14,1,5,4);
  const eye=new T.PerspectiveCamera(46,1,.1,96);
  eye.position.set(0,1.6,0);
  gallery.sample(eye,800);expect(subject.geometry).toBe(mid);
  eye.position.z=-2.4;
  gallery.sample(eye,800);expect(subject.geometry).toBe(mid);
  const restore=gallery.forPrint();
  expect(subject.geometry).toBe(full);
  restore();expect(subject.geometry).toBe(mid);
  eye.zoom=2;eye.updateProjectionMatrix();
  gallery.sample(eye,800);expect(subject.geometry).toBe(full);
  eye.zoom=1;eye.updateProjectionMatrix();
  gallery.sample(eye,800);expect(subject.geometry).toBe(full);
  eye.position.z=1;
  gallery.sample(eye,800);expect(subject.geometry).toBe(mid);
  gallery.sample(eye,0);expect(subject.geometry).toBe(full);
  full.dispose();mid.dispose();subject.material.dispose();
});
