import {afterEach,describe,it,expect,vi} from "vitest";
import {createHash} from "node:crypto";
import type {BufferGeometry} from "three";
import {carveBronze,castingPanels} from "../../src/scene/bronzeSculpture";
import {carveBudai} from "../../src/scene/gateSculpture";
import {carveIcon,ICONS} from "../../src/scene/northSculpture";
import {DISTANCES,STANDING,standingBronze} from "../../src/scene/standingBronzes";
import {galleryFigure} from "../../src/scene/castingDistance";
import {gardenBuffers,growMagnolias,growEvergreens,type GardenParcel} from "../../src/scene/atelier/groveOrder";
import {CastingBench} from "../../src/scene/castingBench";
import {openCasting,wrapCasting,type Casting,type Figure} from "../../src/scene/carvingOrder";

function impression(g:BufferGeometry){
  const hash=createHash("sha256");
  for(const name of ["position","uv","normal","patina"]){
    const stream=g.getAttribute(name);
    hash.update(name+":"+stream.array.constructor.name+":"+stream.itemSize);
    hash.update(stream.array);
  }
  hash.update(g.index!.array.constructor.name);
  hash.update(g.index!.array);
  hash.update(JSON.stringify(g.boundingSphere));
  const panels=castingPanels(g);
  if(panels){
    hash.update(JSON.stringify(panels));
    const across=galleryFigure(g);
    hash.update(across.index!.array);
    across.dispose();
  }
  return hash.digest("hex");
}

class Kiln extends EventTarget{
  static instance:Kiln;
  stopped=false;
  constructor(){super();Kiln.instance=this}
  onmessage!:({data}:{data:Casting|GardenParcel|null})=>void;
  onerror!:(e:{preventDefault:()=>void})=>void;
  terminate(){this.stopped=true}
}
function browser(){
  vi.stubGlobal("document",{querySelector:()=>({})});
  vi.stubGlobal("location",{protocol:"http:"});
  vi.stubGlobal("navigator",{hardwareConcurrency:8});
  vi.stubGlobal("Worker",Kiln);
}
afterEach(()=>vi.unstubAllGlobals());

