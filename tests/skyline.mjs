import assert from "node:assert/strict";
import {visit} from "./compiledCourt.mjs";

await visit("skyline","1412,391",async({p,width})=>{
  const result=await p.evaluate(()=>{
    const s=window.__yongheSanctuary.stage,arch=s.arch,studio=arch.studio;
    const c=s.camera.clone(),m=c.matrixWorld.clone(),pt=c.position.clone();
    const figures=[],glaze=[],fake={intersectsSphere:()=>true};
    let signs;
    arch.root.updateWorldMatrix(true,true);
    arch.root.traverse(o=>{
      const g=o.geometry;if(!g||!o.isMesh)return;
      if(o.material.map?.image?.width===1536&&o.material.map.image.height===2640&&g.attributes.position.count>100)signs=o;
      if(o.isInstancedMesh&&o.name.startsWith("Ridge / "))figures.push(o);
      if(o.userData.courses?.sections)glaze.push(o);
    });
    if(!signs||!figures.length||glaze.length!==2)throw Error("Missing fittings");
    const g=signs.geometry,labels=[];
    for(let i=0;i<g.attributes.position.count;i+=24){
      pt.fromBufferAttribute(g.attributes.position,i+16).applyMatrix4(signs.matrixWorld);
      labels.push(pt.clone());
    }
    const seen=new Set(),hidden=new Set();
    function scan(x,z,h,fov){
      c.position.set(x,h,z);c.fov=fov;c.zoom=1;
      studio.update(x,z,0,1,c);
      const n=Math.min(g.index.count,g.drawRange.count),tiles=new Uint8Array(labels.length);
      for(let i=0;i<n;i++)tiles[Math.floor(g.index.getX(i)/24)]++;
      for(let i=0;i<tiles.length;i++){
        if(tiles[i]!==0&&tiles[i]!==36)throw Error("Partial board "+i+" at "+z);
        (tiles[i]?seen:hidden).add(i);
      }
      const guardians=[];
      for(const row of figures){
        if(!row.intersectsFrustum(fake))continue;
        for(let i=0;i<row.count;i++){
          row.getMatrixAt(i,m);
          pt.setFromMatrixPosition(m.premultiply(row.matrixWorld));
          guardians.push(pt.clone());
        }
      }
      for(const row of glaze){
        const {sections,active}=row.userData.courses;
        const show=row.intersectsFrustum(fake);
        let count=0;
        for(const i of active){
          const {source,mark,first}=sections[i],id=source.index;
          if(row.geometry.index.array[count]!==first+id.array[0])throw Error("Stale clay at "+z);
          count+=id.count;
          if(mark.piece==="eave"||mark.piece==="drip")continue;
          pt.setFromMatrixPosition(m.copy(mark.frame).premultiply(row.matrixWorld));
          guardians.push(pt.clone());
        }
        if(!!count!==show||count!==row.geometry.drawRange.count)throw Error("Ridge range");
      }
      return {tiles,guardians};
    }
    const tall=arch.root.getObjectByName("萬福閣");
    if(!tall)throw Error("Missing northern group");
    let visits=0,distant=0,near=0,axes=0,farCount=0;
    for(const x of [-18,0,18]){
      for(let z=50;z>=-171;z-=2){
        const {tiles,guardians}=scan(x,z,1.68,24);
        for(let i=0;i<labels.length;i++){
          const v=labels[i];
          if(Math.abs(v.x)<4&&v.z< -140){
            if(!!tiles[i]!==tall.visible)throw Error("Floating plaque at "+z);
          }
        }
        visits++;
        const crown=guardians.filter(pt=>pt.z< -140&&Math.abs(pt.x)<15&&pt.y>15);
        if(tall.visible){near++;if(z< -123&&crown.length<6)throw Error("Incomplete upper crown");}
        else {distant++;if(crown.length)throw Error("Airborne finials");}
        // Look over the whole north axis while remaining on the front terrace.
        if(z< -45||z>38||z%8)continue;
        const upper=scan(x,z,15.92,16);
        axes++;
        if(!tall.visible||!upper.tiles.every(n=>n===36))throw Error("Missing skyline at "+x+"/"+z);
        farCount+=upper.guardians.filter(pt=>pt.z< -140&&pt.y>15).length;
      }
    }
    return {visits,axes,distant,near,farCount,boards:labels.length,seen:seen.size,hidden:hidden.size};
  });
  assert.equal(result.boards,19);
  assert.equal(result.seen,19);
  assert.equal(result.hidden,17);
  assert(result.farCount>=result.axes*6);
  assert(result.near>110&&result.distant>100&&result.axes>=27);
  console.log("Skyline",width,JSON.stringify(result));
});
