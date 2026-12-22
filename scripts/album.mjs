// Player-visible release illustrations. Use a running copy on loopback.
// Each context is disposable. No debug scene controls or personal profiles.
import {chromium} from 'playwright';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const folder=process.argv[3] || 'screenshots/實機畫面';
fs.mkdirSync(folder,{recursive:true});
;(async()=>{
 const browser=await chromium.launch({channel:"chrome",headless:true,args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]})
 const target=new URL(process.argv[2] || "http://127.0.0.1:8820/")
 assert.equal(target.hostname,"127.0.0.1")
 const url=target.origin+"/"
 const faults=[]
 const open=async(width,height,route="")=>{
  const mobile=width<800
  const page=await browser.newPage({viewport:{width,height},locale:'zh-CN',isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?3:1,reducedMotion:"no-preference"})
  page.on('pageerror',e=>faults.push(e.message.slice(0,90)))
  page.on('console',m=>{if(m.type()==='error')faults.push(m.text().slice(0,90))})
  await page.goto(url+route)
  await page.locator("#arrival").waitFor({state:"detached"})
  assert.equal(await page.evaluate(()=>typeof window.__yongheSanctuary),"undefined")
  return page
 }
 const file=name=>folder+'/'+name+'.jpg'
 const shot=async(p,name,heads=false,ms=1070)=>{
  await p.waitForTimeout(ms)
  if(heads)await p.screenshot({path:file(name),quality:95})
  else{
    const data=await p.evaluate(async()=>{
      const src=document.getElementById("ys-canvas")
      const stream=src.captureStream(30)
      const v=document.createElement('video')
      v.srcObject=stream;v.muted=true;v.playsInline=true
      await v.play()
      await Promise.race([
        new Promise(r=>v.requestVideoFrameCallback(r)),
        new Promise((_,no)=>setTimeout(()=>no(new Error("No live camera frame")),4000))
      ])
      const shot=document.createElement('canvas')
      shot.width=src.width;shot.height=src.height
      shot.getContext('2d').drawImage(v,0,0)
      const copy=shot.toDataURL('image/jpeg',.966)
      stream.getTracks().forEach(n=>n.stop());v.srcObject=null
      return copy.split(',')[1]
    })
    fs.writeFileSync(file(name),Buffer.from(data,'base64'))
  }
  const n=fs.statSync(file(name)).size
  assert(n>68000)
  console.log(name,n)
 }
 try{
  const p=await open(1920,1080)
  await shot(p,"10 銀杏御道",true,4820)
  await p.getByTestId("hud-map-btn").click()
  await p.locator(".ya-picture").evaluate(img=>img.decode())
  await shot(p,"14 前院圖",true)
  await p.getByTestId("map-north").click()
  await p.locator(".ya-picture").evaluate(img=>img.decode())
  await shot(p,"27 北院圖",true)
  await p.keyboard.press("Escape")
  await p.locator("dialog[open]").waitFor({state:"hidden"})
  await p.locator("#inspect-bronzes").click()
  await shot(p,"01 正殿三世佛")
  await p.locator('[data-seat="2"]').click()
  await shot(p,"02 釋迦牟尼佛")
  await p.locator('.bv-zoom').click()
  await shot(p,"03 垂目")
  await p.mouse.move(935,541);await p.mouse.down();await p.mouse.move(1410,549,{steps:42});await p.mouse.up()
  await shot(p,"04 側影")
  await p.keyboard.press("2")
  await shot(p,"05 觸地印",true)
  await p.locator('[data-seat="1"]').click()
  await shot(p,"06 燃燈佛")
  await p.locator('[data-seat="3"]').click()
  await shot(p,"07 彌勒佛")
  await p.locator('.bv-oil').click()
  await p.waitForTimeout(1100)
  for(let i=0;i<5;i++){
    await p.locator('.bo-next').click()
    await p.waitForTimeout(270)
  }
  await p.getByText(/七灯长明。/).waitFor()
  await shot(p,"08 七燈長明",true,850)
  await p.locator('.bo-return').click()
  await p.locator('[data-seat="0"]').click()
  await shot(p,'09 觀像',true,1610)
  await p.locator('.bv-back').click()
  await shot(p,"11 同在殿中",true,1930)
  await p.locator('#echo-pond').click()
  await shot(p,"12 許願池",true,4940)
  await p.close()
  const m=await open(390,844,'?hall=face')
  await shot(m,"13 掌中近觀",true)
  await m.close()
  // Photograph the public playhead, including atmosphere and characters.
  // Leave the stage, camera and all caption and shot selection to the game.
  const day=await open(1920,1080,"?day=1")
  const tour=day.locator(".dy-lens[open]")
  await tour.waitFor()
  await tour.locator("[data-play]").click()
  assert.equal(await tour.locator("[data-play]").getAttribute("aria-label"),"继续")
  for(const [name,id,time] of [
    ["17 清晨掃葉","sweep",8.6],["18 松風入盞","tea",18.9],["19 廊下等雨","rain",33.5],
    ["20 檐下聞笛","flute",62.9],["21 閣中仰望","lotus",92.1],["22 歸途","sky",95.8]
  ]){
    await tour.locator("input").fill(String(time))
    await day.locator('.dy-lens[data-take="'+id+'"]').waitFor({timeout:2600})
    // A held shot sleeps until sought. Take the real postcard while
    // paused so the result includes a fresh render with no DOM labels.
    await day.waitForTimeout(417)
    await tour.locator("[data-photo]").click()
    const print=day.locator(".ys-postcard[open]")
    await print.locator("input").uncheck()
    await print.getByText("保存原景").waitFor()
    const data=await print.locator("canvas").evaluate(canvas=>canvas.toDataURL("image/jpeg",.974).split(",")[1])
    fs.writeFileSync(file(name),Buffer.from(data,'base64'))
    assert(fs.statSync(file(name)).size>50000)
    console.log(name,fs.statSync(file(name)).size)
    await print.locator("button").click()
    await print.waitFor({state:"detached"})
  }
  await day.close()
  // Keep the original downloadable PNG alongside the smaller guide photos.
  const garden=await open(1664,1040)
  const mount=async(edition,name)=>{
    const choice=garden.locator('[data-mount="'+edition+'"]')
    await choice.waitFor()
    if(await choice.getAttribute("aria-pressed")!=="true")await choice.click()
    const save=garden.locator(".fs-download a")
    await save.waitFor()
    const [download]=await Promise.all([garden.waitForEvent("download"),save.click()])
    assert.match(download.suggestedFilename(),/^四时同景.+\.png$/)
    await download.saveAs(folder+"/"+name+".png")
    const jpeg=await garden.locator(".fs-print canvas").evaluate(canvas=>canvas.toDataURL("image/jpeg",.975).split(",")[1])
    fs.writeFileSync(file(name),Buffer.from(jpeg,'base64'))
    assert(fs.statSync(file(name)).size>132000)
    console.log(name,fs.statSync(file(name)).size)
  }
  await garden.keyboard.press("c")
  await garden.locator(".fs-frame[open]").waitFor()
  await garden.keyboard.press("1")
  await garden.waitForTimeout(3150)
  await garden.keyboard.press("p")
  await mount("screen","23 掌心四時")
  await mount("album","24 轉身入畫")
  await garden.locator(".fs-back").click()
  await garden.locator(".fs-gesture").click()
  await garden.waitForTimeout(3570)
  await garden.locator(".fs-make").click()
  await mount("scroll","25 四季御道")
  await mount("album","26 風過牌樓")
  await garden.close()
  // Meet the people and cats from a blank save. Use the same buttons
  // as a visitor, including the cat's live nameplate in the courtyard.
  const sit=async(id,title,season,gesture,near,look=[],linger=60)=>{
    const start="?friend="+id
    const page=await open(1260,780,start)
    const at=s=>page.locator(s)
    const click=s=>at(s).click()
    const ready=()=>at(".reunions[open] canvas[data-ready]").waitFor({timeout:9500})
    await ready()
    assert.equal(await at(".reunions header span").textContent(),"已遇 0 / 23")
    assert.equal(await at(".ry-names button[aria-pressed=true]").getAttribute("data-guest"),id)
    assert.equal(await at(".reunions [data-snap]").isVisible(),false)
    if(look.length){
      await click(".reunions [data-album]")
      await click("[data-foil=avatar]")
      for(const cloth of look)await click('[data-choice="'+cloth+'"]')
      await click("[data-foil=discoveries]")
      await page.waitForTimeout(801)
      await page.reload()
      await at("#arrival").waitFor({state:"detached"})
      await ready()
    }
    const cat=await at("[data-jump]").textContent()==="去找它"
    await click("[data-jump]")
    if(cat){
      const label=at('[data-resident="'+id+'"]')
      await label.waitFor({state:"visible"})
      await page.waitForTimeout(849)
      const r=await label.boundingBox()
      assert(r&&r.width>0&&r.height>0)
      await page.mouse.click(r.x+.5*r.width,r.y+.5*r.height)
    }
    await click("dialog[open] .yc-sitting")
    await ready()
    assert.equal(await at(".reunions header span").textContent(),"已遇 1 / 23")
    await click('.ry-seasons [data-season="'+season+'"]')
    if(near)await click(".reunions [data-lens]")
    if(await at('.ry-pose [data-gesture="'+gesture+'"]').getAttribute("aria-pressed")!=="true")
      await click('.ry-pose [data-gesture="'+gesture+'"]')
    await ready()
    if(gesture===4)await click('.ry-pose [data-gesture="4"]')
    await page.waitForTimeout(linger)
    const [download]=await Promise.all([page.waitForEvent("download"),click(".reunions [data-snap]")])
    const png=folder+"/"+title+".png"
    await download.saveAs(png)
    const bytes=fs.readFileSync(png)
    assert.equal(bytes.readUInt32BE(16),2048)
    assert.equal(bytes.readUInt32BE(20),near?1685:2060)
    const jpeg=await page.evaluate(async data=>{
      const img=new Image()
      img.src="data:image/png;base64,"+data
      await img.decode()
      const canvas=document.createElement("canvas")
      canvas.width=img.naturalWidth;canvas.height=img.naturalHeight
      canvas.getContext("2d").drawImage(img,0,0)
      return canvas.toDataURL("image/jpeg",.973).split(",")[1]
    },bytes.toString("base64"))
    fs.writeFileSync(file(title),Buffer.from(jpeg,'base64'))
    console.log(title,bytes.length)
    await page.close()
  }
  await sit("suyou","28 銀杏樹下",2,4,false,[],517)
  await sit("xuanmo","29 玄墨回眸",3,4,true,["hanfuCape","cinnabar","twinBuns","chestnut","bright","porcelain","petite"],2757)
  await sit("yinxing","30 橋畔春風",0,2,true,["newChinese","lapis","lowCoil","ink","warmSmile","ivory","slim"],618)
  await sit("bridge_painter","31 畫中相會",1,1,false,["trenchCoat","lapis","wave","ink","warmSmile","wheat","tall"],657)
  // Photograph the live avenue and all three cats without test hooks.
  const mountPhoto=async(page,download,title,w,h)=>{
    const png=folder+"/"+title+".png";
    await download.saveAs(png);
    const data=fs.readFileSync(png);
    assert.deepEqual([data.readUInt32BE(16),data.readUInt32BE(20)],[w,h]);
    const jpeg=await page.evaluate(async data=>{
      const photo=new Image();
      photo.src="data:image/png;base64,"+data;
      await photo.decode();
      const c=document.createElement("canvas");
      c.width=photo.naturalWidth;c.height=photo.naturalHeight;
      c.getContext("2d").drawImage(photo,0,0);
      return c.toDataURL("image/jpeg",.975).split(",")[1];
    },data.toString("base64"));
    fs.writeFileSync(file(title),Buffer.from(jpeg,'base64'));
    console.log(title,data.length);
  };
  // Photograph the courtyard gestures using the same P key and native
  // PNG download as a visitor. Keep the different cats in their own courts.
  const exposure=async(page,title,linger,keep=false)=>{
    await page.waitForTimeout(linger);
    await page.keyboard.press("p");
    const dialog=page.locator(".ys-postcard[open]");
    await dialog.getByRole("checkbox",{name:"题签",exact:true}).uncheck();
    const company=dialog.getByRole("checkbox",{name:"路人",exact:true});
    if(await company.count())await company.uncheck();
    const link=dialog.getByRole("link",{name:"保存原景"});
    await link.waitFor();
    const [w,h]=await dialog.locator("canvas").evaluate(c=>[c.width,c.height]);
    assert(w>=1920&&h>=1080);
    const [photo]=await Promise.all([page.waitForEvent("download"),link.click()]);
    await mountPhoto(page,photo,title,w,h);
    if(!keep)await page.close();
    else{
      await dialog.getByRole("button",{name:"返回"}).click();
      await dialog.waitFor({state:"detached"});
    }
  };
  const saveGroup=async(page,title,season,count)=>{
    const dialog=page.locator(".gp-photo[open]");
    await dialog.locator('[data-place="'+season+'"]').click();
    await dialog.locator("canvas[data-ready]").waitFor({timeout:12400});
    assert.equal(await dialog.locator("[data-seat][aria-pressed=true]").count(),count-1);
    await page.waitForTimeout(720);
    const [download]=await Promise.all([page.waitForEvent("download"),dialog.locator(".gp-save").click()]);
    await mountPhoto(page,download,title,2648,2060);
    await page.close();
  };
  const party=await open(1440,900,"?together=1");
  await party.locator(".gp-photo[open] canvas[data-ready]").waitFor({timeout:12100});
  for(let i=0;i<2;i++)await party.locator("[data-seat][aria-pressed=false]").first().click();
  await saveGroup(party,"33 御道留影",4,8);
  const cats=await open(1280,790,"?friend=suyou");
  const plate=cats.locator(".reunions[open] canvas[data-ready]");
  await plate.waitFor();
  for(const id of ["suyou","yinxing","xuanmo"]){
    await cats.locator('[data-guest="'+id+'"]').click();
    await plate.waitFor();
    await cats.locator(".reunions [data-jump]").click();
    const label=cats.locator('[data-resident="'+id+'"]');
    await label.waitFor({state:"visible"});
    await cats.waitForTimeout(810);
    const r=await label.boundingBox();
    assert(r&&r.width>0&&r.height>0);
    await cats.mouse.click(r.x+.5*r.width,r.y+.5*r.height);
    await cats.locator("dialog[open] .yc-sitting").click();
    await plate.waitFor();
  }
  assert.equal(await cats.locator(".reunions header span").textContent(),"已遇 3 / 23");
  await cats.locator(".reunions [data-group]").click();
  await saveGroup(cats,"34 冬燈伴貓",3,4);
  // A new save, public controls, the actual route to the bridge.
  const walk=await open(1920,1080,"?friend=suyou");
  await walk.locator(".reunions[open] canvas[data-ready]").waitFor();
  await walk.locator(".reunions [data-jump]").click();
  const cat=walk.locator('[data-resident="suyou"]');
  await cat.waitFor({state:"visible"});
  await walk.waitForTimeout(810);
  const rect=await cat.boundingBox();
  assert(rect&&rect.width>0&&rect.height>0);
  await walk.mouse.click(rect.x+rect.width/2,rect.y+rect.height/2);
  await walk.locator("dialog[open] [data-company=suyou]").click();
  await walk.getByTestId("cat-book").waitFor();
  await walk.waitForTimeout(2193);
  await walk.getByTestId("hud-map-btn").click();
  await walk.getByTestId("map-node-jade_river_bridge").click();
  await walk.getByTestId("map-walk-jade_river_bridge").click();
  await walk.waitForFunction(()=>document.querySelector("#ys-zone-name").textContent==="金水桥",null,{timeout:42000});
  // Frame the crossing from the far parapet with both walkers and the autumn avenue.
  await walk.mouse.move(958,475);await walk.mouse.wheel(0,198);
  await walk.waitForTimeout(7206);
  await walk.mouse.move(960,492);await walk.mouse.down();
  await walk.mouse.move(1598,497,{steps:27});await walk.mouse.up();
  await walk.waitForTimeout(2180);
  // Use the photograph the visitor can actually save. This also handles a
  // passing blink and a live transition at the instant of the exposure.
  await exposure(walk,"35 橋上散步",0,true);
  await walk.getByTestId("cat-book").click();
  const book=walk.locator(".pw-book[open]");
  const ready=async()=>{
    await book.locator("[data-save]:enabled").waitFor({timeout:15200});
    await walk.waitForTimeout(295);
  };
  await ready();
  assert.match(await book.locator("header span").innerText(),/步 · 2 处风景/);
  assert.equal(await book.locator(".pw-words h2").innerText(),"银杏御道 · 金水桥");
  for(let i=0;i<2;i++){
    await book.locator(".pw-frame").click();
    await ready();
  }
  await walk.waitForTimeout(472);
  const [ink]=await Promise.all([walk.waitForEvent("download"),book.locator("[data-save]").click()]);
  await mountPhoto(walk,ink,"36 酥油同行",2460,1568);
  await book.locator("[data-home]").click();
  await walk.getByTestId("cat-book").waitFor({state:"hidden"});
  await walk.close();
  for(const [id,title] of [["suyou","37 酥油蹭手"],["yinxing","38 金水橋畔"],["xuanmo","39 玄墨抬頭"]]){
    const page=await open(1920,1080,"?friend="+id);
    await page.locator(".reunions[open] canvas[data-ready]").waitFor();
    await page.locator(".reunions [data-jump]").click();
    const tag=page.locator('[data-resident="'+id+'"]:visible');
    await tag.waitFor();
    await page.waitForTimeout(937);
    await tag.click();
    const crouch=page.locator('[data-crouch="'+id+'"]');
    await crouch.waitFor();
    await page.waitForTimeout(1068);
    if(id==="yinxing"){
      await page.locator('[data-company="yinxing"]').click();
      await page.getByTestId("cat-book").waitFor();
      await page.waitForTimeout(1378);
      await page.mouse.move(960,484);
      await page.mouse.down();
      await page.mouse.move(1520,511,{steps:23});
      await page.mouse.up();
      await page.waitForTimeout(823);
      await page.keyboard.press("k");
      await exposure(page,title,1620);
    }else{
      await crouch.click();
      await exposure(page,title,id==="suyou"?3047:1371);
    }
  }
  const mainHall=await open(1920,1080,"?hall=walk");
  await mainHall.waitForTimeout(1877);
  await mainHall.mouse.move(960,440);
  await mainHall.mouse.down();
  await mainHall.mouse.move(848,398,{steps:21});
  await mainHall.mouse.up();
  await mainHall.mouse.wheel(0,-77);
  await mainHall.waitForTimeout(1448);
  await mainHall.getByTestId("dock-bow-btn").click();
  await exposure(mainHall,"40 正殿一拜",991);
  assert.deepEqual(faults,[])
 }finally{await browser.close()}
})()
