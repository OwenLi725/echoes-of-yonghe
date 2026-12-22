import {describe,expect,it} from "vitest";
import {BoxGeometry,Group,Mesh,MeshBasicMaterial} from "three";
import {Treads} from "../../src/scene/atelier/treads";
import {LIGHT_HALL as lamp} from "../../src/world/lightHall";
import {paving} from "../../src/world/footing";

describe("contact with the dressed stone",()=>{
  it("finds the edge in world space with a rotated parent and leaves the travel grade smooth",()=>{
    const parent=new Group(),stone=new Mesh(new BoxGeometry(1.3,.157,1.023),new MeshBasicMaterial());
    parent.rotation.y=Math.PI/2;
    parent.position.set(17,0,-12);
    stone.position.set(0,.0785,.0067);
    parent.add(stone);
    const data=new Treads();
    data.collect(stone,17,-12,2,2,.157);
    const face=data.at(17,-12)!;
    expect(face).toBeDefined();
    const x=17+.0067+1.023/2;
    const pass=()=>[face.height(x-.008,-12),face.height(x+.008,-12)];
    expect(pass()).toEqual([.157,0]);
    expect(face.height(x+.072,-12,"clear")).toBeGreaterThan(.082);
    let last=face.height(17,-12,true);
    for(let i=1;i<=200;i++){
      const y=face.height(17+.004*i,-12,true);
      expect(y).toBeLessThanOrEqual(last+.00001);
      expect(last-y).toBeLessThan(.005);
      last=y;
    }
    // A lower level of detail or a later prop animation must never change
    // the stone beneath a planted foot.
    parent.position.x=0;stone.geometry.dispose();
    expect(pass()).toEqual([.157,0]);
    expect(data.at(17,-9)).toBeUndefined();
    stone.material.dispose();
  });
  it("ignores an overhanging rail and retains the path below it",()=>{
    const roof=new Mesh(new BoxGeometry(1,.216,1),new MeshBasicMaterial());
    roof.position.set(7,1.3,1);
    const data=new Treads();
    data.collect(roof,7,1,1.4,1.4,.221,()=>.055);
    const floor=data.at(7,1)!;
    for(const mode of [false,true,"clear"] as const)expect(floor.height(7,1,mode)).toBe(.055);
    roof.geometry.dispose();roof.material.dispose();
  });
  it("meets the raised west entrance to the light hall along its axis",()=>{
    const x=lamp.x-lamp.front-lamp.run;
    for(const offset of [-1,0,1]){
      expect(paving(x-.3,lamp.z+offset)).toBeCloseTo(.015,5);
      expect(paving(x-.09,lamp.z+offset)).toBeGreaterThanOrEqual(.015);
      expect(paving(x+.081,lamp.z+offset)).toBeGreaterThan(.065);
    }
  });
});
