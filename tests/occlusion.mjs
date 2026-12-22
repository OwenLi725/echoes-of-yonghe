// Local Vite build only. Compare the covered pixels of the posed walker
// with and without the actual depth buffer. A geometric camera test alone
// misses foreground architecture, roof edges, trees and other travellers.
import assert from "node:assert/strict";
import {mkdirSync,writeFileSync} from "node:fs";
import {chromium} from "playwright";

const url=new URL(process.argv[2]??"http://127.0.0.1:5190/");
assert.equal(url.hostname,"127.0.0.1");
url.search="?e2e=1";
const dir=process.argv[3]||".work/atelier/occlusion";
mkdirSync(dir,{recursive:true});
const mode=process.argv[4]||"stations";
const steps=Number(process.argv[5]??16);
const [width,height]=process.argv[6]==="touch"?[391,844]:[1120,680];
const select=(process.argv[7]||"").split(",").filter(Boolean);
const diagnostic=process.argv[8]==="trace";
const browser=await chromium.launch({channel:"chrome",headless:true,args:process.platform==="darwin"?
  ["--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"]:[]});
try {
  const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,locale:"zh-CN",hasTouch:width<600,isMobile:width<600});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.name));
  p.on("crash",()=>errors.push("crash"));
  p.on("console",m=>{if(m.type()==="error"&&m.text().includes("THREE"))errors.push("shader")});
  // Inject into this test tab only. The project build stays untouched.
  await p.route("**/src/scene/SanctuaryStage.ts*",async route=>{
    const response=await route.fetch();
    const original=await response.text();
    const marker="this.scene.add(this.playerRig.group);";
    assert(original.includes(marker));
    await route.fulfill({response,body:original.replace(marker,marker+
      "window.__depthCheck={stage:this,T:THREE,stations:WORLD_STATIONS};")});
  });
  await p.goto(url.href);
  await p.waitForFunction(()=>window.__depthCheck&&window.__yongheSanctuary);
  await p.locator("#arrival").waitFor({state:"detached"});
  await p.waitForTimeout(500);
  const visits=await p.evaluate(({width,height,mode,select,diagnostic})=>{
    const {stage:s,T,stations}=window.__depthCheck;
    const gl=s.renderer,cam=s.camera,person=s.playerRig,group=person.group,body=person.body;
    const h=208,w=Math.ceil(h*width/height);
    const target=new T.WebGLRenderTarget(w,h),bytes=new Uint8Array(4*w*h);
    const ink=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,toneMapped:false});
    const color=new T.Color(),clearCamera=cam.clone();
    const coverage=cy=>{
      gl.readRenderTargetPixels(target,0,0,w,h,bytes);
      let top=0,sole=0,qty=0;
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        if(bytes[(i+j*w)*4]<150)continue;
        qty++;
        if(j>=cy)top++;else sole++;
      }
      return [qty,top,sole];
    };
    const q=new T.Vector3();
    window.__depthCheck.draw=(x,z,yaw,pitch=0.155,range=9.4)=>{
      s.teleportTo(x,z,true);
      s.setOrbit(yaw,pitch,range);
      group.rotation.y=Math.PI;
      group.updateMatrixWorld(true);
      s.atmosphere.uWalker.value.set(s.playerX,s.playerY+1.17,s.playerZ,1);
      // Respect the real close-passing policy for the rest of the cast.
      s.updateNpcsAndCats(0);
      s.updateCoPresenceSlots(.093);
      for(const {rig,inUse} of s.peerSlots)if(inUse){
        const {x,z,y}=rig.group.position;
        rig.group.visible=s.frameVisitor(rig,x,z,.12,y,true);
      }
      for(const person of s.npcs){
        const {rig,x,z}=person;
        rig.group.visible=rig.group.visible&&s.frameVisitor(rig,x,z,.12,rig.group.position.y,true);
      }
      s.scene.updateMatrixWorld(true);
      clearCamera.copy(cam);clearCamera.updateProjectionMatrix();clearCamera.updateMatrixWorld(true);
      const cut=q.set(s.playerX,s.playerY+1.159,s.playerZ).project(cam);
      const cy=(cut.y+1)*h*.5;
      const background=s.scene.background,previous=gl.getRenderTarget(),auto=gl.autoClear;
      const shadow=gl.shadowMap.autoUpdate,material=body.material;
      const prior=group.visible,alpha=gl.getClearAlpha();
      const shade=s.sunLight.shadow.needsUpdate;
      gl.getClearColor(color);
      let a,b,occluder,obstructed=false;
      try{
        gl.autoClear=false;gl.shadowMap.autoUpdate=false;s.sunLight.shadow.needsUpdate=false;
        s.scene.background=null;gl.setRenderTarget(target);gl.setClearColor(0,1);gl.clear();
        body.material=ink;
        gl.render(body,clearCamera);
        a=coverage(cy);
        group.visible=false;gl.clear();
        gl.render(s.scene,cam);
        gl.clear(true,false,false);group.visible=true;
        gl.render(body,cam);
        b=coverage(cy);
        if(b[1]<a[1]*.31||b[0]<a[0]*.31){
          // A dove in mid-flight or another guest may pass briefly.
          // Retest the exact pose without them to isolate fixed geometry.
          const moving=[...s.npcs,...s.peerSlots,...s.cats].map(v=>v.rig.group);
          moving.push(s.scene.getObjectByName("Courtyard doves"),s.craneRig.group);
          const visible=moving.filter(o=>o?.visible);
          try{
            for(const o of visible)o.visible=false;
            group.visible=false;gl.clear();gl.render(s.scene,cam);
            gl.clear(true,false,false);group.visible=true;gl.render(body,cam);
            const c=coverage(cy);
            obstructed=c[1]<a[1]*.31||c[0]<a[0]*.31;
          }finally{for(const o of visible)o.visible=true}
        }
        if(diagnostic&&(b[1]<a[1]*.94||b[0]<a[0]*.86)){
          group.visible=false;
          const spot=q.set(s.playerX,s.playerY+1.59,s.playerZ).project(cam);
          const cast=new T.Raycaster();
          s.pointRay(new T.Vector2(spot.x,spot.y),cast);
          cast.far=cast.ray.origin.distanceTo(q.set(s.playerX,s.playerY+1.59,s.playerZ));
          const all=[];
          s.scene.traverseVisible(v=>{if(v.isMesh&&v.material.depthWrite!==false)all.push(v)});
          const hits=cast.intersectObjects(all,false);
          const found=new Set();
          occluder=[];
          for(const {object:o,point:t} of hits){
            if(found.has(o))continue;
            found.add(o);
            const name=o.name==="embroidered figure"?s.npcs.find(n=>n.rig.body===o)?.def.id||
              (s.peerSlots.find(n=>n.rig.body===o)?"walker":"figure"):o.name||o.parent?.name||o.material.name||o.type;
            occluder.push([name,t.x,t.y,t.z]);
            if(occluder.length>=3)break;
          }
        }
      }finally{
        body.material=material;group.visible=prior;
        gl.setRenderTarget(previous);s.scene.background=background;gl.setClearColor(color,alpha);
        gl.autoClear=auto;gl.shadowMap.autoUpdate=shadow;s.sunLight.shadow.needsUpdate=shade;
      }
      return {x:s.playerX,z:s.playerZ,yaw,pitch,range,a,b,obstructed,occluder,d:s.effectiveCamDist,
        area:b[0]/Math.max(1,a[0]),head:b[1]/Math.max(1,a[1]),base:b[2]/Math.max(1,a[2])};
    };
    const places=[];
    const add=(id,x,z)=>{
      if(select.length&&!select.some(key=>id.includes(key)))return;
      if(s.navGrid.isWalkable(x,z))places.push({id,x,z})
    };
    for(const st of stations){
      const id=st.id.slice(3);
      if(mode==="full"||mode==="stations")for(const u of mode==="full"?[0,-1.7,1.7]:[0]){
        for(const v of mode==="full"?[0,-1,1.3]:[0])add(id,st.x+u,st.z+v);
      }
    }
    if(mode==="edge"||mode==="full"||mode==="stations"){
      for(const [x,z] of [[-.15,-14.848],[2.37,-13.61],[-2.72,-3.2],[-4.69,-1.3],[7.36,-9.722],
        [34,-14.58],[33.35,35],[-23.57,-28.82],[17.76,-50.78],[20.29,-10],[-2.34,-72.54],
        [1.77,-70.43],[.29,-72.64],[2.4,-150.72],[.62,-157.9],[39.5,-9.05],[6.18,-19.84],
        [11.5,-18.2],[11.5,-23.2],[16.74,-19.61],[18.21,-21.16],[19.88,-12],[2.7,-4.5],
        [-21.29,-26.4],[-35.04,-36.44],[32.38,38.17],[.5,17],[0,29.55],[1.28,12.27]])
        add("edge",x,z);
    }
    if(mode==="terrace"){
      for(let x=-38.5;x< -27;x+=.765)for(let z=-55.19;z< -47;z+=.79)add("cloud",x,z);
      for(let x=36.5;x<41;x+=.624)for(let z=-12.62;z<-8;z+=.819)add("star",x,z);
    }
    if(mode==="chimes"){
      for(let z=26;z<=49;z+=.355)for(const x of [-1,0,.93,1.84])add("wind",x,z);
    }
    if(mode==="axis"){
      for(let z=48;z>=-158;z-=.5)for(const x of [0,2.49,4.58])add("axis",x,z);
    }
    if(mode==="stairs"){
      for(let j=0;j<=32;j++)for(const side of [-1,1]){
        for(const x of [.01,1.16,1.58,2.025,2.49,3.54,4.58])add("lotus",x*side,-28+j*.125);
      }
    }
    if(mode==="doors"){
      // Both diagonals: the open leaf can pass in front of a visitor
      // who is turning at the threshold, before a pillar fills the lens.
      for(const [w,b] of [[3.671,-149.44],[3.48,-103.677],[3.09,-68.74]]){
        for(const v of [-.24,.065,.389,.776,1.144])for(const d of [-3,-1.52,-.21,.204,.448,.632,.885,1.55,2.87]){
          for(const s of [-1,1])add("jamb",s*(w-1.138+v*.5),b+d);
        }
      }
      for(const s of [-1,1])add("jamb",s*2.49,-149);
    }
    if(mode==="grid")for(let z=54;z>=-172;z-=4.24)for(let x=-42;x<44;x+=4.24)add("grid",x,z);
    return places;
  },{width,height,mode,select,diagnostic});
  const records=[];
  console.log("poses",visits.length,steps);
  const started=performance.now();
  for(let i=0;i<visits.length;i++){
    const position=visits[i];
    const batch=await p.evaluate(({x,z,id,steps})=>{
      const out=[];
      for(let j=0;j<steps;j++){
        const angle=id==="lotus"?
          Math.atan2(Math.sign(x)*5.6-x,-24.2-1.044*(j%4)-z)+.065*(Math.floor(j/4)-Math.floor(steps/8)):
          id==="jamb"?Math.sign(x)*((j%2?Math.PI:0)+(j%2?-1:1)*(.016+.744*Math.floor(j/2)/Math.max(1,Math.floor(steps/2)-1))):j*Math.PI*2/steps;
        out.push({id,...window.__depthCheck.draw(x,z,angle)});
      }
      return out;
    },{...position,steps});
    records.push(...batch);
    if((i+1)%20===0)console.log("reviewed",i+1,Math.round((performance.now()-started)/1000));
  }
  const sorted=records.sort((a,b)=>a.head-b.head||a.area-b.area);
  const result={mode,steps,width,errors,count:records.length,empty:records.filter(row=>row.a[0]<2).length,
    blocked:records.filter(v=>v.obstructed).length,occluded:records.filter(v=>v.head<.31).length,head:records.filter(v=>v.head<.81).length,
    torso:records.filter(v=>v.area<.67).length,feet:records.filter(v=>v.base<.48).length};
  writeFileSync(dir+"/pixels.json",JSON.stringify({result,records:sorted},(k,v)=>typeof v==="number"?+v.toFixed(4):v));
  console.log(JSON.stringify(result));
  assert(records.length>0&&result.empty===0);
  assert.deepEqual(errors,[]);
  assert.equal(result.blocked,0,"Fixed objects hide the walker. Inspect pixels.json.");
}finally{await browser.close()}
