// Sample the rendered frame at the lacquer. A narrow bright line can
// light the entire table for one frame when the bloom pass sees it.
import assert from "node:assert/strict";
import {visit}from "./compiledCourt.mjs";

await visit("stringLight","1392,391,568",async({p,width,wait})=>{
  await p.keyboard.press("q");
  await p.locator(".yw-willow[open]").waitFor();
  await wait(321);
  const rows=await p.evaluate(()=>{
    const s=window.__yongheSanctuary.stage,view=s.cinema.visit,r=s.renderer;
    const advance=s.tick.bind(s);s.tick=()=>{};
    const pp=s.postProcessing,finish=pp.render.bind(pp);pp.render=()=>{};
    const c=s.camera,output=document.createElement("canvas");
    output.width=240;output.height=135;
    const ctx=output.getContext("2d",{willReadFrequently:true});
    const {bench}=view;
    function measure(light,reduced,repeat){
      view.index=light;view.revision++;view.reduced=reduced;
      view.step=undefined;
      advance(.026);
      const root=bench.root.position,z=bench.table.position.z;
      // Use the same angle and magnification on phones and desktop.
      c.position.set(root.x+.194,root.y+1.069,root.z+z+.227);
      c.lookAt(root.x+.138,root.y+.77,root.z+z-.011);
      c.fov=35.226;c.aspect=16/9;c.near=.042;
      c.updateProjectionMatrix();c.updateMatrixWorld(true);
      bench.instrument.clear();
      let previous,original;
      let swing=0,local=0,colour=0,spread=0,tail=0;
      const keys=repeat?[2,2,6,6,6,5,4,3,2,1,0]:[2];
      for(let frame=0;frame<(repeat?82:40);frame++){
        if(frame>0&&(frame-1)%6===0){
          const index=keys[(frame-1)/6];
          if(index!==undefined)view.sound({index,u:.694,level:.558});
        }
        view.advance(1/60);
        bench.light(view.reflected);
        finish(0,0,.385,false);
        ctx.drawImage(r.domElement,0,0,output.width,output.height);
        const pixels=ctx.getImageData(0,0,output.width,output.height).data;
        if(!original)original=pixels;
        if(previous){
          let delta=0,area=0,lit=0,chroma=0;
          for(let i=0;i<pixels.length;i+=4){
            const dy=.299*(pixels[i]-previous[i])+.587*(pixels[i+1]-previous[i+1])+.114*(pixels[i+2]-previous[i+2]);
            delta+=Math.abs(dy);
            if(Math.abs(dy)>12)area++;
            if(pixels[i]-original[i]>18)lit++;
            if(pixels[i]-pixels[i+1]-original[i]+original[i+1]>7)chroma++;
          }
          swing=Math.max(swing,delta*4/pixels.length);
          local=Math.max(local,area);
          colour=Math.max(colour,chroma);
          spread=Math.max(spread,lit);
          tail=lit;
        }
        previous=pixels;
      }
      return {light,reduced,repeat,swing:+swing.toFixed(3),local,colour,spread,tail};
    }
    const rows=[0,1,2].map(n=>measure(n,false,false));
    rows.push(measure(1,true,false),measure(2,false,true));
    return rows;
  });
  for(const item of rows){
    const label=width+" "+JSON.stringify(item),{reduced,repeat}=item;
    assert(item.colour>80,label);
    // Keep a visible response even with bloom unavailable. During one
    // pluck less than one fifth of the close-up should change by 12
    // luma levels at once. Successive notes can overlap.
    assert(item.swing<(reduced?1.4:repeat?14.5:9),label);
    assert(item.local<(reduced?850:repeat?9000:6150),label);
    if(!repeat&&!reduced)assert(item.spread>item.tail+68,label);
    console.log(label);
  }
  assert.equal(rows.length,5);
});
