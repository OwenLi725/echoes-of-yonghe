import {bambooBeds,canePositions} from "./bamboo";
import {magnolias} from "./magnolias";
import {fordHeight,onFord} from "./ford";
import {deckBlocks,terraceHeight} from "./overlookPlan";
import {BYPASS_X, northWalls, northPillars, northFloor} from "./northPlan";
import {
  BRIDGE_BOUNDS,
  COURTYARD_WALLS,COMPOUND_CORNERS,CORNER_HALF,
  MAIN_HALL_TERRACE,
  HALL_COLUMNS,
  WORLD_SEATED_MONKS,
  RIVER_MAX_Z,
  RIVER_MIN_Z,
  STEPPING_STONES_BOUNDS,
  WALK_MAX_X,
  WALK_MAX_Z,
  WALK_MIN_X,
  WALK_MIN_Z,
  WISHPOND_COVE,WILLOW_DECK,WHEEL_BASE,
  WORLD_D,
  ARCH_POSTS, SIDE_ARCH_X, SIDE_ARCH_Z, GARDEN_ROCKS,
  WORLD_MAX_X,
  WORLD_MAX_Z,
  WORLD_MIN_X,
  WORLD_MIN_Z,
  WORLD_PROPS,
  WORLD_W,
} from "./worldLayout";

import {ZHAOTAI,gateWalls,gateFloor,throughGate,zhaotaiFloor} from "./gatePlan";

// Anticipate the obstacles on the axial walk. Only assist a straight
// approach. Diagonal steering, lateral movement and map paths take priority.
export function axialHeading(x:number, z:number, vx:number, vz:number): [number,number] {
  if (Math.abs(vz) < .01 || Math.abs(vx) > .18*Math.abs(vz)) return [vx,vz];
  // Along the two narrow aisles the centrelines of the outer doors,
  // stone planters and prayer wheels do not coincide. Lead a held
  // fore-and-aft stride through each opening, in either direction.
  const sideX=Math.abs(x);
  if(sideX>=14.98&&sideX<20.02&&z< -23.1&&z> -61){
    const toward=vz<0;
    const gate=!toward&&z< -52.45;
    const trunk=toward?z> -44:z< -40&&!gate;
    const limit=gate?-53:trunk?(toward?-40:-44):(toward?-48:-23);
    const room=(z-limit)*(toward?1:-1);
    const aim=trunk?16.52:gate||toward?BYPASS_X-.24:18.87;
    const t=Math.max(0,Math.min(1,(11.6-room)/3.62));
    const dx=Math.sign(x)*(aim-sideX);
    if(t>0&&Math.abs(dx)>.012){
      const offset=dx*t*t*(3-2*t)/Math.max(1.24,room-1.10);
      const slope=Math.max(-.946,Math.min(.946,offset));
      const pace=Math.hypot(vx,vz)/Math.hypot(1,slope);
      return [pace*slope,Math.sign(vz)*pace];
    }
  }
  const passage=throughGate(x,z,vx,vz);
  if(passage)return passage;
  const sign = Math.sign(vz);
  const off = (z > -23 ? -12.6 : -34.2) - z;
  const ahead = off*sign;
  const clear = z > -23 ? 2.42 : 1.5;
  if(ahead <= 0 || ahead > 6.5 || Math.abs(x)>=clear) return [vx,vz];
  const turn = Math.min(.90, (clear-Math.abs(x))/Math.max(.24,ahead-1.95));
  const t = Math.min(1, (6.5-ahead)/1.2);
  const angle = Math.atan(turn)*t*t*(3-2*t);
  const speed = Math.hypot(vx,vz);
  const side = Math.abs(x)>.02 ? Math.sign(x) : vx<0?-1:1;
  return [side*speed*Math.sin(angle),sign*speed*Math.cos(angle)];
}

// A held direction is a line, independent of the person's turning pose.
// Record a temporary sideways excursion for the player only. Routes,
// followers and other people share the grid but never share this state.
export class GroveLine {
  x=0;z=0;px=0;pz=0;
  ux=0;uz=0;side=0;yaw=0;skim=0;

  clear(){this.ux=this.uz=this.side=this.yaw=this.skim=0}

  follow(x:number,z:number,ux:number,uz:number){
    const step=Math.hypot(x-this.px,z-this.pz);
    const start=ux*this.ux+uz*this.uz<.9995||step>.795;
    this.px=x;this.pz=z;
    if(!start)return step;
    this.ux=ux;this.uz=uz;
    this.x=x;this.z=z;this.side=this.yaw=this.skim=0;
    return 0;
  }
}

export interface WorldPoint {
  x: number;
  z: number;
}

// The same low branches and root flares constrain the route planner
// and direct walking. Store the silhouette of the occupied cells so a
// glancing approach can start to bend before a shoe reaches an edge.
function rootCells(x:number,z:number,radius:number){
  const cells:WorldPoint[]=[];
  for(let u=Math.floor(x-radius);u<=Math.floor(x+radius);u++){
    const dx=Math.max(0,u-x,x-u-1);
    for(let v=Math.floor(z-radius);v<=Math.floor(z+radius);v++){
      const dz=Math.max(0,v-z,z-v-1);
      if(dx*dx+dz*dz<radius*radius)cells.push({x:u,z:v});
    }
  }
  return cells;
}

