import {it,expect} from "vitest";
import {OpenWorldNavGrid,sampleGroundElevation} from "../../src/world/navGrid";
import {WILLOW_DECK,RIVER_MAX_Z} from "../../src/world/worldLayout";
import {Model} from "../../src/scene/atelier/studio";
import {mooring,pierFloor} from "../../src/scene/atelier/pier";
import {finish as F} from "../../src/scene/atelier/patina";

const deck=WILLOW_DECK;

it.each([false,true])("meets the walking plane across each fan and both mitres, distant %s",simple=>{
  const g=new Model(false,simple);
  pierFloor(g);
  let faces=0,area=0,worst=0;
  const p=g.positions;
  for(let i=0;i<g.index.length;i+=3){
    const a=3*g.index[i],b=3*g.index[i+1],c=3*g.index[i+2];
    if(g.surface[a+2]!==F.fanStone)continue;
    const plan=(p[b+2]-p[a+2])*(p[c]-p[a])-(p[c+2]-p[a+2])*(p[b]-p[a]);
    if(plan<=0)throw Error("inverted stone");
    area+=plan*.5;
    faces++;
    for(const k of [a,b,c,-1]){
      const read=(n:number)=>k<0?(p[a+n]+p[b+n]+p[c+n])/3:p[k+n];
      const y=sampleGroundElevation(read(0)+deck.x,deck.z+read(2));
      worst=Math.max(worst,Math.abs(y-read(1)));
    }
  }
  expect(worst).toBeLessThan(.0032);
  expect(faces).toBeGreaterThan(5000);
  expect(area).toBeCloseTo(2*deck.ramp*(deck.halfWidth+deck.front+deck.z-RIVER_MAX_Z+deck.ramp),7);
});

it.each([false,true])("keeps the coiled line on the boards outside the stride, distant %s",simple=>{
  const g=new Model(false,simple);
  mooring(g);
  const grid=new OpenWorldNavGrid();
  let low=Infinity,high=-Infinity,room=Infinity,n=0;
  for(let i=0;i<g.positions.length;i+=3){
    const x=deck.x+g.positions[i],y=g.positions[i+1],z=deck.z+g.positions[i+2];
    const left=Math.floor(x),back=Math.floor(z);
    if(grid.isWalkable(x,z))throw Error("obstructed footing");
    room=Math.min(room,x-left,left+1-x,z-back,back+1-z);
    if(g.surface[i+2]!==F.hawser)continue;
    n++;low=Math.min(low,y);high=Math.max(high,y);
  }
  expect(room).toBeGreaterThan(.193);
  expect(n).toBeGreaterThan(109);
  expect(low).toBeGreaterThan(.277);
  expect(low).toBeLessThan(.282);
  expect(high).toBeLessThan(.314);
});
