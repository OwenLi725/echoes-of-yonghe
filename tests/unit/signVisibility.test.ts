import {expect,it} from "vitest";
import {BoxGeometry,Group} from "three";
import {mergeGeometries} from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {SignVisibility} from "../../src/scene/atelier/signVisibility";

it("keeps paint, relief and supporting timbers attached to the same building in a shared batch",()=>{
  const boards=new SignVisibility();
  const court=new Group(),door=new Group(),wing=new Group();
  court.add(door);
  boards.register(door,"gate","inside");
  boards.register(wing,"side");
  const parts=Array.from({length:6},()=>new BoxGeometry());
  boards.bind("gate",parts[1],parts[4]);
  boards.bind("inside",parts[5]);
  boards.bind("side",parts[3]);
  const batch=boards.batch(mergeGeometries(parts),parts);
  const buffer=batch.index!,complete=buffer.array.slice();
  function visible(){
    boards.update();
    const end=Math.min(buffer.count,batch.drawRange.count);
    const labels=new Set<number>();
    for(let i=0;i<end;i++)labels.add(Math.floor(buffer.getX(i)/24));
    for(let i=end;i<buffer.count;i++)expect(labels.has(Math.floor(buffer.getX(i)/24))).toBe(false);
    return [...labels];
  }
  expect(visible()).toEqual([0,1,2,3,4,5]);
  court.visible=false;
  expect(visible()).toEqual([0,2,3]);
  const last=buffer.version;
  for(let i=0;i<8;i++)boards.update();
  expect(buffer.version).toBe(last);
  wing.visible=false;door.visible=false;
  expect(visible()).toEqual([0,2]);
  court.visible=true;
  expect(visible()).toEqual([0,2]);
  door.visible=true;
  expect(visible()).toEqual([0,1,2,4,5]);
  wing.visible=true;
  expect(visible()).toEqual([0,1,2,3,4,5]);
  expect(buffer.array).toEqual(complete);
  expect(()=>boards.bind("missing",parts[1])).toThrow();
  for(const geo of [batch,...parts])geo.dispose();
});
