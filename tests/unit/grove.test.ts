import {expect,test} from "vitest";
import * as T from "three";
import {screenGrove,gradedGrove,gradedBed,movingBatch,movingPair,SKYLINE_SHADOW} from "../../src/scene/groveVisibility";

import {doves} from "../../src/scene/atelier/wings";

function view(x:number) {
  const camera=new T.OrthographicCamera(-3,3,3,-3,.1,25);
  camera.position.set(x,0,5);
  camera.updateMatrixWorld();
  return new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
}

test("trimming a grove to one view keeps the other view and off-screen shadows intact",()=>{
  const mat=new T.MeshBasicMaterial();
  const geo=new T.BoxGeometry(1,1,1);
  const trees=new T.InstancedMesh(geo,mat,6);
  const tint=new T.Color(),matrix=new T.Matrix4();
  for(let i=0;i<trees.count;i++){
    trees.setMatrixAt(i,matrix.makeTranslation(i*11,0,0));
    trees.setColorAt(i,tint.setRGB(i/10,.63,.71));
  }
  const shadows=screenGrove(trees);
  expect(shadows.castShadow&&!trees.castShadow).toBe(true);
  expect(shadows.layers.isEnabled(SKYLINE_SHADOW)).toBe(true);
  expect(shadows.layers.test(trees.layers)).toBe(false);
  shadows.intersectsFrustum(view(11));
  for(const i of [4,3,1,2,5,5,0]){
    expect(trees.intersectsFrustum(view(i*11))).toBe(true);
    expect(trees.count).toBe(1);
    trees.getMatrixAt(0,matrix);
    expect(matrix.elements[12]).toBe(i*11);
    trees.getColorAt(0,tint);
    expect(tint.r).toBeCloseTo(i/10);
    expect(shadows.count).toBe(1);
    shadows.getMatrixAt(0,matrix);
    expect(matrix.elements[12]).toBe(11);
    expect(trees.intersectsFrustum(view(-120))).toBe(false);
    expect(trees.count).toBe(0);
  }
  expect(shadows.intersectsFrustum(view(22+4.22))).toBe(true);
  expect(shadows.intersectsFrustum(view(22+4.7))).toBe(false);
  geo.dispose();mat.dispose();trees.dispose();shadows.dispose();
});

test("switches the distant limbs without holes, repeats or changes of crown colour",()=>{
  const mat=new T.MeshBasicMaterial();
  const full=new T.BoxGeometry(1,2,1,4,4,4),small=new T.BoxGeometry(1,2,1);
  const trunks=new T.InstancedMesh(full,mat,47);
  const m=new T.Matrix4(),tint=new T.Color();
  for(let i=0;i<47;i++){
    trunks.setMatrixAt(i,m.makeTranslation(0,0,-i-6));
    trunks.setColorAt(i,tint.setRGB(i/47,.812,.776));
  }
  const {further,shade}=gradedGrove(trunks,small,23);
  const camera=new T.PerspectiveCamera(45,1.8,.25,142);
  const frustum=new T.Frustum();
  const measure=()=>{
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  };
  measure();
  shade.intersectsFrustum(frustum);
  expect(shade.count).toBe(47);
  for(const z of [0,2,4.2,17.07,-1,3.6,6,28,.1]){
    camera.position.z=z;
    measure();
    const seen:number[]=[];
    for(const batch of [trunks,further]){
      batch.intersectsFrustum(frustum);
      for(let i=0;i<batch.count;i++){
        batch.getMatrixAt(i,m);batch.getColorAt(i,tint);
        const index=-m.elements[14]-6;
        expect(tint.r).toBeCloseTo(index/47);
        seen.push(index);
      }
    }
    expect(seen).toEqual(Array.from({length:47},(_,i)=>i));
    expect(shade.count).toBe(47);
    expect(further.count).toBeGreaterThan(0);
  }
  for(const m of [full,small,trunks,further,shade,mat])m.dispose();
});

