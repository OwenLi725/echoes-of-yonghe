// Each light is attached to work starting in the real scene. A stalled
// module must retain a plain link that does not need JavaScript.
const stages={
  gardens:"正在铺展庭院",
  halls:"正在描绘亭台楼阁",
  images:"正在雕琢佛像",
  visitors:"正在整理游人衣饰",
  lights:"正在调和光影"
};
export type ArrivalStage=keyof typeof stages;
export type ConstructionStep=(stage?:ArrivalStage)=>Promise<void>;

export function arrival():ConstructionStep {
  const painting=document.getElementById("arrival");
  const label=painting?.querySelector("small");
  const steps=painting?.querySelectorAll<HTMLElement>(".ys-entry-stages i");
  const retry=document.getElementById("arrival-retry");
  let lit=0,checkpoint=0,building=true;
  return async(stage?:ArrivalStage)=>{
    if(stage&&label&&steps){
      label.textContent=stages[stage];
      const count=Object.keys(stages).indexOf(stage)+2;
      while(lit<count&&lit<steps.length)steps[lit++].dataset.lit="";
      for(const animation of retry?.getAnimations()??[])animation.currentTime=0;
    }
    if(stage==="visitors")building=false;
    if(document.hidden||!stage&&performance.now()-checkpoint<35)return;
    // Yield between groups of roofs, rooms and sculptures. The painting
    // continues on the compositor even where a single large cast takes time.
    // The timer fallback must also work in an offline file.
    const scheduler=(globalThis as typeof globalThis&{scheduler?:{yield?:()=>Promise<void>}}).scheduler;
    // Boosted scheduler continuations can outrun incoming worker messages.
    // Let the ordinary task queue deliver each cast while roofs are built.
    if(!building&&scheduler?.yield)await scheduler.yield();
    else await new Promise<void>(resolve=>setTimeout(resolve,0));
    checkpoint=performance.now();
  };
}
