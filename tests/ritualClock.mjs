// Exercise the real dialog buttons and animation frames under controlled
// foreground intervals and a hidden-page interruption. No render metrics
// come from the simulated clock.
import {visit} from "./compiledCourt.mjs";
import {writeFileSync} from "node:fs";
import{join} from"node:path";
import assert from "node:assert/strict";
await visit("breaths","1260,391,568",async({p,width,dir})=>{
 const results=[];
 for(const hz of [4,5,7,10,15,24,60,144]){
   const sample=await p.evaluate(hz=>{
    const g=window.__yongheSanctuary,read=()=>g.snapshot();
    g.setCoPresenceMode("solo");
    const previous=read();
    let now=performance.now(),paused=false,id=900000;
    const queue=new Map(),normal=window.requestAnimationFrame,stop=window.cancelAnimationFrame;
    const nowDescriptor=Object.getOwnPropertyDescriptor(performance,"now");
    const hidden=Object.getOwnPropertyDescriptor(document,"hidden");
    const restore=(o,k,d)=>{if(d)Object.defineProperty(o,k,d);else delete o[k]};
    const seen=s=>document.querySelector("dialog[open] "+s);
    const hide=flag=>{paused=flag;document.dispatchEvent(new Event("visibilitychange"))};
    const step=(ms=1000/hz)=>{
      now+=ms;
      const frame=Array.from(queue.values());
      queue.clear();
      for(const draw of frame)draw(now);
    };
    const until=(fn,seconds=25)=>{
      const start=now;while(!fn()&&now-start<seconds*1000)step();
      if(!fn())throw Error("Stalled during "+hz+" Hz at "+(seen(".tea-main")?.textContent||seen("[data-advance]")?.textContent||"none"));
      return (now-start)/1000;
    };
    const switchPage=()=>{
      hide(true);for(let n=0;n<3*hz;n++)step();
      step(5555);hide(false);
    };
    const inc=()=>seen("[data-advance]");
    try{
      Object.defineProperty(performance,"now",{configurable:true,value:()=>now});
      Object.defineProperty(document,"hidden",{configurable:true,get:()=>paused});
      window.requestAnimationFrame=cb=>{queue.set(++id,cb);return id};
      window.cancelAnimationFrame=k=>{if(!queue.delete(k))stop.call(window,k)};
      g.teleportTo(30.5,38.5);
      g.openStationDialog("tea_ritual");
      const button=seen(".tea-main"),level=()=>+seen(".tea-mark [role=progressbar]").getAttribute("aria-valuenow");
      button.click();button.click();button.click();
      const pour=until(()=>level()>=16);
      const mark=level();switchPage();const after=level();
      const cup=pour+until(()=>!button.disabled);
      let drink=0;
      for(let i=0;i<3;i++){
        button.click();
        drink+=until(()=>!button.disabled);
      }
      step();seen(".tea-leave").click();
      g.teleportTo(2.6,-13.6);
      g.openStationDialog("incense");
      const ready=()=>inc().closest("dialog").dataset.ready==="true";
      let light=0,steps=0,parked=false;
      while(read().incenseLitCount===previous.incenseLitCount&&steps<7){
        inc().click();steps++;
        if(steps===1){
          step();light+=1/hz;
          const state=inc().style.getPropertyValue("--of-progress");
          switchPage();
          parked=state===inc().style.getPropertyValue("--of-progress")&&!ready();
        }
        light+=until(ready,12);
      }
      const result=read();seen("[data-exit]").click();
      return {hz,mark,after,parked,cup,drink,light,steps,tea:result.teaBrewCount-previous.teaBrewCount,bow:result.incenseLitCount-previous.incenseLitCount};
    }finally{
      if(paused)hide(false);
      restore(performance,"now",nowDescriptor);restore(document,"hidden",hidden);
      window.requestAnimationFrame=normal;window.cancelAnimationFrame=stop;
    }
   },hz);
   results.push(sample);
   await p.waitForTimeout(213);
 }
 writeFileSync(join(dir,width+"-pace.json"),JSON.stringify(results));
 console.log("Tea & offering",width,results.map(a=>[a.hz,a.mark,a.after,+a.parked,...[a.cup,a.drink,a.light].map(d=>Math.round(d*100)/100),a.steps,a.tea,a.bow].join(",")).join(" "));
 const base=results.at(-1);
 assert.deepEqual(results.filter(a=>a.mark!==a.after||!a.parked||a.steps!==6||a.tea!==1||a.bow!==1||
   Math.abs(a.cup-base.cup)>.46||Math.abs(a.drink-base.drink)>3.15/a.hz+.08||
   Math.abs(a.light-base.light)>6.15/a.hz+.08),[]);
});