test("ground stones stay continuous as each eye crosses the detail threshold",()=>{
  const rock=new T.SphereGeometry(1,19,12),small=new T.SphereGeometry(1,10,7),mat=new T.MeshBasicMaterial();
  const pebbles=new T.InstancedMesh(rock,mat,31);
  const m=new T.Matrix4(),colour=new T.Color();
  for(let i=0;i<31;i++){
    pebbles.setMatrixAt(i,m.makeScale(.14,.15,.18).setPosition(0,0,-i-5));
    pebbles.setColorAt(i,colour.setRGB((i+1)/42,.819,.698));
  }
  const far=gradedBed(pebbles,small,16);
  const camera=new T.PerspectiveCamera(38,1.6,.18,97),f=new T.Frustum();
  for(const z of [-4.7,0,30,11,5,1.39,.01,10]){
    camera.position.z=z;
    camera.updateMatrixWorld();
    f.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const order:number[]=[];
    for(const mesh of [pebbles,far]){
      mesh.intersectsFrustum(f);
      expect(mesh.castShadow).toBe(false);
      for(let j=0;j<mesh.count;j++){
        mesh.getMatrixAt(j,m);mesh.getColorAt(j,colour);
        const i=-m.elements[14]-5;
        expect(colour.r).toBeCloseTo((i+1)/42);
        order.push(i);
      }
    }
    expect(order).toEqual(Array.from({length:31},(_,i)=>i));
  }
  for(const d of [rock,small,mat,pebbles,far])d.dispose();
});

test("flight keeps both wing poses and the right colour through a mirror, culling and a fresh turn",()=>{
  const wing=new T.PlaneGeometry(.5,.3),mat=new T.MeshBasicMaterial();
  const flock=new T.InstancedMesh(wing,mat,16),m=new T.Matrix4(),tint=new T.Color();
  const radii=Array.from({length:8},()=>new T.Sphere(new T.Vector3(),.78));
  for(let i=0;i<16;i++)flock.setColorAt(i,tint.setRGB(i/16,.31,.81));
  const place=movingBatch(flock,radii);
  for(const direction of [1,-1,1]){
    for(let i=0;i<8;i++){
      radii[i].center.set(i*11*direction,0,0);
      for(let j=0;j<2;j++)place(2*i+j,m.makeTranslation(i*11*direction,.01*j,j*.14));
    }
    for(const i of [2,5,4,2,0,1,6,7,7,0]){
      expect(flock.intersectsFrustum(view(11*i*direction))).toBe(true);
      expect(flock.count).toBe(2);
      for(let j=0;j<2;j++){
        flock.getMatrixAt(j,m);flock.getColorAt(j,tint);
        expect(m.elements[12]).toBeCloseTo(i*11*direction);
        expect(m.elements[14]).toBeCloseTo(.14*j);
        expect(tint.r).toBeCloseTo((2*i+j)/16);
      }
      expect(flock.intersectsFrustum(view(180))).toBe(false);
      expect(flock.count).toBe(0);
    }
  }
  for(const d of [flock,mat,wing])d.dispose();
});

test("a spinning wheel can leave the near row, change colour offscreen and come back in the same slot",()=>{
  const material=new T.MeshBasicMaterial(),g=new T.SphereGeometry(.2);
  const wheels=new T.InstancedMesh(g,material,7);
  const limits=Array.from({length:7},(_,i)=>new T.Sphere(new T.Vector3(11*i,0,0),1.07));
  const m=new T.Matrix4(),c=new T.Color();
  const close=limits.map(()=>true);
  wheels.setColorAt(0,c);
  const update=movingBatch(wheels,limits,i=>close[i]);
  for(let i=0;i<7;i++)update(i,m.makeTranslation(11*i,0,0),c.setRGB(.8,.3,.25));
  const lens=view(22);
  expect(wheels.intersectsFrustum(lens)).toBe(true);
  expect(wheels.count).toBe(1);
  const version=wheels.instanceMatrix.version;
  wheels.intersectsFrustum(lens);
  expect(wheels.instanceMatrix.version).toBe(version);
  close[2]=false;
  update(2,m.makeRotationY(.65).setPosition(22,0,0),c.setRGB(1.4,1.1,1));
  expect(wheels.intersectsFrustum(lens)).toBe(false);
  close[2]=true;
  expect(wheels.intersectsFrustum(lens)).toBe(true);
  wheels.getMatrixAt(0,m);wheels.getColorAt(0,c);
  expect(m.elements[0]).toBeCloseTo(Math.cos(.65));
  expect(c.r).toBeCloseTo(1.4);
  expect(c.g).toBeCloseTo(1.1);
  for(const item of [wheels,g,material])item.dispose();
});

