// Rebuild the groves from their full sunlight placements so a
// wall behind the camera is tested too. Capture the compiled meshes
// only after the normal startup. No change to the player camera.
import assert from "node:assert/strict";
import {Box3,Matrix4,Triangle,Vector3} from "three";
import {visit} from "./compiledCourt.mjs";

await visit("walls","1276",async({p:page,width})=>{
  const post=await page.evaluate(()=>{
    const s=window.__yongheSanctuary.stage,gates=[];
    s.scene.traverse(o=>{if(o.isMesh&&o.name==="Gate of the northern courts")gates.push(o)});
    const probe=new s.raycaster.constructor();
    probe.far=3.92;
    let seams=0,clear=0,blocked=0,miss=0,beam=0;
    for(const door of gates){
      door.updateWorldMatrix(true,false);
      const cx=door.matrixWorld.elements[12],z=door.matrixWorld.elements[14];
      for(const side of [-1,1])for(const cheek of [-1,1]){
        for(let i=0;i<8;i++)for(let j=0;j<12;j++){
          const x=cx+cheek*(2.68+(i+.5)*.12/8);
          probe.ray.origin.set(x,.169+j*.319,z+1.91*side);
          probe.ray.direction.set(0,0,-side);
          if(!probe.intersectObject(door,false).length)miss++;
          seams++;
          probe.ray.origin.x=cx+cheek*(i+.5)*1.95/8;
          // The lintel begins above the eleventh open row. Include it
          // to verify the ray sees actual timber, in both directions.
          const hit=probe.intersectObject(door,false).length>0;
          if(j===11)beam+=Number(hit);
          else if(hit)blocked++;
          else clear++;
        }
      }
    }
    return {doors:gates.length,seams,miss,clear,blocked,beam};
  });
  console.log("Northern gate",width,JSON.stringify(post));
  assert.deepEqual(post,{doors:2,seams:768,miss:0,clear:704,blocked:0,beam:64});
  // Materialise every lazy canopy using the ordinary controls.
  await page.getByTestId("hud-settings-btn").click();
  for(const name of ["autumn","winter","spring"]){
    await page.locator('[data-season="'+name+'"]').click();
    assert.equal(await page.evaluate(()=>window.__yongheSanctuary.snapshot().season),name);
  }
  await page.keyboard.press("Escape");
  const data=await page.evaluate(()=>{
    const s=window.__yongheSanctuary.stage,geometry={};
    const frustum={intersectsSphere:()=>true};
    s.scene.traverse(o=>{
      const all=o.isInstancedMesh&&(o.name.endsWith(" • boughs · sunlight")||o.name==="Yulan branches · sunlight"||o.name==="Bamboo stems · sunlight");
      // A plate is a separate instanced mesh. Its colour index selects
      // the local socket, then the ordinary trunk placement takes it to
      // world space. Expand a tree's worth of sockets just once here.
      if(o.isInstancedMesh&&/^ancient_pine • (green|ripe) cones$/.test(o.name)){
        if(!o.intersectsFrustum(frustum)||o.count!==o.instanceMatrix.count)throw Error("Partial pine list");
        const slots=o.material.uniforms.sockets.value;
        const selected=new Set();
        for(let i=0;i<o.count;i++)selected.add(o.instanceColor.getX(i));
        const p=[],idx=[],q=o.position.clone(),g=o.geometry;
        for(const socket of selected){
          const offset=p.length/3,vertex=g.getAttribute("position");
          for(let l=0;l<vertex.count;l++){
            q.fromBufferAttribute(vertex,l).applyMatrix4(slots[socket]);
            p.push(q.x,q.y,q.z);
          }
          for(const j of g.index.array)idx.push(offset+j);
        }
        geometry[o.name]={p,idx,count:o.count,per:selected.size};
        return;
      }
      if(!all&&!(o.isInstancedMesh&&/wind in the leaves$|boughs$|winter silhouette$|notched fans$|^Bamboo stems$|^Yulan (branches|• (nine tepals|leaf rosettes|velvet buds))$/.test(o.name))&&
        o.name!=="Vermilion precinct walls")return;
      if(all){
        o.intersectsFrustum(frustum);
        if(o.count!==o.instanceMatrix.count)throw Error("Partial sunlight list");
      }
      // Only the placements are needed here. A shadow uses the same
      // vertex buffer, so sending it twice can exceed a browser message.
      if(all){geometry[o.name]={mat:Array.from(o.instanceMatrix.array)};return}
      const g=o.geometry;
      geometry[o.name]={
        p:Array.from(g.getAttribute("position").array),idx:g.index?Array.from(g.index.array):[]};
    });
    return geometry;
  });
  const walls=[];
  const add=(x0,x1,y,z0,z1)=>walls.push(new Box3(new Vector3(x0,0,z0),new Vector3(x1,y,z1)));
  const p=data["Vermilion precinct walls"].p;
  // The named merged batch retains 24 vertices per original box.
  assert.equal(p.length,29*24*3);
  for(let i=0;i<p.length;i+=72){
    const axes=[0,1,2].map(j=>p.slice(i,i+72).filter((_,k)=>k%3===j));
    for(const a of axes)assert.equal(new Set(a).size,2,"Masonry layout changed");
    const [[u,x],[,y],[w,z]]=axes.map(r=>[Math.min(...r),Math.max(...r)]);
    add(u,x,y,w,z);
  }
  // Independent protected volumes at the three northern walls, the halls,
  // gateways, towers and pavilions. Keep overhanging high sprays.
  const wall=(x,z,w,d,y)=>add(x-w,x+w,y,z-d,z+d);
  for(const side of [-1,1])wall(side*42.08,-114.79,.366,59.33,3.8);
  wall(0,-174.12,42.4,.366,3.82);
  for(const [x,z,u,v,h]of [
    [0,-74.84,12.475,6.427,9.27],[0,-113.37,11.78,9.98,9.8],
    [0,-158.026,11.08,8.805,22.64],[27.962,-136.823,4.983,7.173,8.61],
    [0,-4.5,10.38,3.13,7.86],[0,-38.5,13.55,9.26,12.214],
    [34,-19.5,4.4,4.2,8.013],[-34.5,-38.5,3.013,3.125,7.5],
  ])wall(x,z,u,v,h);
  for(const s of [-1,1])for(const [x,z,w,d,h]of [
    [26.16,-158,5.6,5.84,8.27],[29.51,-112.5,5.22,6.69,7.02],
    [16.2,1.2,3.11,3.13,7.44],[17.76,-50.8,2.85,1.77,5.89],
  ])wall(s*x,z,w,d,h);

  // Include the tile coping above the south wall, by the river.
  wall(15.27,7.5,6.51,.791,4.244);
  let trees=0,faces=0,intersections=0;
  const trouble=new Map(),tri=new Triangle(),matrix=new Matrix4();
  for(const kind of ["ancient_pine","ginkgo_golden","weeping_willow","Yulan","bamboo"]){
    const base=kind==="Yulan"?"Yulan branches":kind==="bamboo"?"Bamboo stems":kind+" • boughs";
    const matrices=data[base+" · sunlight"].mat;
    const n=matrices.length/16;
    trees+=n;
    const layers=kind==="bamboo"?[[base,.219]]:kind==="Yulan"
      ?[[base,.085],["Yulan • nine tepals",.095],["Yulan • leaf rosettes",.126],["Yulan • velvet buds",.085]]
      :[[base,0],[kind+" • wind in the leaves",.16]];
    if(kind==="ancient_pine"){
      let cones=0;
      for(const hue of ["green","ripe"]){
        const name=kind+" • "+hue+" cones",model=data[name];
        assert.equal(model.count,n*model.per);
        layers.push([name,.156]);
        cones+=model.per;
      }
      assert.equal(cones,15);
    }
    if(kind==="weeping_willow"||kind==="ginkgo_golden")layers.push([kind+" • winter silhouette",kind==="weeping_willow"?.094:0]);
    if(kind==="ginkgo_golden")layers.push(["Ginkgo • notched fans",.069]);
    for(const [name,wind]of layers){
      const {p,idx}=data[name];
      const vertices=p.length/3,order=idx.length?idx:Array.from({length:vertices},(_,i)=>i);
      assert.ok(vertices>120&&order.length%3===0);
      faces+=n*order.length/3;
      const points=Array.from({length:vertices},()=>new Vector3());
      for(let i=0;i<n;i++){
        matrix.fromArray(matrices,16*i);
        const breeze=wind*(kind==="Yulan"||kind==="bamboo"?1:matrix.getMaxScaleOnAxis())+.012;
        const bounds=new Box3();
        for(let j=0;j<vertices;j++)bounds.expandByPoint(points[j].fromArray(p,j*3).applyMatrix4(matrix));
        bounds.expandByScalar(breeze);
        for(const [k,target]of walls.entries()){
          if(!bounds.intersectsBox(target))continue;
          const test=target.clone().expandByScalar(breeze);
          for(let l=0;l<order.length;l+=3){
            const a=points[order[l]],b=points[order[l+1]],c=points[order[l+2]];
            if(Math.min(a.y,b.y,c.y)>test.max.y)continue;
            if(!test.intersectsTriangle(tri.set(a,b,c)))continue;
            const key=name+" "+i+" / "+k;
            trouble.set(key,1+(trouble.get(key)??0));
            intersections++;
          }
        }
      }
    }
  }
  console.log(width,"courts",trees,"trees or stands",faces,"triangles",walls.length,"site volumes",intersections,"cuts");
  for(const [site,count]of trouble)console.log(site,count);
  assert.ok(trees>=214&&faces>5000000);
  assert.equal(intersections,0);
});
