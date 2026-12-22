import type { CoPresenceTraveler } from "../types/sanctuary";
import { VISITOR_ARRIVALS, WISHPOND_COVE } from "./worldLayout";

type Arrival = Pick<CoPresenceTraveler, "id" | "x" | "z" | "source">&{action?:CoPresenceTraveler["action"]};
type Offset = readonly [number, number];
const marks=new Map<Offset,{x:number;z:number}>();
for(const {x,z,spots} of VISITOR_ARRIVALS){
  for(const spot of spots)marks.set(spot,{x:x+spot[0],z:z+spot[1]});
}

// A shared spawn has just one network coordinate. The local camera needs
// distinct silhouettes, without moving an idle visitor when someone leaves.
// Keep reservations only for visible companions still at the same entrance.
export class ArrivalPositions {
  private onBank=false;
  private readonly lane=new Map<string,number>();
  private readonly origin=new Map<string,Offset>();
  private readonly offsets = new Map<string, Offset>();

  // Walkers take the lead. People waiting on a marked stone make
  // room for them, then return to the same place. Keep the order
  // within each group stable even as the camera passes the group.
  rank(peer:Arrival){
    return peer.source==="sim"?2:this.offsets.has(peer.id)?1:0;
  }
  target(peer:Arrival){
    const place=this.offsets.get(peer.id);
    // The stone bank is a two-abreast path. The row against the wall
    // stays available for arrivals. Step out towards the rail before
    // walking along it. Do not double back towards a shared coordinate
    // that the traveller is already walking away from.
    if(!place&&peer.source==="broadcast"&&this.onBank){
      const bank=WISHPOND_COVE;
      const edge=Math.min(1,Math.max(0,(5.29-Math.abs(peer.x-bank.standX))/1.348));
      const into=Math.min(1,Math.max(0,(.813-Math.abs(peer.z-bank.standZ))/.35));
      if(edge>0&&into>0){
        const lift=edge*into;
        const seat=this.origin.get(peer.id);
        const x=seat&&(peer.x-bank.standX)*seat[0]>=0&&Math.abs(peer.x-bank.standX)<Math.abs(seat[0])?bank.standX+seat[0]:peer.x;
        return {x,z:peer.z+Math.max(0,bank.standZ+(peer.action==="walking"?1.464:.829+.635*(this.lane.get(peer.id)??0))-peer.z)*lift};
      }
    }
    return place?marks.get(place)!:peer;
  }

  update(peers: readonly { peer: Arrival }[], playerX: number, playerZ: number,
    current?:(id:string)=>{x:number;z:number}|undefined): ReadonlyMap<string, Offset> {
    this.onBank=false;
    this.lane.clear();
    if (!peers.some(({ peer }) => peer.source === "broadcast")) {
      this.offsets.clear();this.origin.clear();
      return this.offsets;
    }

    const active = new Set<string>();
    for (const entry of VISITOR_ARRIVALS) {
      const near = (x: number, z: number) => (x-entry.x)**2 + (z-entry.z)**2 < .45**2;
      const occupied = new Set<Offset>();
      const waiting: string[] = [];
      for (const { peer } of peers) {
        if (peer.source !== "broadcast" || peer.action==="walking" || !near(peer.x, peer.z)) continue;
        const prior = this.offsets.get(peer.id);
        if (prior && entry.spots.some(spot => spot === prior)) {
          active.add(peer.id);
          occupied.add(prior);
        } else {
          waiting.push(peer.id);
        }
      }
      if(entry.x===WISHPOND_COVE.standX&&occupied.size+waiting.length>=2)this.onBank=true;
      if (!occupied.size && waiting.length === 1 && !near(playerX, playerZ)) continue;
      // Preserve every occupied place. If two people return together,
      // use the vacant stones requiring the least crossing. Initial
      // arrivals still have the same deterministic seating order.
      if(!waiting.length)continue;
      waiting.sort();
      const free=entry.spots.filter(spot=>!occupied.has(spot));
      const size=Math.min(free.length,waiting.length);
      const points=waiting.slice(0,size).map(id=>{
        const p=current?.(id);
        // A previous courtyard is not a starting point for this walk.
        return p&&(p.x-entry.x)**2+(p.z-entry.z)**2<=6.38**2?p:undefined;
      });
      let order:Offset[]=free;
      if(free.length>1&&points.some(Boolean)){
        const route:Offset[]=[];
        let best=Infinity;
        const seat=(i:number,visited:number,cost:number)=>{
          if(cost>=best)return;
          if(i===size){best=cost;order=route.slice();return}
          const p=points[i];
          for(let j=0;j<free.length;j++){
            if(visited&(1<<j))continue;
            const candidate=route[i]=free[j];
            const d=p?(p.x-entry.x-candidate[0])**2+(p.z-entry.z-candidate[1])**2:0;
            seat(i+1,visited|(1<<j),cost+d);
          }
        };
        seat(0,0,0);
      }
      for(let i=0;i<size;i++){
        this.offsets.set(waiting[i],order[i]);
        active.add(waiting[i]);
      }
    }
    for(const id of this.origin.keys()){
      if(!this.onBank||!peers.some(({peer})=>peer.id===id))this.origin.delete(id);
    }
    for(const {peer}of peers){
      const standing=this.offsets.get(peer.id);
      if(this.onBank&&peer.source==="broadcast"&&!active.has(peer.id)){
        const p=current?.(peer.id);
        if(p)this.lane.set(peer.id,Math.min(1,Math.max(0,(Math.abs(peer.x-p.x)-1.21)*.91)));
      }
      if(this.onBank&&peer.action==="walking"&&Math.abs(peer.x-WISHPOND_COVE.standX)<5.57&&Math.abs(peer.z-WISHPOND_COVE.standZ)<1.76){
        if(standing&&Math.abs(marks.get(standing)!.z-WISHPOND_COVE.standZ)<.99)this.origin.set(peer.id,standing);
      }else this.origin.delete(peer.id);
    }
    for (const id of this.offsets.keys()) {
      if (!active.has(id)) this.offsets.delete(id);
    }
    return this.offsets;
  }
}
