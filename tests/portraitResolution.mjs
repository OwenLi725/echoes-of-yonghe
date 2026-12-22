import {visit} from "./compiledCourt.mjs";
import {join} from "node:path";
import {writeFileSync} from "node:fs";
import assert from "node:assert/strict";
// Compare every pixel of the live paper with its multisampled target.
// Check the joins even when the phone is narrower than one sheet.
await visit("portraitResolution","1260,391,320,568,844",async({p,width,touch,dir,wait,shot})=>{
 await p.keyboard.press("g");await p.locator(".gp-photo canvas[data-ready]").waitFor({timeout:14042});
 await wait(337);await shot("open");
 const data=await p.evaluate(async()=>{
  const s=window.__yongheSanctuary.stage,g=s.party,live=s.renderer.domElement;
  const c=g.view.canvas;
  const timings=[],frames=[];
  let previous=0;
  let t0=performance.now();
  const draw=g.plate.draw.bind(g.plate);
  g.plate.draw=(...args)=>{
    const start=performance.now();draw(...args);
    timings.push(performance.now()-start);
  };
  await new Promise(resolve=>{
    const report=t=>{
      if(previous)frames.push(t-previous);previous=t;
      if(t-t0<3734)requestAnimationFrame(report);else resolve();
    };requestAnimationFrame(report)
  });
  const canvas=document.createElement("canvas");
  canvas.width=c.width;canvas.height=c.height;
  g.plate.print(s.renderer,canvas);
  const bytes=v=>v.getContext("2d").getImageData(0,0,v.width,v.height).data;
  const left=bytes(c),right=bytes(canvas);
  let dark=0,square=0,all=0,max=0,different=0;
  for(let i=0;i<left.length;i+=4){
    let delta=0;
    for(let k=i;k<i+3;k++){
      const d=Math.abs(right[k]-left[k]);delta+=d;square+=d*d;
    }
    if(left[i+3]<255)dark++;
    if(delta>6)different++;
    max=Math.max(max,delta);all+=delta;
  }
  const stat=values=>{
    values.sort((a,b)=>a-b);
    const at=i=>Number(values[Math.floor((values.length-1)*i)].toFixed(3));
    return [at(.5),at(.95),at(1)];
  };
  return {screen:[live.width,live.height],paper:[c.width,c.height],
   frames:frames.length,draws:timings.length,callback:stat(frames),paint:stat(timings),
   dark,rms:+Math.sqrt(square/(left.length*.75)).toFixed(3),mean:+(all/(left.length*.75)).toFixed(3),max,different};
 });
 console.log(width,JSON.stringify(data));
 writeFileSync(join(dir,width+"-frame.json"),JSON.stringify(data));
 assert.equal(data.dark,0);
 assert.equal(data.max,0);
 assert.deepEqual(data.paper,[1152,720]);
 assert(data.frames>50&&data.draws>25);
 await p.keyboard.press("Escape");
});
