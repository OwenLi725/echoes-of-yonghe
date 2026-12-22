// Check shelter, dry hand-offs, shared paths and live visitors in the
// compiled rain scene. The only hook exposes the already-running stage.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
import {join} from "node:path";
const target=new URL(process.argv[2]||"http://127.0.0.1:5244/");
assert.equal(target.hostname,"127.0.0.1");
target.search="?e2e=1";
const dir=process.argv[3]||".work/atelier/eaves";
const sizes=(process.argv[4]||"1230,391").split(",").map(Number);
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[];
try{
 for(const width of sizes){
  const touch=width<900;
  const height=width===320?568:touch?844:734;
  const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:touch,isMobile:touch,locale:"zh-CN"});
  p.on("pageerror",e=>errors.push(e.name));
  p.on("console",m=>{if(m.type()==="error"&&/GL|THREE|shader/i.test(m.text()))errors.push(m.text().split("?")[0].slice(0,262))});
  await p.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch(),source=await response.text();
    const text=source.replace(/window\.__yongheSanctuary=\{residentFrames:\(\)=>(\w+)\.residentFrames\(/,
      "window.__yongheSanctuary={stage:$1,residentFrames:()=>$1.residentFrames(");
    assert.notEqual(text,source);
    await route.fulfill({response,body:text});
  });
  const shot=async name=>p.screenshot({path:join(dir,width+"-"+name+".jpg"),quality:95});
  const wait=ms=>p.waitForTimeout(ms);
  await p.goto(target.href);
  await p.waitForFunction(()=>window.__yongheSanctuary?.stage);
  await p.locator("#arrival").waitFor({state:"detached"});

  const ids=["monk_mingchen","pilgrim_lin_tea","bridge_painter","lin_uncle","monk_qingfeng_court","falun_musician","wanfu_painter"];
  const rain=()=>p.evaluate(()=>window.__yongheSanctuary.setAtmosphere("noon","rain"));
  const meet=async id=>{
    const open=await p.evaluate(id=>window.__yongheSanctuary.stage.findResident(id,false),id);
    assert(open,"path to "+id);
    const talk=p.locator('dialog[data-mode="npc"][open]');
    await talk.waitFor({timeout:4800});
    await p.waitForFunction(()=>{
      const c=document.querySelector("dialog[open] .yc-figure canvas");
      return c&&c.width>50&&c.getContext("2d").getImageData(c.width/2,c.height*.44,1,1).data[3]===255;
    },null,{timeout:5700});
    const title=await talk.locator("h1").innerText();
    const here=await p.evaluate(id=>{
      const g=window.__yongheSanctuary,s=g.stage;
      const n=s.npcs.find(actor=>actor.def.id===id);
      return [n.def.name,n.x,n.z];
    },id);
    assert.equal(here[0],title);
    await wait(236);
    const [x,z]=await p.evaluate(id=>{
      const n=window.__yongheSanctuary.residentFrames().find(a=>a.id===id);
      return [n.x,n.z]
    },id);
    assert(Math.hypot(here[1]-x,here[2]-z)<.001);
    await p.keyboard.press("Escape");
    await talk.waitFor({state:"hidden",timeout:3000});
    await wait(356);
  };
  await p.evaluate(ids=>{
    const g=window.__yongheSanctuary,s=g.stage;
    g.setCoPresenceMode("festive");
    g.teleportTo(0,47.5);g.setOrbit(0,.185,7.58);
    const data=window.storm={frames:0,clash:0,rain:0,sim:0,max:0,wrong:0,bad:0,moved:0,
      seen:{},returns:{}};
    const start=s.npcs.map(n=>[n.x,n.z]);
    const frame=()=>{
      if(data.done)return;
      data.frames++;
      const active=[];
      for(const v of s.arch.shelter.rolls.values()){
        if(!(v.roof.w>.1))continue;
        if(v.passer)data.sim++;
        data.rain++;
        for(const other of active){
          const d=Math.hypot(v.roof.x-other.x,v.roof.z-other.z);
          if(d<v.roof.w+other.w)data.clash++;
        }
        active.push(v.roof);
        if(!v.owner.group.visible||v.owner.body.geometry.drawRange.start===0)data.wrong++;
      }
      data.max=Math.max(data.max,active.length);
      for(const [i,n] of s.npcs.entries()){
        const id=n.def.id;
        if(!ids.includes(id))continue;
        if(s.weather==="rain"&&n.underEaves){
          if(!data.seen[id]){
            const shade=s.arch.studio.floor.shelter(n.x,n.z);
            if(shade<.9||!s.navGrid.isWalkable(n.x,n.z))data.bad++;
            if(Math.hypot(n.x-start[i][0],n.z-start[i][1])>.3)data.moved++;
            data.seen[id]=+shade.toFixed(2);
          }
        }
        if(data.cleared&&!n.visiting&&!n.underEaves&&n.onMark&&n.speed<.07&&
          (n.def.patrol??[n.def]).some(point=>Math.hypot(n.x-point.x,n.z-point.z)<.05))data.returns[id]=true;
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  },ids);
  await rain();
  await p.waitForFunction(()=>Object.keys(window.storm.seen).length===7,null,{timeout:41700});
  await shot("sweep");
  for(const [label,x,z,yaw] of [
    ["tea",29.05,43.55,-.145],["brush",0,14.6,.085],["wheels",9.36,-14.2,-.23],
    ["flute",-.94,-97.57,-.107],["paint",1.35,-143.872,.192]
  ]){
    await p.evaluate(([x,z,yaw])=>{
      const g=window.__yongheSanctuary;
      g.teleportTo(x,z);g.setOrbit(yaw,.169,6.76);
    },[x,z,yaw]);
    await wait(1286);
    await shot(label);
  }
  for(const id of ids)await meet(id);
  await p.evaluate(()=>{
    const g=window.__yongheSanctuary;
    g.teleportTo(0,47.5);g.setOrbit(0,.153,7.26);
    g.setAtmosphere("noon","sunny");
    window.storm.cleared=true;
  });
  await p.waitForFunction(()=>Object.keys(window.storm.returns).length===7,null,{timeout:52780});
  const data=await p.evaluate(()=>{
    const g=window.__yongheSanctuary;
    window.storm.done=true;
    return {...window.storm,open:g.stage.arch.shelter.roofs.filter(v=>v.w>0).length}
  });
  console.log(width,JSON.stringify(data));
  assert(data.frames>60&&data.moved>=5&&data.sim>0&&data.max>=2);
  assert.deepEqual([data.wrong,data.bad,data.clash,data.open],[0,0,0,0]);
  await p.close();
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
