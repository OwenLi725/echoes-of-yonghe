import * as T from "three";
import raking from "../../assets/palace/raking.json";
import {type Studio} from "./studio";
import {type Ornament,type RidgeMark} from "./ridgeMarks";
import {carveBeast} from "./roofBeasts";
import {terminal} from "./tileEnds";
import {chiwen} from "./chiwen";
import {distantTiles} from "./distantTiles";

interface Tile extends RidgeMark {
  parent?:T.Object3D;
  x:number;y:number;z:number;
  scale:number;
  close:boolean;
}

// The same fired figure occurs in many galleries. Keep two shared shapes
// per subject. Near and distant rows occupy stable slots until the eye
// crosses the next band. No per-frame geometry or texture creation.
export function fireRidges(studio:Studio,grounds:RidgeMark[],hall:RidgeMark[],shell:T.Group,coating:T.MeshStandardMaterial){
  studio.root.updateWorldMatrix(true,true);
  const rows=new Map<Ornament,Tile[]>();
  const guardians=new Map<string,T.Mesh>();
  function add(mark:RidgeMark,parent?:T.Object3D){
    const frame=parent?new T.Matrix4().multiplyMatrices(parent.matrixWorld,mark.frame):mark.frame;
    const {piece}=mark;
    if(!rows.has(piece))rows.set(piece,[]);
    const v=frame.elements;
    rows.get(piece)!.push({piece,parent,frame,x:v[12],y:v[13],z:v[14],scale:frame.getMaxScaleOnAxis(),close:false});
  }
  for(const entry of grounds)add(entry);
  studio.root.traverse(o=>{
    if(!(o instanceof T.Mesh))return;
    const marks:RidgeMark[]|undefined=o.geometry.userData.crests;
    if(marks)for(const mark of marks)add(mark,o);
  });

  function install(parent:T.Group,paint:T.MeshStandardMaterial){
    const dy=parent.position.y;
    const courses:Parameters<typeof distantTiles>[3]=[];
    for(const [kind,tiles] of rows){
      const small=kind==="eave"||kind==="drip";
      const shape=(light:boolean)=>{
        const id=(small?"Glaze / ":"Ridge / ")+kind+(light?" / distant":"");
        const geometry=studio.shape(id,g=>{
          if(kind==="eave"||kind==="drip")return terminal(g,kind);
          if(kind==="chiwen")chiwen(g);else carveBeast(g,kind);
          const occlusion=atob(raking[kind][light?1:0]);
          if(occlusion.length!==g.count)throw Error("Stale roof lighting for "+kind);
          for(let i=0;i<g.count;i++){
            const light=occlusion.charCodeAt(i)/255;
            const falloff=.25+.874*light;
            g.tint[3*i]*=falloff;
            g.tint[3*i+1]*=falloff*(.754+.26*light);
            g.tint[3*i+2]*=falloff*(.715+.284*light);
          }
        },light);
        return {id,geometry};
      };
      const ball=new T.Sphere();
      const present=(i:number,view:Pick<T.Frustum,"intersectsSphere">,close:boolean)=>{
        const item=tiles[i];
        // Retiring a whole courtyard must take every finial with it.
        let support:T.Object3D|null|undefined=item.parent;
        while(support?.visible)support=support.parent;
        if(support)return false;
        const {x,y,z,scale}=item;
        ball.center.set(x,y+dy+(small?-.16:.398)*scale,z);
        ball.radius=(small?1.376:.941)*scale;
        if(!view.intersectsSphere(ball))return false;
        const distance=studio.distanceSquared(x,z,y+dy);
        const limit=scale*(item.close ? 24.7 : 21.3);
        item.close=distance<limit*limit;
        return item.close===close&&distance<=(small?54*54:103*103);
      };
      // The many identical caps have two cheap meshes and already share
      // their matrices. Keep their opaque ordering at the very lip.
      function instances(light:boolean){
        const {id,geometry}=shape(light);
        const mesh=studio.track(new T.InstancedMesh(geometry,paint,tiles.length));
        // Share the close mesh with the touch picker even when a photo
        // or a reflection has just changed the visible instance order.
        if(parent===shell&&!light&&!small&&kind!=="chiwen")guardians.set(kind,new T.Mesh(geometry,paint));
        mesh.name=id;
        mesh.count=0;
        mesh.receiveShadow=true;
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        parent.add(mesh);
        const submitted=new Int32Array(tiles.length).fill(-1);
        mesh.boundingSphere=new T.Sphere();
        mesh.intersectsFrustum=view=>{
          let n=0,changed=false;
          for(let i=0;i<tiles.length;i++){
            if(!present(i,view,!light))continue;
            if(submitted[n]!==i){
              mesh.setMatrixAt(n,tiles[i].frame);submitted[n]=i;changed=true;
            }
            n++;
          }
          if(!n){mesh.count=0;return false}
          if(changed)mesh.instanceMatrix.needsUpdate=true;
          if(changed||mesh.count!==n){
            mesh.count=n;mesh.computeBoundingSphere();
          }
          return true;
        };
      }
      instances(false);
      if(small)instances(true);
      else courses.push({tiles,shape:shape(true).geometry,accept:(i,f)=>present(i,f,false)});
    }
    return distantTiles(studio,parent,paint,courses);
  }
  install(studio.root,studio.workshop.material());
  rows.clear();
  for(const mark of hall)add(mark);
  return {glaze:install(shell,coating),guardians};
}