const jamb={x:8.187,half:.866,depth:ZHAOTAI.jambDepth+.564};
const pineTracks=WORLD_PROPS.filter(p=>p.kind==="ancient_pine").map(p=>{
  const cells=rootCells(p.x,p.z,.532+.086*p.height);
  const corners:WorldPoint[]=[];
  for(const {x,z} of cells)for(let i=0;i<2;i++)for(let j=0;j<2;j++){
    const u=x+i,v=z+j;
    if(corners.some(q=>q.x===u&&q.z===v))continue;
    const count=cells.filter(q=>q.x<=u&&q.x+1>=u&&q.z<=v&&q.z+1>=v).length;
    if(count===1)corners.push({x:u,z:v});
  }
  // The river pines meet the stone jambs on either side of Zhaotai.
  // The path through this bay passes the exposed corner of the jamb.
  if(p.z>4&&p.z<6&&Math.abs(p.x)<11){
    const edge=Math.sign(p.x)*Math.floor(jamb.x-jamb.half);
    corners.push({x:edge,z:Math.floor(ZHAOTAI.z-jamb.depth)});
  }
  return {x:p.x,z:p.z,cells,corners};
});
const caneTracks=bambooBeds.flatMap((_,i)=>canePositions(i).flatMap(([x,z])=>rootCells(x,z,.539)));

/**
 * 1x1 unit walkability grid (one unit per cell) covering the entire seamless open temple map.
 * Supports sub-millisecond binary-heap A* pathfinding, string-pulling smoothing, and wall-slide movement.
 */
export class OpenWorldNavGrid {
  readonly cols = WORLD_W; // 96
  readonly rows = WORLD_D;
  /** 0 = walkable, 1 = blocked */
  private readonly blocked: Uint8Array;

  constructor(base?:OpenWorldNavGrid) {
    this.blocked = base?base.blocked.slice():new Uint8Array(this.cols * this.rows);
    if(!base)this.build();
  }

  // A companion waiting outside must also plan any detour outside.
  // Leave the public navigation map (including every doorway) intact.
  withoutRooms(rooms:readonly {left:number;right:number;rear:number;front:number}[]){
    const copy=new OpenWorldNavGrid(this);
    for(const r of rooms)copy.setBlockedRect(r.left,r.right,r.rear,r.front,1);
    return copy;
  }

  // Only the walker planning a detour sees the people standing in this
  // doorway. No temporary obstruction ever touches the shared route map.
  withNeighbours(x:number,z:number,gx:number,gz:number,waiting:readonly WorldPoint[]){
    if(!waiting.length)return this;
    const local=new OpenWorldNavGrid(this);
    const start=this.worldToCell(x,z),goal=this.worldToCell(gx,gz);
    for(const p of waiting)local.setBlockedCircle(p.x,p.z,1.373,1);
    for(const {c,r} of [start,goal]){
      const i=this.idx(c,r);
      local.blocked[i]=this.blocked[i];
    }
    return local;
  }

  private idx(c: number, r: number): number {
    return r * this.cols + c;
  }

  worldToCell(x: number, z: number): { c: number; r: number } {
    if (!Number.isFinite(x) || !Number.isFinite(z)) {
      return { c: 48, r: -WORLD_MIN_Z-4 };
    }
    const c = Math.max(0, Math.min(this.cols - 1, Math.floor(x - WORLD_MIN_X)));
    const r = Math.max(0, Math.min(this.rows - 1, Math.floor(z - WORLD_MIN_Z)));
    return { c, r };
  }

  cellToWorld(c: number, r: number): WorldPoint {
    return {
      x: WORLD_MIN_X + c + 0.5,
      z: WORLD_MIN_Z + r + 0.5,
    };
  }

  private setBlockedRect(minX: number, maxX: number, minZ: number, maxZ: number, val: 0 | 1): void {
    const c0 = Math.max(0, Math.floor(minX - WORLD_MIN_X));
    const c1 = Math.min(this.cols - 1, Math.floor(maxX - WORLD_MIN_X));
    const r0 = Math.max(0, Math.floor(minZ - WORLD_MIN_Z));
    const r1 = Math.min(this.rows - 1, Math.floor(maxZ - WORLD_MIN_Z));
    for (let r = r0; r <= r1; r += 1) {
      for (let c = c0; c <= c1; c += 1) {
        this.blocked[this.idx(c, r)] = val;
      }
    }
  }

  private setBlockedCircle(cx: number, cz: number, radius: number, val: 0 | 1): void {
    const r2 = radius * radius;
    const c0 = Math.max(0, Math.floor(cx - radius - WORLD_MIN_X));
    const c1 = Math.min(this.cols - 1, Math.floor(cx + radius - WORLD_MIN_X));
    const r0 = Math.max(0, Math.floor(cz - radius - WORLD_MIN_Z));
    const r1 = Math.min(this.rows - 1, Math.floor(cz + radius - WORLD_MIN_Z));
    for (let r = r0; r <= r1; r += 1) {
      const wz = WORLD_MIN_Z + r + 0.5;
      for (let c = c0; c <= c1; c += 1) {
        const wx = WORLD_MIN_X + c + 0.5;
        if ((wx - cx) * (wx - cx) + (wz - cz) * (wz - cz) <= r2) {
          this.blocked[this.idx(c, r)] = val;
        }
      }
    }
  }

