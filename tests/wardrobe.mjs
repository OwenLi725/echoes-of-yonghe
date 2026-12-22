// Inspect the public dressing room. All buttons, saves and reloads use the
// normal game with no test bridge, including at narrow portrait sizes.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync,readFileSync,writeFileSync} from "node:fs";
const base=new URL(process.argv[2]||"http://127.0.0.1:5190/");
assert(base.hostname==="127.0.0.1"||base.protocol==="file:");
const out=process.argv[3]||".work/atelier/wardrobe";
const widths=(process.argv[4]||"1350,391,844,320,568").split(",").map(Number);
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,args:process.platform==="darwin"?[
  "--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[];
const wardrobes=[
  ["newChinese","celadon","bun","ink","warmSmile","ivory","balanced"],
  ["hanfuCape","cinnabar","longFlow","chestnut","bright","porcelain","slim"],
  ["zenRobe","moonIvory","shortModern","silver","serene","wheat","balanced"],
  ["trenchCoat","lapis","ponytail","teaGold","aloof","warmPeach","petite"],
  ["imperialBroca","obsidianGold","zenCrown","indigo","bold","wheat","tall"],
  ["hanfuCape","giltAmber","twinBuns","auburn","bright","ivory","petite"],
  ["newChinese","giltAmber","braids","chestnut","dimple","warmPeach","petite"],
  ["zenRobe","celadon","wave","ink","serene","ivory","tall"],
  ["hanfuCape","lapis","lowCoil","silver","crescent","ivory","balanced"],
  ["trenchCoat","obsidianGold","workScarf","ink","bold","wheat","tall"],
  ["zenRobe","moonIvory","bob","chestnut","dimple","porcelain","slim"],
  ["imperialBroca","lapis","halfKnot","indigo","intent","ivory","tall"],
];
try{
 for(const width of widths){
  const height=({844:390,320:568,568:320,391:843,1350:868,667:375,785:561})[width]||797;
  const touch=width<980;
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:width===391?2:1,
    hasTouch:touch,isMobile:touch,locale:"zh-CN",offline:base.protocol==="file:"});
  page.setDefaultTimeout(8000);
  page.on("pageerror",e=>errors.push(e.name));
  page.on("crash",()=>errors.push("crash"));
  const album=page.locator("dialog.handbook[open]");
  const canvas=album.locator("#ys-avatar-preview-canvas");
  const act=touch?"tap":"click",wait=ms=>page.waitForTimeout(ms);
  const tap=css=>album.locator(css)[act]();
  const snap=name=>page.screenshot({path:out+"/"+width+"-"+name+".jpg",quality:92});
  const portrait=async (id,ms=359)=>{
    await wait(ms);
    const frame=await canvas.evaluate(c=>c.toDataURL("image/jpeg",.95).split(",")[1]);
    assert(frame.length>21000,"empty preview "+id);
    writeFileSync(out+"/"+width+"-"+id+".jpg",Buffer.from(frame,"base64"));
  };
  const stats=async()=>canvas.evaluate(c=>{
    const d=c.closest("dialog"),p=d.querySelector(".ys-dialog-body"),s=d.querySelector(".fitting-fabrics");
    const r=c.getBoundingClientRect(),b=s.getBoundingClientRect();
    const cut=Array.from(d.querySelectorAll("button")).filter(u=>u.offsetWidth>0&&(u.scrollWidth>u.clientWidth+1||u.scrollHeight>u.clientHeight+1)).map(u=>u.getAttribute("aria-label")||u.textContent);
    const overlap=Array.from(d.querySelectorAll(".mirror button")).filter(el=>{
      const b=el.getBoundingClientRect();
      return !b.width||b.top<0||b.bottom>innerHeight||b.left<0||b.right>innerWidth||
        (b.left<r.right&&b.right>r.left&&b.top<r.bottom&&b.bottom>r.top);
    }).map(el=>el.getAttribute("aria-label")||el.textContent);
    return {overlap,dims:[r.x,r.y,r.width,r.height].map(Math.round),
      excess:[d.scrollWidth-d.clientWidth,p.scrollHeight-p.clientHeight,s.scrollWidth-s.clientWidth],
      visible:b.height>80&&(r.right<=b.left+1||r.bottom<=b.top+1),cut,
      selected:Array.from(d.querySelectorAll("[data-choice][aria-pressed=true]")).map(b=>b.dataset.choice),
      scroll:s.scrollTop};
  });
  const checkMetrics=async()=>{
    const m=await stats();
    assert(m.visible&&m.dims[2]>100&&m.dims[3]>100,"off screen "+JSON.stringify(m));
    assert.deepEqual(m.overlap,[],"portrait obstruction "+width);
    assert.deepEqual(m.excess,[0,0,0]);
    assert.deepEqual(m.cut,[],"clipped "+width+" "+JSON.stringify(m.cut));
    return m;
  };
  async function enter(){
    await page.goto(base.href,{timeout:30000});
    await page.locator("#arrival").waitFor({state:"detached",timeout:22000});
    await page.getByTestId("hud-journal-btn")[act]();
    await tap("[data-foil=avatar]");
    await canvas.waitFor({state:"visible"});
    await wait(522);
    return checkMetrics();
  }
  const start=await enter();
  await snap("initial");
  await tap("#ys-av-rand");
  assert.notDeepEqual((await stats()).selected,start.selected);
  await tap("[data-undo]");
  assert.deepEqual((await stats()).selected,start.selected);
  const all=width>=1100;
  let count=0;
  for(const [i,options] of wardrobes.entries()){
    // Cover both the previous and most recent entries in cramped layouts.
    if(!all&&i!==4&&i!==11)continue;
    for(const v of options){
      await tap('[data-choice="'+v+'"]');
      count++;
    }
    const picked=await checkMetrics();
    assert.deepEqual(picked.dims,start.dims);
    assert(picked.scroll>0&&options.every(o=>picked.selected.includes(o)));
    await tap("[data-stance=walking]");
    await portrait("walk-"+i,531);
    if(all){
      await tap("[data-stance=greeting]");
      await portrait("wave-"+i,684);
      await tap("[data-stance=chanting]");
      await portrait("prayer-"+i,629);
    }
    await tap("[data-stance=still]");
    await tap("[data-magnify]");
    await portrait("close-"+i,521);
    if(!all||!i)await snap("zoom");
    await tap("[data-magnify]");
  }
  await canvas.focus();
  await page.keyboard.press("Home");
  await portrait("front");
  for(let i=1;i<=8;i++){
    await tap("#ys-av-rot-r");
    if(i%2===0)await portrait("angle-"+i);
  }
  await canvas.focus(); await page.keyboard.press("ArrowRight");
  const rect=await canvas.boundingBox(),x=rect.x+rect.width*.5,y=rect.y+rect.height*.51;
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(x+rect.width*.33,y,{steps:5});
  await page.mouse.up();
  await portrait("drag");
  await canvas.focus();await page.keyboard.press("Home");
  await wait(386);
  const light=async () =>canvas.evaluate(c=>{
    const tiny=new OffscreenCanvas(15,18).getContext("2d");
    tiny.drawImage(c,0,0,15,18);
    return Array.from(tiny.getImageData(0,0,15,18).data);
  });
  const last=await light();
  await tap("[data-save]");
  const card=page.locator("dialog.ys-postcard[open]");
  await card.waitFor({state:"visible"});
  const file=page.waitForEvent("download");
  await card.locator("a")[act]();
  const path=await (await file).path();
  const data=readFileSync(path);
  assert.equal(data.readUInt32BE(16),766);assert.equal(data.readUInt32BE(20),1038);
  assert(data.length>130000);
  writeFileSync(out+"/"+width+"-print.png",data);
  const printed=await card.locator("canvas").evaluate(c=>{
    const tiny=new OffscreenCanvas(15,18).getContext("2d");
    tiny.drawImage(c,23,23,720,900,0,0,15,18);
    return Array.from(tiny.getImageData(0,0,15,18).data);
  });
  const difference=printed.reduce((d,v,i)=>d+Math.abs(v-last[i]),0)/printed.length;
  assert(difference<13,"card exposure and framing "+difference);
  const extents=await card.evaluate(d=>[d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight]);
  assert.deepEqual(extents,[0,0]);
  await snap("card");
  await page.keyboard.press("Escape");
  await card.waitFor({state:"detached"});
  const recent=await checkMetrics();
  await tap("[data-foil=wishes]");
  await tap("[data-foil=avatar]");
  await wait(332);
  assert.deepEqual((await checkMetrics()).selected,recent.selected);
  await tap(".ys-dialog-close");
  await album.waitFor({state:"hidden"});
  await wait(310);
  const after=await enter();
  assert.deepEqual(after.selected,recent.selected);
  console.log(width,"portrait",start.dims.slice(2),"selected",count,"options, turn, undo, download and reopen OK");
  await page.close();
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
