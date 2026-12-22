import {test,expect} from "vitest";
import {BufferGeometry,Vector3,Float32BufferAttribute} from "three";
import {Carver} from "../../src/scene/atelier/carver";

function verify(g:Carver,seams:number[],packed:boolean){
  const ref=new BufferGeometry();
  ref.setAttribute("position",new Float32BufferAttribute(g.positions,3));
  ref.setIndex(g.index);
  ref.computeVertexNormals();
  ref.computeBoundingSphere();
  const normals=ref.getAttribute("normal");
  const a=new Vector3(),b=new Vector3();
  for(let i=0;i<seams.length;i+=2){
    a.fromBufferAttribute(normals,seams[i]);
    b.fromBufferAttribute(normals,seams[i+1]);
    a.add(b).normalize();
    normals.setXYZ(seams[i],a.x,a.y,a.z);
    normals.setXYZ(seams[i+1],a.x,a.y,a.z);
  }
  const result=g.geometry(packed),actual=result.getAttribute("normal");
  expect(result.boundingSphere).toEqual(ref.boundingSphere);
  expect(actual.array.length).toBe(normals.array.length);
  const diff=actual.array.findIndex((n,i)=>{
    const ref=normals.array[i];
    return n!==(packed?Math.round(32767*ref):ref);
  });
  expect(diff).toBe(-1);
  result.dispose();
  ref.dispose();
}

test.each([false,true])("patch seams have the same shading and exact culling bounds, pack=%s",packed=>{
  const g=new Carver(true,false,[]);
  verify(g,[],packed);
  const seams:number[]=[];
  const plan=(n:number,m:number)=>{
    for(let j=0;j<=m;j++){
      const start=g.count+j*(n+1);
      seams.push(start,start+n);
    }
  };
  plan(32,18);
  g.dome("#eab432",[3,-4,2],[.879,.67,.72],4,32,18,.17);
  g.block("#ac6132",[1.52,.025,5],[4,1.3,7.2],5,.7,.06,-.72);
  plan(21,3);
  g.loft("#ba8132",[[1,2,3],[2,3,1],[2.1,.53,1.2],[2.1,.001,.001]],4,21,.017,.4);
  plan(17,12);
  g.line("#eca",[[1,2,3],[2,3,4],[4,7,3],[5,7,6]],[.1,.2,.3,.4],0,17,4);
  // Zero area patches occur where a row converges to a closed pole.
  g.patch(9,3,"#dea",4,(u,v)=>[2*u*v,v,v*v],false,true);
  verify(g,seams,packed);
});

test("large patches use 32-bit indices without moving their bounds",()=>{
  const g=new Carver();
  g.patch(333,201,"#ffda8a",5,(u,v)=>[u,Math.sin(u*8+3*v),v]);
  verify(g,[],true);
});