test("each bird keeps both wings through distance and reflection changes",()=>{
  const {wing,body,head,tips,feet}=doves();
  for(const {far,full} of [wing,tips,body,head]){
    expect(far.getIndex()!.count).toBeLessThan(full.getIndex()!.count*.65);
    for(const key of ["position","color","normal"])expect(far.getAttribute(key)).toBe(full.getAttribute(key));
    const max=far.getAttribute("position").count;
    expect(far.getIndex()!.array.every(x=>x>=0&&x<max)).toBe(true);
  }
  const mat=new T.MeshBasicMaterial();
  const near=new T.InstancedMesh(wing.full,mat,16),far=new T.InstancedMesh(wing.far,mat,16);
  const paint=new T.Color(),matrix=new T.Matrix4();
  for(let i=0;i<16;i++)near.setColorAt(i,paint.setRGB((i+1)/16,.2,.4));
  const bounds=Array.from({length:8},()=>new T.Sphere(new T.Vector3(),.78));
  const update=movingPair(near,far,bounds,12);
  const main=view(0),reflected=view(0);
  reflected.planes[5].constant+=6.7;
  for(let step=0;step<60;step++){
    for(let i=0;i<bounds.length;i++){
      const z=-6+5.92*Math.sin(i*1.462+step*.17);
      bounds[i].center.z=z;
      for(let k=0;k<2;k++)update(2*i+k,matrix.makeTranslation(k-.5,i,z));
    }
    for(const lens of [main,reflected,main]){
      const seen:number[]=[];
      for(const m of [near,far]){
        m.intersectsFrustum(lens);
        expect(m.count%2).toBe(0);
        for(let i=0;i<m.count;i++){
          m.getMatrixAt(i,matrix);
          const [x,slot,z]=matrix.elements.slice(12,15);
          expect(x).toBe(i%2-.5);
          expect(z).toBeCloseTo(bounds[slot].center.z,5);
          expect(m===near).toBe(lens.planes[5].distanceToPoint(bounds[slot].center)<=12.78);
          m.getColorAt(i,paint);
          expect(paint.r).toBeCloseTo((slot*2+(i%2)+1)/16);
          seen.push(slot*2+(i%2));
        }
      }
      expect(seen.sort((a,b)=>a-b)).toEqual(Array.from({length:16},(_,i)=>i));
    }
  }
  for(const m of [wing,body,tips,head]){m.full.dispose();m.far.dispose()}
  for(const m of [feet,mat,near,far])m.dispose();
});

test("overlapping leaves share complementary masks in both eyes and keep a complete sun list",()=>{
  const mat=new T.MeshBasicMaterial();
  const full=new T.BoxGeometry(1,2,1,4,4,4),small=new T.BoxGeometry(1,2,1);
  const trees=new T.InstancedMesh(full,mat,18);
  const world=new T.Matrix4(),paint=new T.Color();
  for(let i=0;i<18;i++){
    trees.setMatrixAt(i,world.makeTranslation(0,0,-6-i));
    trees.setColorAt(i,paint.setRGB(i/18,.58,.716));
  }
  const {further,shade}=gradedGrove(trees,small,12,2.284);
  const camera=new T.PerspectiveCamera(54,1.4,.15,142);
  const f=new T.Frustum();
  const radius=full.boundingSphere!.radius+.54;
  const midpoint=12+.843*radius;
  const lens=(z:number)=>{
    camera.position.z=z;
    camera.updateMatrixWorld();
    return f.setFromProjectionMatrix(world.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  };
  const shared=small.getAttribute("groveCut");
  for(const z of [0,.28,midpoint-12+.15,6,25,-.2,0]){
    const visible=[new Map<number,number>(),new Map<number,number>()];
    for(const [b,batch] of [trees,further].entries()){
      batch.intersectsFrustum(lens(z));
      const cut=batch.geometry.getAttribute("groveCut");
      for(let i=0;i<batch.count;i++){
        batch.getMatrixAt(i,world);batch.getColorAt(i,paint);
        const j=-world.elements[14]-6;
        expect(paint.r).toBeCloseTo(j/18);
        visible[b].set(j,cut.getX(i));
      }
    }
    const before=shared.array.slice();
    shade.intersectsFrustum(lens(.5));
    expect(shade.count).toBe(18);
    expect(shared.array).toEqual(before);
    for(let i=0;i<18;i++){
      const u=T.MathUtils.smoothstep(z+6+i-.15,midpoint-2.284,midpoint+2.284);
      const near=visible[0].get(i),far=visible[1].get(i);
      if(u===0)expect([near,far]).toEqual([0,undefined]);
      else if(u===1)expect([near,far]).toEqual([undefined,-1]);
      else{
        expect(near).toBeCloseTo(u,6);
        expect(far).toBe(-near!);
        for(let j=0;j<=32;j++){
          const mask=j/33;
          expect(Number(mask>=near!)+Number(mask< -far!)).toBe(1);
        }
      }
    }
  }
  for(const m of [full,small,trees,further,shade,mat])m.dispose();
});
