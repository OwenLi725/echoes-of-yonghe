import * as T from "three";
import type {ArchitectureBuildResult} from "./architectureBuilder";
import {GATE} from "../world/gatePlan";
import {NORTH,TEACHING_SCREEN} from "../world/northPlan";
import {LIGHT_HALL} from "../world/lightHall";
import {COMPOUND_PANELS,MAIN_HALL_TERRACE} from "../world/worldLayout";
import {screenBeds} from "./groveVisibility";

// A closed, rectangular patch of masonry. Extend the four rays from the
// camera through its edges. A box is hidden only when every corner lies
// inside this pyramid and is strictly beyond the wall. No depth reads,
// dependence on the previous frame or tests against transparent objects.
export class Wall {
  private readonly bounds=new T.Box3();
  private sign=1;
  private depth=0;
  private at=0;
  private foot=0;
  private left=0;
  private right=0;
  private low=0;
  private top=0;
  constructor(readonly alongX:boolean,readonly plane:number,
    left:number,right:number,base:number,top:number,readonly solid:()=>boolean,private readonly soffit?:number){
    const a=alongX?plane:left,b=alongX?plane:right;
    this.bounds.min.set(a,base,alongX?left:plane);
    this.bounds.max.set(b,top,alongX?right:plane);
  }

  project(eye:T.Vector3,margin:number,view?:T.Frustum){
    const bounds=this.bounds;
    const pos=this.alongX?eye.x:eye.z;
    const d=this.plane-pos;
    this.depth=Math.abs(d);
    if(this.depth<=margin||!this.solid()||view&&!view.intersectsBox(bounds))return false;
    this.sign=d>0?1:-1;
    this.at=this.alongX?eye.z:eye.x;
    this.foot=eye.y;
    this.left=((this.alongX?bounds.min.z:bounds.min.x)-this.at)/this.depth;
    this.right=((this.alongX?bounds.max.z:bounds.max.x)-this.at)/this.depth;
    this.low=(bounds.min.y-this.foot)/this.depth;
    this.top=(bounds.max.y-this.foot)/this.depth;
    // A horizontal ceiling joined to the back screen closes the view
    // above it too. Every ray in the extended wedge hits the screen or
    // crosses the ceiling between its back and front edges. Both ends
    // of that segment lie inside the width of the room.
    if(this.soffit!==undefined&&!this.alongX&&this.sign<0&&this.soffit>this.plane&&
       eye.x>bounds.min.x&&eye.x<bounds.max.x&&bounds.max.y-eye.y>margin){
      this.top=(bounds.max.y-eye.y)/Math.max(.001,eye.z-this.soffit);
    }
    return true;
  }

  hides(x0:number,x1:number,y0:number,y1:number,z0:number,z1:number){
    let a=this.alongX?x0:z0,b=this.alongX?x1:z1;
    if(this.sign>0){a-=this.plane;b-=this.plane}
    else {const temp=a;a=this.plane-b;b=this.plane-temp}
    if(a<=.07)return false;
    a+=this.depth;b+=this.depth;
    // Endpoints suffice. For a positive slope the more distant bound
    // gives the higher intercept, for a negative slope it is the nearer.
    return (this.alongX?z0:x0)-this.at>this.left*(this.left>0?b:a)&&
      (this.alongX?z1:x1)-this.at<this.right*(this.right>0?a:b)&&
      y0-this.foot>this.low*(this.low>0?b:a)&&
      y1-this.foot<this.top*(this.top>0?a:b);
  }
}

type SceneWalls=Pick<ArchitectureBuildResult,"root"|"mainHallInteriorGroup"|"mainHallExteriorGroup"|"mainHallExteriorMats">&
  {studio?:{workshop:{section:T.Vector4}}};
