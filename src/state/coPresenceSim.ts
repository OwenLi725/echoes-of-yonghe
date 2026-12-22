import type {
  AvatarAction,
  AvatarPublicLook,
  CoPresenceMode,
  CoPresenceTraveler,
} from "../types/sanctuary";
import type { OpenWorldNavGrid, WorldPoint } from "../world/navGrid";
import {Courtesy,stagger,withinSight} from "../world/courtesy";
import {softenRoute,walkFrame} from "../world/walk";
import { randomizeAvatarLook } from "./avatarStudio";
import {avenues} from "../world/avenue";
import {prayerPlace,type PrayerPlace} from "../world/reverence";
import {ScenicPause,SCENIC_WAYPOINTS,type VisitStop} from "../world/scenicPause";

export const CO_PRESENCE_MODE_COUNTS: Record<CoPresenceMode, number> = {
  sparse: 12,
  festive: 24,
  solo: 0,
};

export const MAX_RENDERED_PEERS = 8;
export const MAX_VISIBLE_TAGS = 10;
export const TAG_VISIBLE_RADIUS = 22;

const POETIC_NAMES: readonly string[] = [
  "云深客", "松风子", "清荷君", "疏影", "听雪", "暮钟",
  "知墨", "兰亭", "静水", "浮光", "素心", "山月",
  "晚晴", "归鸿", "青冥", "竹溪", "微曦", "长安",
  "栖霞", "半夏", "澄怀", "星澜", "漱石", "见山",
];

// The same visitor returns in a recognisable coat. Pair the muted
// clothes with the gate's warm leaves, and separate neighbours on the
// bridge and at the chanting cushions even when seen from behind.
type L=AvatarPublicLook;
const dress:readonly [L["hairStyle"],L["hairColor"],L["outfit"],L["outfitColor"],L["body"],L["expression"]][]=[
  ["wave","chestnut","trenchCoat","lapis","tall","bright"],
  ["lowCoil","ink","hanfuCape","moonIvory","slim","serene"],
  ["halfKnot","chestnut","zenRobe","obsidianGold","balanced","warmSmile"],
  ["bob","ink","newChinese","cinnabar","petite","bold"],
  ["zenCrown","indigo","imperialBroca","giltAmber","tall","intent"],
  ["braids","auburn","trenchCoat","celadon","petite","dimple"],
  ["bun","silver","zenRobe","giltAmber","slim","aloof"],
  ["shortModern","ink","newChinese","lapis","balanced","intent"],
  ["longFlow","chestnut","hanfuCape","cinnabar","slim","bright"],
  ["ponytail","teaGold","imperialBroca","celadon","tall","crescent"],
  ["workScarf","chestnut","newChinese","moonIvory","balanced","serene"],
  ["twinBuns","ink","imperialBroca","obsidianGold","petite","dimple"],
  ["lowCoil","indigo","zenRobe","celadon","tall","warmSmile"],
  ["zenCrown","ink","hanfuCape","lapis","balanced","bold"],
  ["bun","auburn","zenRobe","cinnabar","slim","intent"],
  ["shortModern","silver","trenchCoat","giltAmber","balanced","aloof"],
  ["workScarf","ink","imperialBroca","moonIvory","petite","bright"],
  ["ponytail","chestnut","hanfuCape","obsidianGold","slim","crescent"],
  ["twinBuns","auburn","newChinese","giltAmber","petite","dimple"],
  ["longFlow","ink","zenRobe","moonIvory","tall","aloof"],
  ["braids","indigo","imperialBroca","lapis","slim","serene"],
  ["wave","silver","trenchCoat","cinnabar","balanced","warmSmile"],
  ["bob","teaGold","hanfuCape","celadon","petite","crescent"],
  ["halfKnot","ink","newChinese","obsidianGold","tall","bold"],
];

export interface CoPresenceSimController {
  setMode(mode: CoPresenceMode): void;
  getMode(): CoPresenceMode;
  step(dtSec: number, nowMs: number, playerX: number, playerZ: number): void;
  getTravelers(): readonly CoPresenceTraveler[];
  residentLooks(): readonly AvatarPublicLook[];
  getVisibleTaggedTravelers(playerX: number, playerZ: number): readonly CoPresenceTraveler[];
  triggerReciprocalBow(playerX: number, playerZ: number, radius?: number, place?:PrayerPlace): number;
  receiveBlessingTarget(playerX: number, playerZ: number,id?:string): CoPresenceTraveler | null;
}

