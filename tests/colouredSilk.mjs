// Sample real pixels at fixed distances. The two exposures differ only
// in the presence of the people and cats. The street, camera, sky,
// skinning, weather and post-processing all use the compiled build.
import assert from "node:assert/strict";
import {visit}from "./compiledCourt.mjs";

await visit("streetColour","1412,391,568",async({p,width,wait,shot})=>{
  await p.keyboard.press("b");
  await p.locator("dialog.ev-sky[open]").waitFor();
  await wait(367);
  const rows=await p.evaluate(()=>{
    const s=window.__yongheSanctuary.stage,visit=s.cinema.visit,r=s.renderer;
    const advance=s.tick.bind(s);s.tick=()=>{};
    const pp=s.postProcessing,finish=pp.render.bind(pp);pp.render=()=>{};
    const c=s.camera,output=document.createElement("canvas");
    const ctx=output.getContext("2d",{willReadFrequently:true});
    const rows=[];
    visit.look(6);visit.advance=()=>{};
    const measure=(meters,light)=>{
      visit.sky=light;visit.revision++;advance(.03);
      const n=s.npcs.find(n=>n.def.id==="monk_qingfeng_court"),cat=s.cats.find(n=>n.def.id==="xuanmo");
      const pair=[n.rig,cat.rig];
      for(const npc of s.npcs)npc.rig.group.visible=false;
      for(const pet of s.cats)pet.rig.group.visible=false;
      for(const [index,rig] of pair.entries()){
        rig.group.position.set(4.5+(index?-.717:.67),.008,-10.744);
        rig.group.rotation.y=Math.PI+(index?-.283:.176);
        rig.onPaving(s.arch.studio.treads);
      }
      cat.rig.animate(1,0,false,.04,true);
      c.position.set(4.5,.93+.471*meters,-10.744-Math.sqrt(1-.471**2)*meters);
      c.lookAt(4.5,.93,-10.744);
      c.fov=360/Math.PI*Math.atan(Math.max(1.59,1.75/c.aspect)/meters);
      c.updateProjectionMatrix();c.updateMatrixWorld(true);
      const expose=(on)=>{
        for(const rig of pair)rig.group.visible=on;
        finish(0,0,0);
        output.width=r.domElement.width;output.height=r.domElement.height;
        ctx.drawImage(r.domElement,0,0);
        return ctx.getImageData(0,0,output.width,output.height).data;
      };
      const blank=expose(false),a=expose(true);
      const w=output.width,h=output.height;
      const stats=[[],[]],swatch=[[],[]];
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const j=(w*y+x)*4;
        const far=Math.max(Math.abs(a[j]-blank[j]),Math.abs(a[j+1]-blank[j+1]),Math.abs(a[j+2]-blank[j+2]));
        if(far<14)continue;
        const k=x<w*.5?0:1;
        stats[k].push(.28*a[j]+.65*a[j+1]+.07*a[j+2]);
        swatch[k].push(a[j]-a[j+1]);
      }
      const result=[light,meters];
      for(const [i,t] of stats.entries()){
        t.sort((a,b)=>a-b);swatch[i].sort((a,b)=>a-b);
        const at=(a,f)=>Math.round(a[Math.floor(a.length*f)]);
        result.push(t.length,at(t,.16),at(t,.84),at(swatch[i],.82));
      }
      rows.push(result);
    };
    for(let i=0;i<3;i++)for(const d of [6.9,17,29.3,36.8])measure(d,i);
    return rows;
  });
  // Snow used to bleach a distant red robe into an almost uniform
  // white. Keep a measurable red pigment, and the dark fur separate
  // from the lighter chest. Leave room for seasonal sun and resizing.
  assert.equal(rows.length,12);
  for(const a of rows){
    const [sky,d,area,dark,bright,red,fur,coat]=a;
    const label=width+" "+sky+" "+d+" "+a.join("/");
    assert(area>6000&&fur>4100,label);
    assert([dark,bright,red,coat].every(Number.isFinite),label);
    if(sky===1){
      assert(bright-dark>56,label);assert(red>=28,label);
      assert(coat<123,label);
    }
    if(sky===2){assert(red>45,label);assert(coat<112,label)}
    if(sky===0){assert(red>53,label);assert(coat<72,label)}
  }
  console.log("OK",width,rows.length,"daylight, snow and mist, coloured silk and dark fur");
});
