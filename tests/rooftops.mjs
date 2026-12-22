import assert from "node:assert/strict";
import {visit} from "./compiledCourt.mjs";

await visit("animals","1302",async({p,width})=>{
 const report=await p.evaluate(()=>{
   const s=window.__yongheSanctuary.stage,arch=s.arch,studio=arch.studio;
   const roofs=[],groups=[];
   arch.root.updateWorldMatrix(true,true);
   const v=s.camera.position.clone(),q=v.clone(),m=s.camera.matrixWorld.clone(),fake={intersectsSphere:()=>true};
   arch.root.traverse(o=>{
     if(o.isInstancedMesh&&o.name.startsWith("Ridge / "))roofs.push(o);
     if(o.userData.courses?.sections)groups.push(o);
   });
   if(groups.length!==2)throw Error("Missing roof batches");
   let checked=0;
   // Decode the same texel addresses the renderer uses. Every normal,
   // local vertex, colour and placement must survive packing precisely.
   for(const o of groups){
     const tile=o.geometry.attributes.tile;
     const uniforms=s.renderer.properties.get(o.material).uniforms;
     const clay=uniforms.clay.value.image.data;
     const matrix=uniforms.sockets.value.image.data;
     const parts=o.userData.courses.sections;
     for(const [id,{mark,first,source}] of parts.entries()){
       const a=source.attributes,keys=[a.position,a.normal,a.color,a.surface];
       for(let j=0;j<16;j++)if(matrix[16*id+j]!==Math.fround(mark.frame.elements[j]))throw Error("Fitting");
       for(let i=0;i<a.position.count;i++){
         const k=16*tile.getX(i+first);
         if(tile.getY(i+first)!==id)throw Error("Socket");
         for(let j=0;j<keys.length;j++){
           const p=keys[j],offset=k+4*j;
           if(clay[offset]!==Math.fround(p.getX(i))||clay[offset+1]!==Math.fround(p.getY(i))||
              clay[offset+2]!==Math.fround(p.getZ(i)))throw Error("Fired glaze "+mark.piece);
         }
         checked++;
       }
     }
   }
   const all=new Map();
   const summary={},views=[],basis=new Map();
   const high=new Map();
   for(const o of roofs)high.set(o.name.split(" / ")[1],o.geometry.attributes.position);
   for(const z of [40,-19,-83,-131,-158]){
     studio.update(0,z);
     const used=new Set();let faces=0;
     const placed=[];
     for(const o of groups){
       const show=o.intersectsFrustum(fake);
       const {active,sections}=o.userData.courses;
       const {index,drawRange}=o.geometry;
       let drawn=0;
       for(const entry of active){
         const {mark,first,source}=sections[entry];
         const ids=source.index.array;
         for(let j=0;j<ids.length;j++)if(index.array[drawn++]!==ids[j]+first)throw Error("Triangle mismatch");
         if(!high.has(mark.piece))continue;
         placed.push({o,kind:mark.piece,matrix:mark.frame});
         faces+=source.index.count/3;
       }
       if(!!drawn!==show||drawn!==drawRange.count)throw Error("Missing or stale range");
     }
     for(const o of roofs){
       const show=o.intersectsFrustum(fake);
       if(!!o.count!==show)throw Error("stale count "+o.name);
       if(!show)continue;
       faces+=o.count*o.geometry.index.count/3;
       for(let i=0;i<o.count;i++){
         o.getMatrixAt(i,m);
         placed.push({o,kind:o.name.split(" / ")[1],matrix:m.clone()});
       }
     }
     for(const {o,kind,matrix} of placed){
         const pos=high.get(kind);
         m.copy(matrix).premultiply(o.matrixWorld);
         const [x,y,z]=v.setFromMatrixPosition(m).toArray();
         const key=[x,y,z].map(n=>n.toFixed(5)).join("/");
         if(used.has(key))throw Error("duplicate "+kind+" "+key);
         used.add(key);
         const scale=m.getMaxScaleOnAxis();
         if(!(scale>.08&&m.determinant()>0))throw Error("scale "+kind+" "+scale);
         if(all.has(key))continue;
         const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
         for(let j=0;j<pos.count;j++){
           q.fromBufferAttribute(pos,j).applyMatrix4(m);
           for(let k=0;k<3;k++){
             const a=q.getComponent(k);
             min[k]=Math.min(min[k],a);max[k]=Math.max(max[k],a);
           }
         }
         const head=v.set(0,0,1).transformDirection(m).toArray();
         const layer=o.parent===arch.mainHallExteriorGroup?"main":"court";
         basis.set(key,{pose:m.clone(),pos});
         all.set(key,{key,kind,layer,x,y,z,scale,min,max,head});
         summary[kind]=(summary[kind]??0)+1;
     }
     views.push([z,used.size,faces]);
   }
   const marks=[...all.values()];
   const hits=[];
   for(let i=0;i<marks.length;i++)for(let j=i+1;j<marks.length;j++){
     const a=marks[i],b=marks[j];
     if(Math.abs(a.x-b.x)>2||Math.abs(a.z-b.z)>2||Math.abs(a.y-b.y)>2)continue;
     const overlap=a.min.map((x,k)=>Math.min(a.max[k],b.max[k])-Math.max(x,b.min[k]));
     if(Math.min(...overlap)<-.012)continue;
     // Axis-aligned boxes overstate the size of diagonal mounts.
     // Project the two actual vertex clouds along their line of centres.
     const along=v.set(b.x-a.x,b.y-a.y,b.z-a.z).normalize();
     const edge=(key,s)=>{
       const {pose,pos}=basis.get(key);let hi=-Infinity;
       for(let k=0;k<pos.count;k++){
         const t=q.fromBufferAttribute(pos,k).applyMatrix4(pose).dot(along);
         hi=Math.max(hi,s*t);
       }
       return hi;
     };
     const clearance=-edge(b.key,-1)-edge(a.key,1);
     if(clearance<.001)hits.push([i,j,clearance,...overlap]);
   }
   return {marks,views,summary,hits,checked};
 });
 const str=arg=>JSON.stringify(arg,(_,v)=>typeof v==="number"?+v.toFixed(4):v);
 console.log("Packed",report.checked);
 assert(report.checked>370000);
 console.log("Summary",str(report.summary),report.marks.length,report.hits.length,str(report.views));
 for(const [i,j,...overlap] of report.hits){
   const {kind,x,y,z}=report.marks[i];
   console.log("Boxes",i,j,kind,report.marks[j].kind,str([x,y,z]),str(overlap));
 }
 assert.deepEqual(report.summary,{rider:112,dragon:112,phoenix:112,lion:112,skyHorse:24,seaHorse:24,suanni:4,fish:4,chiwen:84});
 assert.equal(report.marks.filter(x=>x.layer==="main").length,34);
 assert.equal(report.hits.length,0);
 const measure=await p.evaluate(()=>{
   const s=window.__yongheSanctuary.stage,arch=s.arch;
   const inside=arch.mainHallInteriorGroup,outside=arch.mainHallExteriorGroup;
   arch.root.updateWorldMatrix(true,true);
   const get=(o,key)=>o.children.find(o=>o.material?.name==="Palace / "+key);
   const roof=get(outside,"clay"),wall=get(inside,"wall");
   if(!wall||!roof)throw Error("Missing frieze or tile field");
   const ray=new s.raycaster.constructor();
   const pos=wall.geometry.attributes.position;
   const p=s.camera.position.clone(),q=p.clone();
   const count=pos.count;
   ray.ray.direction.set(0,-1,0);ray.far=11;ray.near=0;
   let close=Infinity,cut=0,n=0,under=Infinity;
   const test=(x,y,z)=>{
     ray.ray.origin.set(x,14,z);
     const hit=ray.intersectObject(roof,false).at(-1);
     if(!hit)throw Error("no tile field");
     const margin=hit.point.y-y;
     if(margin<0)cut++;
     close=Math.min(close,margin);under=Math.min(under,y-inside.position.y-6.45);n++;
   };
   const vertex=new Set();
   for(let i=0;i<count;i++){
     p.fromBufferAttribute(pos,i);
     if(p.y<6)continue;
     vertex.add([p.x,p.y,p.z].join(","));
   }
   for(const a of vertex){
     p.fromArray(a.split(",").map(Number));
     for(const b of vertex){
       q.fromArray(b.split(",").map(Number));
       if((q.x<=p.x&&q.z<=p.z)||(q.x!==p.x&&q.z!==p.z))continue;
       const steps=Math.ceil(p.distanceTo(q)*5);
       for(let j=0;j<=steps;j++)test(p.x+(q.x-p.x)*j/steps,p.y+inside.position.y,p.z+(q.z-p.z)*j/steps);
     }
   }
   return {cut,n,close,under,size:vertex.size};
 });
 console.log("Ceiling",width,JSON.stringify(measure));
 assert.equal(measure.cut,0);
 assert.equal(measure.size,16);
 assert(measure.n>1100&&measure.close>.004&&measure.under>.002);
});
