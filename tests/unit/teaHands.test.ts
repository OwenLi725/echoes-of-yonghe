import {it,expect} from "vitest";
import {HumanAvatarRig,outfitOf} from "../../src/scene/avatarRig";
import {residents} from "../../src/world/residents";
import {Matrix4,Vector3} from "three";
import {GOLD,JEWEL,SKIN} from "../../src/scene/atelier/wardrobe";

// Intersect the actual upper and lower surfaces at a fingertip. A
// circular model would miss the gaps between corners on the lighter mesh.
function tray(rig:HumanAvatarRig){
  const geom=rig.body.geometry;
  const {position,skinIndex,surface}=geom.attributes;
  const points=new Map<number,Vector3>();
  const faces:{p:Vector3,q:Vector3,r:Vector3,dx:number,dz:number,ex:number,ez:number,det:number}[]=[];
  for(let i=0;i<position.count;i++){
    const kind=surface.getZ(i);
    if(skinIndex.getX(i)!==23||kind!==GOLD&&kind!==JEWEL)continue;
    const p=new Vector3().fromBufferAttribute(position,i).sub(new Vector3(.283-.111,.745+.048,.083));
    if(p.y<.054&&p.y>0)points.set(i,p);
  }
  const index=geom.index!;
  for(let i=0;i<index.count;i+=3){
    const p=points.get(index.getX(i)),q=points.get(index.getX(i+1)),r=points.get(index.getX(i+2));
    if(!p||!q||!r)continue;
    const dx=q.x-p.x,dz=q.z-p.z,ex=r.x-p.x,ez=r.z-p.z,det=dx*ez-dz*ex;
    if(Math.abs(det)>1e-10)faces.push({p,q,r,dx,dz,ex,ez,det});
  }
  expect(faces.length).toBeGreaterThan(100);
  return ({x,y,z}:Vector3)=>{
    let base=Infinity,top=-Infinity;
    for(const {p,q,r,dx,dz,ex,ez,det} of faces){
      const u=((x-p.x)*ez-(z-p.z)*ex)/det;
      if(u<0||u>1)continue;
      const v=((z-p.z)*dx-(x-p.x)*dz)/det;
      if(v<0||u+v>1)continue;
      const h=p.y+u*(q.y-p.y)+v*(r.y-p.y);
      base=Math.min(base,h);top=Math.max(top,h);
    }
    return Math.max(base-y,y-top);
  };
}

it("rests both thumbs on the gilded lip while eight fingertips support the moving tea",()=>{
  const {look,role}=outfitOf(residents.find(r=>r.role==="teaGuest")!);
  for(const simple of [false,true]){
    const rig=new HumanAvatarRig(look,undefined,simple,role);
    const {body}=rig,b=body.skeleton.bones,gap=tray(rig);
    const {position,surface,skinIndex,skinWeight}=body.geometry.attributes;
    const skin:number[]=[];
    for(let i=0;i<position.count;i++){
      const bone=skinIndex.getX(i);
      const hand=(bone===23||bone===24)&&skinWeight.getX(i)===1;
      const palm=(bone===6||bone===9)&&skinWeight.getY(i)>.85;
      if((hand||palm)&&surface.getZ(i)===SKIN)skin.push(i);
    }
    const p=new Vector3(),saucer=new Matrix4();
    const first=new Vector3(),last=new Vector3();
    for(let f=0;f<=240;f++){
      rig.glance(.27*Math.sin(f/31));
      rig.animate("still",0,f/60,false,1/60);
      if(f%60)continue;
      rig.group.updateMatrixWorld(true);
      saucer.copy(b[23].matrixWorld).invert().multiply(body.matrixWorld);
      const near=new Array<number>(10).fill(1);
      let depth=1;
      for(const i of skin){
        body.getVertexPosition(i,p).applyMatrix4(saucer);
        p.x+=.111;p.y-=.048;
        if(p.y<-.01||p.z<-.048||Math.hypot(p.x,p.z)>.21)continue;
        const clearance=gap(p);
        depth=Math.min(depth,clearance);
        const x=Math.abs(p.x),id=p.x>0?0:5;
        if(p.y>.049&&x>.177)near[id]=Math.min(near[id],clearance);
        if(p.z>.043&&p.y<.035){
          const finger=x>.133?1:x>.106?2:x>.081?3:4;
          near[id+finger]=Math.min(near[id+finger],clearance);
        }
      }
      expect(depth).toBeGreaterThan(-.0001);
      expect(Math.max(...near)).toBeLessThan(.0022);
      b[23].getWorldPosition(f?last:first);
    }
    expect(last.distanceTo(first)).toBeGreaterThan(.1);
    rig.dispose();
  }
});
