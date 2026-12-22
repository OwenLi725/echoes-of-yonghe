import {createServer} from "vite";
import * as T from "three";
import {strict as assert} from "node:assert";
// Weld coincident points on adjacent patches. Separately modelled pieces
// such as whiskers must enter the clay, even in the distant models.
// A bounding-box overlap on its own cannot establish that contact.
const server=await createServer({server:{middlewareMode:true,watch:null,ws:false,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},logLevel:"error"});
try{
  const {Model}=await server.ssrLoadModule("/src/scene/atelier/studio.ts");
  const {chiwen}=await server.ssrLoadModule("/src/scene/atelier/chiwen.ts");
  const {carveBeast}=await server.ssrLoadModule("/src/scene/atelier/roofBeasts.ts");
  const {procession}=await server.ssrLoadModule("/src/scene/atelier/ridgeMarks.ts");
  const {terminal}=await server.ssrLoadModule("/src/scene/atelier/tileEnds.ts");
  const {bracket}=await server.ssrLoadModule("/src/scene/atelier/paintedFrames.ts");
  const {eaveWood}=await server.ssrLoadModule("/src/scene/atelier/gables.ts");
  const {palaceDragon}=await server.ssrLoadModule("/src/scene/atelier/palaceDragon.ts");
  const {caisson,ceilingBays}=await server.ssrLoadModule("/src/scene/atelier/skyWell.ts");
  const {timberHall,carvedArms,scroll}=await server.ssrLoadModule("/src/scene/atelier/hallTimbers.ts");
  function assembled(g){
    timberHall(g);
    ceilingBays(g);
    g.place([0,0,-41],0,()=>caisson(g));
    g.place([0,6.854,-41],0,()=>palaceDragon(g),1,Math.PI*.5);
    for(const stamp of carvedArms()){
      const yaw=Math.atan2(stamp.elements[8],stamp.elements[0]);
      g.place(stamp.elements.slice(12,15),yaw,()=>scroll(g));
    }
  }
  const hall={coiled:palaceDragon,arms:scroll,canopy:ceilingBays,octagon:caisson,frame:timberHall,assembled};
  for(const light of [false,true])for(const kind of [...procession,"chiwen","eave","drip","bracket","gables",
    ...(!light?Object.keys(hall):[])]){
    const g=new Model(false,light);
    if(kind in hall)hall[kind](g);
    else if(kind==="bracket")bracket(g);
    else if(kind==="gables")eaveWood(g);
    else if(kind==="drip"||kind==="eave")terminal(g,kind);
    else if(kind==="chiwen")chiwen(g);else carveBeast(g,kind);
    const geo=g.geometry(),pos=geo.attributes.position,index=geo.index.array;
    const points=Array.from({length:pos.count},(_,i)=>new T.Vector3().fromBufferAttribute(pos,i));
    const set=new Uint32Array(pos.count);
    function find(i){
      if(set[i]!==i)set[i]=find(set[i]);
      return set[i];
    }
    function join(i,j){
      const a=find(i),b=find(j);
      if(a!==b)set[b]=a;
    }
    const last=new Map();
    for(let i=0;i<pos.count;i++){
      set[i]=i;const k=points[i].toArray().map(n=>Math.round(n*1e5)).join(":");
      if(last.has(k))join(last.get(k),i);
      last.set(k,i);
    }
    for(let i=0;i<index.length;i+=3){join(index[i],index[i+1]);join(index[i],index[i+2])}
    const groups=new Map();
    for(let i=0;i<index.length;i+=3){
      const root=find(index[i]),vertices=[points[index[i]],points[index[i+1]],points[index[i+2]]];
      const box=new T.Box3().setFromPoints(vertices).expandByScalar(.000051);
      if(!groups.has(root))groups.set(root,{box:new T.Box3(),idx:root,faces:[]});
      const a=groups.get(root);a.box.union(box);
      a.faces.push({box,vertices});
    }
    const ray=new T.Ray(),hit=new T.Vector3();
    function crossing(a,b){
      ray.direction.subVectors(a[1],a[0]);
      const len=ray.direction.length();
      if(len<.000001)return false;
      ray.direction.divideScalar(len);
      ray.origin.copy(a[0]).addScaledVector(ray.direction,-.00005);
      return !!ray.intersectTriangle(...b,false,hit)&&hit.distanceTo(ray.origin)<len+.0001;
    }
    function intersect(a,b){
      for(const f of a.faces){
        if(!b.box.intersectsBox(f.box))continue;
        for(const h of b.faces){
          if(!f.box.intersectsBox(h.box))continue;
          const p=f.vertices,q=h.vertices;
          for(let k=0;k<3;k++){
            if(crossing([p[k],p[(k+1)%3]],q)||crossing([q[k],q[(k+1)%3]],p))return true;
          }
        }
      }
      return false;
    }
    const all=[...groups.values()];
    for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){
      const a=all[i],b=all[j];
      if(find(a.idx)!==find(b.idx)&&a.box.intersectsBox(b.box)&&intersect(a,b))join(a.idx,b.idx);
    }
    const parts=new Map(),num=p=>p.toArray().map(n=>n.toFixed(3)).join("/");
    for(const a of all){
      const root=find(a.idx);if(!parts.has(root))parts.set(root,{box:new T.Box3(),length:0});
      parts.get(root).box.union(a.box);parts.get(root).length+=a.faces.length;
    }
    const chunks=[...parts.values()].sort((a,b)=>b.length-a.length);
    const extent=new T.Box3().setFromPoints(points);
    console.log("Clay",kind,light?"far":"near",points.length,index.length/3,all.length,parts.size,num(extent.min),num(extent.max));
    for(let j=1;j<chunks.length;j++){
      const p=chunks[j];
      console.log("Piece",kind,light?"far":"near",p.length,num(p.box.getCenter(hit)),num(p.box.getSize(hit)));
    }
    // The soffit is continuous underneath the four edges. A pair of
    // independent gables sits higher up, each one against its own verge.
    if(kind==="gables"){
      assert.equal(chunks.length,3);
      assert(chunks[0].box.min.x< -14&&chunks[0].box.max.x>14);
      const sides=chunks.slice(1).map(p=>p.box.getCenter(hit).x).sort((a,b)=>a-b);
      assert(sides[0]< -10.4&&sides[1]>10.4);
    }else assert.equal(chunks.length,1,kind+" has a loose attachment");
    if(kind==="assembled"){
      // No ornament may print through the south lintel or rear wall.
      assert(extent.min.z>=-46.825&&extent.max.z<=-28.875);
      assert(extent.min.x>=-12.325&&extent.max.x<=12.325);
      assert(extent.max.y<=6.95&&extent.min.y>4.65);
      assert.equal(carvedArms().length,28);
    }
    geo.dispose();
  }
}finally{await server.close()}
