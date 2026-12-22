// Walk to real residents from a clean, isolated save. Only the navigation
// controls are used to acquire meetings. No fixture marks a person as seen.
import {chromium} from "playwright";
import {rolldown} from "rolldown";
import {readFileSync,mkdirSync} from "node:fs";
import {join} from "node:path";
import {strict as assert} from "node:assert";

const [base="http://127.0.0.1:5190/",dir=".work/atelier/profile",size="1260",choice="all",mode="visit"]=process.argv.slice(2);
const url=new URL(base);
assert(url.protocol==="file:"||["localhost","127.0.0.1"].includes(url.hostname));
url.search="?e2e=1";
const src=await rolldown({input:"./src/data/reunions.ts"});
const {output}=await src.generate({format:"esm"});await src.close();
const {guests,encounters,seasonNames}=await import("data:application/javascript;base64,"+Buffer.from(output[0].code).toString("base64"));
const width=Number(size),height=({320:568,391:844,844:390,568:320,1024:768,1366:768})[width]??780;
const mobile=width<990,walk=mode.includes("walk"),shutter=mode.includes("print");
const test=choice==="all"?guests.map((_,i)=>i):choice.split(",").map(Number);
const b=await chromium.launch({channel:"chrome",headless:true,args:["--use-angle=metal","--use-gl=angle","--ignore-gpu-blocklist"]});
mkdirSync(dir,{recursive:true});
const p=await b.newPage({viewport:{width,height},hasTouch:mobile,locale:"zh-CN"});
const faults=[];
p.on("pageerror",e=>faults.push(e.name+" "+e.message.slice(0,93)));
p.on("console",m=>{
  if(m.type()==="error"&&m.text().includes("THREE.WebGL"))faults.push(m.text().slice(0,137));
});
p.setDefaultTimeout(9100);
const l=s=>p.locator(s),pause=ms=>p.waitForTimeout(ms);
const click=async(sel)=>{
  const btn=l(sel);await btn.waitFor({state:"visible"});
  await btn.scrollIntoViewIfNeeded();
  if(mobile)await btn.tap();else await btn.click();
};
const key=s=>p.keyboard.press(s);
const shot=async(tag,delay=221)=>{
  await pause(delay);
  await p.screenshot({path:join(dir,width+"-"+tag+".jpg"),quality:94});
};
const state=()=>p.evaluate(()=>window.__yongheSanctuary.snapshot());
const ready=()=>l(".reunions[open] canvas[data-ready]").waitFor({state:"visible",timeout:6700});
const stage=async()=>{
  await p.waitForFunction(()=>window.__yongheSanctuary);
  await l("#arrival").waitFor({state:"detached",timeout:26551});
  await click("[data-testid=hud-journal-btn]");
  await l(".yx [data-friends]").waitFor();
};
const check=async(tag)=>{
  const problem=await l(".reunions").evaluate(node=>{
    const bad=[...node.querySelectorAll("button,h1,h2,nav,.ry-names,.ry-card,article,aside,section,header,.ry-verse,footer")].filter(e=>{
      if(e.offsetWidth===0)return false;
      return e.scrollWidth>e.clientWidth+2||(!e.matches("section")&&e.scrollHeight>e.clientHeight+2);
    }).map(e=>[e.className||e.tagName,e.innerText.slice(0,9),e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight]);
    const sc=node.querySelector("section");
    return [bad,sc.scrollHeight-sc.clientHeight];
  });
  if(problem[0].length||problem[1]>2)console.log(tag,"layout",JSON.stringify(problem));
  assert.deepEqual(problem[0],[]);
};
const print=async(i,season,close,suffix="")=>{
  const target=guests[i].subject.name;
  const wait=p.waitForEvent("download",{timeout:6500});
  await click("[data-snap]");
  const d=await wait;
  const file=join(dir,width+"-print-"+i+"-"+season+suffix+".png");
  const name=d.suggestedFilename();
  assert(name.includes(target)&&name.includes(seasonNames[season]));
  await d.saveAs(file);
  const data=readFileSync(file);
  assert(data.length>600000);
  assert.equal(data.readUInt32BE(16),2048);
  assert.equal(data.readUInt32BE(20),close?1685:2060);
};
try{
  if(mode.includes("blocked"))await p.addInitScript(()=>Object.defineProperty(window,"indexedDB",{value:undefined}));
  await p.goto(url.href);
  await stage();
  const wardrobe=process.argv[7]?.split(",")??[];
  if(wardrobe.length){
    await click("[data-foil=avatar]");
    for(const id of wardrobe)await click('[data-choice="'+id+'"]');
    await click("[data-foil=discoveries]");
    await l(".yx [data-friends]").waitFor();
  }
  await shot("book");
  const first=await state();
  await click(".yx [data-friends]");await ready();
  await shot("new");
  await check("new");
  assert.equal(await l(".reunions [data-snap]").isVisible(),false);
  assert.equal((await state()).merit,first.merit);
  if(mode.includes("cancel")){
    const start=(await state()).playerWorldPos;
    await click('[data-circle="4"]');await click('[data-guest="wanfu_visitor"]');await ready();
    await click("[data-foot]");
    await p.waitForFunction(point=>{
      const pos=window.__yongheSanctuary.snapshot().playerWorldPos;
      return Math.hypot(pos.x-point.x,pos.z-point.z)>1.25;
    },start);
    await p.keyboard.down("d");await pause(267);await p.keyboard.up("d");
    await pause(489);
    const a=(await state()).playerWorldPos;
    await pause(868);
    const q=await state();
    assert(Math.hypot(q.playerWorldPos.x-a.x,q.playerWorldPos.z-a.z)<.041);
    assert.equal(q.merit,first.merit);
    await click("[data-testid=hud-journal-btn]");await click("[data-friends]");await ready();
    await l('[data-circle="0"]').focus();await key("End");await ready();
    assert.equal(await l('[data-circle][aria-pressed=true]').getAttribute("data-circle"),"5");
    await key("Home");await ready();await l("[data-guest]").first().focus();
    await key("ArrowRight");await ready();
    assert.equal(await l('[data-guest][aria-pressed=true]').getAttribute("data-guest"),"pilgrim_lin_tea");
    await l(".reunions canvas").focus();await key("ArrowRight");await key("Home");
  }
  await click("[data-album]");
  await click(".yx [data-friends]");
  await ready();
  for(const [n,i] of test.entries()){
    const {subject}=guests[i],cat="coatKind" in subject;
    const index=encounters.findIndex(c=>c.visits.includes(guests[i]));
    const s='[data-guest="'+subject.id+'"]';
    if(await l("[data-circle][aria-pressed=true]").getAttribute("data-circle")!==String(index)){
      await click('[data-circle="'+index+'"]');
    }
    await click(s);await ready();
    assert.equal(await l(".ry-card h2").textContent(),subject.name);
    assert.equal(await l(".reunions [data-snap]").isVisible(),false);
    if(n===0||cat)await shot(i+"-solo");
    await check(i+"-solo");
    const start=await state();
    await click(walk?"[data-foot]":"[data-jump]");
    if(cat){
      await p.waitForFunction(id=>{
        const g=window.__yongheSanctuary,f=g.residentFrames().find(c=>c.id===id),p=g.snapshot().playerWorldPos;
        return f?.seen&&Math.hypot(p.x-f.x,p.z-f.z)<2.145;
      },subject.id,{timeout:46000});
      await shot(i+"-cat",1090);
      const pos=await p.evaluate(id=>window.__yongheSanctuary.residentFrames().find(f=>f.id===id),subject.id);
      assert(pos.seen&&pos.head.x>0&&pos.head.x<width&&pos.head.y>0&&pos.head.y<height);
      if(mobile)await p.touchscreen.tap(pos.head.x,pos.head.y);else await p.mouse.click(pos.head.x,pos.head.y);
    }
    await l("dialog[open] .yc-sitting").waitFor({timeout:walk?51900:5200});
    assert.equal(await l("#ys-ritual-dialog-title").textContent(),subject.name);
    await shot(i+"-meet",378);
    const visit=await state();
    const f=await p.evaluate(id=>window.__yongheSanctuary.residentFrames().find(q=>q.id===id),subject.id);
    const change=Math.hypot(start.playerWorldPos.x-visit.playerWorldPos.x,start.playerWorldPos.z-visit.playerWorldPos.z);
    assert(Math.hypot(f.x-visit.playerWorldPos.x,f.z-visit.playerWorldPos.z)<3.62);
    console.log(i,subject.id,Math.round(change)+"m",visit.zone);
    if(cat)await p.evaluate(()=>{
      if(window.__purrCount===undefined)document.addEventListener("sitting-purr",()=>window.__purrCount++,true);
      window.__purrCount=0;
    });
    await click("dialog[open] .yc-sitting");await ready();
    assert.equal(await l(".ry-card h2").textContent(),subject.name);
    assert.equal(await l(".reunions button[data-snap]").isEnabled(),true);
    assert.equal(await l(".reunions header span").textContent(),"已遇 "+(n+1)+" / "+guests.length);
    assert.equal(await l(s+".seen").count(),1);
    await shot(i+"-pair");
    await check(i+"-pair");
    assert.equal(await l('.ry-pose [data-gesture="4"]').isVisible(),cat);
    if(cat){
      assert.equal(await l('.ry-pose [data-gesture="4"]').getAttribute("aria-pressed"),"true");
      const at=Number(await l('.ry-seasons button[aria-pressed="true"]').getAttribute("data-season"));
      if(mode.includes("fur"))await print(i,at,false,"-pet");
      await click("[data-lens]");await ready();await shot(i+"-stroke");
      for(const part of ["left","right"]){
        for(let i=0;i<2;i++)await click("[data-"+part+"]");
        await shot(i+"-stroke-"+part,525);
        await click("[data-center]");
      }
      if(mode.includes("fur")){
        await click('[data-season="'+((at+1)%4)+'"]');await ready();await print(i,(at+1)%4,true,"-pet");
      }
      const count=()=>p.evaluate(()=>window.__purrCount);
      const canvas=l(".reunions .ry-window canvas");
      const tap=async(f,g)=>{
        await canvas.scrollIntoViewIfNeeded();
        const r=await canvas.boundingBox();
        const u=r.x+r.width*f,v=r.y+r.height*g;
        if(mobile)await p.touchscreen.tap(u,v);else await p.mouse.click(u,v);
        await pause(78);
      };
      assert.equal(await count(),1,"first physical contact");
      await tap(.8,.21);assert.equal(await count(),1,"only the cat accepts a stroke");
      // The drum stool is fixed while a taller sitter puts the head
      // lower in the close-up. Use the canvas before trimming.
      const level=wardrobe.includes("tall")?.563:wardrobe.includes("petite")?.43:.506;
      await tap(.417,level);assert.equal(await count(),2,"pet the near cheek");
      await shot(i+"-again",417);
      if(!mobile){
        const r=await canvas.boundingBox();
        await p.mouse.move(r.x+r.width*.41,r.y+r.height*level);
        await p.mouse.down();
        await p.mouse.move(r.x+r.width*.576,r.y+r.height*level,{steps:9});
        await p.mouse.up();
        assert.equal(await count(),2,"a turn is not a stroke");
        await click("[data-center]");
      }
      await canvas.focus();await key("Space");assert.equal(await count(),3,"keyboard");
      await click('[data-gesture="1"]');await pause(127);
      await click('[data-gesture="3"]');await pause(110);
      await click('[data-gesture="4"]');await ready();await pause(401);
      assert.equal(await count(),4,"turn back to the same cat");
      await click('[data-gesture="4"]');assert.equal(await count(),5,"button");
      await click('[data-gesture="0"]');await ready();
      await tap(.792,.344);assert.equal(await count(),5);
      assert.equal(await l('[data-gesture="0"]').getAttribute("aria-pressed"),"true");
      await tap(.403,level);await ready();
      assert.equal(await count(),6,"return to a stroke from a paired portrait");
      await shot(i+"-awake",2558);
      if(mode.includes("fur"))await print(i,(at+1)%4,true,"-awake");
      console.log("contacts",i,await count());
      await click("[data-lens]");await ready();
    }
    if(mode.includes("rotate")&&n===0){
      const sizes=["320x568","568x320","360x800","381x692","391x844","844x390","430x932","667x375",
        "712x990","715x790","960x540","1366x768","1024x704","834x1194","1280x641","1650x910"];
      for(const dim of sizes){
        const [width,height]=dim.split("x").map(Number);
        await p.setViewportSize({width,height});await pause(332);
        await check(dim);await shot(dim,145);
        await click("[data-lens]");await ready();await check(dim+" near");
        await click("[data-lens]");await ready();
      }
      await p.setViewportSize({width,height});await pause(180);
    }
    if(n===0||cat||shutter){
      for(const j of n===0?[0,1,2,3]:[i%4]){
        await click('[data-season="'+j+'"]');
        await click('[data-gesture="'+j+'"]');
        if(j===2||cat)await click("[data-lens]");
        await ready();await shot(i+"-pose-"+j,492);
        const near=await l(".ry-crop").count()>0;
        if(shutter)await print(i,j,near);
        if(near)await click("[data-lens]");
      }
    }
    assert.equal((await state()).merit,visit.merit);
  }
  await key("Escape");await l(".reunions").waitFor({state:"detached"});
  await pause(964);
  if(!mode.includes("blocked")){
    await p.reload();await stage();
    await click(".yx [data-friends]");await ready();
    assert.equal(await l(".reunions header span").textContent(),"已遇 "+test.length+" / "+guests.length);
    for(let j=0;j<encounters.length;j++){
      await click('[data-circle="'+j+'"]');
      for(const guest of encounters[j].visits){
        const selector='[data-guest="'+guest.subject.id+'"].seen';
        assert.equal((await l(selector).count())===1,test.includes(guests.indexOf(guest)));
      }
    }
    await key("Escape");
  }
  assert.deepEqual(faults,[]);
  console.log("Pass",width,mode,test.length);
}catch(e){
  await shot("fault",100).catch(()=>{});
  console.log("failure",e.name,e.message.slice(0,665),faults.slice(0,3));
  process.exitCode=1;
}finally{await b.close()}
