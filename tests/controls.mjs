// Set simultaneous presentation states in a copy of the real controls.
// Restore the game after each measurement, then use its actual gestures.
import {chromium} from "playwright";
import {mkdirSync,writeFileSync} from "node:fs";
import assert from "node:assert/strict";
const base=new URL(process.argv[2]||"http://127.0.0.1:5190/");
assert(base.hostname==="127.0.0.1"||base.protocol==="file:");
base.search="?e2e=1";
const dir=process.argv[3]||".work/atelier/controls";
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,args:process.platform==="darwin"?
  ["--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const sizes=[[320,568],[360,780],[375,667],[390,844],[412,915],[480,770],[568,320],[600,364],
  [640,360],[667,375],[740,360],[768,1024],[769,680],[820,1180],[844,390],[896,414],[915,412],
  [950,620],[1024,768],[1280,720],[1440,900],[1920,1080]];
const issues=[],errors=[];
const prepare=async(width,height,touch)=>{
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,
    locale:"zh-CN",offline:base.protocol==="file:"});
  page.on("pageerror",e=>errors.push(e.name));
  await page.goto(base.href);
  await page.waitForFunction(()=>window.__yongheSanctuary);
  await page.locator("#arrival").waitFor({state:"detached"});
  return page;
};
function inspect(){
  const shell=document.querySelector(".ys-shell");
  const hud=shell.querySelector(".ys-hud").cloneNode(true);
  const previous=shell.dataset.hall;
  const n=s=>hud.querySelector(s);
  const track=document.querySelector(".ej-track").cloneNode(true);
  const result=[];
  // Cloning preserves all computed styles, including dynamic safe areas,
  // with no calls to the game state, callbacks or storage.
  const real=shell.querySelector(".ys-hud");
  real.replaceWith(hud);document.body.append(track);
  const style=document.createElement("style");
  style.textContent=".ys-hud *,.ej-track {transition:none!important; animation:none!important}";
  document.head.append(style);
  const out=(...args)=>result.push(args);
  const show=(s,b)=>n(s).hidden=!b;
  const text=(s,t)=>n(s).textContent=t;
  text("#ys-zone-name","钟鼓广庭");
  text(".ys-copresence-btn","同游 12");
  text("#ys-chant-verse","色不异空，空不异色。色即是空，空即是色。");
  text("#ys-focus-text","一炷香 · 24:29");
  text("#ys-toast","新见闻「钟鼓广庭」 · +4 福慧");
  text("#ys-station-cta","银杏奇石 · 奇门破局匣");
  track.querySelector(".ej-badge").textContent="钟";
  track.querySelector("b").textContent="拾音 · 东钟楼";
  track.querySelector("small").textContent="已到达 · 轻点拾音";
  try{
    for(const situation of ["quiet","court","hall","detached","focus","journey","pond","retreat","arrival"]){
      const pond=situation==="pond"||situation==="retreat";
      const hall=["hall","focus","arrival"].includes(situation);
      shell.dataset.hall=String(hall);
      hud.dataset.pondMode=String(pond);
      n(".ys-toast").classList.toggle("is-visible",["court","arrival","pond","journey"].includes(situation));
      show(".ys-focus-pill",["focus","detached","retreat","arrival"].includes(situation));
      show(".ys-recenter-btn",["detached","focus"].includes(situation));
      n(".ys-recenter-btn").classList.toggle("is-stacked",["detached","focus"].includes(situation));
      show(".ys-chant-banner",hall);
      show(".ys-dock",!pond);show(".ys-joystick",!pond);
      show(".ys-pond-back",pond);show(".ys-pond-bar",pond);
      show(".ys-station-cta",!pond&&situation!=="quiet");
      track.hidden=situation!=="journey";
      const visible=[...hud.querySelectorAll("[data-hud-item],.ys-toast.is-visible"),track].filter(el=>{
        if(el.hidden||!el.getClientRects().length)return false;
        const st=getComputedStyle(el);return st.opacity!=="0"&&st.visibility!=="hidden";
      }).map(el=>({
        name:el.id||el.classList[0],rect:el.getBoundingClientRect()
      }));
      // Test the corners of the visible ink and the four outer contact
      // points separately. Expanding only with a pseudo-element used to
      // leave a scrollable button smaller than the finger target.
      const seal=n(".ys-seal");
      if(seal.getClientRects().length&&getComputedStyle(seal).visibility!=="hidden"){
        const a=seal.getBoundingClientRect();
        if(a.width<44||a.height<44)out(situation,"season seal","too small",a.width,a.height);
        for(const [x,y]of [[-20,0],[20,0],[0,-20],[0,20],[-11,11],[11,-11],[-11,-11],[11,11]]){
          const hit=document.elementFromPoint(a.x+a.width/2+x,a.y+a.height/2+y)?.closest("button");
          if(hit!==seal)out(situation,"season seal","miss",x,y);
        }
      }
      if(!pond&&matchMedia("(pointer:coarse)").matches&&!visible.some(v=>v.name==="ys-joystick"))out(situation,"missing stick");
      for(const [i,{rect:r,name}] of visible.entries()){
        if(r.top<0||r.left<0||r.right>innerWidth+.2||r.bottom>innerHeight+.2)out(situation,name,"outside");
        for(let j=i+1;j<visible.length;j++){
          const s=visible[j].rect;
          const dx=Math.min(r.right,s.right)-Math.max(r.left,s.left),dy=Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top);
          if(dx>.2&&dy>.2)out(situation,name,visible[j].name,Math.round(dx),Math.round(dy));
        }
      }
      for(const el of hud.querySelectorAll("button,.ys-zone-name,.ys-chant-banner")){
        if(!el.getClientRects().length)continue;
        if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)out(situation,el.id||el.classList[0],"clip");
      }
    }
  }finally{
    shell.dataset.hall=previous;hud.replaceWith(real);track.remove();style.remove();
  }
  return result;
}
try{
  if(process.argv[4]!=="play"){
    const p=await prepare(391,844,true);
    for(const [width,height] of sizes){
      await p.setViewportSize({width,height});
      for(const result of await p.evaluate(inspect))issues.push([width,height,...result]);
    }
    // Check the artwork under the controls as well as the controls
    // against one another. Reuse the actual seal while rotating.
    await p.evaluate(()=>{
      const g=window.__yongheSanctuary;
      g.teleportTo(0,-152.79);g.setOrbit(0,.155,9.4);
    });
    await p.locator("#ys-toast.is-visible .ys-bookmark").waitFor({timeout:4000,state:"attached"});
    await p.evaluate(()=>{
      const tile=document.querySelector("#ys-toast");
      window.__shown=tile.cloneNode(true);
      tile.replaceWith(window.__shown);
    });
    for(const [width,height] of sizes){
      await p.setViewportSize({width,height});
      const covered=await p.evaluate(()=>{
        const h=innerHeight,w=innerWidth,border=Math.max(h*.047,14);
        const found=[];
        const mark=window.__shown;
        const items=[...document.querySelectorAll(".ys-hud [data-hud-item]"),mark];
        const token=mark.getBoundingClientRect();
        const overlaps=(a,b)=>a.right>b.left&&a.left<b.right&&a.bottom>b.top&&a.top<b.bottom;
        for(const item of items){
          if(!item.getClientRects().length||item.hidden)continue;
          const area=item.getBoundingClientRect();
          const id=item.id||item.classList[0];
          if(item!==mark&&overlaps(area,token))found.push(["seal",id]);
          if(overlaps(area,{left:w/2-border,right:w/2+border,top:h*.125,bottom:h*.23})){
            found.push(["face",id,Math.round(area.x),Math.round(area.bottom)]);
          }
        }
        if(token.width<=0||token.top<0||token.right>w||token.bottom>h)found.push(["seal bounds"]);
        return found;
      });
      for(const item of covered)issues.push([width,height,"pavilion",...item]);
    }
    await p.close();
    writeFileSync(dir+"/layout.json",JSON.stringify(issues,null,0));
    console.log(sizes.length*10,"views",issues.length,"overlaps or missing controls");
    console.log("Examples",issues.slice(0,4));
  }
  if(process.argv[4]!=="layout"){
    const p=await prepare(391,844,true);
    const stick=p.getByTestId("mobile-joystick");
    const io=await p.context().newCDPSession(p);
    const pause=ms=>p.waitForTimeout(ms);
    const snap=async(w,label)=>p.screenshot({path:dir+"/"+w+"-"+label+".jpg",quality:93});
    const pos=()=>p.evaluate(()=>window.__yongheSanctuary.snapshot().playerWorldPos);
    const aim=async(x,z,yaw=0)=>{
      await p.evaluate(([x,z,yaw])=>{
        const g=window.__yongheSanctuary;
        g.teleportTo(x,z);g.setOrbit(yaw,.215,7.89);
      },[x,z,yaw]);await pause(493);
    };
    for(const [w,h] of [[391,844],[568,320],[320,568],[844,390],[768,1024],[915,412],[1260,716]]){
      await p.setViewportSize({width:w,height:h});
      await aim(11.194,-18.46);
      await snap(w,"gallery");
      await aim(2.917,-34.164,.13);await snap(w,"sutra");
      await p.evaluate(()=>window.__yongheSanctuary.openPond());
      await pause(430);await snap(w,"pond");
      await p.getByTestId("pond-back-btn").tap();
      await aim(0,47.5);await snap(w,"start");
      const stickBox=await stick.boundingBox();
      assert(stickBox,w+" joystick missing");
      const x=stickBox.x+stickBox.width*.5,y=stickBox.y+stickBox.height*.5;
      const send=(type,delta=0)=>io.send("Input.dispatchTouchEvent",{type,
        touchPoints:type==="touchEnd"||type==="touchCancel"?[]:[{x,y:y+delta,id:1}]});
      await send("touchStart");await send("touchMove",-37);await pause(647);await snap(w,"move");
      assert((await pos()).z<46.63,w+" could not walk");
      await send("touchCancel");await pause(338);
      const a=await pos();
      await pause(311);const b=await pos();
      assert(Math.hypot(b.x-a.x,b.z-a.z)<.019,w+" walked after interruption");
      assert(!await stick.evaluate(el=>el.hasAttribute("data-held")));
      await send("touchStart");await send("touchMove",31);await pause(416);await send("touchEnd");
      assert((await pos()).z>b.z+.36,w+" no further input");
      await pause(226);
      console.log(w,"walk, cancel and return OK");
    }
    await io.detach();
    await p.close();
  }
  assert.deepEqual(errors,[]);assert.equal(issues.length,0);
}finally {await browser.close()}
