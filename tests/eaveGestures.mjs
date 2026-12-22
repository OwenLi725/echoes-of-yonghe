import assert from "node:assert/strict";
import {visit}from "./compiledCourt.mjs";

await visit("handsOnTheEaves","1412,391,568,320",async({p,width,touch,wait,shot})=>{
  const {height}=p.viewportSize();
  const read=()=>p.evaluate(()=>{
    const s=window.__yongheSanctuary.stage,v=s.cinema?.visit;
    return {
      place:[s.playerX,s.playerZ,s.playerYaw,s.camYaw,s.camPitch,s.camDist],
      weather:[s.weather,s.timeOfDay,s.season],near:s.camera.near,
      lens:v?[v.center,v.rise,v.yaw,v.zoom,v.hunt.count,v.hunt.last]:[]
    };
  });
  const button=n=>p.locator('[data-ev="'+n+'"]');
  const use=el=>touch?el.tap():el.click();
  const open=async()=>{
    await p.keyboard.press("b");
    await p.locator("dialog.ev-sky[open]").waitFor({timeout:5600});await wait(370);
    assert.equal((await read()).near,.023);
  };
  await p.evaluate(()=>{const g=window.__yongheSanctuary;g.teleportTo(-2.51,20.1);g.setOrbit(-.472,.219,7.6)});
  await wait(920);
  const original=await read();await open();
  const start=await read();
  const y=Math.round(height*.47),x=f=>Math.round(width*f);
  const stroke=async(fr,to,shift)=>{
    if(shift)await p.keyboard.down("Shift");
    await p.mouse.move(x(fr),y);await p.mouse.down();
    await p.mouse.move(x(to),y+11,{steps:10});await p.mouse.up();
    if(shift)await p.keyboard.up("Shift");
  };
  if(touch){
    const c=await p.context().newCDPSession(p);
    const points=(type,...f)=>c.send("Input.dispatchTouchEvent",{type,
       touchPoints:f.map(([at,dy],id)=>({x:x(at),y:y+dy,id:id+1}))});
    await points("touchStart",[.67,0]);
    for(let i=1;i<=8;i++)await points("touchMove",[.67-.027*i,i]);
    await points("touchEnd");
    const a=await read();
    assert(a.lens[0]>start.lens[0]+.39);
    await points("touchStart",[.36,0],[.57,0]);
    for(let i=1;i<=10;i++)await points("touchMove",[.36-.012*i,i],[.57+.026*i,i]);
    await points("touchEnd");
    await points("touchStart",[.31,0],[.52,0]);
    await points("touchMove",[.38,1],[.59,1]);await points("touchCancel");
    await c.detach();
  }else{
    await stroke(.67,.45,false);await stroke(.41,.516,true);
    await p.mouse.wheel(0,-201);await wait(128);
    await p.mouse.wheel(0,-110);await wait(71);
  }
  await wait(665);const shifted=await read();
  const [center,rise,yaw,zoom,count,last]=shifted.lens;
  assert(center>start.lens[0]+.39&&rise>.003&&yaw>.087&&zoom>.203,JSON.stringify(shifted.lens));
  assert.deepEqual([count,last],[0,-1]);
  await shot("orbit");
  await use(button("act"));await wait(437);
  const a=await read();await use(button("act"));await wait(415);
  const b=await read();
  assert(a.lens[3]<b.lens[3]&&b.lens[3]===1);
  await use(p.locator("[data-beast='3']"));await wait(490);
  assert.deepEqual((await read()).lens.slice(4),[1,3]);
  await use(button("sky"));await wait(348);
  assert.notDeepEqual((await read()).weather,original.weather);
  await p.keyboard.press("Escape");await wait(774);
  const back=await read();
  assert.deepEqual(back.lens,[]);assert.deepEqual(back.weather,original.weather);
  assert.equal(back.near,original.near);
  assert(back.place.every((n,i)=>Math.abs(n-original.place[i])<.0003),JSON.stringify([original,back]));
  await open();assert.equal((await read()).lens[4],1);
  await use(button("leave"));await wait(613);
  await p.keyboard.down("w");await wait(413);await p.keyboard.up("w");
  const next=await read();
  assert(Math.hypot(next.place[0]-back.place[0],next.place[1]-back.place[1])>.27);
  console.log("OK",width,touch?"pinch, drag and cancel":"orbit and wheel",JSON.stringify(shifted.lens),"weather, return, walk");
});
