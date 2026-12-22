// Measure motion in world and screen space, independent of GPU throughput.
// Only this test response exposes the stage. Enter the ordinary camera, exercise
// the real substeps and shelter, and give the lens time to settle on return.
import {portraitSites as sites} from "./portraitSites.mjs";
import {chromium} from "playwright";
import {strict as assert} from "node:assert";
import {writeFileSync,mkdirSync} from "node:fs";
const url=new URL(process.argv[2]??"http://127.0.0.1:5240/");
assert.equal(url.hostname,"127.0.0.1");
url.search="?e2e=1";
const folder=process.argv[3]||".work/atelier/portraitOrbit";
mkdirSync(folder,{recursive:true});
const rate=+process.argv[6]||60;
assert(rate>=15&&rate<=120&&Number.isInteger(rate));
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[];
try{
  const p=await browser.newPage({viewport:{width:+process.argv[4]||1280,height:+process.argv[5]||791},deviceScaleFactor:1,locale:"zh-CN"});
  p.on("pageerror",e=>errors.push(e.name));
  p.on("console",m=>{if(m.type()==="error"&&m.text().includes("THREE"))errors.push("shader")});
  await p.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch(),source=await response.text();
    const text=source.replace(/window\.__yongheSanctuary=\{residentFrames:\(\)=>(\w+)\.residentFrames\(/,
      "window.__yongheSanctuary={stage:$1,residentFrames:()=>$1.residentFrames(");
    assert.notEqual(text,source);
    await route.fulfill({response,body:text});
  });
  await p.goto(url.href);
  await p.waitForFunction(()=>window.__yongheSanctuary?.stage);
  await p.locator("#arrival").waitFor({state:"detached"});
  await p.waitForTimeout(612);

  const settle=process.argv.includes("--busy");
  const part=process.argv.slice(7).find(v=>v!=="--busy");
  const indices=part?part.split(",").map(Number):sites.map((_,i)=>i);
  const logs=[];
  for(const id of indices){
    const hits=await p.evaluate(({x,z,rate,settle})=>{
      const s=window.__yongheSanctuary.stage;
      const lens=s.camera,rig=s.playerRig,dt=1/rate;
      const table=[];
      const pos=rig.group.position.clone();
      for(let j=0;j<8;j++){
        s.reduceMotion=true;
        const yaw=2*Math.PI*j/8,pitch=[.14,.91,.32,.59][j%4],distance=[9,4.8,7.23,11.44][(j+Math.abs(Math.floor(z)))%4];
        s.teleportTo(x,z);s.setOrbit(yaw,pitch,distance);
        s.tick(.023);s.tick(.023);
        s.reduceMotion=false;
        // Also check a photograph that begins in the middle of a
        // rising or descending camera as the real cast passes through.
        if(settle)for(let i=0;i<Math.floor(2.735*rate);i++){
          s.elapsed+=dt;s.walkFrame(dt,dt);
        }
        const lift=s.crossing.level;
        if(!s.startSeasonView())throw Error("no pose");
        s.railForSeasons(innerHeight<501?.233:innerWidth>850?.154:.244);
        if(!s.poseForSeasons(true))throw Error("cannot pose");
        const m={j,x,z,yaw,pitch,distance,pan:s.catchPose.sidestep,eye:0,walk:0,heading:0,wall:0,fov:0,hidden:0};
        let old;
        const start=lens.position.clone();
        for(let k=0;k<Math.ceil(5.3*rate);k++){
          if(k===Math.floor(rate*2.85))s.endSeasonView(s.season);
          s.elapsed+=dt;
          s.walkFrame(dt,dt);
          s.arch.shelter.frame(s.weather==="rain",false,dt,rig,"still",s.npcs,false);
          s.playerRig.group.updateMatrixWorld(true);
          pos.set(0,.317,.333).applyMatrix4(rig.body.skeleton.bones[3].matrixWorld).project(lens);
          if(s.catchPose.ready&&m.ready===undefined)m.ready=(k+1)/rate;
          const frame={k,x:pos.x*lens.aspect,y:pos.y,d:lens.position.distanceTo(rig.group.position),f:lens.fov,
            q:lens.quaternion.clone(),eye:lens.position.clone()};
          if(old){
            const values={
              wall:Math.abs(frame.d-old.d),walk:frame.eye.distanceTo(old.eye),
              eye:Math.hypot(frame.x-old.x,frame.y-old.y)*.5,
              heading:old.q.angleTo(frame.q),fov:Math.abs(Math.log(frame.f/old.f)),
            };
            for(const [name,v] of Object.entries(values)){
              if(!Number.isFinite(v))throw Error('invalid camera '+name);
              if(v*rate>m[name]){
                m[name]=v*rate;m[name+"At"]=k;
              }
            }
          }
          if(!rig.group.visible)m.hidden++;
          old=frame;
        }
        m.return=lens.position.distanceTo(start);
        m.lift=lift;m.held=s.crossing.level;
        m.near=lens.near;
        m.active=s.catchPose.live;
        table.push(m);
      }
      return table;
    },{x:sites[id][0],z:sites[id][1],rate,settle});
    logs.push(...hits.map(x=>({...x,id})));
  }
  writeFileSync(folder+"/arc.json",JSON.stringify(logs));
  console.log("Total",logs.length,"hidden",logs.filter(q=>q.hidden).length,"crop",logs.filter(q=>q.near!==.25).length);
  assert.equal(logs.length,indices.length*8);
  assert(logs.length);
  if(settle){
    const rising=logs.filter(m=>m.lift>.02);
    console.log("Camera already raised",rising.length);
    if(!part)assert(rising.length>=3);
  }
  for(const [name,limit] of Object.entries({eye:1.04,walk:32,heading:3.47,wall:20,fov:3.24,return:.004})){
    const row=logs.reduce((a,b)=>a[name]>b[name]?a:b);
    console.log(rate,"Hz",name,+row[name].toFixed(4),"at",row.id,row.j);
    assert(row[name]<limit,name+" "+JSON.stringify(row));
  }
  for(const row of logs){
    assert(row.ready>=2.469&&row.ready<=2.471+1/rate,"timing "+JSON.stringify(row));
    assert(!row.active&&!row.hidden&&row.near===.25,JSON.stringify(row));
    if(settle)assert(Math.abs(row.held-row.lift)<1e-6,"framing "+JSON.stringify(row));
  }
  assert.deepEqual(errors,[]);
}finally {await browser.close()}
