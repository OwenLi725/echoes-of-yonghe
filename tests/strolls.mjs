// Visit all three illustrated walks from a clean journal through the visible
// controls, including the still version and a cancelled crossing.
import {chromium} from "playwright";
import {rolldown} from "rolldown";
import {readFileSync,mkdirSync} from "node:fs";
import {join} from "node:path";
import {strict as assert} from "node:assert";

const [base="http://127.0.0.1:5190/",dir=".work/atelier/strolls",size="1260",mode="pages",which="all"]=process.argv.slice(2);
const url=new URL(base);
assert(url.protocol==="file:"||["localhost","127.0.0.1"].includes(url.hostname));
url.search="?e2e=1";
const src=await rolldown({input:"./src/data/promenades.ts"});
const {output}=await src.generate({format:"esm"});await src.close();
const {promenades}=await import("data:application/javascript;base64,"+Buffer.from(output[0].code).toString("base64"));
const width=Number(size),height=({320:568,391:844,844:390,568:320,1024:768,1366:768,667:375})[width]??780;
const phone=width<990,pages=mode.includes("pages"),rotate=mode.includes("rotate");
const b=await chromium.launch({channel:"chrome",headless:true,args:["--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"]});
mkdirSync(dir,{recursive:true});
const viewport={width,height};
const p=await b.newPage({viewport,hasTouch:phone,locale:"zh-CN",reducedMotion:pages?"reduce":"no-preference"});
const faults=[],sizes=["320x568","568x320","360x800","381x692","391x844","844x390","430x932","667x375",
 "712x990","715x790","960x540","1366x768","1024x704","834x1194","1280x641","1650x910"];