  private build(): void {
    // 1. Outer map border walls
    this.setBlockedRect(WORLD_MIN_X, WORLD_MAX_X, WORLD_MIN_Z, WALK_MIN_Z, 1);
    this.setBlockedRect(WORLD_MIN_X, WORLD_MAX_X, WALK_MAX_Z, WORLD_MAX_Z, 1);
    this.setBlockedRect(WORLD_MIN_X, WALK_MIN_X, WORLD_MIN_Z, WORLD_MAX_Z, 1);
    this.setBlockedRect(WALK_MAX_X, WORLD_MAX_X, WORLD_MIN_Z, WORLD_MAX_Z, 1);

    // 2. Full East-West Jade River + West Wishing Pond Cove water basin
    this.setBlockedRect(WORLD_MIN_X, WORLD_MAX_X, RIVER_MIN_Z, RIVER_MAX_Z, 1);
    for (let r = 0; r < this.rows; r += 1) {
      const wz = WORLD_MIN_Z + r + 0.5;
      for (let c = 0; c < this.cols; c += 1) {
        const wx = WORLD_MIN_X + c + 0.5;
        const dx = (wx - WISHPOND_COVE.centerX) / WISHPOND_COVE.radiusX;
        const dz = (wz - WISHPOND_COVE.centerZ) / WISHPOND_COVE.radiusZ;
        if (dx * dx + dz * dz <= 0.92) {
          this.blocked[this.idx(c, r)] = 1;
        }
      }
    }

    // Carve TWO walkable crossings across the river
    this.setBlockedRect(BRIDGE_BOUNDS.minX + 0.4, BRIDGE_BOUNDS.maxX - 0.4, BRIDGE_BOUNDS.minZ, BRIDGE_BOUNDS.maxZ, 0);
    this.setBlockedRect(
      STEPPING_STONES_BOUNDS.minX,
      STEPPING_STONES_BOUNDS.maxX,
      STEPPING_STONES_BOUNDS.minZ,
      STEPPING_STONES_BOUNDS.maxZ,
      0,
    );

    // 3. Archway pillar piers
    this.setBlockedRect(-8.8, -5.8, 36.7, 38.3, 1);
    this.setBlockedRect(5.8, 8.8, 36.7, 38.3, 1);

    // 4. Central Crimson Courtyard Walls with carved gates
    const cw = COURTYARD_WALLS;
    this.setBlockedRect(cw.westX, cw.eastX, cw.southZ - 0.8, cw.southZ + 0.8, 1);
    this.setBlockedRect(cw.southGateMinX, cw.southGateMaxX, cw.southZ - 1.4, cw.southZ + 1.4, 0);

    this.setBlockedRect(cw.eastX - 0.8, cw.eastX + 0.8, cw.northZ, cw.southZ, 1);
    this.setBlockedRect(cw.eastX - 1.4, cw.eastX + 1.4, cw.eastGateMinZ, cw.eastGateMaxZ, 0);

    this.setBlockedRect(cw.westX - 0.8, cw.westX + 0.8, cw.northZ, cw.southZ, 1);
    this.setBlockedRect(cw.westX - 1.4, cw.westX + 1.4, cw.westMoonGateMinZ, cw.westMoonGateMaxZ, 0);

    // North palace wall behind Main Hall
    this.setBlockedRect(cw.westX, cw.eastX, cw.northZ - 0.9, cw.northZ + 0.9, 1);

    for(const sign of [-1,1]){
      const x=BYPASS_X*sign;
      this.setBlockedRect(x-1.76,x+1.76,cw.northZ-1.26,cw.northZ+1.32,0);
    }
    this.setBlockedRect(-14.73,14.73,-48.40,-46.45,1);
    for(const [x,z,w,d] of northWalls)this.setBlockedRect(x-w,x+w,z-d,z+d,1);
    for(const [x,z,r] of northPillars)this.setBlockedCircle(x,z,r,1);

    // 6. Main Hall side balustrade ledges
    this.setBlockedRect(MAIN_HALL_TERRACE.minX, MAIN_HALL_TERRACE.stepMinX, -28.6, -27.4, 1);
    this.setBlockedRect(MAIN_HALL_TERRACE.stepMaxX, MAIN_HALL_TERRACE.maxX, -28.6, -27.4, 1);
    this.setBlockedRect(MAIN_HALL_TERRACE.minX - 0.6, MAIN_HALL_TERRACE.minX + 0.6, MAIN_HALL_TERRACE.minZ, -27.8, 1);
    this.setBlockedRect(MAIN_HALL_TERRACE.maxX - 0.6, MAIN_HALL_TERRACE.maxX + 0.6, MAIN_HALL_TERRACE.minZ, -27.8, 1);

    // The sloping balustrade runs to the lowest tread. Crossing the side
    // of the flight would otherwise drop straight from a high stone.
    for(const sign of [-1,1]){
      const x=sign*MAIN_HALL_TERRACE.stepMaxX;
      this.setBlockedRect(x-.393,x+.393,MAIN_HALL_TERRACE.maxZ,MAIN_HALL_TERRACE.stepSouthZ,1);
    }
    // The opened timber leaves are folded against the two outer jambs.
    for(const sign of [-1,1]){
      this.setBlockedRect(sign*8.124-4.217,sign*8.124+4.217,-29.743,-27.621,1);
    }
    // 7. Static building & tree footprints from WORLD_PROPS
    for (const p of WORLD_PROPS) {
      if(p.kind==="ancient_pine")continue;
      if (p.blockRadius && p.blockRadius > 0) {
        this.setBlockedCircle(p.x, p.z, p.blockRadius, 1);
      }
      if (p.blockBox) {
        const cz = p.z + (p.blockBox.dz ?? 0);
        this.setBlockedRect(p.x - p.blockBox.hw, p.x + p.blockBox.hw, cz - p.blockBox.hd, cz + p.blockBox.hd, 1);
      }
    }

    // Leave a full stride in front of the decorated altar and butter lamps.
    this.setBlockedRect(-6.56, 6.56, -46.8, -39.2, 1);
    this.setBlockedRect(-12.48,12.48,-47.1,-45.68,1);
    for(const s of [-1,1]){
      this.setBlockedRect(s*11.9-.72,s*11.9+.72,-46.9,-29.15,1);
    }
    for(const [x,z] of HALL_COLUMNS)this.setBlockedCircle(x,z,1.08,1);
    for(const {x,z} of WORLD_SEATED_MONKS){
      this.setBlockedCircle(x,z,1.08,1);
      this.setBlockedCircle(x-Math.sign(x)*.789,z-.118,.869,1);
    }
    for(const x of [24.5,29.5,38.5,43.5])this.setBlockedCircle(x,-.428,.73,1);
    for(const [x,z,r] of GARDEN_ROCKS)this.setBlockedCircle(x,z,r*.69,1);
    // A trunk can straddle two cell boundaries. Reserve every cell
    // touching its root even when the centre falls outside the bark.
    for(const [x,z,r] of magnolias){
      const pad=.215+.279*r;
      this.setBlockedRect(x-pad,x+pad,z-pad,z+pad,1);
    }
    // Retain a path along both banks past the shaded trees.
    for(const pine of pineTracks)for(const {x,z} of pine.cells)this.setBlockedRect(x,x,z,z,1);
    for(const {x,z} of caneTracks)this.setBlockedRect(x,x,z,z,1);
    // 8. Reserve both faces and the corner pillars of the prayer-wheel rack.
    this.setBlockedRect(WHEEL_BASE.west,WHEEL_BASE.east,WHEEL_BASE.north,WHEEL_BASE.south,1);

    // 9. Guarantee key spawns, stations & portals remain strictly walkable
    this.setBlockedCircle(0, 47.5, 2.2, 0);
    this.setBlockedCircle(0, 37.5, 2.4, 0);
    this.setBlockedCircle(0, 7.5, 2.5, 0);
    for (const side of [-1, 1]) {
      for (const post of ARCH_POSTS) this.setBlockedCircle(side*SIDE_ARCH_X,SIDE_ARCH_Z+post,1.057,1);
      // The rectangular plinth projects beyond the lion on both sides.
      this.setBlockedRect(side*4.41-1.254,side*4.41+1.254,38.737,41.463,1);
      this.setBlockedRect(side * 3.1 - 0.6, side * 3.1 + 0.6, 36.55, 38.45, 1);
      this.setBlockedRect(side*3.581-1.469,side*3.581+1.469,5.518,9.282,1);
      const post=side*jamb.x;
      this.setBlockedRect(post-jamb.half,post+jamb.half,ZHAOTAI.z-jamb.depth,ZHAOTAI.z+jamb.depth,1);
    }
    for(const [x,z,w,d] of gateWalls)this.setBlockedRect(x-w,x+w,z-d,z+d,1);
    this.setBlockedCircle(0, -27.0, 2.8, 0);
    this.setBlockedCircle(0, -31.8, 2.2, 0);
    // Open the two courses of paving at the water. The previous
    // circular clearing also opened the pilasters in the wall behind.
    const bank=WISHPOND_COVE.standX;
    // Both transverse rows of slabs reach the inside of the waterside
    // rail. The paving continues well past the central opening.
    this.setBlockedRect(bank-5.393,bank+5.393,9.022,10.931,0);
    this.setBlockedCircle(cw.eastX, -20.8, 2.2, 0);
    this.setBlockedCircle(cw.westX, -27.5, 2.2, 0);
    // The two wall runs meet at their centre lines. The wider stone
    // pier also occupies the diagonal cell left open by those runs.
    // Clear the shoulder and the near edge of the orbit on every side.
    const margin=CORNER_HALF+.83;
    for(const [x,z] of COMPOUND_CORNERS){
      this.setBlockedRect(x-margin,x+margin,z-margin,z+margin,1);
    }
    // Square piers project into both openings. Leave the three central
    // courses clear but keep the visitor's head out of the actual masonry.
    for(const z of [cw.eastGateMinZ,cw.eastGateMaxZ]){
      this.setBlockedRect(cw.eastX-1.11,cw.eastX+1.11,z-.998,z+.998,1);
    }
    this.setBlockedRect(-22.34,-20.61,-31.12,-29.03,1);
    this.setBlockedRect(-22.34,-20.61,-25.985,-23.94,1);
    // The south side is open up to the slate tread, including the
    // two stationary displays on either side of the shopkeeper.
    this.setBlockedRect(29.55,38.45,-17.43,-15.73,1);
    this.setBlockedCircle(-34.5, -34.0, 2.0, 0);
    this.setBlockedCircle(31.5, 40.5, 1.8, 0);
    this.setBlockedCircle(-30.0, 25.0, 1.8, 0);
    for(const [x0,x1,z0,z1] of deckBlocks)this.setBlockedRect(x0,x1,z0,z1,1);
    // Only the bridgeheads are open. The two outside cells of the old
    // crossing included railings, letting a diagonal route drop into water.
    for(const side of [-1,1]){
      const rail=side*3.46;
      this.setBlockedRect(rail-.365,rail+.365,BRIDGE_BOUNDS.minZ+.03,BRIDGE_BOUNDS.maxZ-.03,1);
    }
    // Keep the north bank passable lengthwise through the centre of
    // the landing. The balusters occupy the outer row only.
    this.setBlockedRect(-26.33,-22.105,11.014,11.667,1);
    this.setBlockedRect(-18.88,-14.66,11.014,11.667,1);
    this.setBlockedRect(-30.984,-29.016,22.062,24.74,0);
    for(const rail of [-31.726,-28.274])this.setBlockedRect(rail-.21,rail+.21,22.836,24.758,1);
    this.setBlockedRect(-33.05,-31.69,-34.39,-33.68,1);
    this.setBlockedRect(-37.19,-36.28,-36.35,-35.194,1);
    this.setBlockedRect(-32.44,-31.1,-36.35,-35.194,1);
  }

