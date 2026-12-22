import {describe,expect,it} from "vitest";
import {StarDial,advance,locate,dipper,bands,edges,bandOf,arc,nudge,tooth} from "../../src/rituals/sevenStars";
import {createDefaultWorldState,unlockDiscovery,sanitizeWorldState} from "../../src/state/sanctuaryStore";
import {formatUnlockReason} from "../../src/rituals/keepsakeCatalog";

describe("Tianji instrument",()=>{
  it("places every seat at its J2000 position and clear of the dividing wires",()=>{
    // Degrees. See the asset notes for RA, declination and design references.
    const catalogue=[[165.932,61.751],[165.46,56.382],[178.458,53.695],[183.856,57.033],[193.507,55.96],[200.981,54.925],[206.885,49.313]];
    const degree=Math.PI/180,b0=56*degree,scale=.694/13.762923816975752;
    expect(dipper.map(p=>p.name)).toEqual(["天枢","天璇","天玑","天权","玉衡","开阳","摇光"]);
    for(const [i,[a,b]] of catalogue.entries()){
      const pin=dipper[i];
      const u=(a-186)*degree,v=b*degree;
      const x=1.9-Math.sin(u)*Math.cos(v)/degree;
      const y=3.05-(Math.cos(b0)*Math.sin(v)-Math.sin(b0)*Math.cos(v)*Math.cos(u))/degree;
      expect(Math.abs(pin.x-(x*Math.cos(.78)-y*Math.sin(.78))*scale)).toBeLessThan(.00011);
      expect(Math.abs(pin.z-(y*Math.cos(.78)+x*Math.sin(.78))*scale)).toBeLessThan(.00011);
      for(let j=0;j<12;j++){
        const at=locate(pin,j);
        const r=Math.hypot(at.x,at.z);
        expect(bandOf(r)).toEqual(pin.band);
        expect(r-edges[pin.band]).toBeGreaterThan(.066);
        expect(edges[pin.band+1]-r).toBeGreaterThan(.066);
      }
    }
    for(const r of [-1,0,.081,.774,Infinity,NaN])expect(bandOf(r)).toBeNull();
  });

  it("takes the short way across the seam and cancels an interrupted drag",()=>{
    const p=(n:number)=>({x:Math.cos(tooth*n)*.366,z:Math.sin(tooth*n)*.366});
    expect(advance(p(-5.9),p(5.85))).toBeCloseTo(-.25);
    expect(advance(p(5.9),p(-5.2))).toBeCloseTo(.9);
    expect(nudge(6)).toEqual(6);
    const dial=new StarDial();
    dial.drag(12);
    expect(dial.angle(2)).toBe(12);
    expect(dial.count).toBe(0);
    dial.cancel();
    expect(dial.settle()).toBe(false);
    expect(dial.angle(2)).toBe(4);
    dial.drag(NaN);
    expect(dial.move(Infinity)).toBe(false);
    expect(dial.position).toEqual([2,-3,4]);
    expect(dial.settle(12.497)).toBe(true);
    expect(dial.count).toBe(3);
    expect(dial.choose(2)).toBe(false);
    expect(dial.selected).toBe(1);
  });

  it("lets visitors choose any order and works after thousands of turns",()=>{
    const dial=new StarDial(true);
    expect(dial.count).toBe(7);
    const played=new Set<string>();
    for(let i=0;i<6;i++){
      dial.reset();
      played.add(dial.position.join());
      expect(dial.solved).toBe(false);
      expect(dial.count).toBe(0);
      for(const band of [1,0,2] as const){
        expect(dial.choose(band)).toBe(true);
        const by=nudge(dial.position[band]);
        expect(Math.abs(by)).toBeLessThanOrEqual(5);
        expect(arc(by+dial.angle(band))).toBe(0);
        expect(dial.move(by+12000*(i-3))).toBe(true);
      }
      expect(dial.count).toBe(7);
      expect(bands.every(j=>dial.locked(j))).toBe(true);
    }
    expect(played.size).toBe(6);
  });

  it("preserves the discovery and its original reward across saves",()=>{
    const w=createDefaultWorldState();
    const start=w.merit;
    w.studio.xiexiuUnlocked=true;
    w.studio.xiexiuUnlockReason="在天机阁拼出北斗七星";
    expect(unlockDiscovery(w,"dipper",Date.now()).unlocked).toBe(true);
    const restored=sanitizeWorldState(JSON.parse(JSON.stringify(w)),Date.now());
    expect(restored.merit).toBe(start+7);
    expect(restored.studio.xiexiuUnlocked).toBe(true);
    expect(formatUnlockReason("xiexiu",restored.studio.xiexiuUnlockReason,true)).toMatch(/Dipper/i);
    expect(unlockDiscovery(restored,"dipper",Date.now()).unlocked).toBe(false);
    expect(restored.merit).toBe(start+7);
  });
});
