import {describe,expect,it} from "vitest";
import {Box3,Triangle,Vector3} from "three";
import {pineTree,pineScales} from "../../src/scene/atelier/pineTree";
import {pineSprays} from "../../src/scene/atelier/pineSprays";
import {pineRow} from "../../src/scene/atelier/trainTree";
import {OpenWorldNavGrid,sampleGroundElevation} from "../../src/world/navGrid";
import {WORLD_PROPS} from "../../src/world/worldLayout";

const timber=pineTree(),sprays=pineSprays(timber.tufts);
const pines=WORLD_PROPS.filter(b=>b.kind==="ancient_pine");
const {poses}=pineRow(pines);

describe("The wind-shaped pines",()=>{
  it("keeps all pairs of needles and both coats of scales non-degenerate",()=>{
    expect(timber.tufts.length).toBeGreaterThan(3000);
    expect(sprays.pairs).toBe(15*timber.tufts.length);
    expect(timber.frames.length).toBe(15);
    expect(timber.frames.some(p=>p.green)&&timber.frames.some(p=>!p.green)).toBe(true);
    const a=new Vector3(),b=new Vector3(),c=new Vector3();
    const green=pineScales(true),ripe=pineScales(false);
    for(const tree of [timber.tree,sprays.tree,green,ripe]){
      const packed=tree.geometry(true);
      const pos=packed.getAttribute("position");
      const levels=tree===timber.tree?[tree.index,timber.far]:
        tree===sprays.tree?[tree.index,sprays.far]:[tree.index];
      for(const indices of levels){
        let area=Infinity;
        expect(indices.length).toBeGreaterThan(3000);
        for(let j=0;j<indices.length;j+=3){
          a.fromBufferAttribute(pos,indices[j]);
          b.fromBufferAttribute(pos,indices[j+1]).sub(a);
          c.fromBufferAttribute(pos,indices[j+2]).sub(a);
          area=Math.min(area,b.cross(c).lengthSq());
        }
        expect(area).toBeGreaterThan(1e-20);
      }
      packed.dispose();
    }
  });

  it("attaches every cone to its own hook with a right-handed local frame",()=>{
    expect(timber.cones.length).toBe(timber.frames.length);
    for(const [i,{frame}]of timber.frames.entries()){
      const point=new Vector3().setFromMatrixPosition(frame);
      const gap=point.distanceTo(new Vector3(...timber.cones[i]));
      expect(gap).toBeCloseTo(Math.hypot(.009,.014),6);
      expect(frame.determinant()).toBeGreaterThan(0);
      const base=point.clone(),tip=new Vector3(0,1,0).applyMatrix4(frame);
      expect(tip.y).toBeLessThan(base.y-.046);
      expect(tip.distanceTo(base)).toBeLessThan(.091);
    }
  });

  it("buries every root and clears the whole area of every open foothold",()=>{
    const grid=new OpenWorldNavGrid();
    expect(pines.length).toBeGreaterThan(40);
    const a=new Vector3(),b=new Vector3(),c=new Vector3(),bounds=new Box3();
    const triangle=new Triangle(a,b,c);
    for(const [i,m]of poses.entries()){
      const {x,z}=pines[i];
      for(const foot of timber.feet){
        const q=a.fromArray(foot).applyMatrix4(m);
        expect(q.y).toBeLessThan(sampleGroundElevation(q.x,q.z));
      }
      for(const layer of [timber,sprays]){
        const pad=layer===timber?.38:.527;
        const cells:Box3[]=[];
        let top=0;
        for(let j=Math.floor(x)-7;j<=x+7;j++)for(let k=Math.floor(z)-7;k<=z+7;k++){
          if(!grid.isWalkable(j+.5,k+.5))continue;
          const roof=Math.max(...[[0,0],[1,1],[0,1],[1,0],[.5,.5]]
            .map(([u,v])=>sampleGroundElevation(j+u,k+v)))+2.057;
          cells.push(new Box3(new Vector3(j-pad,.053,k-pad),new Vector3(j+1+pad,roof,k+1+pad)));
          top=Math.max(top,roof);
        }
        const {positions:p,index}=layer.tree;
        for(let j=0;j<index.length;j+=3){
          a.fromArray(p,3*index[j]).applyMatrix4(m);
          b.fromArray(p,3*index[j+1]).applyMatrix4(m);
          c.fromArray(p,3*index[j+2]).applyMatrix4(m);
          if(Math.min(a.y,b.y,c.y)>top||Math.max(a.y,b.y,c.y)<.053)continue;
          bounds.setFromPoints([a,b,c]);
          for(const cell of cells){
            if(cell.intersectsBox(bounds)&&cell.intersectsTriangle(triangle))
              throw Error("Pine "+i+" overlaps a walkable cell at "+cell.min.toArray());
          }
        }
      }
    }
  },15000);
});