  isWalkableCell(c: number, r: number): boolean {
    if (c < 0 || c >= this.cols || r < 0 || r >= this.rows) return false;
    return this.blocked[this.idx(c, r)] === 0;
  }

  isWalkable(x: number, z: number): boolean {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
    if (x < WALK_MIN_X || x > WALK_MAX_X || z < WALK_MIN_Z || z > WALK_MAX_Z) return false;
    const { c, r } = this.worldToCell(x, z);
    return this.blocked[this.idx(c, r)] === 0;
  }

  // Direct input only. A straight approach can still walk right up to a
  // trunk. For a glancing pass the outermost corner gives a tangent. Hold
  // that side until the trailing edge clears, then ease back onto the line.
  skirtTree(x:number,z:number,vx:number,vz:number,lane:GroveLine):[number,number]{
    const speed=Math.hypot(vx,vz);
    if(speed<.01)return [vx,vz];
    const ux=vx/speed,uz=vz/speed;
    const advance=lane.follow(x,z,ux,uz);
    const drift=(z-lane.z)*lane.ux-(x-lane.x)*lane.uz;
    let slope=0,nearby=false;
    let recover=lane.side*drift>0?Math.min(.471,Math.abs(drift)*.54):0;
    const reach=4.39,pad=0.166;
    for(const tree of pineTracks){
      const dx=tree.x-x,dz=tree.z-z;
      if(dx*dx+dz*dz>49)continue;
      nearby=true;
      const front=dx*ux+dz*uz,offset=dz*ux-dx*uz;
      const room=Math.abs(offset);
      if(front<=-2.95||room<=.413||room>=3.629)continue;
      const side=-Math.sign(offset);
      // The leading corner can already be in reach while the far edge
      // still lies beyond the bend. Inspect the entire silhouette first.
      if(!lane.side&&!tree.corners.some(q=>{
        const u=q.x-x,v=q.z-z;
        return u*ux+v*uz>=0&&side*(v*ux-u*uz)>0;
      }))continue;
      const aim=Math.min(1,(room-.413)/.478);
      for(const q of tree.corners){
        const u=q.x-x,v=q.z-z;
        const ahead=u*ux+v*uz,over=side*(v*ux-u*uz);
        if(ahead<-.12||ahead>reach)continue;
        const t=Math.min(1,(reach-ahead)/1.79),ease=t*t*(3-2*t);
        if(lane.side===side&&recover>0){
          const room=Math.max(0,(-over-.14)/Math.max(.338,ahead+.56));
          recover+=ease*Math.min(0,room-recover);
        }
        // Do not turn onto a detour for a line that already clears the tree.
        if(over+pad<=0)continue;
        const turn=Math.min(1.13,(over+pad)/Math.max(.827,ahead-1.097));
        const lean=aim*turn*ease;
        if(lean>Math.abs(slope))slope=side*lean;
      }
    }

    if(!slope&&!lane.side){
      // In the narrow passages between a tree and a hall, a diagonal
      // stride can just clip a plinth. Test the two shallowest alternatives.
      // No persistent turn, and no correction when walking along an axis.
      let brush=0;
      if(nearby&&Math.min(Math.abs(ux),Math.abs(uz))>.046){
        const ex=x+ux*2.83,ez=z+uz*2.83;
        if(!this.hasLineOfSight(x,z,ex,ez)){
          for(const s of [-1,1]){
            if(this.hasLineOfSight(x,z,ex-.376*uz*s,ez+.376*ux*s)){
              brush=.125*s;break;
            }
          }
        }
      }
      lane.x=x;lane.z=z;
      const limit=advance*.523;
      const slip=lane.skim=limit?Math.max(lane.skim-limit,Math.min(lane.skim+limit,brush)):brush;
      if(!slip)return [vx,vz];
      const c=1/Math.sqrt(1+slip*slip);
      return [(vx-slip*vz)*c,(vz+slip*vx)*c];
    }

    const previous=lane.yaw||Math.atan(lane.skim);
    lane.skim=0;
    if(!lane.side)lane.side=Math.sign(slope);
    let goal=Math.atan(slope);
    if(lane.side*slope<=0&&recover>Math.abs(slope))goal=-lane.side*Math.atan(recover);
    if(lane.side*drift<=0&&slope*lane.side<0)lane.side=-lane.side;
    if(Math.abs(drift)<.009&&!slope&&Math.abs(previous)<.015)lane.clear();

    // Limit curvature per metre. Check the desired arc and the following
    // step separately so a second wall can cancel a turn before impact.
    if(Math.abs(goal)>.015){
      // Probe a stride ahead. In a narrow bay use the largest part of
      // the bend that fits between the boot and the next corner.
      const look=1.235;
      const good=(angle:number)=>this.hasLineOfSight(x,z,
        x+look*(ux*Math.cos(angle)-uz*Math.sin(angle)),z+look*(uz*Math.cos(angle)+ux*Math.sin(angle)));
      if(!good(goal)&&good(0)){
        let a=0,b=goal;
        for(let i=0;i<5;i++){
          const mid=(a+b)*.5;
          if(good(mid))a=mid;else b=mid;
        }
        goal=a;
      }
    }
    const sn=Math.sin(goal),co=Math.cos(goal);
    if(!this.hasLineOfSight(x,z,x+.364*(ux*co-uz*sn),z+.364*(uz*co+ux*sn)))goal=0;
    const step=advance*.666;
    lane.yaw=step?Math.max(previous-step,Math.min(previous+step,goal)):goal;
    if(!lane.yaw)return [vx,vz];
    const c=Math.cos(lane.yaw),s=Math.sin(lane.yaw);
    const a=ux*c-uz*s,b=uz*c+ux*s;
    if(!this.hasLineOfSight(x,z,x+.195*a,z+.195*b)&&this.hasLineOfSight(x,z,x+.195*ux,z+.195*uz)){
      lane.yaw=0;
      return [vx,vz];
    }
    return [a*speed,b*speed];
  }

