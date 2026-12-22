import {it,expect} from "vitest";
import {Matrix4,Vector3} from "three";
import {BambooPhrase} from "../../src/rituals/bamboo";
import {HumanAvatarRig,outfitOf} from "../../src/scene/avatarRig";
import {residents} from "../../src/world/residents";
import {SKIN,FACE} from "../../src/scene/atelier/wardrobe";

// In face space the cheeks extend beyond the usual clearance ellipsoid.
// Bin the triangles of the actual portrait and query their outer surface.
function profile(rig:HumanAvatarRig){
  const {position:p,surface:s,skinIndex:b}=rig.body.geometry.attributes,index=rig.body.geometry.index!;
  const grid=new Map<number,number[]>();
  const cell=(x:number)=>Math.floor(x*25);
  for(let i=0;i<index.count;i+=3){
    const a=index.getX(i),v=s.getZ(a);
    if(b.getX(a)!==3||v<FACE||v>=20)continue;
    const j=index.getX(i+1),k=index.getX(i+2);
    if(Math.max(p.getZ(a),p.getZ(j),p.getZ(k))<.09)continue;
    const l=cell(Math.min(p.getX(a),p.getX(j),p.getX(k))),r=cell(Math.max(p.getX(a),p.getX(j),p.getX(k)));
    const u=cell(Math.min(p.getY(a),p.getY(j),p.getY(k))),h=cell(Math.max(p.getY(a),p.getY(j),p.getY(k)));
    for(let x=l;x<=r;x++)for(let y=u;y<=h;y++){
      const key=x*200+y;
      if(!grid.has(key))grid.set(key,[]);
      grid.get(key)!.push(i);
    }
  }
  return ({x,y,z}:Vector3)=>{
    let min=2;
    for(const i of grid.get(cell(x)*200+cell(y+1.625))??[]){
      const a=index.getX(i),j=index.getX(i+1),k=index.getX(i+2);
      const ex=p.getX(a),ey=p.getY(a),ez=p.getZ(a);
      const dx=p.getX(j)-ex,dy=p.getY(j)-ey,ux=p.getX(k)-ex,uy=p.getY(k)-ey;
      const det=dx*uy-dy*ux;
      if(Math.abs(det)<1e-10)continue;
      const q=((x-ex)*uy-(y+1.625-ey)*ux)/det;
      if(q<0||q>1)continue;
      const r=((y+1.625-ey)*dx-(x-ex)*dy)/det;
      if(r<0||q+r>1)continue;
      min=Math.min(min,z-ez-q*(p.getZ(j)-ez)-r*(p.getZ(k)-ez));
    }
    return min;
  };
}

function musician(simple:boolean){
  const {look,role}=outfitOf(residents.find(r=>r.role==="flute")!);
  return new HumanAvatarRig(look,undefined,simple,role);
}

it("clears the cheek with the thumb as the wrist turns over the bamboo",()=>{
  for(const simple of [false,true]){
    const rig=musician(simple);
    const {body}=rig,b=body.skeleton.bones,gap=profile(rig);
    const {position,skinIndex,skinWeight,surface}=body.geometry.attributes;
    const hand:number[]=[],wrist:number[]=[];
    for(let i=0;i<position.count;i++){
      if(surface.getZ(i)!==SKIN)continue;
      const k=skinIndex.getX(i),w=skinWeight.getY(i);
      if(k===23||k===6&&w>.8)hand.push(i);
      if(k===9&&w>.39&&w<.65)wrist.push(i);
    }
    expect(wrist.length).toBeGreaterThan(6);
    const p=new Vector3(),joint=new Vector3(),jaw=new Matrix4();
    let cheek=1,radius=1;
    for(let i=0;i<180;i++){
      rig.flute(Math.min(1,i/32,(179-i)/32),Math.floor(i/30));
      rig.glance(.535*Math.sin(i/17));
      rig.animate("still",0,i/60,false,1/60);
      if(i%4)continue;
      rig.group.updateMatrixWorld(true);
      jaw.copy(b[3].matrixWorld).invert().multiply(body.matrixWorld);
      for(const id of hand)cheek=Math.min(cheek,gap(body.getVertexPosition(id,p).applyMatrix4(jaw)));
      b[10].getWorldPosition(joint);
      for(const id of wrist){
        body.getVertexPosition(id,p).applyMatrix4(body.matrixWorld);
        radius=Math.min(radius,p.distanceTo(joint));
      }
    }
    expect(cheek).toBeLessThan(.041);
    expect(cheek).toBeGreaterThan(.007);
    expect(radius).toBeGreaterThan(.019);
    expect(radius).toBeLessThan(.04);
    rig.dispose();
  }
});

it("keeps the silk tied, hanging in gravity and following the lift at each frame rate",()=>{
  for(const hz of [15,30,60,144]){
    const rig=musician(hz<=30),b=rig.body.skeleton.bones;
    const song=new BambooPhrase();
    const p=new Vector3(),knot=new Vector3(),root=new Vector3(),end=new Vector3(),up=new Vector3(0,1,0);
    const inv=new Matrix4();
    let angle=0,lag=0,slip=0;
    song.start(1);
    for(let i=0;i<5*hz;i++){
      song.step(1/hz,()=>{});
      const quiet=i>=4*hz;
      rig.flute(song.lift,song.pitch);
      rig.animate("still",0,i/hz,quiet,1/hz);
      rig.group.updateMatrixWorld(true);
      inv.copy(rig.body.matrixWorld).invert();
      const place=(joint:number,out:Vector3,y=0)=>out.set(0,y,0).applyMatrix4(b[joint].matrixWorld).applyMatrix4(inv);
      place(41,root);place(42,knot);place(42,end,-.135);
      p.set(-.536,-.025,0).applyMatrix4(b[23].matrixWorld).applyMatrix4(inv);
      slip=Math.max(slip,root.distanceTo(p),Math.abs(knot.distanceTo(root)-.114));
      const first=root.sub(knot).angleTo(up),second=knot.sub(end).angleTo(up);
      angle=Math.max(angle,first,second);
      lag=Math.max(lag,Math.abs(first-second));
      if(quiet)expect(Math.max(first,second)).toBeLessThan(.0001);
    }
    expect(slip).toBeLessThan(.00001);
    expect(angle).toBeGreaterThan(.058);
    expect(angle).toBeLessThan(.43);
    expect(lag).toBeGreaterThan(.035);
    rig.dispose();
  }
});