// Local choreography never travels over the wire or enters a save.
const pauses=new WeakMap<CoPresenceTraveler,ScenicPause>();
export function lookingAround(guest:CoPresenceTraveler){return pauses.get(guest)}
const replies=new WeakMap<CoPresenceTraveler,Courtesy>();
export function returningGreeting(guest:CoPresenceTraveler){return replies.get(guest)}

interface SimAgentInternal {
  traveler: CoPresenceTraveler;
  path: WorldPoint[];
  pauseUntilMs: number;
  gesture: "bowing" | "greeting";
  gestureUntil: number;
  speed: number;
  pace:number;
  destination:VisitStop;
  tempo:number;
  phase:number;
  idleAction: AvatarAction;
}

function createMulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createCoPresenceSim(
  navGrid: OpenWorldNavGrid,
  initialMode: CoPresenceMode = "sparse",
  seed = 20261207,
): CoPresenceSimController {
  let mode: CoPresenceMode = initialMode;
  let lastNowMs = Date.now(),firstTick=true;
  const rng = createMulberry32(seed);
  const pool: SimAgentInternal[] = [];

  // A walk may cross the stone kerb. A long pause to watch the broom
  // or look up at a roof should leave enough room for both shoes.
  const restPoint=(stop:VisitStop,p:WorldPoint)=>{
    const lane=avenues[0],lip=lane.curb!;
    if(Math.abs(stop.z-lane.z)>lane.depth*.5||Math.abs(stop.x)>lane.width*.5)return p;
    const edge=lip.x-.5*lip.width-.454;
    if(Math.abs(p.x)<edge)return p;
    const x=Math.sign(p.x)*edge;
    if(navGrid.isWalkable(x,p.z))return {x,z:p.z};
    // A gate post can push the nearest cell out into the planting.
    return navGrid.isWalkable(x,stop.z)?{x,z:stop.z}:p;
  };

  const maxCount = CO_PRESENCE_MODE_COUNTS.festive;
  for (let i = 0; i < maxCount; i += 1) {
    const wp = SCENIC_WAYPOINTS[i % SCENIC_WAYPOINTS.length];
    const jitterX = (rng() - 0.5) * 2.2;
    const jitterZ = (rng() - 0.5) * 2.2;
    const cell = navGrid.findNearestWalkable(wp.x + jitterX, wp.z + jitterZ, 6);
    const spawn = cell&&!wp.fixed ? restPoint(wp,navGrid.cellToWorld(cell.c,cell.r)) : { x: wp.x, z: wp.z };

    const look: AvatarPublicLook = randomizeAvatarLook(undefined, rng);
    // Retain the seeded skin tone and timing stream. No local or
    // remote player customisations pass through the cast list.
    [look.hairStyle,look.hairColor,look.outfit,look.outfitColor,look.body,look.expression]=dress[i];
    const label = POETIC_NAMES[i % POETIC_NAMES.length];
    const tempo=rng(),phase=rng();
    const pause=new ScenicPause(wp,spawn,tempo,phase);
    const traveler:CoPresenceTraveler={
      id: `sim-pilgrim-${i + 1}`,
      source: "sim",
      label,
      statusTag:wp.tag,
      x: spawn.x,
      z: spawn.z,
      yaw:pause.yaw,
      action:"still",
      look,
      lastBlessingAtMs: 0,
    };
    pauses.set(traveler,pause);
    pool.push({
      traveler,destination:wp,tempo,phase,
      path: [],
      // Pause by the ginkgo before taking the left bay. Let the host
      // complete the sweep across the entrance in the same sightline.
      pauseUntilMs: Math.floor(rng() * 3500)+(wp.action==="bowing"?1920:i===0?2530:0),
      gesture: "bowing",
      gestureUntil: -Infinity,
      pace:0,
      speed: 1.85 + rng() * 0.75,
      idleAction:wp.action,
    });
  }

  function activeAgents(): SimAgentInternal[] {
    const count = CO_PRESENCE_MODE_COUNTS[mode];
    return pool.slice(0, count);
  }

  function respond(agent:SimAgentInternal,x:number,z:number,kind:"bowing"|"greeting"){
    const visitor=agent.traveler;
    const dx=x-visitor.x,dz=z-visitor.z,d=Math.hypot(dx,dz);
    const bearing=d<.067?visitor.yaw:Math.atan2(dx,dz);
    const plan=new Courtesy(visitor.yaw,bearing,d,agent.speed*17.96,kind);
    replies.set(visitor,plan);
    agent.pace=0;
    agent.gestureUntil=lastNowMs;
    visitor.statusTag=kind==="greeting"?"挥手致意":"停步回礼";
    if(!agent.path.length&&agent.idleAction==="bowing")agent.idleAction="still";
    visitor.action=kind==="greeting"?"greeting":"still";
    return plan;
  }

  function settle(agent:SimAgentInternal,now:number){
    agent.pauseUntilMs=now+2800+rng()*5200;
    const t=agent.traveler;
    agent.pace=0;
    t.action="still";
    t.statusTag=agent.destination.tag;
    pauses.set(t,new ScenicPause(agent.destination,t,agent.tempo,agent.phase,t.yaw));
  }

  function assignNewRoute(agent: SimAgentInternal, nowMs: number): void {
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const wp = SCENIC_WAYPOINTS[Math.floor(rng() * SCENIC_WAYPOINTS.length)];
      const scatter=wp.fixed?0:2.4;
      const {x:gx,z:gz}=restPoint(wp,{x:wp.x+(rng()-.5)*scatter,z:wp.z+(rng()-.5)*scatter});
      if (Math.hypot(gx - agent.traveler.x, gz - agent.traveler.z) < 3.0) continue;
      const path = navGrid.findPath(agent.traveler.x, agent.traveler.z, gx, gz);
      if (path.length > 0) {
        agent.path = softenRoute(navGrid,agent.traveler,path);
        pauses.delete(agent.traveler);
        agent.destination=wp;
        agent.traveler.statusTag="漫步游园";
        agent.idleAction = wp.action;
        agent.pace=0;
        agent.traveler.action = "still";
        return;
      }
    }
    agent.pauseUntilMs = nowMs + 2500 + rng() * 3000;
  }

  return {
    setMode(nextMode: CoPresenceMode): void {
      if (nextMode === "sparse" || nextMode === "festive" || nextMode === "solo") {
        // A hidden visitor must not resume a reply to an old greeting
        // when the courtyard fills up again.
        const count=CO_PRESENCE_MODE_COUNTS[nextMode];
        for(let i=count;i<pool.length;i++){
          const a=pool[i],t=a.traveler,plan=replies.get(t);
          if(plan){
            t.yaw=plan.home;
            t.action="still";
            t.statusTag=a.path.length?"漫步游园":a.destination.tag;
            replies.delete(t);
          }
        }
        mode = nextMode;
      }
    },

    getMode(): CoPresenceMode {
      return mode;
    },

    step(dtSec: number, nowMs: number, _playerX: number, _playerZ: number): void {
      const safeNowMs = Number.isFinite(nowMs) ? nowMs : lastNowMs;
      if(firstTick){
        firstTick=false;
        for(const a of pool){
          a.pauseUntilMs+=safeNowMs;
        }
      }
      lastNowMs = safeNowMs;
      const dt = Number.isFinite(dtSec) ? Math.max(0, Math.min(0.25, dtSec)) : 0;
      const agents = activeAgents();
      for (const agent of agents) {
        const t = agent.traveler;
        const courtesy=replies.get(t);
        if(courtesy){
          const busy=courtesy.step(dt);
          t.yaw=courtesy.yaw;
          t.action=courtesy.action;
          if(busy)continue;
          replies.delete(t);
          t.statusTag=agent.path.length?"漫步游园":agent.destination.tag;
          agent.gestureUntil=safeNowMs;
          const pause=pauses.get(t);
          if(pause&&!pause.ready){
            const rest=pause.end-pause.age+.937;
            agent.pauseUntilMs=Math.max(agent.pauseUntilMs,safeNowMs+rest*1000);
          }
        }
        if (agent.gestureUntil > safeNowMs) {
          t.action = agent.gesture;
          continue;
        }
        if (agent.path.length) {
          if(!dt)continue;
          // Look along the next stretch of path before stepping out.
          // A route chosen during the pause can be directly behind us.
          const goal=agent.path.at(-1)!;
          const next=agent.path.find(p=>(p.x-t.x)**2+(p.z-t.z)**2>.214**2)??goal;
          const turn=Math.atan2(next.x-t.x,next.z-t.z)-t.yaw;
          const arc=Math.atan2(Math.sin(turn),Math.cos(turn));
          const limit=4.16*dt;
          t.yaw+=Math.max(-limit,Math.min(limit,arc*-Math.expm1(-10.63*dt)));
          const aligned=Math.max(0,Math.min(1,(1.18-Math.abs(arc))/.733));
          const remain=Math.hypot(goal.x-t.x,goal.z-t.z);
          const safe=Math.min(agent.speed,Math.max(.24,Math.sqrt(9.7*remain)));
          agent.pace=Math.min(safe*aligned,agent.pace+5.88*dt);
          if(agent.pace<.006){t.action="still";continue}
          const {x,z}=walkFrame(t.x,t.z,agent.path,agent.pace*dt);
          if(!navGrid.isWalkable(x,z)){
            agent.path=[];
            t.action=agent.idleAction="still";
            agent.pauseUntilMs=safeNowMs+1230;
            continue;
          }
          t.x=x;t.z=z;
          t.action=agent.pace>.128?"walking":"still";
          if(!agent.path.length)settle(agent,safeNowMs);
        } else if (safeNowMs >= agent.pauseUntilMs) {
          assignNewRoute(agent, safeNowMs);
        } else {
          const pause=pauses.get(t);
          if(pause){
            pause.step(dt);
            t.yaw=pause.yaw;
            if(!pause.ready){t.action="still";continue}
          }
          // Bow once after both shoes have settled. A recent exchange
          // takes the place of a second bow on arrival.
          if(agent.idleAction==="bowing"){
            agent.idleAction="still";
            if(safeNowMs-agent.gestureUntil>2340){
              agent.gesture="bowing";
              agent.gestureUntil=safeNowMs+1470+agent.tempo*204;
              agent.pauseUntilMs=Math.max(agent.pauseUntilMs,agent.gestureUntil+438);
              t.action="bowing";continue;
            }
          }
          t.action=agent.idleAction;
        }
      }
    },

    // The finite cast of local visitors is independent of room membership.
    residentLooks(){return pool.map(a=>a.traveler.look)},
    getTravelers(): readonly CoPresenceTraveler[] {
      return activeAgents().map((a) => a.traveler);
    },

    getVisibleTaggedTravelers(playerX: number, playerZ: number): readonly CoPresenceTraveler[] {
      const r2 = TAG_VISIBLE_RADIUS * TAG_VISIBLE_RADIUS;
      return activeAgents()
        .map((a) => {
          const dx = a.traveler.x - playerX;
          const dz = a.traveler.z - playerZ;
          return { traveler: a.traveler, d2: dx * dx + dz * dz };
        })
        .filter((entry) => entry.d2 <= r2)
        .sort((a, b) => a.d2 - b.d2)
        .slice(0, MAX_VISIBLE_TAGS)
        .map((entry) => entry.traveler);
    },

    triggerReciprocalBow(playerX: number, playerZ: number, radius = 8, place?:PrayerPlace): number {
      if (!Number.isFinite(playerX) || !Number.isFinite(playerZ)) return 0;
      const safeRadius = Number.isFinite(radius) ? Math.max(0, radius) : 8;
      const r2 = safeRadius * safeRadius;
      const plans:Courtesy[]=[];
      for (const agent of activeAgents()) {
        const dx = playerX - agent.traveler.x;
        const dz = playerZ - agent.traveler.z;
        const squared=dx*dx+dz*dz;
        if(squared>r2)continue;
        const t=agent.traveler;
        const active=replies.get(t);
        if(active?.kind==="bowing")continue;
        if(squared>.01){
          if(t.action==="bowing"||t.action==="chanting"||t.action==="spinning")continue;
          // Someone already several paces away with their back to the
          // visitor has no reason to wheel round at a silent gesture.
          if(squared>14.44&&Math.cos(t.yaw-Math.atan2(dx,dz))<-.342)continue;
          if(!withinSight(playerX,playerZ,t.x,t.z))continue;
        }
        if(place){
          const here=prayerPlace(t.x,t.z);
          if(here?.group!==place.group)continue;
          plans.push(respond(agent,here.focus.x,here.focus.z,"bowing"));
          t.statusTag="随喜合十";
        }else plans.push(respond(agent,playerX,playerZ,"bowing"));
      }
      stagger(plans);
      return plans.length;
    },

    receiveBlessingTarget(playerX: number, playerZ: number,id?:string): CoPresenceTraveler | null {
      const agents = activeAgents();
      if (agents.length === 0) return null;
      const px = Number.isFinite(playerX) ? playerX : 0;
      const pz = Number.isFinite(playerZ) ? playerZ : 0;
      let best: SimAgentInternal | null = null;
      let bestD2 = Infinity;
      for (const agent of agents) {
        if(id&&agent.traveler.id!==id)continue;
        const dx = agent.traveler.x - px;
        const dz = agent.traveler.z - pz;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestD2) {
          bestD2 = d2;
          best = agent;
        }
      }
      if (!best) return null;
      best.traveler.lastBlessingAtMs = lastNowMs;
      respond(best,px,pz,"greeting");
      return best.traveler;
    },
  };
}