  /** Smooth axis-separated movement with corner nudge sliding so walking never snags. */
  moveWithSlide(x: number, z: number, dx: number, dz: number): WorldPoint {
    if (!Number.isFinite(x) || !Number.isFinite(z)) {
      return { x: 0, z: 47.5 };
    }
    const safeDx = Number.isFinite(dx) ? dx : 0;
    const safeDz = Number.isFinite(dz) ? dz : 0;
    const xEnd=x+safeDx,zEnd=z+safeDz;
    // The feet travel the straight chord between poses. Both end points
    // can be open while that chord cuts across the edge of a closed cell.
    if(this.hasLineOfSight(x,z,xEnd,zEnd))return {x:xEnd,z:zEnd};
    let nx = x;
    let nz = z;
    const tryX = x + safeDx;
    if (this.isWalkable(tryX, nz)) {
      nx = tryX;
    } else if (Math.abs(safeDz) < 0.001 && Math.abs(safeDx) > 0.001) {
      const nudge = Math.min(0.18, Math.abs(safeDx));
      if (this.isWalkable(tryX, nz - 0.9) && this.isWalkable(nx, nz - nudge)) nz -= nudge;
      else if (this.isWalkable(tryX, nz + 0.9) && this.isWalkable(nx, nz + nudge)) nz += nudge;
    }
    const tryZ = nz + safeDz;
    if (this.isWalkable(nx, tryZ)) {
      nz = tryZ;
    } else if (Math.abs(safeDx) < 0.001 && Math.abs(safeDz) > 0.001) {
      const nudge = Math.min(0.18, Math.abs(safeDz));
      if (this.isWalkable(nx - 0.9, tryZ) && this.isWalkable(nx - nudge, nz)) nx -= nudge;
      else if (this.isWalkable(nx + 0.9, tryZ) && this.isWalkable(nx + nudge, nz)) nx += nudge;
    }
    if(!this.hasLineOfSight(x,z,nx,nz)&&this.isWalkable(x,z)){
      const xOpen=nx!==x&&this.hasLineOfSight(x,z,nx,z);
      const zOpen=nz!==z&&this.hasLineOfSight(x,z,x,nz);
      if(xOpen&&(!zOpen||Math.abs(nx-x)>=Math.abs(nz-z)))nz=z;
      else if(zOpen)nx=x;
      else return {x,z};
    }
    return {
      x: Math.max(WALK_MIN_X, Math.min(WALK_MAX_X, nx)),
      z: Math.max(WALK_MIN_Z, Math.min(WALK_MAX_Z, nz)),
    };
  }

