import type {OpenWorldNavGrid} from "./navGrid";
import {sanctuary} from "./gatePlan";
import {press} from "./pressPlan";
import {
  BRIDGE_BOUNDS,COUNTING_DESK,COURT_DING,LOT_TABLES,OFFERING_TABLE,
  WILLOW_DECK,WISHPOND_COVE,WORLD_WOODFISH
} from "./worldLayout";

type Footprint=readonly [number,number,number,number];
const stand=(p:{x:number,z:number},w:number,d:number):Footprint=>[p.x,p.z,w,d];
// Waist-high objects across the sightline. A walking camera can look
// over them but at a portrait's lower angle they obscure a hand or robe.
export const lowFurniture:Footprint[]=[
  sanctuary,stand(WORLD_WOODFISH,1.124,.553),stand(COURT_DING,.862,.858),
  stand(OFFERING_TABLE,OFFERING_TABLE.hw,OFFERING_TABLE.hd),
  stand(press,.787,.454),[31.5,37.22,1.9,.684],[38.6,-10.6,1.045,1.04],
  stand(COUNTING_DESK,.562,.402),stand(LOT_TABLES.luck,.562,.402),
  stand(LOT_TABLES.love,.441,.362),stand(LOT_TABLES.career,.441,.362)
];
const {maxX,minZ,maxZ}=BRIDGE_BOUNDS;
for(const s of [-1,1]){
  lowFurniture.push([s*maxX*.944,(minZ+maxZ)/2,.192,(maxZ-minZ)/2+.087],
    [WILLOW_DECK.x+s*1.726,WILLOW_DECK.z-.68,.104,1.519],
    [WISHPOND_COVE.centerX+s*3.696,11.539,2.025,.155],
    [s*5.61,-26.134,.256,1.959],[s*15.37,7.948,5.47,.197]);
}

// A low view from the water needs enough height to see the landing
// over both marble screens. Follow a widening strip from the subject,
// including the lotus finials at the two ends of each run.
export function bankEye(x:number,z:number,ox:number,oz:number){
  const u=x-WISHPOND_COVE.centerX;
  if(Math.abs(u)>23||z>15||oz<9.278||z< -8||oz-z<.233)return 0;
  let height=0;
  for(let i=1;i<=16;i++){
    const t=i/16;
    const edge=Math.abs(Math.abs(u+(ox-x)*t)-3.696)-2.025;
    const across=Math.abs(z+(oz-z)*t-11.539)-.155;
    const gap=Math.hypot(Math.max(0,edge),Math.max(0,across));
    const a=Math.max(0,Math.min(1,(1.573-gap-.148*t)/1.21));
    height=Math.max(height,a*a*(3-2*a)*(4.675-2.365*t));
  }
  const b=Math.max(0,Math.min(1,(oz-z-.233)/1.623));
  return height*b*b*(3-2*b);
}

// Make one choice as the pose begins. Keep the live orbit at its original
// angle whenever the initial cone is clear. Never chase other visitors.
export function portraitBearing(grid:Pick<OpenWorldNavGrid,"isWalkable">,x:number,z:number,a:number){
  const low=lowFurniture.filter(([cx,cz,w,h])=>
    Math.max(0,Math.abs(cx-x)-w)**2+Math.max(0,Math.abs(cz-z)-h)**2<12);
  if(!low.length)return 0;
  // Taper the width of the body towards the lens. Loss grows with the
  // amount covered and the proximity of the desk to the visitor.
  function obstacle(q:number){
    const vx=Math.sin(q),vz=Math.cos(q);
    let cost=0;
    for(const [cx,cz,w,h] of low){
      let near=0;
      for(let j=1;j<=16;j++){
        const d=.211*j,r=.358-.043*d;
        const dx=Math.abs(x+d*vx-cx)-w,dz=Math.abs(z+d*vz-cz)-h;
        const off=Math.max(0,dx,dz),penetrate=Math.min(0,Math.max(dx,dz));
        if(off>r)continue;
        const v=(.864-.146*d)*((1-off/r)+Math.min(.48,-penetrate*2.785));
        near=Math.max(near,v);
      }
      cost+=near;
    }
    return cost;
  }
  const current=obstacle(a);
  if(current<.23)return 0;
  function penalty(q:number){
    const vx=Math.sin(q),vz=Math.cos(q);
    let cost=0;
    for(let j=1;j<=11;j++){
      const d=.216*j;
      if(!grid.isWalkable(x+d*vx,z+d*vz))cost+=.034*(1-.23*d);
    }
    return cost+obstacle(q);
  }
  let best=penalty(a),turn=0;
  for(let i=1;i<=25;i++)for(const s of [-1,1]){
    const delta=.071*i;
    const cost=.076+.167*delta*delta+penalty(a+s*delta);
    if(cost<best){best=cost;turn=s*delta}
  }
  return turn;
}