function walls(arch:SceneWalls){
  const items:Wall[]=[];
  function threeSides(w:number,z0:number,z1:number,h:number,visible:()=>boolean){
    // Stay well inside the solid part of the wall and its stone terrace.
    items.push(new Wall(false,z0,-w+.14,w-.14,.06,h-.14,visible));
    for(const s of [-1,1])items.push(new Wall(true,s*w,z0+.14,z1-.14,.06,h-.14,visible));
  }
  const panels=arch.root.getObjectByName("Vermilion precinct walls");
  if(panels instanceof T.Mesh){
    // A player skimming a relief can look through the cut in that
    // wall. Let the eye see the rest of the garden during the cut.
    const section=arch.studio?.workshop.section;
    const solid=()=>!section?.w&&panels.visible&&panels.material.visible&&panels.material.opacity===1;
    for(const [x,z,u,v,height] of COMPOUND_PANELS){
      const side=x===u,a=side?z:x,b=side?v:u;
      items.push(new Wall(side,side?x:z,Math.min(a,b)+.14,Math.max(a,b)-.14,.06,height-.14,solid));
    }
  }
  const foyer=arch.root.getObjectByName("Yonghemen / chapel");
  const seat=foyer?.getObjectByName("Gold seat, brocade and offerings");
  if(foyer&&seat instanceof T.Mesh){
    items.push(new Wall(false,GATE.z-1.04,-1.69,1.69,.579,5.54,
      ()=>foyer.visible&&seat.visible&&seat.material.visible&&seat.material.opacity===1));
  }
  // The walnut screen in front of the carved hill meets the coffered
  // ceiling in the same (uncut) mesh, in both directions of travel.
  const teaching=NORTH.find(h=>h.id==="falun_hall")!;
  const raised=arch.root.getObjectByName(teaching.name+" · offerings");
  const lights=raised?.getObjectByName("Lacquer, khata and butter lamps");
  if(raised&&lights instanceof T.Mesh){
    items.push(new Wall(false,teaching.z-TEACHING_SCREEN-.109,-5.913,5.913,
      teaching.floor+.073,teaching.floor+8.45,
      ()=>raised.visible&&lights.visible&&lights.material.visible&&lights.material.opacity===1,teaching.z+.858));
  }
  const y=MAIN_HALL_TERRACE.elevation;
  threeSides(12.05,-46.55,-28.9,y+7.1,()=>arch.mainHallInteriorGroup.visible);
  threeSides(12.3,-46.8,-28.7,y+5.4,()=>!arch.mainHallInteriorGroup.visible&&
    arch.mainHallExteriorGroup.visible&&arch.mainHallExteriorMats.every(m=>m.opacity===1));
  for(const h of NORTH){
    const court=arch.root.getObjectByName(h.name);
    const house=court?.children.find(item=>item.name===h.id+" / five bays");
    if(court&&house)threeSides(h.halfWidth,h.z-h.back,h.z+h.front,h.eaves,()=>court.visible&&house.visible);
  }
  const room=arch.root.getObjectByName("Pavilion / open doors");
  if(room){
    const on=()=>room.visible;
    const {x,z,depth:d,half:w,eaves}=LIGHT_HALL;
    items.push(new Wall(true,x+d,z-w+.14,z+w-.14,.074,eaves-.71,on));
    for(const s of [-1,1])items.push(new Wall(false,z+w*s,x-d+.12,x+d-.12,.074,eaves-.71,on));
  }
  return items;
}

export function screenCourts(scene:T.Scene,camera:T.PerspectiveCamera,sun:T.DirectionalLight,
  arch:SceneWalls,plants:T.Group){
  const patches=walls(arch),active:Wall[]=[];
  const projection=new T.Matrix4(),lens=new T.Frustum();
  const box=new T.Box3();
  let main=false;
  const previous=scene.onBeforeRender;
  scene.onBeforeRender=function(...args){
    previous.apply(this,args);
    main=args[2]===camera&&arch.root.visible;
    if(!main)return;
    active.length=0;
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    lens.setFromProjectionMatrix(projection);
    const m=camera.projectionMatrix.elements;
    // No patch can cut through the near plane, even at a wide aspect
    // ratio or with a shifted optical centre.
    const tx=(Math.abs(m[8])+1)/m[0],ty=(Math.abs(m[9])+1)/m[5];
    // The shoulder plane changes the depth row without changing
    // camera.near. Use its furthest possible corner for the margin.
    const slope=Math.abs(m[2])*tx+Math.abs(m[6])*ty;
    const reach= -m[14]/Math.max(1e-6,1-m[10]-slope);
    const margin=.38+Math.max(camera.near,reach)*Math.hypot(tx,ty,1);
    for(const wall of patches)if(wall.project(camera.position,margin,lens))active.push(wall);
  };
  const offstage=(f:T.Frustum|T.FrustumArray)=>!main||f===sun.shadow.getFrustum();
  const hidden=(x0:number,x1:number,y0:number,y1:number,z0:number,z1:number)=>{
    for(let i=0;i<active.length;i++)if(active[i].hides(x0,x1,y0,y1,z0,z1))return true;
    return false;
  };
  const behind=(f:T.Frustum|T.FrustumArray,s:T.Sphere)=>{
    if(offstage(f)||!active.length)return false;
    const {x,y,z}=s.center,r=s.radius+.082;
    return hidden(x-r,x+r,y-r,y+r,z-r,z+r);
  };
  plants.traverse(o=>{if(o instanceof T.InstancedMesh)screenBeds(o,behind)});
  arch.root.traverse(o=>{
    if(!(o instanceof T.Mesh)||o instanceof T.InstancedMesh||o instanceof T.SkinnedMesh||
      !o.frustumCulled||o.intersectsFrustum!==T.Mesh.prototype.intersectsFrustum)return;
    // Only carved, rigid surfaces. Moving leaves, billboards, cloth,
    // procedural water and celestial objects have different bounds.
    const a=o.geometry.attributes;
    if(!a.surface&&!a.patina)return;
    const intersects=o.intersectsFrustum.bind(o);
    o.intersectsFrustum=f=>{
      if(!intersects(f))return false;
      if(offstage(f))return true;
      const g=o.geometry;
      if(!g.boundingBox)g.computeBoundingBox();
      box.copy(g.boundingBox!).applyMatrix4(o.matrixWorld).expandByScalar(.18);
      return f.intersectsBox(box)&&!hidden(box.min.x,box.max.x,box.min.y,box.max.y,box.min.z,box.max.z);
    };
  });
}
