import {describe,expect,it} from "vitest";
import {Object3D,Vector3} from "three";
import {bambooBeds,bambooFeet,canePositions} from "../../src/world/bamboo";
import {OpenWorldNavGrid,sampleGroundElevation} from "../../src/world/navGrid";
import {bambooBed} from "../../src/scene/atelier/bamboo";
import {bambooFrame} from "../../src/scene/atelier/bambooLight";

const stand=bambooBed();
describe("The eight bamboo beds",()=>{
  it("draws individual leaves from paired branches and keeps their tips at both distances",()=>{
    const {tree,far,leaders,leaves,pairs}=stand;
    expect(leaders.length).toBe(bambooFeet.length);
    expect(leaves).toBeGreaterThan(5000);
    expect(pairs).toBeGreaterThan(200);
    const full=tree.geometry(true);
    const p=full.attributes.position;
    const a=new Vector3(),b=new Vector3(),c=new Vector3();
    expect(far.length*3).toBeLessThan(tree.index.length);
    for(const indices of [tree.index,far]){
      let smallest=Infinity;
      const tips=new Set<number>();
      for(let j=0;j<indices.length;j+=3){
        const i=indices[j],m=indices[j+1],n=indices[j+2];
        a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,m).sub(a);c.fromBufferAttribute(p,n).sub(a);
        smallest=Math.min(smallest,b.cross(c).lengthSq());
        for(let l=j;l<j+3;l++){
          const k=indices[l],s=tree.surface;
          if(s[3*k+2]>=3&&s[3*k+1]===1&&s[3*k]===0)tips.add(k);
        }
      }
      expect(tips.size).toBe(leaves);
      expect(smallest).toBeGreaterThan(1e-20);
    }
    full.dispose();
  });
  it("keeps every cane rooted below its bed and clear of the walking surface at shoulder height",()=>{
    const grid=new OpenWorldNavGrid(),frame=new Object3D(),q=new Vector3();
    const p=stand.tree.positions;
    expect(bambooBeds.length).toBe(8);
    let nearest=Infinity;
    for(const [i,bed] of bambooBeds.entries()){
      const matrix=bambooFrame(frame,i),feet=canePositions(i);
      const open:number[][]=[];
      for(let j=-3;j<=3;j++)for(let k=-3;k<=3;k++){
        const x=Math.floor(bed.x)+j,z=Math.floor(bed.z)+k;
        if(grid.isWalkable(x+.5,z+.5))open.push([x,z]);
      }
      expect(open.length).toBeGreaterThan(3);
      for(const [j,l] of stand.leaders.entries()){
        q.fromArray(l.nodes[0]).applyMatrix4(matrix);
        expect(q.x).toBeCloseTo(feet[j][0],6);
        expect(q.z).toBeCloseTo(feet[j][1],6);
        expect(q.y).toBeLessThan(sampleGroundElevation(q.x,q.z));
        // Include the outer lip of each ring and the next node above
        // the visitor. Reserve the full displacement in the lowest wind band.
        for(let v=l.foot;v<=l.tip;v++){
          q.fromArray(p,3*v).applyMatrix4(matrix);
          if(q.y>2.42)break;
          for(const [x,z] of open){
            const dx=Math.max(0,x-q.x,q.x-x-1),dz=Math.max(0,z-q.z,q.z-z-1);
            nearest=Math.min(nearest,Math.sqrt(dx*dx+dz*dz));
          }
        }
      }
    }
    expect(nearest).toBeGreaterThan(.354);
  });
  it("arches young canes past mature ones without crossing at any shared height",()=>{
    const q=new Vector3(),v=new Vector3();
    const arcs=stand.leaders.map(({nodes})=>nodes.map(p=>new Vector3(...p)));
    const at=(path:Vector3[],y:number,out:Vector3)=>{
      const i=path.findIndex(n=>n.y>=y);
      if(i<=0)return out.copy(path[i===0?0:path.length-1]);
      return out.lerpVectors(path[i-1],path[i],(y-path[i-1].y)/(path[i].y-path[i-1].y));
    };
    let nearest=Infinity;
    for(const [i,line] of arcs.entries())for(const other of arcs.slice(0,i)){
      const top=Math.min(line.at(-1)!.y,other.at(-1)!.y);
      const heights=[...line,...other].map(n=>n.y).filter(y=>y<=top).sort((a,b)=>a-b);
      // Between two consecutive heights the separation is linear.
      // Find the closest point over that entire interval.
      const last=new Vector3(),step=new Vector3();
      for(const [j,y] of heights.entries()){
        at(line,y,q).sub(at(other,y,v));
        if(j){
          step.subVectors(q,last);
          const f=Math.max(0,Math.min(1,-last.dot(step)/Math.max(1e-12,step.lengthSq())));
          nearest=Math.min(nearest,last.addScaledVector(step,f).length());
        }
        last.copy(q);
      }
    }
    expect(nearest).toBeGreaterThan(.191);
  });
});
