// Inspect the projection of the actual tools during the greeting and
// reply, including the lowest tassel, against the live page and canvas.
// The normal pointer / touchscreen route is covered in encounters.mjs.
import {chromium} from "playwright";
import {strict as assert} from "node:assert";
import {writeFileSync,mkdirSync} from "node:fs";
const url=new URL(process.argv[2]??"http://127.0.0.1:5240/");
assert.equal(url.hostname,"127.0.0.1");
url.search="?e2e=1";
const folder=process.argv[3]||".work/atelier/tools";
mkdirSync(folder,{recursive:true});
const views=process.argv[4]?.split(",")??["391","320","1260","568","844","768"];
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[],stats=[],bad=[];
const heights={391:844,320:568,1260:786,568:320,844:390,768:1024};
try{
  const p=await browser.newPage({viewport:{width:1280,height:784},deviceScaleFactor:1,locale:"zh-CN"});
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
  const picks=await p.evaluate(()=>{
    const s=window.__yongheSanctuary.stage;
    return s.npcs.filter(n=>n.rig.work||n.rig.role==="sweeping_monk"||n.rig.role==="gardener").map(n=>n.def.id);
  });
  assert(picks.length>=13);
  const only=process.argv[5]?.split(",");
  const group=only?picks.filter(id=>only.includes(id)):picks;
  if(only)assert.equal(group.length,only.length);
  for(const width of views.map(Number)){
    const height=heights[width];
    await p.setViewportSize({width,height});
    for(const id of group){
      await p.evaluate(id=>{
        const a=window.__yongheSanctuary,s=a.stage;
        const def=s.npcs.find(n=>n.def.id===id).def;
        a.teleportTo(def.x+1.43,def.z+2.679);
        a.setOrbit(0,.195,6.927);
        s.callbacks.onNpcClick(def);
      },id);
      await p.waitForFunction(()=>window.__yongheSanctuary.stage.previewRenderer.lastTime>=0);
      await p.waitForTimeout(299);
      if((width===391||width===320||width===1260)&&["monk_mingchen","north_path","keeper_shen","lin_uncle","wanfu_carpenter","falun_musician","pilgrim_lin_tea","pilgrim_su_willow","hermit_qimen","florist_qiao"].includes(id))
        await p.screenshot({path:folder+"/"+width+"-"+id+".jpg",quality:94});
      const report=await p.evaluate(id=>{
        const s=window.__yongheSanctuary.stage,preview=s.previewRenderer;
        const canvas=preview.targetCanvas;
        const r=canvas.getBoundingClientRect();
        const paper=canvas.closest("dialog").querySelector(".ys-dialog-head").getBoundingClientRect();
        const stacked=matchMedia("(max-aspect-ratio:6/5) and (min-height:450px)").matches;
        const minX=Math.max(0,r.left),maxX=Math.min(r.right,stacked?innerWidth:paper.left);
        const minY=Math.max(0,r.top),maxY=Math.min(r.bottom,stacked?paper.top:innerHeight);
        const rig=preview.visitor,body=rig.body;
        const {position,skinIndex}=body.geometry.attributes;
        const tools=[];
        for(let j=0;j<position.count;j++){
          const k=skinIndex.getX(j);
          if(k===20||k===23||k===24||k===35||k===36||k===41||k===42)tools.push(j);
        }
        const p=rig.group.position.clone();
        let left=Infinity,right=Infinity,top=Infinity,bottom=Infinity;
        // Sample motion rather than just the first frame that happens
        // to be on the monitor. Reading may interrupt an earlier reply.
        rig.reply("坐一坐，还记得南边的那盏灯吗？","show");
        preview.camera.updateMatrixWorld(true);
        for(let i=0;i<39;i++){
          const t=i/12;
          rig.glance(-.112+.149*Math.cos(t*3.16));
          rig.lookAtLevel(.127*Math.sin(t*3.15));
          if(id==="falun_musician")rig.flute(Math.max(0,Math.min(1,t*1.7,4.7-t*1.7)),i%4);
          rig.animate("still",0,t,false,1/12,0);
          rig.group.updateMatrixWorld(true);
          for(const j of tools){
            body.getVertexPosition(j,p).applyMatrix4(body.matrixWorld).project(preview.camera);
            const x=r.left+(p.x+1)*r.width/2,y=r.top+(1-p.y)*r.height/2;
            left=Math.min(left,x-minX);right=Math.min(right,maxX-x);
            top=Math.min(top,y-minY);bottom=Math.min(bottom,maxY-y);
          }
        }
        return {count:tools.length,gap:[left,right,top,bottom].map(v=>Math.floor(v*10)/10)};
      },id);
      stats.push({width,id,...report});
      if(!report.count||report.gap.some(v=>!Number.isFinite(v)||v<0)){
        console.warn("Clipped",width,id,report.gap);
        bad.push({width,id,...report});
      }
      await p.keyboard.press("Escape");
      await p.locator("dialog[open]").waitFor({state:"detached"});
    }
    console.log(width,group.length,"guests",39*group.length,"poses");
  }
  writeFileSync(folder+"/gaps.json",JSON.stringify(stats));
  assert.deepEqual(errors,[]);
  assert.deepEqual(bad,[]);
}finally{await browser.close()}
