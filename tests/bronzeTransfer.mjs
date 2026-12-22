// Compare the finished bronze, including the shadow field as seen by
// the renderer. The start-up check must also catch a worker starved
// until after the last hall is built. Only the test page gets a probe.
import {chromium} from "playwright";
import assert from "node:assert/strict";
const target=new URL(process.argv[2]||"http://127.0.0.1:8820/");
assert.equal(target.hostname,"127.0.0.1");
target.search="?e2e=1";
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
try{
  let reference,referenceGarden;
  for(const mode of ["parallel","blocked","limited"]){
    const p=await browser.newPage({viewport:{width:1260,height:734},locale:"zh-CN"});
    const errors=[];
    p.on("pageerror",e=>errors.push(e.name));
    p.on("console",m=>{if(m.type()==="error")errors.push(m.text().split("?")[0].slice(0,105))});
    await p.addInitScript(test=>{
      const state=window.kiln={started:0,received:0,stopped:0,casts:new WeakSet(),groves:new WeakSet(),violations:[]};
      Object.defineProperty(navigator,"hardwareConcurrency",{get:()=>test==="limited"?2:8});
      document.addEventListener("securitypolicyviolation",e=>state.violations.push(e.effectiveDirective));
      const Native=Worker;
      window.Worker=class extends Native{
        constructor(url,options){
          if(new URL(url,location.href).origin!==location.origin)throw Error("Cross-origin worker");
          state.started++;
          if(test==="blocked")throw new DOMException("Test sandbox","SecurityError");
          super(url,options);
          this.addEventListener("message",e=>{
            if(!e.data)return;
            if(e.data.grove==="evergreen"){
              for(const key of ["timber","needles","bamboo"])state.groves.add(e.data[key].position);
              for(const key of ["pineLight","caneLight","plates"])state.groves.add(e.data[key]);
              return;
            }
            if(e.data.grove==="yulan"){
              for(const key of ["trunk","leaf","flower","bud"])state.groves.add(e.data[key].position);
              return;
            }
            state.casts.add(e.data.position);
            state.received++;
          });
        }
        terminate(){state.stopped++;super.terminate()}
      };
    },mode);
    await p.route("**/assets/index-*.js",async route=>{
      const response=await route.fetch(),source=await response.text();
      const body=source.replace(/window\.__yongheSanctuary=\{residentFrames:\(\)=>(\w+)\.residentFrames\(/,
        "window.__yongheSanctuary={stage:$1,residentFrames:()=>$1.residentFrames(");
      assert.notEqual(body,source);
      await route.fulfill({response,body});
    });
    await p.goto(target.href);
    await p.waitForFunction(()=>window.__yongheSanctuary?.stage);
    await p.locator("#arrival").waitFor({state:"detached"});
    const info=await p.evaluate(async()=>{
      const k=window.kiln,parts=[],encountered=new Set();
      let used=0,vertices=0,planted=0;
      const canopies=[];
      const hash=async stream=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",stream)),
        x=>x.toString(16).padStart(2,"0")).join("");
      window.__yongheSanctuary.stage.scene.traverse(o=>{
        const a=o.geometry?.attributes;
        if(o.isInstancedMesh&&(o.name.startsWith("Yulan ")||o.name.startsWith("ancient_pine • ")||o.name.startsWith("Bamboo stems"))&&!o.name.includes(" · sunlight")){
          if(!o.name.includes(" · horizon")&&k.groves.has(a.position.array))planted++;
          const u=o.material.uniforms;
          const textures=[];
          if(o.name==="ancient_pine • boughs")textures.push(u.lightMap.value.image.data,u.plates.value.image.data);
          if(o.name==="Bamboo stems")textures.push(u.lightMap.value.image.data);
          if(textures.length){
            for(const data of textures)if(k.groves.has(data))planted++;
            canopies.push(Promise.all(textures.map(hash)));
          }
          canopies.push(Promise.all([a.position,a.normal,a.color,a.surface,o.geometry.index].map(t=>hash(t.array))));
        }
        if(!a?.patina||encountered.has(a.position))return;
        encountered.add(a.position);
        if(k.casts.has(a.position.array))used++;
        vertices+=a.position.count;
        parts.push(Promise.all([a.position,a.normal,a.patina,a.uv].map(attr=>hash(attr.array))));
      });
      const prints=(await Promise.all(parts)).map(values=>values.join("/")).sort();
      return {started:k.started,received:k.received,stopped:k.stopped,violations:k.violations,
        planted,garden:(await Promise.all(canopies)).map(x=>x.join("/")).sort(),used,vertices,prints,ms:Math.round(performance.now())};
    });
    console.log(mode,info.ms,"ms",info.received,"arrivals",info.used,"in scene",info.prints.length,"casts",info.vertices,"vertices",info.planted,"garden streams received");
    assert.equal(info.garden.length,18);
    assert.deepEqual(errors,[]);
    assert.deepEqual(info.violations,[]);
    assert.equal(info.started,mode==="limited"?0:1);
    assert.ok(info.vertices>1000000);
    if(mode==="parallel"){
      assert.equal(info.stopped,1);
      assert.ok(info.received>0&&info.used>0);
      assert.equal(info.planted,10);
      reference=info.prints;referenceGarden=info.garden;
    }else{
      assert.equal(info.received,0);
      assert.equal(info.used,0);
      assert.equal(info.planted,0);
      assert.deepEqual(info.garden,referenceGarden);
      assert.deepEqual(info.prints,reference);
    }
    await p.close();
  }
  console.log("PASS Identical finished bronze streams with, without and after refusal of a worker.");
}finally{await browser.close()}
