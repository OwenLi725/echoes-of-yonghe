import {it,expect} from "vitest";
import {FACE} from "../../src/scene/atelier/wardrobe";
import {HumanAvatarRig,outfitOf} from "../../src/scene/avatarRig";
import {residents} from "../../src/world/residents";
import {createDefaultPublicLook,EXPRESSION_OPTIONS} from "../../src/state/avatarStudio";

type Sample=[span:number,y:number];
// Compare the side of the actual skinned head with its outer envelope,
// not the outline of a hat, ear, braid or the far side of the nose.
// Keep deviations below one pixel in a frontal 628-pixel portrait.
function hollow(edge:Sample[]){
  const hull:Sample[]=[];
  for(const [x,y] of edge){
    while(hull.length>1){
      const [a,b]=hull[hull.length-2],[u,v]=hull[hull.length-1];
      if((u-a)*(y-v)>(x-u)*(v-b))break;
      hull.pop();
    }
    hull.push([x,y]);
  }
  let gap=0,k=1;
  for(const [x,y] of edge){
    while(k<hull.length-1&&hull[k][1]<y)k++;
    const [a,b]=hull[k-1],[u,v]=hull[k];
    gap=Math.max(gap,a+(u-a)*(y-b)/(v-b)-x);
  }
  return gap;
}

function silhouette(actor:HumanAvatarRig,angle:number,seam=false){
  const {surface,position,skinIndex}=actor.body.geometry.attributes;
  const slices=new Map<number,number>();
  const sine=Math.sin(angle),cosine=Math.cos(angle);
  for(let i=0;i<position.count;i++){
    const m=surface.getZ(i);
    if(skinIndex.getX(i)!==3||m<FACE||m>=FACE+10)continue;
    const y=position.getY(i);
    const x=position.getX(i)*cosine+position.getZ(i)*sine;
    slices.set(y,Math.max(slices.get(y)??-1,x));
  }
  const edge=[...slices].map(([y,x]):Sample=>[x,y]).sort((a,b)=>a[1]-b[1]);
  expect(edge.length).toBeGreaterThan(30);
  if(seam){
    let bottom=0,crown=0;
    for(let i=0;i<position.count;i++){
      const m=surface.getZ(i);
      if(skinIndex.getX(i)!==3||m<FACE||m>=FACE+10)continue;
      const y=position.getY(i),z=position.getZ(i);
      if(y===edge[0][1])bottom=Math.max(bottom,edge[0][0]-z);
      if(y===edge.at(-1)![1])crown=Math.max(crown,edge.at(-1)![0]-z);
    }
    return Math.max(bottom,crown);
  }
  return hollow(edge);
}

function check(actor:HumanAvatarRig,id:string){
  const gap=[0,.234,-.234,.47,-.47,-Math.PI/2].map(a=>silhouette(actor,a));
  expect(silhouette(actor,Math.PI/2,true),id+" exposed seam").toBeLessThan(.0008);
  expect(gap[0],id).toBeLessThan(.001);
  expect(Math.max(...gap),id).toBeLessThan(.0028);
}
for(const who of residents){
  it("rounds the jaw below the ear of "+who.id,()=>{
    const {look,role}=outfitOf(who);
    for(const simple of [true,false]){
      const actor=new HumanAvatarRig(look,undefined,simple,role);
      try{check(actor,who.id+(simple?" on path":" close up"))}finally{actor.dispose()}
    }
  });
}
for(const body of ["balanced","slim","petite","tall"] as const){
  it("keeps a continuous silhouette in each expression, "+body,()=>{
    for(const {id:expression} of EXPRESSION_OPTIONS){
      const actor=new HumanAvatarRig({...createDefaultPublicLook(),body,expression});
      try{check(actor,body+" "+expression)}finally{actor.dispose()}
    }
  });
}
