import {describe,expect,it} from "vitest";
import {LUTE,STRING_IDS,STRING_HZ,LuteBook,pointOnWire,Sweep,song,phrase} from "../../src/rituals/lute";
import {luteSamples} from "../../src/audio/pearLute";
import {OpenWorldNavGrid} from "../../src/world/navGrid";
import {WORLD_STATIONS} from "../../src/world/worldLayout";
import {frames} from "../../src/scene/ritualView";
import {HANGINGS} from "../../src/world/gatePlan";

describe("Yonghemen, four strings",()=>{
  it("fits the painted silk and keeps the instrument in front of the wall",()=>{
    for(const art of HANGINGS){
      const view=frames[art.id];
      expect(view.to[0]).toBe(art.x);
      expect(Math.abs(view.to[2]-art.z)).toBeLessThan(.05);
      expect(Math.abs(view.from[0])).toBeLessThan(Math.abs(view.to[0]));
    }
    for(const h of [LUTE.bridge,.4,.622,LUTE.nut]){
      const wires=STRING_IDS.map(i=>pointOnWire(i,h));
      for(let i=1;i<4;i++)expect(wires[i-1][2]-wires[i][2]).toBeGreaterThan(.018);
    }
    const grid=new OpenWorldNavGrid();
    const sites=WORLD_STATIONS.filter(s=>s.kind==="welcoming");
    expect(sites).toHaveLength(3);
    for(const {x,z} of sites)expect(grid.findPath(0,47.5,x,z).length).toBeGreaterThan(0);
  });
  it("plays each crossed course in order even on a very fast drag",()=>{
    const hits:number[]=[];
    const sweep=new Sweep((n,force)=>{
      expect(force).toBeLessThanOrEqual(1);expect(force).toBeGreaterThan(.43);hits.push(n)
    });
    sweep.pass(-87,0);sweep.pass(-3,11);sweep.pass(12,17);
    expect(hits).toEqual([0,1,2,3]);
    sweep.pass(3.39,52);sweep.pass(3.15,64);sweep.pass(0,70);
    expect(hits).toEqual([0,1,2,3,3,2,1,0]);
    sweep.pass(null,80);sweep.pass(2,110);
    expect(hits.at(-1)).toBe(2);
  });
  it("picks up an interrupted phrase without prompting a start-over",()=>{
    const book=new LuteBook();
    let now=0;
    for(const i of [0,1,2,0,1,2,1,2] as const)expect(book.strike(i,now+=124,.7)).toBe(false);
    expect(book.matching).toBe(0);
    for(const n of phrase()){
      const ok=book.strike(n.string,now+n.at+190,n.power);
      expect(ok).toBe(n.at===2810);
    }
    expect(book.matching).toBe(song.length);
    book.clear();expect(book.notes).toHaveLength(0);
    for(let j=0;j<94;j++)book.strike(0,j*306,.52);
    expect(book.notes.length).toBe(32);
    expect(book.notes[0].at).toBe(0);
    expect(book.notes[31].at).toBe(31*306);
    book.strike(1,120000,.83);book.strike(2,120001,.31);
    expect(book.notes[31].at-book.notes[30].at).toBe(1);
    expect(book.notes[30].at-book.notes[29].at).toBe(1370);
  });
  it("rings at the measured open-string pitches, starts promptly and decays cleanly",()=>{
    for(const [j,hz] of STRING_HZ.entries()){
      const rate=44100;
      const pcm=luteSamples(STRING_IDS[j],rate,j%2===0);
      const energy=(f:number)=>{
        let r=0,s=0;
        for(let n=921;n<22600;n++){
          const a=n*f*2*Math.PI/rate;
          r+=pcm[n]*Math.cos(a);s+=pcm[n]*Math.sin(a);
        }
        return Math.hypot(r,s);
      };
      expect(energy(hz)).toBeGreaterThan(5*Math.max(energy(hz+5),energy(hz-5)));
      expect(pcm.findIndex(v=>v>.01||v<-.01)).toBeLessThan(92);
      expect(Math.max(...pcm.slice(0,5000))).toBeLessThan(.421);
      expect(Math.max(...pcm.slice(-400))).toBeLessThan(.0015);
      expect(pcm.every(Number.isFinite)).toBeTruthy();
    }
  });
});
