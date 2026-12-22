import { expect, test } from "vitest";
import { ArrivalPositions } from "../../src/world/arrivalPositions";
import {OpenWorldNavGrid,sampleGroundElevation} from "../../src/world/navGrid";
import { SCENIC_ZONES, VISITOR_ARRIVALS, WISHPOND_COVE, WORLD_SEATED_MONKS } from "../../src/world/worldLayout";

const guest = (id: string, entry = 0, source: "broadcast" | "sim" = "broadcast") => {
  const { x, z } = VISITOR_ARRIVALS[entry];
  return { peer: { id, x, z, source } };
};

test("idle companions keep their places as people join, walk out, and rejoin", () => {
  const seats = new ArrivalPositions();
  const list = "dfegcba".split("").map(id => guest(id));
  const before = new Map(seats.update(list, 0, 47.5));
  expect(new Set(before.values()).size).toBe(7);
  const stationary = list.filter(({ peer }) => !["a", "e"].includes(peer.id)).reverse();
  const change = seats.update([guest("z"), ...stationary, guest("x")], 0, 47.5);
  for (const { peer } of stationary) expect(change.get(peer.id)).toBe(before.get(peer.id));
  expect(change.has("a")).toBe(false);
  expect(change.get("x")).toBe(before.get("a"));
  expect(change.get("z")).toBe(before.get("e"));
  const one = seats.update([guest("g")], 0, 0);
  expect(one.get("g")).toBe(before.get("g"));
  expect(seats.update([], 0, 0).size).toBe(0);
  expect(seats.update([guest("g")], 0, 0).size).toBe(0);
});

test("a new entrance cancels old reservations and never displaces a virtual walker", () => {
  const seats = new ArrivalPositions();
  for (const [i, entry] of VISITOR_ARRIVALS.entries()) {
    const people = [guest("a", i), guest("b", i, "sim")];
    const snapshot = structuredClone(people);
    const positions = seats.update(people, entry.x, entry.z);
    expect(positions.size).toBe(1);
    expect(positions.get("a")).toBe(entry.spots[0]);
    expect(people).toEqual(snapshot);
  }
  expect(seats.update([guest("a", 0, "sim")], 0, 47.5).size).toBe(0);
});

test("every map landing leaves seven separate, reachable places outside the sitting monks",()=>{
  const grid=new OpenWorldNavGrid();
  const expected=[...Object.values(SCENIC_ZONES).map(z=>[z.spawnX,z.spawnZ]),[0,-36],[WISHPOND_COVE.standX,WISHPOND_COVE.standZ]];
  const keys=new Set(VISITOR_ARRIVALS.map(e=>e.x+"/"+e.z));
  expect(keys.size).toBe(expected.length);
  for(const [x,z]of expected)expect(keys.has(x+"/"+z)).toBe(true);
  for(const [i,{x,z,spots}]of VISITOR_ARRIVALS.entries()){
    const places=new ArrivalPositions();
    const party="abcdefg".split("").map(key=>guest(key,i));
    const seated=places.update(party,x,z);
    expect(seated.size).toBe(7);
    const group=[{x,z}];
    for(const {peer}of party){
      const p=places.target(peer);
      const mark=seated.get(peer.id)!;
      expect(p.x).toBe(x+mark[0]);
      expect(p.z).toBe(z+mark[1]);
      expect(grid.isWalkable(p.x,p.z)&&grid.hasLineOfSight(x,z,p.x,p.z)).toBe(true);
      expect(Math.abs(sampleGroundElevation(x,z)-sampleGroundElevation(p.x,p.z))).toBeLessThan(.26);
      for(const q of group)expect(Math.hypot(p.x-q.x,p.z-q.z)).toBeGreaterThan(1.138);
      for(const q of WORLD_SEATED_MONKS)expect(Math.hypot(p.x-q.x,p.z-q.z)).toBeGreaterThan(1.237);
      group.push(p);
    }
    expect(new Set<readonly [number,number]>(spots).size).toBe(7);
  }
});

test("walkers leave immediately and come back from opposite sides without walking through the line",()=>{
  const group="abcdefg".split("").map(id=>guest(id));
  const {x,z,spots}=VISITOR_ARRIVALS[0];
  const seats=new ArrivalPositions();
  seats.update(group,x,z);
  const leaving=group.map(({peer},i)=>({peer:{...peer,action:i<2?"walking" as const:"still" as const}}));
  const inMotion=seats.update(leaving,x,z);
  expect(inMotion.size).toBe(5);
  for(const {peer}of leaving.slice(0,2)){
    expect(seats.rank(peer)).toBe(0);
    expect(seats.target(peer)).toBe(peer);
  }
  const returned=seats.update(group,x,z,id=>({x:x+(id==="a"?1.94:-1.64),z}));
  expect(returned.get("a")).toBe(spots[1]);
  expect(returned.get("b")).toBe(spots[0]);
  for(let i=2;i<7;i++)expect(returned.get(group[i].peer.id)).toBe(spots[i]);
  seats.update([],x,z);
  const fresh=seats.update(group,x,z,()=>({x:0,z:47.5}));
  expect(fresh.get("a")).toBe(spots[0]);
  expect(fresh.get("b")).toBe(spots[1]);
});

test("the waterside crossing uses the open aisle without changing network poses or a later visitor",()=>{
  const bank=WISHPOND_COVE;
  const entry=VISITOR_ARRIVALS.findIndex(e=>e.x===bank.standX);
  const seats=new ArrivalPositions(),party="abcdefg".split("").map(id=>guest(id,entry));
  const before=seats.update(party,bank.standX,bank.standZ);
  const mark=before.get("a")!;
  const walker={...party[0].peer,x:bank.standX-.09,action:"walking" as const};
  const real={...walker};
  seats.update([{peer:walker},...party.slice(1)],bank.standX,bank.standZ);
  expect(seats.target(walker).x).toBe(bank.standX+mark[0]);
  expect(seats.target(walker).z).toBeGreaterThan(bank.standZ+1);
  expect(walker).toEqual(real);
  seats.update([],bank.standX,bank.standZ);
  expect(seats.target(walker)).toBe(walker);
  seats.update([{peer:walker}],bank.standX,bank.standZ);
  expect(seats.target(walker)).toBe(walker);
});
