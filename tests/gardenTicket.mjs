// The ticket must work from a blank profile and from the portable HTML.
// Use real controls, no privileged game operations or injected save data.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync,readFileSync} from "node:fs";
import {join} from "node:path";

const base=new URL(process.argv[2]||"http://127.0.0.1:8821/");
const offline=base.protocol==="file:";
assert(offline||base.hostname==="127.0.0.1");
const dir=process.argv[3]||".work/atelier/tickets";
mkdirSync(dir,{recursive:true});
const sizes=(process.argv[4]||"1380,391,568,320").split(",").map(Number);
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
try{
 for(const width of sizes){
  const touch=width<900;
  const height=width===320?568:width===568?320:width===844?390:touch?844:784;
  const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:touch,isMobile:touch,offline,locale:"zh-CN"});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.name));
  p.on("crash",()=>errors.push("crash"));
  p.on("request",r=>{if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==base.origin)errors.push("external request")});
  p.setDefaultTimeout(5200);
  const ready=async()=>{
    await p.locator("#ys-ticket").waitFor({state:"visible",timeout:35000});
    await p.locator("#arrival").waitFor({state:"detached",timeout:35000});
    assert(await p.evaluate(()=>!window.__yongheSanctuary));
  };
  const wait=ms=>p.waitForTimeout(ms);
  const press=async s=>p.locator(s)[touch?"tap":"click"]();
  const ticket=p.locator("dialog.gt-card[open]");
  const tab=s=>press("dialog.gt-card[open] "+s);
  const shot=async label=>p.screenshot({path:join(dir,width+"-"+label+".jpg"),quality:94});
  const snap=async label=>{
    await shot(label);
    const bad=await ticket.evaluate(d=>{
      const errors=[];
      for(const b of d.querySelectorAll("button")){
        const r=b.getBoundingClientRect();
        if(r.top<0||r.bottom>innerHeight+.5||r.left<0||r.right>innerWidth+.5||
          !b.contains(document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5)))errors.push(b.textContent);
      }
      return errors;
    });
    assert.deepEqual(bad,[],label+" clipped controls at "+width);
  };
  const take=async (tag,title)=>{
    await ticket.locator("[data-save]:enabled").waitFor();
    assert.equal(await ticket.locator("[data-save]").textContent(),"保存书签");
    const downloading=p.waitForEvent("download");
    await tab("[data-save]");
    const download=await downloading;
    assert.equal(download.suggestedFilename(),"雍和拾音 · "+title+".png");
    const path=join(dir,width+"-"+tag+".png");
    await download.saveAs(path);
    const png=readFileSync(path);
    assert.equal(png.toString("ascii",1,4),"PNG");
    assert.equal(png.readUInt32BE(16),960);assert.equal(png.readUInt32BE(20),2160);
    assert(png.length>140000);
  };
  const play=async id=>{await tab("[data-stop="+id+"]");await tab("[data-go]")};
  const close=async()=>{await p.keyboard.press("Escape");await p.locator("dialog[open]").waitFor({state:"hidden"});await wait(390)};
  const open=()=>press("#ys-ticket");
  await p.goto(base.href,{timeout:39000});await ready();
  await shot("entry");
  await open();await snap("menu");
  if(!touch){
    await ticket.locator("[data-stop=cat_suyou]").focus();
    await p.keyboard.press("ArrowLeft");
    assert.equal(await p.locator(":focus").getAttribute("data-stop"),"evening_drum");
    await p.keyboard.press("l");await ticket.waitFor({state:"hidden"});await p.keyboard.press("l");
  }
  assert.equal(await ticket.locator("[data-stop]").count(),9);
  assert.equal(await ticket.locator(".gt-stamped").count(),0);
  await tab("[data-stop=seven_wheels]");await snap("long");
  await tab("[data-tab=prints]");await snap("locked");
  await tab("[data-print='8']");await tab("[data-save]");
  await snap("lamps");
  const lamp=i=>tab("[data-lamp='"+i+"']");
  const lit=()=>ticket.locator("[data-lamp][aria-pressed=true]").count();
  assert.equal(await lit(),4);
  await lamp(0);assert.equal(await lit(),5);
  await tab("[data-back]");assert.equal(await lit(),4);
  await tab("[data-help]");await snap("help");
  assert.equal(await ticket.locator(".gt-suggest").getAttribute("data-lamp"),"4");
  if(touch)await lamp(4);else await p.keyboard.press("5");
  assert.equal(await lit(),9);
  await snap("won");
  await tab("[data-help]");
  await take("lit","九灯长明");
  await snap("prize");
  await tab("[data-tab=lights]");await tab("[data-next]");
  await lamp(0);
  assert.equal(await lit(),6);
  await wait(707);await p.reload({timeout:39000});await ready();
  if(touch)await open();else await p.keyboard.press("l");
  await tab("[data-tab=lights]");
  assert.equal(await lit(),6);
  assert.match(await ticket.locator(".gt-label").innerText(),/第 2 局.*1 步/);
  await lamp(8);assert.equal(await lit(),9);
  await tab("[data-tab=stamps]");
  await play("cat_suyou");await wait(550);
  if(touch)await press('[aria-label="寺猫 · 酥油"]');else await p.keyboard.press("e");
  await p.locator("dialog[open] .yc-figure").waitFor();
  assert.equal(await p.locator("dialog[open] h1").textContent(),"酥油");
  await close();
  for(const [key,hit]of [["morning_bell","#ys-bell-strike-btn"],["evening_drum","#ys-drum-center-btn"]]){
    await open();await play(key);
    await p.locator(hit).waitFor();await wait(518);await press(hit);await wait(242);
    await press("dialog[open] [data-exit]");await wait(460);
  }
  await open();await snap("line");
  assert.equal(await ticket.locator(".gt-stamped").count(),3);
  await tab("[data-keep]");
  assert.equal(await ticket.locator(".ready").count(),2);
  await take("three","钟鼓相迎");await snap("three");
  await tab("[data-tab=stamps]");
  const whole=width===Math.max(...sizes)||width===391;
  if(whole){
    for(const [id,room] of [
      ["vase_arranged","[data-cut]"],["four_strings",".gate-room"],["stele_rubbing",".ink-stone"],
      ["dipper",".star-room"],["seven_wheels",".wheel-room"],["five_tones","[data-tone]"],
      ["rain",".ou-window"],["duet",".yw-willow"],["beasts",".ev-sky"]
    ]){
      if(["rain","duet","beasts"].includes(id))await tab("[data-visit="+id+"]");else await play(id);
      await p.locator(room).first().waitFor();
      await wait(299);await shot(id);
      const act=s=>press("dialog[open] "+s);
      if(id==="vase_arranged"){
        for(const flower of ["bamboo","chrysanthemum","magnolia"])await act("[data-cut="+flower+"]");
        await act("[data-turn]");await act("[data-present]");
      }else if(id==="four_strings"){
        await act('[data-study=strings]:visible');
        for(const n of [1,2,3,4,3,2,3,1]){await act("[data-string='"+(n-1)+"']");await wait(88)}
      }else if(id==="stele_rubbing"){
        const dab=p.getByTestId("stele-dab-btn");
        for(let i=0;i<35&&await dab.textContent()!=="保存拓片";i++)await dab[touch?"tap":"click"]();
        assert.equal(await dab.textContent(),"保存拓片");
      }else if(id==="dipper"){
        for(const by of [-4,3,-2])for(let n=0;n<Math.abs(by);n++)await act("[data-turn='"+Math.sign(by)+"']");
        assert.equal(await p.locator(".star-room").getAttribute("data-locked"),"7");
      }else if(id==="seven_wheels"){
        await act("[data-passage]");
        await p.locator(".wheel-room [role=status]").filter({hasText:"七轮齐转"}).waitFor();
      }else if(id==="five_tones"){
        if(await p.locator("dialog[open] [data-help]").getAttribute("aria-pressed")!=="true")await act("[data-help]");
        for(let n=0;n<3;n++){
          await act("[data-hear]");await p.locator("[data-hear]:enabled").waitFor();
          const melody=await p.locator(".nv-phrase b").allTextContents();
          assert.equal(melody.length,n+3);
          for(const note of melody)await act("[data-tone='"+"宫商角徵羽".indexOf(note)+"']");
        }
      }
      await wait(212);await shot(id+"-done");
      await close();await open();
      if(!["rain","duet","beasts"].includes(id))assert.equal(await ticket.locator("[data-stop="+id+"].gt-stamped").count(),1,id);
      console.log(width,id);
    }
    assert.equal(await ticket.locator(".gt-stamped").count(),9);
    await snap("filled");
    await tab("[data-tab=prints]");
    assert.equal(await ticket.locator(".ready").count(),9);
    await tab("[data-print='7']");await take("north","雁归北斗");await snap("album");
  }
  await tab(".gt-exit");await ticket.waitFor({state:"hidden"});
  await p.goto(base.href+"?play=lamps",{timeout:39000});await ready();
  assert.equal(await lit(),9);
  assert.match(await ticket.locator(".gt-label").innerText(),/第 2 局.*2 步/);
  await tab("[data-tab=stamps]");assert.equal(await ticket.locator(".gt-stamped").count(),whole?9:3);
  await tab("[data-stop=seven_wheels]");await tab("[data-walk]");await ticket.waitFor({state:"hidden"});
  await wait(598);await open();await tab(".gt-exit");
  assert.deepEqual(errors,[]);
  console.log("OK",width,height,offline?"offline":"web",whole?"nine stamps, nine bookmarks and three PNG files":"three stamps and two PNG files","lamps, return visit");
  await p.close();
 }
}finally{await browser.close()}
