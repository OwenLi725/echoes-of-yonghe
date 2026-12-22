import {it,expect} from "vitest";
import {Matrix4,Ray,Vector3} from "three";
import {residents} from "../../src/world/residents";
import {HumanAvatarRig,outfitOf} from "../../src/scene/avatarRig";
import {firstFinger} from "../../src/scene/atelier/fingers";
import {flautistSpan,toneHoleX} from "../../src/scene/atelier/holding";
import {pivots} from "../../src/scene/atelier/figure";
import {SKIN} from "../../src/scene/atelier/wardrobe";

function makePlayer(simple:boolean){
  const {look,role}=outfitOf(residents.find(r=>r.role==="flute")!);
  return new HumanAvatarRig(look,undefined,simple,role);
}

// Count against the dark inner edge actually carved in the bamboo.
// A pad touching only the middle of a hole leaves a crescent of black
// in the close-up. The six rings belong to a single piece of bamboo.
it("seals each complete rim and then uncovers the aperture with the curved finger",()=>{
  for(const style of ["near","far","small"]){
    const player=makePlayer(style==="small");
    player.frameHeight(style==="near"?624:98);
    const {body}=player,{geometry:g}=body,b=body.skeleton.bones;
    const {position,skinIndex,surface}=g.attributes,idx=g.index!;
    const inv=new Matrix4(),p=new Vector3(),ray=new Ray(),hit=new Vector3();
    const [,,x,y,z]=pivots[23],anchor=new Vector3(x,y,z);
    for(const side of [1,-1])for(let n=0;n<3;n++){
      const centre=toneHoleX[n]-(side<0?flautistSpan:0);
      const digit=firstFinger(side)+3-n,rim=new Set<number>(),pad:number[]=[];
      for(let j=0;j<idx.count;j+=3){
        const id=idx.getX(j);
        if(skinIndex.getY(id)===digit&&surface.getZ(id)===SKIN){
          pad.push(id,idx.getX(j+1),idx.getX(j+2));
        }else if(skinIndex.getX(id)===23&&surface.getZ(id)===0){
          for(let k=0;k<3;k++){
            const vertex=idx.getX(j+k);
            p.fromBufferAttribute(position,vertex).sub(anchor);
            if(Math.abs(p.x-centre)<.014&&Math.hypot(p.y,p.z)>.0283)rim.add(vertex);
          }
        }
      }
      expect(rim.size).toBeGreaterThanOrEqual(10);
      expect(pad.length).toBeGreaterThan(240);
      for(const pitch of [0,6,0]){
        player.flute(1,pitch);
        for(let frame=0;frame<5;frame++)player.animate("still",0,frame/60,false,1/60);
        player.group.updateMatrixWorld(true);
        inv.copy(b[23].matrixWorld).invert().multiply(body.matrixWorld);
        const points=pad.map(id=>body.getVertexPosition(id,new Vector3()).applyMatrix4(inv));
        let high=-Infinity,low=Infinity;
        for(const id of rim){
          body.getVertexPosition(id,p).applyMatrix4(inv);
          ray.origin.set(p.x,0,0);
          ray.direction.set(0,p.y,p.z).normalize();
          let gap=1;
          for(let j=0;j<points.length;j+=3)if(ray.intersectTriangle(points[j],points[j+1],points[j+2],false,hit)){
            gap=Math.min(gap,ray.origin.distanceTo(hit)-Math.hypot(p.y,p.z));
          }
          high=Math.max(high,gap);low=Math.min(low,gap);
        }
        if(pitch)expect(low).toBeGreaterThan(.014);
        else{
          expect(low).toBeGreaterThan(-.0022);
          expect(high).toBeLessThan(0);
        }
      }
    }
    player.dispose();
  }
});

