import {describe,it,expect} from "vitest";
import * as T from "three";
import {Model,Studio} from "../../src/scene/atelier/studio";
import {finish as F} from "../../src/scene/atelier/patina";
import {tapestry} from "../../src/scene/atelier/treasury";
import {bookCases,bookLabels,shelfMark} from "../../src/scene/atelier/scriptorium";

describe("Near views of the side aisles",()=>{
  it("rotates woven borders around tall panels and leaves a clear textile field",()=>{
    const g=new Model();
    tapestry(g,[0,0,0],10.886,19.67,F.blue);
    const borders=g.surface.flatMap((v,i)=>i%3===2&&v===F.lotusBand?[i-2]:[]);
    expect(borders.length).toBeGreaterThan(120);
    expect(borders.every(i=>Math.abs(g.positions[i])>5&&g.positions[i+2]>.057)).toBe(true);
    expect(borders.filter(i=>g.positions[i]<0)).toHaveLength(borders.length/2);
    for(let i=0;i<borders.length;i+=4){
      const a=borders[i],b=borders[i+1],c=borders[i+2];
      expect(g.surface[a]).toBe(g.surface[b]);
      expect(g.surface[c]-g.surface[a]).toBe(1);
      const aspect=(g.positions[c+1]-g.positions[a+1])/(g.positions[b]-g.positions[a]);
      expect(aspect).toBeGreaterThan(3.9);expect(aspect).toBeLessThan(4.6);
    }
  });
  it("never stretches one four-sided stone or flower along a plinth",()=>{
    const g=new Model();
    g.panel(F.dragon,[0,0,0],12,.47);
    expect(g.count).toBe(26*4);
    for(let i=0;i<g.positions.length;i+=12)expect(g.positions[i+3]-g.positions[i]).toBeLessThan(.48);
    const f=new Model();f.panel(F.lattice,[0,0,0],.283,5);
    expect(f.count).toBe(4);
  });
  it("keeps twelve unique sets of tags on the front of the wrapped leaves",()=>{
    const parent=new T.Group(),assets:Array<{dispose:()=>void}>=[];
    const paint=new T.MeshStandardMaterial();
    const studio=new Studio(parent,{material:()=>paint} as never,v=>{assets.push(v);return v});
    const library=bookCases(studio,parent,bookLabels(studio));
    const titles=new Set<string>(),g=new Model();
    for(let i=0;i<12;i++){
      const n=i<2||i>=8?6:7;
      library.place(g,[5*i,0,0],0,n,i);
      for(let j=0;j<n*3;j++)titles.add(shelfMark(i,j+1));
    }
    library.install();
    expect(titles.size).toBe(234);expect(titles.has("天一")).toBe(true);
    expect(titles.has("荒二十一")).toBe(true);expect(titles.has("昃十八")).toBe(true);
    const tags=parent.getObjectByName("Shelf marks") as T.Mesh;
    expect(tags.geometry.attributes.uv.count).toBe(6*234);
    expect(Array.from(tags.geometry.attributes.uv.array).every(v=>v>=0&&v<=1)).toBe(true);
    const origins=new Set<string>();
    for(const child of parent.children){
      if(!(child instanceof T.InstancedMesh))continue;
      const tile=new T.Matrix4();
      const pos=child.geometry.attributes.position;
      expect(Array.from(pos.array).every(Number.isFinite)).toBe(true);
      for(let i=0;i<child.count;i++){
        child.getMatrixAt(i,tile);
        const tag=new T.Vector3(-.055,.204,.241).applyMatrix4(tile);
        origins.add(tag.toArray().map(v=>v.toFixed(3)).join(","));
      }
    }
    expect(origins.size).toBe(titles.size);
    const positions=tags.geometry.attributes.position;
    const centre=new T.Vector3();
    for(let i=0;i<positions.count;i+=6){
      centre.fromBufferAttribute(positions,i+2).lerp(new T.Vector3().fromBufferAttribute(positions,i+3),.5);
      expect(origins.has(centre.toArray().map(v=>v.toFixed(3)).join(","))).toBe(true);
    }
    assets.forEach(a=>a.dispose());paint.dispose();
  });
});