  findNearestWalkable(x: number, z: number, maxRadius = 10): { c: number; r: number } | null {
    const start = this.worldToCell(x, z);
    if (this.isWalkableCell(start.c, start.r)) return start;
    for (let rad = 1; rad <= maxRadius; rad += 1) {
      let best: { c: number; r: number; d2: number } | null = null;
      for (let dr = -rad; dr <= rad; dr += 1) {
        for (let dc = -rad; dc <= rad; dc += 1) {
          if (Math.abs(dr) !== rad && Math.abs(dc) !== rad) continue;
          const nc = start.c + dc;
          const nr = start.r + dr;
          if (!this.isWalkableCell(nc, nr)) continue;
          const d2 = dc * dc + dr * dr;
          if (!best || d2 < best.d2) best = { c: nc, r: nr, d2 };
        }
      }
      if (best) return { c: best.c, r: best.r };
    }
    return null;
  }

  hasLineOfSight(ax: number, az: number, bx: number, bz: number): boolean {
    // Traverse every grid cell touched by the segment. A regular sample
    // can miss a narrow sliver of an occupied corner, trapping slow walkers.
    if(!this.isWalkable(ax,az)||!this.isWalkable(bx,bz))return false;
    let {c,r}=this.worldToCell(ax,az);
    const end=this.worldToCell(bx,bz);
    const dx=bx-ax,dz=bz-az,sx=Math.sign(dx),sz=Math.sign(dz);
    const width=dx?Math.abs(1/dx):Infinity,height=dz?Math.abs(1/dz):Infinity;
    let nextX=dx?(WORLD_MIN_X+c+(sx>0?1:0)-ax)/dx:Infinity;
    let nextZ=dz?(WORLD_MIN_Z+r+(sz>0?1:0)-az)/dz:Infinity;
    while(c!==end.c||r!==end.r){
      if(c===end.c){r+=sz;nextZ+=height}
      else if(r===end.r){c+=sx;nextX+=width}
      else if(Math.abs(nextX-nextZ)<1e-8){
        if(!this.isWalkableCell(c+sx,r)||!this.isWalkableCell(c,r+sz))return false;
        c+=sx;r+=sz;nextX+=width;nextZ+=height;
      }else if(nextX<nextZ){c+=sx;nextX+=width}
      else{r+=sz;nextZ+=height}
      if(!this.isWalkableCell(c,r))return false;
    }
    return true;
  }

