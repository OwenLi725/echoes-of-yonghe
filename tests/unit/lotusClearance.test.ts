import * as T from "three";
import {expect,it} from "vitest";
import {Studio} from "../../src/scene/atelier/studio";
import {finish as F,type PalaceWorkshop} from "../../src/scene/atelier/patina";
import {waterGarden} from "../../src/scene/atelier/nelumbo";

type Facet = {a:T.Vector3;b:T.Vector3;c:T.Vector3;box:T.Box3};
type Part = {attached?:Part;id:string;kind:number;rooted:boolean;faces:Facet[];box:T.Box3;chunks:{box:T.Box3;first:number;end:number}[]};
const ray=new T.Ray(),hit=new T.Vector3();
const crosses=(a:T.Vector3,b:T.Vector3,t:Facet)=>{
  ray.origin.copy(a);
  const d=ray.direction.subVectors(b,a).lengthSq();
  return d>1e-14&&!!ray.intersectTriangle(t.a,t.b,t.c,false,hit)&&hit.distanceToSquared(a)<=d+1e-13;
};
const cuts=(a:Facet,b:Facet)=>crosses(a.a,a.b,b)||crosses(a.b,a.c,b)||crosses(a.c,a.a,b);

function through(a:Part,b:Part){
  if(!a.box.intersectsBox(b.box))return false;
  for(const u of a.chunks){
    if(!u.box.intersectsBox(b.box))continue;
    for(const v of b.chunks){
      if(!u.box.intersectsBox(v.box))continue;
      for(let j=u.first;j<u.end;j++){
        const f=a.faces[j];
        if(!v.box.intersectsBox(f.box))continue;
        for(let k=v.first;k<v.end;k++){
          const g=b.faces[k];
          if(f.box.intersectsBox(g.box)&&(cuts(f,g)||cuts(g,f)))return true;
        }
      }
    }
  }
  return false;
}

// Keep each rosette of petals together. For a pad, the stem is drawn
// immediately before the blade. A spent stalk includes its own dry leaves.
function parts(mesh:T.Mesh,tag:string){
  const sections:Part[]=[];
  const g=mesh.geometry,attr=g.attributes,idx=g.index!;
  const dry=mesh.name==="Nelumbo / seed pod";
  const firstLeaf=mesh.name==="Nelumbo / first leaf";
  let part:Part|undefined;
  const vertices:T.Vector3[]=[];
  const point=(k:number)=>vertices[k]??=new T.Vector3().fromBufferAttribute(attr.position,k).applyMatrix4(mesh.matrixWorld);
  for(let f=0;f<idx.count;f+=3){
    const first=idx.getX(f),kind=dry?F.husk:attr.surface.getZ(first);
    if(!dry&&kind!==F.pad&&kind!==F.corolla&&kind!==F.leaf){part=undefined;continue}
    const start=kind===F.leaf&&f%6===0&&attr.surface.getX(first)===0&&attr.surface.getY(first)===0;
    if(!part||kind!==part.kind||start){
      part={faces:[],id:"",kind,rooted:point(first).y<-.18,box:new T.Box3(),chunks:[]};
      sections.push(part);
    }
    const a=point(first),b=point(idx.getX(f+1)),c=point(idx.getX(f+2));
    if(Math.max(a.y,b.y,c.y)<.027)continue; // Underwater root crossings are natural.
    const box=new T.Box3().setFromPoints([a,b,c]);
    const i=part.faces.length;
    if(i%32===0)part.chunks.push({box:new T.Box3(),first:i,end:i});
    const chunk=part.chunks[part.chunks.length-1];
    chunk.box.union(box);chunk.end++;
    part.box.union(box);
    part.faces.push({a,b,c,box});
  }
  const keep:Part[]=[];
  let blade=0,stalk=0;
  for(const section of sections){
    if(section.kind===F.leaf){
      if(firstLeaf&&!section.rooted&&section.box.min.y>.08&&section.box.max.y-section.box.min.y>.16){
        section.kind=F.pad;
      }else if(!section.rooted)continue;
    }
    const kind=section.kind;
    section.id=tag+(kind===F.pad?"p"+blade++:kind===F.leaf?"s"+stalk++:kind===F.corolla?"f":"d");
    const previous=keep[keep.length-1];
    if(previous?.kind===F.leaf)previous.attached=section;
    keep.push(section);
  }
  return keep;
}
it("keeps the water garden clear as leaves open, die back and move in wind and rain",()=>{
  const root=new T.Group();
  const material=new T.MeshStandardMaterial();
  const workshop={material:()=>material,clone:()=>material.clone(),afterglow:0} as unknown as PalaceWorkshop;
  const cache=new Set<{dispose():void}>();
  const studio=new Studio(root,workshop,v=>{cache.add(v);return v}),garden=waterGarden(studio);

  const camera=new T.PerspectiveCamera(42,1.66,.08,70);
  const hits=new Set<string>();
  const phases=process.env.YONGHE_STRESS==="extended"?47:6;
  const detail=new Set<number>();
  try{
    for(const season of ["summer","spring","autumn","winter"] as const){
      const ice=season==="winter";
      garden.setSeason(season,ice?"snow":"rain");
      for(let i=0;i<phases;i++){
        camera.position.set(i%2?-7:6.712,1.2,17);
        const t=i*2.381;
        studio.update(-3,17,t,0,camera);
        for(let j=0;j<3;j++)garden.strike(j);
        studio.update(-3,17,t+.098+(i*.061)%.62,i?1:0,camera);
        root.updateMatrixWorld(true);
        const all:Part[]=[],shafts:Part[]=[],heads:Part[]=[];
        let item=0;
        root.traverse(ob=>{
          if(!(ob instanceof T.Mesh))return;
          if(/^Nelumbo \/ (bud|bloom|seed pod|first leaf)$/.test(ob.name))all.push(...parts(ob,String(++item)));
          if(ice)return;
          if(ob.name==="Nelumbo / stalk")shafts.push(...parts(ob,"rod"+shafts.length));
          if(ob.name==="Water garden / under the arch")all.push(...parts(ob,"bed"));
          if(/^Water garden \/ flower /.test(ob.name)){
            heads.push(...parts(ob,"arch"+ob.name.slice(-1)));
            detail.add(ob.geometry.index!.count);
          }
        });
        heads.forEach((head,j)=>{shafts[j].attached=head});
        all.push(...shafts,...heads);
        expect(item).toBe(24);
        // Include rolled shoots and both moving and stationary stalks.
        const inventory=[F.corolla,F.pad,F.leaf,F.husk].map(k=>all.filter(a=>a.kind===k).length);
        expect(inventory).toEqual({summer:[27,107,134,0],spring:[15,93,108,0],
          autumn:[18,78,96,9],winter:[0,0,0,24]}[season]);
        for(const [j,a] of all.entries()){
          for(let l=j+1;l<all.length;l++){
            const b=all[l];
            if(a.attached===b||b.attached===a)continue;
            if(through(a,b))hits.add(season+" "+a.id+"-"+b.id);
          }
        }
      }
    }
    expect([...hits]).toEqual([]);
    expect(detail.size).toBe(2);
  }finally{
    material.dispose();
    for(const t of cache)t.dispose();
  }
},60000);