p.on("pageerror",e=>faults.push(e.name+" "+e.message.split("?")[0].slice(0,94)));
p.on("console",m=>{
  if(m.type()==="error"&&m.text().includes("THREE."))faults.push(m.text().split("?")[0].slice(0,127));
});
p.setDefaultTimeout(8400);
const l=s=>p.locator(s),wait=t=>p.waitForTimeout(t);
const tap=sel=>l(sel)[phone?"tap":"click"]();
const key=k=>p.keyboard.press(k);
const shot=async(tag,pause=179)=>{
  await wait(pause);
  await p.screenshot({path:join(dir,width+"-"+tag+".jpg"),quality:94});
};
const open=async()=>{
  await p.waitForFunction(()=>window.__yongheSanctuary);
  await l("#arrival").waitFor({state:"detached",timeout:26551});
  await tap("[data-testid=hud-journal-btn]");
  await tap(".yx [data-friends]");
  await l(".reunions[open] canvas[data-ready]").waitFor({timeout:11351});
  await tap(".reunions [data-notes]");
  await l(".rw-notes[open]").waitFor();
};
const close=async()=>{
  await tap(".rw-notes [data-shut]");
  if(await l(".reunions[open]").count())await tap(".reunions [data-close]");
  if(await l(".rw-path[open]").count())await tap(".rw-path [data-return]");
  assert.equal(await l("dialog[open]").count(),0);
};
const collected=()=>l(".rw-notes [data-leaf].collected").count();
const select=id=>tap('.rw-notes [data-leaf="'+id+'"]');
const issues=[];
const bounds=async(label)=>{
  const clips=await p.evaluate(()=>{
    const elements=[".rw-notes",".rn-view",".rw-path",".reunions"].map(s=>document.querySelector(s+"[open]")).filter(Boolean);
    const bad=[];
    for(const dialog of elements){
      const rect=dialog.getBoundingClientRect();
      for(const e of [dialog,...dialog.querySelectorAll("header,button,section,article,figure,figcaption,footer,h1,h2,p,nav,.rn-front>div,.rn-colophon,.rw-title,.rw-memory")]){
        if(e.offsetWidth===0)continue;
        const r=e.getBoundingClientRect(),id=e.getAttribute("class")||e.tagName;
        if(e.tagName==="BUTTON"&&!e.disabled&&dialog.matches(".rn-view")){
          const hit=document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5);
          if(!e.contains(hit))bad.push(["covered",e.getAttribute("aria-label")]);
        }
        const over=[e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight];
        if(over[0]>2||over[1]>3||r.left<rect.left-2||r.right>rect.right+2||r.bottom>rect.bottom+2||r.top<rect.top-2)
          bad.push([id,...over,...[r.x,r.y,r.width,r.height].map(Math.round)]);
      }
    }
    return bad;
  });
  if(clips.length)issues.push([label,clips]);
};
const resize=async(tag)=>{
  for(const dim of sizes){
    const [w,h]=dim.split("x").map(Number);
    await p.setViewportSize({width:w,height:h});await wait(190);
    await bounds(tag+" "+dim);await shot(tag+"-"+dim,56);
  }
  await p.setViewportSize(viewport);await wait(210);
};
const current=()=>p.evaluate(()=>{
  const scene=window.__yongheSanctuary;
  const at=scene.snapshot().playerWorldPos;
  return [at.x,at.z,...scene.residentFrames().filter(s=>s.strolling).flatMap(s=>[s.x,s.z])];
});
const play=async(story)=>{
  const {key:id,cast,stages}=story;
  const expected=stages.flatMap(s=>[...(s.enRoute??[]),...(s.lines??[])]).map(c=>c[2]);
  const box=l(".rw-path[open]");
  await tap("[data-journey]");await box.waitFor();
  await p.evaluate(cast=>{
    const g=window.__yongheSanctuary,d=document.querySelector("dialog.rw-path");
    const sum=window.walkFrames={heard:[],samples:0,lost:0,nearest:50,gap:1};
    let prior=0,transition=0,marker="";
    const step=t=>{
      if(!d.open)return;
      const text=d.querySelector(".rw-voice:not([hidden]) p")?.innerText;
      if(text&&sum.heard.at(-1)!==text)sum.heard.push(text);
      const next=d.dataset.leg;
      if(marker!==next){transition=t;marker=next}
      if(t-prior>70&&t-transition>130){
        const faces=g.residentFrames().filter(a=>cast.includes(a.id));
        const [a,b]=faces;
        sum.samples++;
        sum.nearest=Math.min(sum.nearest,Math.hypot(a.x-b.x,a.z-b.z));
        if(!faces.every(({seen,head:h})=>seen&&h.x>.084*innerWidth&&h.x<.916*innerWidth&&h.y>.091*innerHeight&&h.y<.82*innerHeight))sum.lost++;
        sum.gap=Math.min(sum.gap,Math.hypot(a.head.x-b.head.x,a.head.y-b.head.y)/Math.min(innerWidth,innerHeight));
        prior=t;
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  },cast);
  await shot(id+"-opening",pages?302:670);await bounds(id+" opening");
  if(pages){
    for(let i=0;i<expected.length;i++){
      assert.equal(await l(".rw-voice p").textContent(),expected[i]);
      if(i===expected.length-2)await shot(id+"-line");
      await wait(84);
      await tap(".rw-path [data-wait]");
    }
  }else{
    await p.waitForFunction(()=>document.querySelector(".rw-path").dataset.leg!=="0",null,{timeout:18000});
    await wait(1188);
    await key("Space");await wait(390);
    assert.equal(await l(".rw-path [data-wait]").getAttribute("aria-label"),"继续");
    const frozen=await current();await shot(id+"-paused",544);assert.deepEqual(await current(),frozen);
    await key("p");await l(".ys-postcard[open]").waitFor();
    await key("Escape");await wait(146);
    assert.equal(await l(".rw-path [data-wait]").getAttribute("aria-label"),"继续");
    await key("Space");
    await l(".rw-memory").waitFor({state:"visible",timeout:63300});
  }
  await shot(id+"-end",454);await bounds(id+" end");
  const view=await p.evaluate(()=>window.walkFrames);
  console.log(id,view.samples,"framed",view.samples-view.lost,"apart",+view.nearest.toFixed(3),"head gap",+view.gap.toFixed(3));
  assert.deepEqual(view.heard,expected);
  assert(view.samples>3&&view.nearest>1&&view.gap>.105&&view.lost===0);
  await tap(".rw-memory [data-card]");await shot(id+"-card");await tap(".ys-postcard button");
  await tap(".rw-path [data-unfold]");
  await p.waitForFunction(()=>document.querySelector("[data-save-note]")?.disabled===false);
  await shot(id+"-leaf");await bounds(id+" leaf");
  if(rotate&&id==="home")await resize("leaf");
  if(await l(".rw-notes [data-turn]").isVisible()){
    await tap(".rw-notes [data-turn]");await shot(id+"-other");
    assert.equal(await l(".rw-notes").getAttribute("data-side"),"1");
  }
  await tap(".rn-spread [data-study]:visible >> nth=0");await shot(id+"-large");
  const first=await l(".rn-view p").innerText();
  await key("ArrowRight");await wait(100);await bounds(id+" focus");
  assert.notEqual(await l(".rn-view p").innerText(),first);
  if(rotate&&id==="home")await resize("enlarged");
  await tap('.rn-view [data-flip="1"]');
  assert.equal(await l(".rn-view p").innerText(),first);
  await tap('.rn-view [data-flip="0"]');
  assert.notEqual(await l(".rn-view p").innerText(),first);
  await tap(".rn-view [data-fold]");
  if(!mode.includes("print"))return;
  const waitForFile=p.waitForEvent("download",{timeout:9803});
  await tap(".rw-notes [data-save-note]");
  const print=await waitForFile;
  assert(print.suggestedFilename().includes(story.title));
  const output=join(dir,width+"-"+id+".png");
  await print.saveAs(output);
  const file=readFileSync(output);
  assert(file.length>1500000);
  assert.deepEqual([file.readUInt32BE(16),file.readUInt32BE(20)],[2520,1560]);
};
try{
  if(mode.includes("blocked"))await p.addInitScript(()=>Object.defineProperty(window,"indexedDB",{value:undefined}));
  await p.goto(url.href);
  await open();await shot("unseen");
  assert.equal(await collected(),0);
  assert(!await l("[data-save-note]").isVisible());
  await bounds("unseen");
  if(rotate)await resize("unseen");
  await key("ArrowLeft");assert.equal(await l('[data-leaf][aria-pressed="true"]').getAttribute("data-leaf"),"magnolia");
  await tap(".rw-notes [data-journey]");await wait(300);
  await key("Escape");await wait(350);
  assert.equal(await l("dialog[open]").count(),0);
  await open();assert.equal(await collected(),0);
  let total=0;
  for(const story of promenades){
    if(which!=="all"&&!which.split(",").includes(story.key))continue;
    await select(story.key);await shot(story.key+"-cover");
    await play(story);assert.equal(await collected(),++total);
  }
  await close();
  const temporary=mode.includes("blocked");
  if(temporary){
    await open();
    assert.equal(await collected(),total);
    await shot("temporary");await close();
  }
  await p.reload();await open();
  assert.equal(await collected(),temporary?0:total);
  await shot("restored");await close();
  console.log("collected",total,"reloaded",temporary?0:total,width,"layout issues",JSON.stringify(issues).slice(0,1450));
  assert.deepEqual(issues,[]);
  assert.deepEqual(faults,[]);
}finally{await b.close()}