  /** Fast 8-directional binary-heap A* pathfinder with string-pulling smoothing. */
  findPath(startX: number, startZ: number, goalX: number, goalZ: number): WorldPoint[] {
    if (
      !Number.isFinite(startX) ||
      !Number.isFinite(startZ) ||
      !Number.isFinite(goalX) ||
      !Number.isFinite(goalZ)
    ) {
      return [];
    }
    const startCell = this.findNearestWalkable(startX, startZ, 6);
    const goalCell = this.findNearestWalkable(goalX, goalZ, 12);
    if (!startCell || !goalCell) return [];
    const targetPt = this.isWalkable(goalX, goalZ)
      ? { x: goalX, z: goalZ }
      : this.cellToWorld(goalCell.c, goalCell.r);

    if (startCell.c === goalCell.c && startCell.r === goalCell.r) {
      return [targetPt];
    }
    if (this.hasLineOfSight(startX, startZ, targetPt.x, targetPt.z)) {
      return [targetPt];
    }

    const total = this.cols * this.rows;
    const gScore = new Float32Array(total);
    gScore.fill(1e9);
    const parent = new Int32Array(total);
    parent.fill(-1);
    const closed = new Uint8Array(total);

    const startIdx = this.idx(startCell.c, startCell.r);
    const goalIdx = this.idx(goalCell.c, goalCell.r);
    gScore[startIdx] = 0;

    const heapNode: number[] = [startIdx];
    const heapF: number[] = [Math.hypot(goalCell.c - startCell.c, goalCell.r - startCell.r)];

    const push = (node: number, f: number) => {
      let i = heapNode.length;
      heapNode.push(node);
      heapF.push(f);
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (heapF[p] <= f) break;
        heapNode[i] = heapNode[p];
        heapF[i] = heapF[p];
        i = p;
      }
      heapNode[i] = node;
      heapF[i] = f;
    };

    const pop = (): number => {
      const top = heapNode[0];
      const lastN = heapNode.pop()!;
      const lastF = heapF.pop()!;
      if (heapNode.length > 0) {
        let i = 0;
        const len = heapNode.length;
        while (true) {
          const l = (i << 1) + 1;
          const r = l + 1;
          let s = i;
          if (l < len && heapF[l] < (s === i ? lastF : heapF[s])) s = l;
          if (r < len && heapF[r] < (s === i ? lastF : heapF[s])) s = r;
          if (s === i) break;
          heapNode[i] = heapNode[s];
          heapF[i] = heapF[s];
          i = s;
        }
        heapNode[i] = lastN;
        heapF[i] = lastF;
      }
      return top;
    };

    const dirs: readonly [number, number, number][] = [
      [1, 0, 1],
      [-1, 0, 1],
      [0, 1, 1],
      [0, -1, 1],
      [1, 1, 1.4142],
      [-1, 1, 1.4142],
      [1, -1, 1.4142],
      [-1, -1, 1.4142],
    ];

    let found = false;
    while (heapNode.length > 0) {
      const cur = pop();
      if (cur === goalIdx) {
        found = true;
        break;
      }
      if (closed[cur]) continue;
      closed[cur] = 1;
      const cc = cur % this.cols;
      const cr = (cur / this.cols) | 0;
      const cg = gScore[cur];

      for (let d = 0; d < 8; d += 1) {
        const [dc, dr, cost] = dirs[d];
        const nc = cc + dc;
        const nr = cr + dr;
        if (!this.isWalkableCell(nc, nr)) continue;
        if (dc !== 0 && dr !== 0) {
          if (!this.isWalkableCell(cc + dc, cr) || !this.isWalkableCell(cc, cr + dr)) continue;
        }
        const ni = nr * this.cols + nc;
        if (closed[ni]) continue;
        const ng = cg + cost;
        if (ng < gScore[ni]) {
          gScore[ni] = ng;
          parent[ni] = cur;
          const h = Math.hypot(goalCell.c - nc, goalCell.r - nr);
          push(ni, ng + h);
        }
      }
    }

    if (!found) return [];

