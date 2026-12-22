import {describe,expect,it} from "vitest";
import {Object3D,Vector3} from "three";
import {magnolias} from "../../src/world/magnolias";
import {magnoliaFrame,magnoliaTree,magnoliaLeaves,magnoliaBlossoms,winterMagnolias} from "../../src/scene/atelier/yulan";
import {crownLight,fillLight} from "../../src/scene/atelier/yulanLight";
import {growMagnolias,unpackTree} from "../../src/scene/atelier/groveOrder";

describe("The Yulan beds in the playable garden",()=>{
  it("buries every root end in its original bed, including the tree trained over the river",()=>{
    const {index,positions}=magnoliaTree().tree;
    // The first skin is the trunk. The next seven are flared roots.
    const foot=new Object3D(),q=new Vector3();
    const skins:{pitch:number,last:number}[]=[];
    for(let i=0;i<index.length&&skins.length<8;){
      const pitch=index[i+2]-index[i];
      let last=index[i];
      do{
        last=Math.max(last,index[i],index[i+1],index[i+2]);
        i+=3;
      }while(i<index.length&&index[i]<=last);
      skins.push({pitch,last});
    }
    expect(skins.length).toBe(8);
    for(const row of magnolias){
      const m=magnoliaFrame(foot,row);
      expect(foot.position.x).toBe(row[0]);
      expect(foot.position.z).toBe(row[1]);
      for(const {pitch,last} of skins.slice(1)){
        let high=-10;
        for(let i=last-pitch+1;i<=last;i++)high=Math.max(high,q.fromArray(positions,3*i).applyMatrix4(m).y);
        expect(high).toBeLessThan(-.025);
      }
    }
  });

  it("keeps all petioles attached and shades the actual leaf or petal area in four directions",()=>{
    const {tips}=magnoliaTree();
    const light=crownLight(),pixels=light.image.data as Uint8Array;
    const bare=pixels.slice();
    expect(bare.every(x=>x===255)).toBe(true);
    let area=0;
    for(const [f,density] of [[magnoliaBlossoms,.489],[magnoliaLeaves,.648]] as const){
      const {tree}=f(tips);
      fillLight(light,tree,density);
      const shaded=pixels.reduce((n,x)=>n+255-x,0);
      expect(shaded).toBeGreaterThan(area);
      area=shaded;
      for(let j=0;j<4;j++)expect(pixels.some((x,i)=>i%4===j&&x<172)).toBe(true);
      expect(pixels.some((x,i)=>i%4===0&&Math.abs(x-pixels[i+1])>77)).toBe(true);
      fillLight(light,tree,0);
      expect(pixels.every((x,i)=>x===bare[i])).toBe(true);
      if(f!==magnoliaLeaves)continue;
      let leaves=0,stems=0,low=1,high=0,ripe=0;
      const p=tree.positions,uv=tree.surface;
      const a=new Vector3(),b=new Vector3();
      for(let i=0;i<uv.length;i+=3){
        if(uv[i+2]>6.5){ripe++;continue}
        if(uv[i+2]<5||uv[i+2]>=6)continue;
        if(uv[i+1]<0){
          a.fromArray(p,i);stems++;
        }else if(uv[i+1]===1){
          const d=b.fromArray(p,i).distanceTo(a);
          low=Math.min(low,d);high=Math.max(high,d);leaves++;
        }
      }
      expect(leaves).toBeGreaterThan(6500);
      expect(stems).toBe(leaves);
      expect(low).toBeGreaterThan(.1);
      expect(high).toBeLessThan(.224);
      expect(ripe).toBeGreaterThan(30);
    }
    light.dispose();
  });

  it("retains a pair of overlapping winter scales at each original tip in both views",()=>{
    const {tips}=magnoliaTree();
    const winter=winterMagnolias(tips);
    const geometry=winter.tree.geometry(true);
    const p=geometry.getAttribute("position");
    const q=new Vector3();
    const far=new Set(winter.far);
    const half=p.count/(tips.length*2);
    for(const [i,t] of tips.entries())for(const n of [2*i,2*i+1]){
      expect(far.has(n*half)).toBe(true);
      expect(q.fromBufferAttribute(p,n*half).distanceTo(new Vector3(...t.point))).toBeLessThan(.000001);
    }
    geometry.dispose();
  });

  it("restores shared near and far streams without collapsed triangles at packing time",()=>{
    const parcel=growMagnolias();
    for(const shape of [parcel.trunk,parcel.flower,parcel.leaf,parcel.bud]){
      const {g,far}=unpackTree(shape);
      expect(g.index!.count).toBeGreaterThan(far.index!.count*2);
      for(const [key,a] of Object.entries(g.attributes))expect(a).toBe(far.getAttribute(key));
      const p=g.attributes.position,a=new Vector3(),b=new Vector3(),c=new Vector3();
      for(const piece of [g,far]){
        const idx=piece.index!.array;
        let least=Infinity;
        for(let i=0;i<idx.length;i+=3){
          a.fromBufferAttribute(p,idx[i]);
          b.fromBufferAttribute(p,idx[i+1]).sub(a);
          c.fromBufferAttribute(p,idx[i+2]).sub(a);
          least=Math.min(least,b.cross(c).lengthSq());
        }
        expect(least).toBeGreaterThan(1e-20);
        piece.dispose();
      }
    }
  });
});