describe("Carving alongside the courtyard",()=>{
  it("transfers every vertex, seam, full triangle and gallery silhouette in the offline order",async()=>{
    const seen=new Map<string,string>();
    let finished=false,delivered:string[]|undefined,evergreen:string[]|undefined;
    const canopyHashes=(data:GardenParcel)=>gardenBuffers(data).map(b=>createHash("sha256").update(new Uint8Array(b)).digest("hex"));
    vi.stubGlobal("self",{postMessage:(data:Casting|GardenParcel|null,opts:{transfer:ArrayBuffer[]})=>{
      expect(finished).toBe(false);
      if(!data){finished=true;return}
      if("grove" in data){
        if(data.grove==="yulan"){
          expect(delivered).toBeUndefined();
          expect(seen.size).toBe(6);
          expect(opts.transfer.length).toBe(26);
          delivered=canopyHashes(structuredClone(data,opts));
        }else{
          expect(evergreen).toBeUndefined();
          expect(seen.size).toBe(27);
          expect(opts.transfer.length).toBe(22);
          evergreen=canopyHashes(structuredClone(data,opts));
        }
        expect(opts.transfer.every(b=>b.byteLength===0)).toBe(true);
        return;
      }
      const original=data.position;
      const copy=structuredClone(data,opts);
      expect(original.byteLength).toBe(0);
      expect(opts.transfer.every(b=>b.byteLength===0)).toBe(true);
      const g=openCasting(copy);
      seen.set(copy.name+"@"+copy.detail,impression(g));
      g.dispose();
    }});
    await import("../../src/scene/castingWorker");
    expect(finished).toBe(true);
    expect(delivered).toEqual(canopyHashes(growMagnolias()));
    expect(evergreen).toEqual(canopyHashes(growEvergreens()));
    expect(seen.size).toBe(27);
    function check(name:Figure,detail:number,g:BufferGeometry){
      const id=name+"@"+detail;
      expect(seen.get(id),id).toBe(impression(g));
      seen.delete(id);
      g.dispose();
    }
    for(const n of [-1,0,1] as const)for(const d of [1,.34])check(n,d,carveBronze(n,d));
    for(const n of ICONS)for(const d of [1,.339])check(n,d,carveIcon(n,d));
    for(const n of STANDING)for(const d of DISTANCES)check(n,d,standingBronze(n,d));
    for(const d of [1,.39])check("gate",d,carveBudai(d));
    expect(seen.size).toBe(0);
  },30000);
  it("accepts each planting once, including a late or duplicate delivery",()=>{
    browser();
    const desk=new CastingBench(),worker=Kiln.instance;
    const trees=growEvergreens();
    worker.onmessage({data:trees});
    expect(desk.takeEvergreens()).toBe(trees);
    worker.onmessage({data:trees});
    expect(desk.takeEvergreens()).toBeUndefined();
    expect(desk.takeGarden()).toBeUndefined();
    worker.onmessage({data:growMagnolias()});
    expect(desk.takeGarden()).toBeUndefined();
    desk.dispose();
    worker.onmessage({data:trees});
    expect(desk.takeEvergreens()).toBeUndefined();
  },15000);
  it("consumes only ready pieces, once, and ignores late arrivals",()=>{
    browser();
    const desk=new CastingBench(),worker=Kiln.instance;
    const g=carveBudai(.39),data=wrapCasting("gate",.39,g);
    worker.onmessage({data});
    expect(desk.take("gate",.39)?.getAttribute("position").array).toBe(data.position);
    worker.onmessage({data});
    expect(desk.take("gate",.39)).toBeUndefined();
    expect(desk.take("voice",1)).toBeUndefined();
    worker.onmessage({data:{...data,name:"voice",detail:1}});
    expect(desk.take("voice",1)).toBeUndefined();
    worker.onmessage({data:null});
    expect(worker.stopped).toBe(true);
    desk.dispose();
    g.dispose();
  });
  it("skips an unbundled file, an inline script without casting bytes and limited or blocked threads",()=>{
    browser();
    const thrown=vi.fn(function(){throw new Error("blocked")});
    vi.stubGlobal("Worker",thrown);
    vi.stubGlobal("location",{protocol:"file:"});
    expect(new CastingBench().take(0,1)).toBeUndefined();
    vi.stubGlobal("location",{protocol:"http:"});
    vi.stubGlobal("document",{querySelector:()=>null});
    expect(new CastingBench().take(0,1)).toBeUndefined();
    vi.stubGlobal("document",{querySelector:()=>({})});
    vi.stubGlobal("navigator",{hardwareConcurrency:2});
    expect(new CastingBench().take(0,1)).toBeUndefined();
    expect(thrown).not.toHaveBeenCalled();
    vi.stubGlobal("navigator",{hardwareConcurrency:12});
    expect(new CastingBench().take(0,1)).toBeUndefined();
    expect(thrown).toHaveBeenCalledOnce();
    vi.stubGlobal("Worker",undefined);
    expect(new CastingBench().take(0,1)).toBeUndefined();
  });
  it("releases the thread on either error and when a visitor leaves early",()=>{
    browser();
    for(const stop of ["error","bad message","leave"]){
      const desk=new CastingBench(),worker=Kiln.instance;
      if(stop==="error")worker.onerror({preventDefault:()=>{}});
      else if(stop==="bad message")worker.dispatchEvent(new Event("messageerror"));
      else desk.dispose();
      expect(worker.stopped).toBe(true);
      const g=carveBudai(.39);
      worker.onmessage({data:wrapCasting("gate",.39,g)});
      expect(desk.take("gate",.39)).toBeUndefined();
      g.dispose();
      expect(desk.take("gate",1)).toBeUndefined();
      desk.dispose();
    }
  });
});
