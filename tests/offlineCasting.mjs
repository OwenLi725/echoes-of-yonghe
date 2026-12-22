// Load the finished, hash-locked file with the network disabled. Observe
// the Three.js scenes in a disposable browser profile. Leave the distributed
// page, all worker bytes, its startup sequence and CSP untouched.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {readFileSync} from "node:fs";
import {join} from "node:path";
import {createHash} from "node:crypto";

const uri=pathToFileURL(process.argv[2]||"standalone/雍和拾音.html").href;
const dist=process.argv[3]||"dist";
const entry=readFileSync(join(dist,"index.html"),"utf8").match(/<script[^>]* src="([^"]+)"/)?.[1];
const cast=readFileSync(join(dist,entry),"utf8").match(/castingWorker-[\w-]+\.js/)?.[0];
const source=createHash("sha256").update(readFileSync(join(dist,"assets",cast))).digest("hex");
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
try{
 let reference;
 for(const mode of ["parallel","blocked","limited","interrupted","missing"]){
  const p=await browser.newPage({offline:true,viewport:{width:1254,height:724},locale:"zh-CN"});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.name));
  p.on("console",m=>{if(m.type()==="error")errors.push(m.text().split("?")[0].slice(0,110))});
  p.on("request",r=>{if(!/^(blob:|data:)/.test(r.url())&&r.url()!==uri)errors.push("external")});
  p.on("websocket",()=>errors.push("socket"));
  await p.addInitScript(test=>{
    const log={count:0,opened:0,closed:0,retired:0,posted:0,faults:[]};
    const scenes=[],objects=new Set(),casts=new WeakSet(),groves=new WeakSet();
    window.castPrototype=()=>{
      let result;
      for(const scene of scenes)scene.traverse(o=>{
        if(o.geometry?.attributes.patina)result=Object.getPrototypeOf(o.geometry);
      });
      return result;
    };
    window.__THREE_DEVTOOLS__=new EventTarget();
    window.__THREE_DEVTOOLS__.addEventListener("observe",e=>{
      if(e.detail.isScene)scenes.push(e.detail);
    });
    Object.defineProperty(navigator,"hardwareConcurrency",{get:()=>test==="limited"?2:8});
    document.addEventListener("securitypolicyviolation",e=>log.faults.push(e.effectiveDirective));
    const hash=async b=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",b))]
      .map(x=>x.toString(16).padStart(2,"0")).join("");
    const Native=Worker,revoke=URL.revokeObjectURL,make=URL.createObjectURL;
    let script;
    URL.createObjectURL=function(b){
      const u=make.call(this,b);
      if(b.type==="text/javascript"){script=b.arrayBuffer().then(hash);objects.add(u)}
      return u;
    };
    URL.revokeObjectURL=function(u){
      if(objects.delete(u))log.retired++;
      return revoke.call(this,u);
    };
    window.Worker=test==="missing"?undefined:class extends Native{
      constructor(url,o){
        log.opened++;
        if(!objects.has(url))log.faults.push("unexpected external worker");
        if(test==="blocked")throw new DOMException("Test sandbox","SecurityError");
        super(url,o);
        this.addEventListener("error",()=>log.faults.push("worker error"));
        this.addEventListener("message",e=>{
          if(!e.data)return;
          if(e.data.grove==="evergreen"){
            for(const key of ["timber","needles","bamboo"])groves.add(e.data[key].position);
            for(const key of ["pineLight","caneLight","plates"])groves.add(e.data[key]);
            return;
          }
          if(e.data.grove==="yulan"){
            for(const key of ["trunk","leaf","flower","bud"])groves.add(e.data[key].position);
            return;
          }
          casts.add(e.data.position);
          log.count++;
          if(test==="interrupted"&&log.count===4){
            this.dispatchEvent(new MessageEvent("messageerror"));
            if(log.closed!==1)log.faults.push("ignored transfer error");
          }
        });
      }
      postMessage(...a){log.posted++;super.postMessage(...a)}
      terminate(){log.closed++;super.terminate()}
    };
    window.checkCast=async(geometries=[])=>{
      const seen=new Set(),prints=[],sourcePrints=[];
      const capture=g=>{
        const a=g.attributes;
        return Promise.all([a.position,a.normal,a.patina,a.uv,g.index].map(t=>hash(t.array)));
      };
      const originals=new Set(),accepted=new Set();
      for(const g of geometries)if(g.attributes?.patina){
        sourcePrints.push(capture(g));
        const p=g.attributes.position.array;
        originals.add(p);
        if(casts.has(p))accepted.add(p);
      }
      const ordered=async rows=>(await Promise.all(rows)).map(v=>v.join("/")).sort();
      let vertices=0;
      const used=new Set(),planted=new Set(),orchard=new Set(),garden=[];
      for(const scene of scenes)scene.traverse(o=>{
        const g=o.geometry,a=g?.attributes;
        if(o.isInstancedMesh&&(o.name.startsWith("Yulan ")||o.name.startsWith("ancient_pine • ")||o.name.startsWith("Bamboo stems"))&&!orchard.has(g)){
          orchard.add(g);
          const u=o.material.uniforms;
          const textures=[];
          if(o.name==="ancient_pine • boughs")textures.push(u.lightMap.value.image.data,u.plates.value.image.data);
          if(o.name==="Bamboo stems")textures.push(u.lightMap.value.image.data);
          if(textures.length){
            for(const data of textures)if(groves.has(data))planted.add(data);
            garden.push(Promise.all(textures.map(hash)));
          }
          if(groves.has(a.position.array))planted.add(a.position.array);
          garden.push(Promise.all([a.position,a.normal,a.color,a.surface,g.index].map(t=>hash(t.array))));
        }
        if(!a?.patina||seen.has(g))return;
        seen.add(g);
        vertices+=a.position.count;
        if(casts.has(a.position.array))used.add(a.position.array);
        prints.push(capture(g));
      });
      return {...log,used:used.size,vertices,left:objects.size,source:await script,
        planted:planted.size,garden:await ordered(garden),prints:await ordered(prints),complete:await ordered(sourcePrints),
        levels:originals.size,accepted:accepted.size,
        hook:typeof window.__yongheSanctuary,ms:Math.round(performance.now())};
    };
  },mode);
  await p.goto(uri);
  await p.locator("#arrival").waitFor({state:"detached"});
  await p.getByTestId("hud-journal-btn").waitFor();
  // Six additional levels at the northern shrine live in the scene's
  // disposal list, outside the visible graph. In this disposable profile
  // include every retained figure and its alternative triangle buffers.
  const session=await p.context().newCDPSession(p);
  const objectGroup="figures";
  const {result:proto}=await session.send("Runtime.evaluate",{expression:"window.castPrototype()",objectGroup});
  const {objects}=await session.send("Runtime.queryObjects",{prototypeObjectId:proto.objectId,objectGroup});
  const {result,exceptionDetails}=await session.send("Runtime.callFunctionOn",{
    objectId:objects.objectId,functionDeclaration:"function(){return window.checkCast(this)}",
    returnByValue:true,awaitPromise:true,objectGroup
  });
  assert.equal(exceptionDetails,undefined);
  const full=result.value;
  await session.send("Runtime.releaseObjectGroup",{objectGroup});
  await session.detach();
  // A slow frame can legitimately choose a different triangle density.
  // Check both complete and walking indices at explicit quality levels.
  const snapshot=async level=>{
    await p.getByTestId("hud-settings-btn").click();
    await p.locator('[data-qual="'+level+'"]').click();
    await p.keyboard.press("Escape");
    return p.evaluate(async()=>{
      for(let i=0;i<5;i++)await new Promise(r=>requestAnimationFrame(r));
      return window.checkCast();
    });
  };
  const a=await snapshot("high");
  const walk=await snapshot("balanced");
  console.log(mode,a.ms,"ms",a.count,"arrivals",a.used,"in use",a.prints.length,"meshes",a.vertices,"vertices",full.levels,"levels",full.accepted,"from worker",full.complete.length,"buffers",full.planted,"garden streams");
  assert.equal(full.garden.length,18);
  assert.deepEqual(walk.garden,full.garden);
  assert.deepEqual(errors,[]);
  assert.equal(full.levels,27);
  assert.equal(full.complete.length,36);
  assert.equal(a.prints.length,21);
  assert.equal(walk.prints.length,21);
  assert.notDeepEqual(walk.prints,a.prints);
  assert.deepEqual(walk.faults,[]);
  assert.deepEqual(a.faults,[]);
  assert.equal(a.hook,"undefined");
  assert.equal(a.left,0);
  assert.equal(a.posted,0);
  const started=mode==="limited"||mode==="missing"?0:1;
  assert.equal(a.source,started?source:undefined);
  assert.equal(a.opened,started);
  assert.equal(a.closed,mode==="blocked"?0:started);
  assert.equal(a.retired,started);
  assert.ok(a.vertices>1000000);
  if(mode==="parallel"){
    assert.equal(a.count,27);
    assert.ok(a.used>0&&full.accepted>0);
    assert.equal(full.planted,10);
    reference={full:a.prints,walk:walk.prints,complete:full.complete,garden:full.garden};
  }else{
    if(mode==="interrupted"){
      // Chrome can still deliver already queued messages after terminate().
      // This listener injects messageerror ahead of piece four reaching the app.
      assert.ok(a.count>=4&&a.count<=27&&a.used<=3&&full.accepted<=3);
    }else{
      assert.equal(a.count,0);
      assert.equal(a.used,0);
      assert.equal(full.accepted,0);
    }
    assert.equal(full.planted,0);
    assert.deepEqual(full.garden,reference.garden);
    assert.deepEqual(full.complete,reference.complete);
    assert.deepEqual(a.prints,reference.full);
    assert.deepEqual(walk.prints,reference.walk);
  }
  await p.close();
 }
 console.log("PASS Identical finished figures, isolated worker bytes, safe fallback and URL cleanup in all offline paths.");
}finally{await browser.close()}
