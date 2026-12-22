// The actual production draw. Compare without advancing time so the live
// foliage and moving clothes are identical in the two exposures. Also check
// the shadow draw list and the number of depth copies, including a tier change.
// Compare to separate colour draws as well as separate light-space draws.
import assert from "node:assert/strict";
import {chromium} from "playwright";
import {mkdirSync,writeFileSync} from "node:fs";
const [url="http://127.0.0.1:8820/",dir=".work/atelier/sunlight",tiers="mobile,balanced,high,mobile",
  list="winter,gate,bridge,sluice,zhao,path,incense,steps,hall,gate2,north,stupa,pass,walk2,wan,west,doors,standing,interior,apart"
]=process.argv.slice(2);
const base=new URL(url);
assert.equal(base.hostname,"127.0.0.1");
base.search="?e2e=1";
const poses={winter:[0,2.5,0],sluice:[0,15,0],zhao:[0,8.5,0],
  gate:[0,48,0],bridge:[0,18,0],path:[-4.34,3,.58],incense:[-.54,-11.3,.13],
  steps:[0,-22.8,-.215],hall:[.3,-35,.21],gate2:[1.5,-59,-.142],north:[0,-77,.03],
  stupa:[0,-106,.176],pass:[18,-114,1.41],walk2:[8,-133,.064],wan:[0,-148,.54],
  west:[1.4,-136.824,-1.53],doors:[18.47,-136.62,-1.571],standing:[24.717,-136.823,-1.571],
  interior:[26.5,-136.15,1.338],apart:[-15,-91,.42],
};
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
try{
 const p=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1,locale:"zh-CN"});
 if(process.argv.includes("--compact"))await p.addInitScript(()=>{
    const api=WebGL2RenderingContext.prototype,prior=api.getExtension;
    api.getExtension=function(id){
      return id.toLowerCase()==="webgl_multi_draw"?null:prior.call(this,id);
    };
  });
 const errors=[];
 p.on("pageerror",e=>errors.push(e.name));
 await p.route("**/assets/index-*.js",async route=>{
   const response=await route.fetch();const raw=await response.text();
   const body=raw.replace(/window\.__yongheSanctuary=\{residentFrames:\(\)=>(\w+)\.residentFrames\(/,"window.__yongheSanctuary={stage:$1,residentFrames:()=>$1.residentFrames(");
   if(body===raw)throw Error("missing stage");
   await route.fulfill({response,body});
 });
 p.on("console",m=>{if((m.type()==="error"||m.type()==="warning")&&/WebGL|GL_INVALID|shader|TypeError|THREE|Error/.test(m.text())){errors.push("GL");if(errors.length<=4)console.log("Rendering error",m.text().split("?")[0].slice(0,152))}})
 await p.goto(base.href);
 await p.waitForFunction(()=>window.__yongheSanctuary)
 await p.locator("#arrival").waitFor({state:"detached"});

 await p.waitForTimeout(604);
 await p.evaluate(()=>{
   const s=window.__yongheSanctuary.stage,r=s.renderer,gl=r.getContext();
   const canvas=document.createElement("canvas");
   const c=canvas.getContext("2d",{willReadFrequently:true});
   const map=s.arch.studio.shadows,sun=s.sunLight.shadow;
   let copies=0,draws=0,poly=0,statics=0;
   const old=r.copyTextureToTexture.bind(r);
   r.copyTextureToTexture=(...args)=>{if(args[0].isDepthTexture)copies++;return old(...args)};
   const submit=r.renderBufferDirect.bind(r);
   r.renderBufferDirect=(...args)=>{
     const [camera,scene,g,m,o]=args;
     if(camera===sun.camera){
       draws++;
       let k=Math.min(g.drawRange.count,g.index?.count??g.attributes.position.count)/3;
       if(o.isInstancedMesh)k*=o.count;
       if(o.parent===map.depth.buildings)statics+=k;
       poly+=k;
     }
     return submit(...args)
   }
   const paint=s.arch.root.getObjectByName("Painted architecture");
   const draw=on=>{
     paint.visible=on;
     map.depth.combine=on;
     map.depth.reuse=on;copies=poly=statics=draws=0;
     sun.needsUpdate=true;
     s.postProcessing.render(0);
     c.drawImage(r.domElement,0,0);
     const data=c.getImageData(0,0,canvas.width,canvas.height);
     const stats=[Math.round(poly/1000),Math.round(statics/1000),draws,copies,gl.getError()];
     return {data,stats}
   };
   window.compare=()=>{
     canvas.width=r.domElement.width;canvas.height=r.domElement.height;
     const a=draw(false),b=draw(true),d=draw(true),e=draw(false);
     paint.visible=true;
     map.depth.combine=true;
     map.depth.reuse=true;
     let change=0,max=0,variance=0,delta=0,first=0,large=0;
     const n=a.data.data.length/4;
     const graph=c.createImageData(canvas.width,canvas.height);
     for(let i=0;i<n*4;i+=4){
       let peak=0;
       for(let j=i;j<i+3;j++){
         const x=a.data.data[j];
         peak=Math.max(peak,Math.abs(x-d.data.data[j]));
         if(x!==e.data.data[j])variance++;
         if(x!==b.data.data[j])first++;
       }
       graph.data[i+3]=255;
       if(peak>0){
         change++;
         max=Math.max(max,peak);
         delta+=peak;
         if(peak>8)large++;
         graph.data[i]=peak*6;graph.data[i+1]=peak*3;graph.data[i+2]=peak;
       }
     }
     const encode=data=>{c.putImageData(data,0,0);return canvas.toDataURL("image/png").split(",")[1]};
     // A tree also has a low resolution shadow, but is not a member of
     // the rigid group. It should be on all four lists when in range.
     const full=s.activeTier==="high";
     const bad=variance>0||first>0||[a,b,d,e].some(draw=>draw.stats[4])||
       a.stats[3]!==0||e.stats[3]!==0||d.stats[1]!==0||
       b.stats[3]!==Number(!full)||d.stats[3]!==Number(!full)||
       a.stats[0]!==b.stats[0]||a.stats[1]!==b.stats[1]||a.stats[1]!==e.stats[1]||b.stats[2]>a.stats[2]||
       Math.abs(a.stats[0]-d.stats[0]-a.stats[1])>1;
     const out={metrics:[s.activeTier,n,a.stats,b.stats,d.stats,e.stats,change,large,max,delta,variance,first,bad]};
     if(change>0){out.a=encode(a.data);out.b=encode(d.data);out.diff=encode(graph)}
     return out;
   }
 })
 let failures=0,pixels=0,regular=0,reused=0,lower=0,separate=0,combined=0;
 for(const tier of tiers.split(",")){
   for(const key of list.split(",")){
     assert(Object.hasOwn(poses,key));
     await p.evaluate(([tier,x,z,yaw])=>{
       const game=window.__yongheSanctuary,s=game.stage;
       game.teleportTo(x,z);
       game.setOrbit(yaw,.135,7);
       if(s.qualitySetting!==tier){s.qualitySetting=tier;s.applyQualityTier()}
       s.lowFpsAccum=-5000;
     },[tier,...poses[key]])
     await p.waitForTimeout(502);
     const q=await p.evaluate(()=>window.compare());
     if(q.diff)for(const id of ["a","b","diff"])writeFileSync(dir+"/"+tier+"-"+key+"-"+id+".png",Buffer.from(q[id],"base64"));
     const [actual,size,before,batch,after,,changed]=q.metrics;
     separate+=before[2];combined+=batch[2];
     assert.equal(tier,actual);
     console.log(key,JSON.stringify(q.metrics));
     if(q.metrics.at(-1)||changed>0)failures++;
     pixels+=size;
     if(tier!=="high"){regular+=before[0];reused+=after[0];lower++}
   }
 }
 // Follow the same shadow across adjacent grid cells and the opening of
 // the roof. On every rendered position, paint the same frame one more
 // time with reuse disabled. The clock steps here test image stability.
 // Use tests/motion.mjs for real time.
 if(process.argv.includes("--walk")){
   const result=await p.evaluate(()=>{
     const g=window.__yongheSanctuary,s=g.stage;
     g.teleportTo(0,48);
     g.setOrbit(0,.18,7.57);
     s.qualitySetting="auto";s.autoTierOverride="mobile";s.applyQualityTier();
     const r=s.renderer,gl=r.getContext(),mem=s.arch.studio.shadows.depth;
     const canvas=document.createElement("canvas");
     canvas.width=r.domElement.width;canvas.height=r.domElement.height;
     const c=canvas.getContext("2d",{willReadFrequently:true});
     const {width,height}=canvas;
     const render=s.postProcessing.render.bind(s.postProcessing);
     // Sample the 24-bit shadow buffer itself, before lighting, mist
     // or alpha blending. WebGL 2 cannot read depth with readPixels.
     // First blit it to a texture without hardware shadow comparison,
     // then transfer each bit of the sampled float through four channels.
     const paint=s.arch.root.getObjectByName("Painted architecture");
     let plate,copy,probe,scene;
     const eye=new s.camera.constructor();
     const size=s.sunLight.shadow.mapSize.x;
     const depth=()=>{
       const map=s.sunLight.shadow.map;
       if(!plate){
         const marker=s.scene.getObjectByName("Sunlight / start");
         const Target=map.constructor;
         const pixels=new map.depthTexture.constructor(size,size,map.depthTexture.type);
         copy=new Target(size,size,{depthTexture:pixels});
         plate=new Target(size,size,{depthBuffer:false});
         const triangle=new marker.geometry.constructor();
         triangle.setAttribute("position",new marker.geometry.attributes.position.constructor([
           -1,-1,0,3,-1,0,-1,3,0
         ],3));
         probe=new s.lightShaftMat.constructor({
           uniforms:{bits:{value:pixels}},
           vertexShader:"void main(){gl_Position=vec4(position,1.);}",
           fragmentShader:`uniform highp sampler2D bits;
           void main(){
             uint b=floatBitsToUint(texelFetch(bits,ivec2(gl_FragCoord.xy),0).r);
             gl_FragColor=vec4(uvec4(b,b>>8,b>>16,b>>24)&255u)/255.;
           }`
         });
         const quad=new marker.constructor(triangle,probe);
         quad.frustumCulled=false;
         scene=new s.scene.constructor();
         scene.add(quad);
         r.initRenderTarget(copy);
       }
       const saved=r.getRenderTarget(),out=new Uint8Array(size*size*4);
       blit.call(r,map.depthTexture,copy.depthTexture);
       r.setRenderTarget(plate);
       r.render(scene,eye);
       r.readRenderTargetPixels(plate,0,0,size,size,out);
       r.setRenderTarget(saved);
       return new Uint32Array(out.buffer);
     };
     let badDepth=0,samples=0,tones=0,reads=0,writes=0,unstable=0,changed=0,frames=0,max=0,skip=0;
     let stableDifference=0;
     const colors=()=>{
       c.drawImage(r.domElement,0,0);
       return c.getImageData(0,0,width,height).data;
     };
     const blit=r.copyTextureToTexture;
     r.copyTextureToTexture=(...args)=>{
       if(args[0].isDepthTexture){
         if(args[0]===s.sunLight.shadow.map.depthTexture)writes++;
         else reads++;
       }
       return blit(...args)
     };
     const measure=r.copyTextureToTexture;
     s.postProcessing.render=(...args)=>{
       const before=writes+reads;
       render(...args);
       if(before===writes+reads){skip++;return}
       const a=colors(),va=depth(),source=mem.source;
       paint.visible=mem.combine=mem.reuse=false;
       s.sunLight.shadow.needsUpdate=true;
       render(...args);
       paint.visible=mem.combine=mem.reuse=true;
       mem.source=source;
       const b=colors(),vb=depth();
       samples+=va.length;
       if(!frames)tones=new Set(va).size;
       for(let j=0;j<va.length;j++)if(va[j]!==vb[j])badDepth++;
       let dirty=0;
       for(let j=0;j<a.length;j++){
         if(a[j]!==b[j]){dirty++;max=Math.max(max,Math.abs(a[j]-b[j]))}
       }
       if(dirty){
         // A renderer may disagree with its own preceding exposure near
         // the alpha cutoff of a subpixel leaf. Retake both, in reverse
         // order. Report all noise. Fail any stable colour difference
         // between the two paths and any difference in depth, even one bit.
         const retake=on=>{
           paint.visible=mem.combine=mem.reuse=on;
           s.sunLight.shadow.needsUpdate=true;
           r.copyTextureToTexture=blit;
           render(...args);
           r.copyTextureToTexture=measure;
           mem.source=source;
           return colors();
         };
         const c=retake(false),d=retake(true);
         for(let j=0;j<a.length;j++)if(a[j]!==b[j]&&a[j]===d[j]&&b[j]===c[j])stableDifference++;
         changed+=dirty;
         unstable++;
       }
       frames++;
     };
     s.keys.add("w");
     for(let i=0;i<270&&s.playerZ> -32.42;i++)s.tick(.08);
     s.keys.delete("w");
     s.postProcessing.render=render;r.copyTextureToTexture=blit;
     copy.dispose();plate.dispose();probe.dispose();scene.children[0].geometry.dispose();
     return {badDepth,samples,tones,frames,reads,writes,skip,unstable,changed,max,stableDifference,pixels:frames*width*height,
       final:s.playerZ,gl:gl.getError()};
   });
   console.log("Through the gate",JSON.stringify(result));
   assert(result.tones>128);
   assert.equal(result.badDepth,0);
   assert(result.final< -32&&result.frames>=200);
   assert(result.reads>result.writes&&result.writes>=16);
   assert.equal(result.stableDifference,0);
   assert.ok(result.max<=1,"no colour change greater than one level, including transient samples");
   assert.equal(result.skip,0);
   assert.equal(result.gl,0);
 }
 console.log({pixels,regular,reused,errors:errors.length,failures,separate,combined});
 if(separate>50)assert(combined<separate,"combine rigid shadows on cold maps");
 if(lower)assert(reused<regular,"skip static draws on a warm shadow map");
 if(errors.length||failures)process.exitCode=1;
}finally{await browser.close()}
