// The first meeting needs the same care as a return visit. Watch the
// actual portrait draw and the frames delivered around a real tap.
import {chromium} from "playwright";
import {strict as assert} from "node:assert";
const base=new URL(process.argv[2]||"http://127.0.0.1:8820/");
assert.equal(base.hostname,"127.0.0.1");
base.search="?e2e=1";
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const faults=[];
try{
 for(const width of (process.argv[3]||"391,1280").split(",").map(Number)){
  const touch=width<780,height=touch?844:Math.round(width*.625);
  const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:2,isMobile:touch,hasTouch:touch,locale:"zh-CN"});
  p.on("pageerror",e=>faults.push(e.name));
  p.on("crash",()=>faults.push("crash"));
  p.on("console",m=>{if(m.type()==="error")faults.push("render error")});
  await p.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch(),source=await response.text();
    const text=source.replace(/window\.__yongheSanctuary=\{residentFrames:\(\)=>(\w+)\.residentFrames\(/,
      "window.__yongheSanctuary={stage:$1,residentFrames:()=>$1.residentFrames(");
    assert.notEqual(text,source);
    await route.fulfill({response,body:text});
  });
  await p.goto(base.href);await p.locator("#arrival").waitFor({state:"detached"});
  await p.evaluate(()=>{
    const s=window.__yongheSanctuary.stage,pr=s.previewRenderer,r=s.renderer,g=r.getContext();
    const draw=pr.plate.draw,link=g.linkProgram;
    let active=false,watch=false,links=0,frames=0,points=[];
    const clock=performance.now.bind(performance);
    pr.plate.draw=function(...args){
      active=true;
      try{draw.apply(this,args);if(watch)frames++}finally{active=false}
    };
    g.linkProgram=function(program){if(active&&watch)links++;return link.call(this,program)};
    requestAnimationFrame(function tick(){
      if(watch)points.push(clock());
      requestAnimationFrame(tick);
    });
    window.beginVisit=()=>{points=[];frames=links=0;watch=true};
    window.visitReadout=()=>{
      watch=false;
      const guest=pr.visitor,cat=!!guest.portrait;
      const list=cat?s.cats:s.npcs;
      const original=list.find(item=>item.def.id===s.talkingTo);
      const shared=!cat&&guest.pattern.shape===original?.rig.pattern.shape;
      const ready=cat&&pr.cats.get(s.talkingTo)===guest;
      const gaps=points.slice(1).map((t,i)=>t-points[i]);
      return {id:s.talkingTo,frames,links,shared,ready,max:Math.round(Math.max(...gaps)*10)/10};
    };
  });
  const first=["suyou","monk_mingchen"],rest=["yinxing","xuanmo","florist_qiao","pilgrim_lin_tea"];
  const order=touch?first:first.reverse();
  const front=p.locator("dialog.ys-dialog[open]");
  for(const id of [...order,...rest,...order]){
    const target=()=>p.evaluate(key=>window.__yongheSanctuary.residentFrames().find(v=>v.id===key),id);
    const cat=["suyou","yinxing","xuanmo"].includes(id);
    const {x,z}=await target();
    await p.evaluate(([x,z,a,d])=>{
      const game=window.__yongheSanctuary;game.teleportTo(x,z);game.setOrbit(0,a,d)
    },[x+1.35,z+2.46,cat?.31:.195,touch?8.7:6.927]);
    await p.waitForTimeout(615);
    const pos=(await target()).head;
    if(!touch)await p.mouse.move(pos.x,pos.y);
    await p.evaluate(()=>window.beginVisit());
    await p.waitForTimeout(128);
    if(touch)await p.touchscreen.tap(pos.x,pos.y);else await p.mouse.click(pos.x,pos.y);
    await front.waitFor({timeout:3800});
    await p.waitForTimeout(496);
    const sample=await p.evaluate(()=>window.visitReadout());
    console.log(width,id,"painted",sample.frames,"links",sample.links,"worst",sample.max,"ms");
    assert.equal(sample.id,id);
    assert(sample.frames>=3&&sample.max<250);
    assert.equal(sample.links,0,"a first encounter rebuilt a portrait program");
    assert(cat?sample.ready:sample.shared,"recreated a resident mesh during interaction");
    await p.keyboard.press("Escape");
    await front.waitFor({state:"hidden"});await p.waitForTimeout(365);
  }
  await p.close();
 }
 assert.deepEqual(faults,[]);
}finally{await browser.close()}
