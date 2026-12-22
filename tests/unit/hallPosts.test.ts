import {describe,expect,it} from "vitest";
import * as T from "three";
import {hallColumn,visibleBays} from "../../src/scene/atelier/hallPosts";
import {HALL_COLUMNS,HALL_SLAB,MAIN_HALL_TERRACE,PILLAR} from "../../src/world/worldLayout";

describe("The column bays of the main hall",()=>{
  for(const kind of ["post","foot"] as const){
    const geometry=hallColumn(kind),attr=geometry.attributes;
    const pos=attr.position,normal=attr.normal,index=geometry.index!.array;
    const isDrum=kind==="foot";
    it(kind+" stays within the tapered camera and sightline envelope",()=>{
      let max=-Infinity,low=Infinity,high=-Infinity,normalError=0;
      const n=new T.Vector3(),h=isDrum?PILLAR.socle:PILLAR.height;
      const a=isDrum?PILLAR.base:PILLAR.foot,b=isDrum?PILLAR.lip:PILLAR.top;
      for(let i=0;i<pos.count;i++){
        const y=pos.getY(i),r=Math.hypot(pos.getX(i),pos.getZ(i));
        max=Math.max(max,r-(a+(b-a)*y/h));
        low=Math.min(low,y);high=Math.max(high,y);
        normalError=Math.max(normalError,Math.abs(n.fromBufferAttribute(normal,i).length()-1));
      }
      expect(max).toBeLessThan(1e-6);
      expect(low).toBeLessThan(isDrum?HALL_SLAB.rise:PILLAR.socle);
      expect(high).toBeCloseTo(h,6);
      expect(normalError).toBeLessThan(2e-6);
    });

    it(kind+" joins across every meridian without tears between rings",()=>{
      // Count all triangle edges after welding coincident UV endpoints.
      // Only a full circle on a profile boundary can remain open.
      const point=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3();
      const p=Array.from({length:pos.count},(_,i)=>new T.Vector3().fromBufferAttribute(pos,i));
      const ids=new Map<string,number>(),vertices=p.map((q,i)=>{
        const id=q.toArray().map(a=>Math.round(a*1e6)).join(",");
        if(!ids.has(id))ids.set(id,i);
        return ids.get(id)!;
      });
      const links=new Map<number,number>();
      let minArea=Infinity;
      for(let i=0;i<index.length;i+=3){
        point.copy(p[index[i]]);
        minArea=Math.min(minArea,u.subVectors(p[index[i+1]],point)
          .cross(v.subVectors(p[index[i+2]],point)).length());
        for(let j=0;j<3;j++){
          const a=vertices[index[i+j]],b=vertices[index[i+(j+1)%3]];
          const k=Math.min(a,b)*pos.count+Math.max(a,b);
          links.set(k,(links.get(k)??0)+(a>b?1:-1));
        }
      }
      expect(minArea).toBeGreaterThan(1e-10);
      let openings=0,errors=0;
      for(const [k,s] of links){
        if(!s)continue;
        const a=p[Math.floor(k/pos.count)],b=p[k%pos.count];
        openings++;
        if(Math.abs(s)!==1||a.y!==b.y||isDrum&&(a.y>1e-6&&a.y<PILLAR.socle-1e-6))errors++;
      }
      expect(errors).toBe(0);
      expect(openings).toBeGreaterThan(0);
    });

    it(kind+" retains every visible bay when the camera or parent changes",()=>{
      const mesh=new T.InstancedMesh(geometry,new T.MeshBasicMaterial(),HALL_COLUMNS.length);
      visibleBays(mesh);
      const camera=new T.PerspectiveCamera(54,1.8,.025,90);
      const matrix=new T.Matrix4(),frustum=new T.Frustum(),spot=new T.Vector3(),box=new T.Box3();
      const floor=MAIN_HALL_TERRACE.elevation;
      let min=10,max=0;
      for(let i=0;i<180;i++){
        const a=i*2.39,d=1.28+((i*3.23)%16);
        mesh.position.y=floor;
        mesh.rotation.y=.005*Math.cos(a);
        mesh.updateMatrixWorld(true);
        camera.aspect=i%3?.53:1.75;
        camera.fov=i%4?44:23;
        camera.updateProjectionMatrix();
        camera.position.set(d*Math.sin(a),1.2+(i%11)*.41,d*Math.cos(a)-38.2);
        camera.lookAt(Math.sin(i*1.78)*10,1.25+(i%23)*.213,-38.2+Math.cos(i*.765)*8);
        camera.updateMatrixWorld(true);
        frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
        const active=mesh.intersectsFrustum(frustum);
        const expected=HALL_COLUMNS.filter(([x,z])=>{
          box.copy(geometry.boundingBox!).expandByScalar(.002).translate(spot.set(x,0,z));
          return frustum.intersectsBox(box.applyMatrix4(mesh.matrixWorld));
        });
        expect(active).toBe(expected.length!==0);
        const drawn=Array.from({length:mesh.count},(_,j)=>{
          mesh.getMatrixAt(j,matrix);
          spot.setFromMatrixPosition(matrix);
          return [+spot.x.toFixed(3),+spot.z.toFixed(3)];
        });
        expect(drawn).toEqual(expected);
        min=Math.min(min,mesh.count);max=Math.max(max,mesh.count);
      }
      expect(min).toBe(0);
      expect(max).toBeGreaterThan(3);
      mesh.material.dispose();mesh.dispose();
    });
  }
});
