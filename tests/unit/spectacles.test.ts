import {it,expect} from "vitest";
import {FACE,GOLD} from "../../src/scene/atelier/wardrobe";
import {Carver,type P} from "../../src/scene/atelier/carver";
import {makePortrait} from "../../src/scene/atelier/porcelain";
import {monkRole,type Role} from "../../src/scene/atelier/figure";
import {outfitOf} from "../../src/scene/avatarRig";
import {seatedLook} from "../../src/scene/atelier/choir";
import {WORLD_SEATED_MONKS} from "../../src/world/worldLayout";
import {residents} from "../../src/world/residents";
import type {AvatarPublicLook} from "../../src/types/sanctuary";

// Cast a ray from each rim vertex through the rendered triangles. This
// is independent of the analytic face used by the bespoke frame fitter.
function faceDepth(g:Carver,x:number,y:number){
  const pos=g.positions,indices=g.index;
  let front=-1;
  for(let i=0;i<indices.length;i+=3){
    const a=3*indices[i],b=3*indices[i+1],c=3*indices[i+2];
    if(g.surface[a+2]<FACE||g.surface[a+2]>=FACE+10)continue;
    const ax=pos[a],ay=pos[a+1],bx=pos[b],by=pos[b+1],cx=pos[c],cy=pos[c+1];
    if(x<Math.min(ax,bx,cx)||x>Math.max(ax,bx,cx)||y<Math.min(ay,by,cy)||y>Math.max(ay,by,cy))continue;
    const det=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);
    if(Math.abs(det)<1e-12)continue;
    const u=((x-ax)*(cy-ay)-(y-ay)*(cx-ax))/det;
    const v=((bx-ax)*(y-ay)-(by-ay)*(x-ax))/det;
    if(u>=-1e-8&&v>=-1e-8&&u+v<=1.00000001){
      front=Math.max(front,pos[a+2]*(1-u-v)+pos[b+2]*u+pos[c+2]*v);
    }
  }
  expect(front).toBeGreaterThan(0);
  return front;
}

class Fitting extends Carver {
  rims:P[][]=[];
  pads:P[]=[];
  sides:P[][]=[];
  override line(...a:Parameters<Carver["line"]>){
    const start=this.count;
    const result=super.line(...a);
    const [,path,radius,paint]=a;
    if(paint===GOLD&&this.joint===3&&path[0][1]>1.8&&path[0][1]<2.1){
      if(path.length>18&&Math.abs(path[0][0])<.2){
        const ring:P[]=[];
        for(let i=start;i<this.count;i++){
          ring.push([this.positions[3*i],this.positions[3*i+1],this.positions[3*i+2]]);
        }
        this.rims.push(ring);
      }else if(path.length===3&&radius===.0042)this.pads.push(path[2]);
      else if(path.length===7&&path[0][2]>.2)this.sides.push(path);
    }
    return result;
  }
}

function inspect(look:AvatarPublicLook,role:Role|undefined,simple:boolean){
  const g=new Fitting(true,simple);
  makePortrait(g,look,role,monkRole(role));
  expect(g.rims).toHaveLength(2);
  expect(g.pads).toHaveLength(2);
  expect(g.sides).toHaveLength(2);
  for(const ring of g.rims){
    const air=ring.map(([x,y,z])=>z-faceDepth(g,x,y));
    expect(Math.min(...air)).toBeGreaterThan(.003);
    expect(Math.min(...air)).toBeLessThan(.015);
    expect(Math.max(...air)).toBeLessThan(.061);
  }
  for(const [x,y,z] of g.pads){
    const contact=z-faceDepth(g,x,y);
    expect(contact).toBeGreaterThan(.001);
    expect(contact).toBeLessThan(.006);
  }
  for(const side of g.sides){
    expect(side[4][1]).toBeGreaterThan(1.966);
    expect(side[4][1]).toBeLessThan(1.992);
    expect(side.at(-1)![2]).toBeLessThan(-.05);
    expect(side.at(-1)![1]).toBeGreaterThan(1.89);
  }
}
for(const id of ["falun_reader","lin_uncle","monk_qingfeng_court"]){
  it("rests the pads on the nose and keeps the rim clear of "+id,()=>{
    const {look,role}=outfitOf(residents.find(who=>who.id===id)!);
    for(const simple of [true,false])inspect(look,role,simple);
  });
}
it("fits the round wire worn in the reading hall",()=>{
  const look=WORLD_SEATED_MONKS.map((_,desk)=>seatedLook(desk))
    .find(v=>v.body==="balanced"&&v.outfitColor==="lapis")!;
  for(const simple of [true,false])inspect(look,"chorister",simple);
});