// Reconstruct the centre line from every ring of the skinned finger.
// A translation of a fingertip bone can hit the right note yet stretch
// the web of the hand. Check the moving transition as well as both ends.
it("keeps all six finger lengths while lifting the pipe, playing and lowering it",()=>{
  const v=new Vector3(),a=new Vector3(),p=new Vector3(),inv=new Matrix4();
  for(const simple of [false,true]){
    const player=makePlayer(simple),{body}=player,b=body.skeleton.bones;
    const {skinIndex,surface,position}=body.geometry.attributes;
    for(const side of [1,-1]){
      const fingers=[0,1,2].map(n=>{
        const joint=firstFinger(side)+3-n;
        const rings:number[][]=[];
        for(let id=0;id<position.count;id++){
          if(surface.getZ(id)!==SKIN||skinIndex.getY(id)!==joint)continue;
          // The nail has its own UV island. Stop after the last cap ring.
          if(surface.getX(id)===0){
            if(rings.length&&surface.getY(id)===0)break;
            rings.push([]);
          }
          if(surface.getX(id)<1)rings.at(-1)!.push(id);
        }
        expect(rings.length).toBeGreaterThan(16);
        return ()=>{
          let arc=0;
          for(let j=0;j<rings.length;j++){
            const ring=rings[j];p.set(0,0,0);
            for(const id of ring)p.add(body.getVertexPosition(id,v).applyMatrix4(inv));
            p.multiplyScalar(1/ring.length);
            if(j)arc+=p.distanceTo(a);
            a.copy(p);
          }
          return arc;
        };
      });
      const base:number[]=[];
      let error=0;
      for(let i=0;i<96;i++){
        player.flute(Math.min(1,i/15,(95-i)/15),[0,6,0,4,2,5,1,3][Math.floor(i/12)]);
        player.animate("still",0,i/60,i===0,1/60);
        player.group.updateMatrixWorld(true);
        inv.copy(b[side>0?23:24].matrixWorld).invert().multiply(body.matrixWorld);
        fingers.forEach((arc,n)=>{
          const length=arc();
          if(!i){expect(length).toBeGreaterThan(.12);base[n]=length}
          error=Math.max(error,Math.abs(length/base[n]-1));
        });
      }
      expect(error).toBeLessThan(.003);
    }
    player.dispose();
  }
});

// Use the triangles that the renderer actually submits at each distance.
// The diagonal of a bent quad matters, especially on the inward wrist.
it("keeps both palms facing out through the cuffs during a lift, a step and a reply",()=>{
  for(const style of ["near","far","small"]){
    const player=makePlayer(style==="small");
    player.frameHeight(style==="near"?624:98);
    const {body}=player,{geometry:g}=body;
    const {skinIndex,surface,position}=g.attributes,idx=g.index!;
    const p=new Vector3(),v=new Vector3(),r=new Vector3();
    const hands=[6,9].map(root=>{
      const section=new Map<number,number>(),rings:Vector3[]=[],counts:number[]=[];
      const ids:number[]=[],points:Vector3[]=[],radial:Vector3[]=[],rows:number[]=[];
      for(let id=0;id<position.count;id++){
        if(surface.getZ(id)!==SKIN||skinIndex.getX(id)!==root||skinIndex.getY(id)!==root+1)continue;
        if(surface.getX(id)===0){rings.push(new Vector3());counts.push(0)}
        section.set(id,ids.length);
        ids.push(id);points.push(new Vector3());radial.push(new Vector3());
        rows.push(rings.length-1);
        if(surface.getX(id)<1)counts[rings.length-1]++;
      }
      const faces:number[]=[];
      for(let j=0;j<idx.count;j+=3){
        const id=idx.getX(j);
        if(!section.has(id))continue;
        for(let k=0;k<3;k++)faces.push(section.get(idx.getX(j+k))!);
      }
      expect(rings.length).toBeGreaterThan(12);
      expect(faces.length).toBeGreaterThan(200);
      return ()=>{
        for(const c of rings)c.set(0,0,0);
        ids.forEach((id,j)=>{
          body.getVertexPosition(id,points[j]);
          if(surface.getX(id)<1)rings[rows[j]].add(points[j]);
        });
        rings.forEach((c,j)=>c.multiplyScalar(1/counts[j]));
        radial.forEach((a,j)=>a.subVectors(points[j],rings[rows[j]]));
        let min=1;
        for(let j=0;j<faces.length;j+=3){
          const a=faces[j],b=faces[j+1],c=faces[j+2];
          p.subVectors(points[b],points[a]).cross(v.subVectors(points[c],points[a])).normalize();
          r.copy(radial[a]).add(radial[b]).add(radial[c]).normalize();
          min=Math.min(min,p.dot(r));
        }
        return min;
      };
    });
    let worst=1;
    for(let i=0;i<320;i++){
      const ramp=i%80,lift=Math.max(0,Math.min(1,(ramp-4)/28,(76-ramp)/28));
      if(i===80||i===233)player.address(true,"柳枝低了，等一等风。");
      if(i===150||i===289)player.address(false);
      player.flute(i<160?lift:undefined,i%7);
      player.animate(i>=160&&i<218?"walking":"still",i*.213,i/32,i===0,1/32,5.45,1.51);
      player.group.updateMatrixWorld(true);
      for(const test of hands)worst=Math.min(worst,test());
    }
    expect(worst).toBeGreaterThan(.05);
    player.dispose();
  }
});
