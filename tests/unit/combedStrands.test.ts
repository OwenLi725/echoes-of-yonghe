import {it,expect} from "vitest";
import {Vector3} from "three";
import {HAIR_STYLE_OPTIONS,createDefaultPublicLook} from "../../src/state/avatarStudio";
import {Carver} from "../../src/scene/atelier/carver";
import {makePortrait} from "../../src/scene/atelier/porcelain";
import {HAIR} from "../../src/scene/atelier/wardrobe";
import {residents} from "../../src/world/residents";
import {outfitOf} from "../../src/scene/avatarRig";
import {monkRole} from "../../src/scene/atelier/figure";

// Inspect the rings actually passed to the renderer. A smooth silhouette
// can hide a folded strip that becomes a bright wedge in a side light.
class CombedStrands extends Carver {
  triangles=0;
  reversed=0;
  turn=0;
  patch(...args:Parameters<Carver["patch"]>){
    const [n,m,,kind,,wrap,invert]=args;
    const base=this.count,start=this.index.length;
    super.patch(...args);
    if(kind!==HAIR||!wrap||!invert||n<8)return this;
    const at=(k:number)=>new Vector3().fromArray(this.positions,3*k);
    const centres:Vector3[]=[];
    let axis:Vector3|undefined;
    for(let i=0;i<=m;i++){
      const c=new Vector3(),k=base+i*(n+1);
      const dir=at(k).sub(at(k+n/2)).normalize();
      if(axis)this.turn=Math.max(this.turn,axis.angleTo(dir));
      axis=dir;
      for(let j=0;j<n;j++)c.add(at(k+j));
      centres.push(c.multiplyScalar(1/n));
    }
    const radial=(k:number)=>at(k).sub(centres[Math.floor((k-base)/(n+1))]);
    for(let i=start;i<this.index.length;i+=3){
      const a=this.index[i],b=this.index[i+1],c=this.index[i+2];
      const outward=radial(a).add(radial(b)).add(radial(c));
      const p=at(a),normal=at(b).sub(p).cross(at(c).sub(p));
      this.triangles++;
      if(!(normal.dot(outward)>0))this.reversed++;
    }
    return this;
  }
}

const styles=HAIR_STYLE_OPTIONS.map(q=>({id:q.id,
  look:{...createDefaultPublicLook(),hairStyle:q.id},role:undefined}));
const neighbours=residents.map(q=>({id:q.id,...outfitOf(q)})).filter(q=>!monkRole(q.role));

it.each([false,true])("keeps every swept lock facing outwards, simple figure %s",simple=>{
  let sample=0;
  for(const entry of [...styles,...neighbours]){
    const g=new CombedStrands(true,simple);
    makePortrait(g,entry.look,entry.role,false);
    expect(g.triangles,entry.id).toBeGreaterThan(640);
    expect(g.turn,entry.id).toBeLessThan(Math.PI/3);
    expect(g.reversed,entry.id).toBe(0);
    sample+=g.triangles;
  }
  expect(sample).toBeGreaterThan(74000);
});
