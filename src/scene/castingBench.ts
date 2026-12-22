import type {GroveOrder,EvergreenOrder,GardenParcel} from "./atelier/groveOrder";
import {openCasting,type Casting,type Figure} from "./carvingOrder";

// Only the checked standalone assembler supplies a private copy of the
// production worker. No public page field or text box supplies its source.
type Bundle=ImportMeta&{readonly yongheCasting?:string};

const key=(name:Figure,detail:number)=>name+"@"+detail;

// Begin while the same page is making the courtyard. Never make a visitor
// wait for the worker. A missing, blocked or late piece uses the identical
// synchronous carving routine, including low-core and restricted hosts.
export class CastingBench{
  private worker?:Worker;
  private readonly ready=new Map<string,Casting>();
  private readonly taken=new Set<string>();
  private localURL?:string;
  private garden?:GroveOrder;
  private greenery?:EvergreenOrder;
  constructor(){
    if(typeof Worker==="undefined"||typeof document==="undefined"||navigator.hardwareConcurrency<4)return;
    try{
      const source=(import.meta as Bundle).yongheCasting;
      if(source){
        this.localURL=URL.createObjectURL(new Blob([source],{type:"text/javascript"}));
        // The file embeds the complete IIFE. It has no module imports.
        this.worker=new Worker(this.localURL);
      }else if(location.protocol!=="file:"&&document.querySelector("script[type=module][src]")){
        this.worker=new Worker(new URL("./castingWorker.ts",import.meta.url),{type:"module"});
      }else return;
      const worker=this.worker;
      worker.onmessage=(event:MessageEvent<Casting|GardenParcel|null>)=>{
        // A terminated script may already have queued messages on the
        // main thread. A stopped bench must never be refilled.
        if(this.worker!==worker)return;
        const item=event.data;
        if(!item){this.stop();return}
        if("grove" in item){
          if(!this.taken.has(item.grove)){
            if(item.grove==="yulan")this.garden=item;
            else this.greenery=item;
          }
          return;
        }
        const id=key(item.name,item.detail);
        if(!this.taken.has(id))this.ready.set(id,item);
      };
      worker.onerror=event=>{event.preventDefault();this.stop()};
      // In some browsers setting onmessageerror only creates an
      // expando. Listen on EventTarget for an unreadable transfer.
      worker.addEventListener("messageerror",()=>this.stop());
    }catch{this.stop()}
  }
  take(name:Figure,detail:number){
    const id=key(name,detail),item=this.ready.get(id);
    this.taken.add(id);
    if(!item)return;
    this.ready.delete(id);
    return openCasting(item);
  }
  takeEvergreens(){
    this.taken.add("evergreen");
    const result=this.greenery;
    this.greenery=undefined;
    return result;
  }
  takeGarden(){
    this.taken.add("yulan");
    const result=this.garden;
    this.garden=undefined;
    return result;
  }
  private stop(){
    this.worker?.terminate();
    this.worker=undefined;
    if(this.localURL)URL.revokeObjectURL(this.localURL);
    this.localURL=undefined;
  }
  dispose(){
    this.stop();
    this.garden=undefined;
    this.greenery=undefined;
    this.ready.clear();
    this.taken.clear();
  }
}