    const raw: WorldPoint[] = [];
    let cur = goalIdx;
    while (cur !== -1 && cur !== startIdx) {
      const cc = cur % this.cols;
      const cr = (cur / this.cols) | 0;
      raw.push(this.cellToWorld(cc, cr));
      cur = parent[cur];
    }
    raw.reverse();
    if (raw.length > 0) {
      raw[raw.length - 1] = targetPt;
    }

    const smoothed: WorldPoint[] = [];
    let anchor: WorldPoint = { x: startX, z: startZ };
    let i = 0;
    while (i < raw.length) {
      let furthest = i;
      for (let j = raw.length - 1; j > i; j -= 1) {
        if (this.hasLineOfSight(anchor.x, anchor.z, raw[j].x, raw[j].z)) {
          furthest = j;
          break;
        }
      }
      smoothed.push(raw[furthest]);
      anchor = raw[furthest];
      i = furthest + 1;
    }
    return smoothed;
  }
}

// A step starts just before the nosing, reaching full height on the top
// surface. Use the same surface for footfall, shadows and the camera.
const lifted=(edge:number,height:number,ramp=.368)=>{
  const v=Math.max(0,Math.min(1,1+edge/ramp));
  return height*v*v*(3-2*v);
};

/** Sample the actual ground under a visitor, including raised landings. */
export function sampleGroundElevation(x: number, z: number): number {
  if(z< -60)return northFloor(x,z);
  if(z>4.945&&z<9.798&&Math.abs(x)<9)return zhaotaiFloor(x,z);
  if(z<.58&&z> -9.53&&Math.abs(x)<10.936)return gateFloor(x,z);
  if(z>7&&z<11.55&&x< -13)
    return Math.min(lifted(WISHPOND_COVE.landing-Math.abs(x-WISHPOND_COVE.centerX),.24,WISHPOND_COVE.sideRun),
      lifted(z-8.428,.24,.619),lifted(11.422-z,.24));
  if(z>21.7&&z<WILLOW_DECK.z+WILLOW_DECK.front+WILLOW_DECK.ramp&&x<WILLOW_DECK.x+WILLOW_DECK.halfWidth+WILLOW_DECK.ramp){
    const d=WILLOW_DECK;
    const edge=Math.min(d.halfWidth-Math.abs(x-d.x),d.front+d.z-z,z-d.z-d.back);
    // The slope bounds the lift even during a fast diagonal sidestep.
    return lifted(edge,d.rise,d.ramp);
  }
  if(z< -46.94&&x< -27)return terraceHeight(x,z);
  if(Math.abs(x+34.5)<2.68 && z> -36.91 && z< -34.32){
    const rise=(front:number,delta:number)=>{
      const t=Math.max(0,Math.min(1,(front+.123-z)/.246));
      return t*t*(3-2*t)*delta;
    };
    const y=rise(-34.462,.106)+rise(-34.778,.124)+rise(-35.203,.105);
    return lifted(Math.min(2.136-Math.abs(x+34.5),z+36.536),y,.366);
  }
  if(Math.abs(x-34)<3.317&&z> -16.961&&z< -15.47){
    const y=.346*Math.min(1,(-15.47-z)/.758);
    return lifted(Math.min(2.752-Math.abs(x-34),z+16.411),y,.545);
  }
  if(Math.abs(x-31.5)<3.466&&z>34.134&&z<39.88){
    const y=.216*Math.min(1,Math.max(0,(39.88-z)/.78));
    return lifted(Math.min(2.893-Math.abs(x-31.5),z-34.597),y,.45);
  }
  if (
    x >= BRIDGE_BOUNDS.minX &&
    x <= BRIDGE_BOUNDS.maxX &&
    z >= BRIDGE_BOUNDS.minZ &&
    z <= BRIDGE_BOUNDS.maxZ
  ) {
    const t = (z - BRIDGE_BOUNDS.minZ) / (BRIDGE_BOUNDS.maxZ - BRIDGE_BOUNDS.minZ);
    return Math.sin(t * Math.PI) * BRIDGE_BOUNDS.peakY;
  }
  if(onFord(x,z))return fordHeight(z);
  if (
    x >= MAIN_HALL_TERRACE.minX &&
    x <= MAIN_HALL_TERRACE.maxX &&
    z >= MAIN_HALL_TERRACE.minZ &&
    z <= MAIN_HALL_TERRACE.maxZ
  ) {
    return MAIN_HALL_TERRACE.elevation;
  }
  if (
    x >= MAIN_HALL_TERRACE.stepMinX &&
    x <= MAIN_HALL_TERRACE.stepMaxX &&
    z > MAIN_HALL_TERRACE.maxZ &&
    z <= MAIN_HALL_TERRACE.stepSouthZ
  ) {
    const t = (MAIN_HALL_TERRACE.stepSouthZ - z) / (MAIN_HALL_TERRACE.stepSouthZ - MAIN_HALL_TERRACE.maxZ);
    return t * MAIN_HALL_TERRACE.elevation;
  }
  return 0;
}

/** Whether the player position triggers the seamless live cutaway of 雍和正殿's roof. */
export function isInsideMainHallCutaway(x: number, z: number): boolean {
  return (
    x >= MAIN_HALL_TERRACE.cutawayMinX &&
    x <= MAIN_HALL_TERRACE.cutawayMaxX &&
    z >= MAIN_HALL_TERRACE.cutawayMinZ &&
    z <= MAIN_HALL_TERRACE.cutawayMaxZ
  );
}
