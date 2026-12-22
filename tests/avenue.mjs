// The gateway attendant sweeps and the visitor walks through the same leaves.
// An idle camera cannot earn a discovery. Exercise a fresh browser profile.
import {chromium} from "playwright";
import {strict as assert} from "node:assert";
import {mkdirSync} from "node:fs";
const base=new URL(process.argv[2]||"http://127.0.0.1:5190/");
assert(base.protocol==="file:"||base.hostname==="127.0.0.1");
base.search="?e2e=1";
const out=process.argv[3]||".work/atelier/avenue";
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,args:process.platform==="darwin"?[
  "--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"
]:[]});
try{
  for(const screen of (process.argv[4]||"1260,391,320x932").split(",")){
    const [width,h]=screen.split("x").map(Number);
    const touch=width<500;
    const page=await browser.newPage({viewport:{width,height:h||(touch?844:782)},hasTouch:touch});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.name));
    const capture=async label=>page.screenshot({path:out+"/"+screen+"-"+label+".jpg",quality:93});
    const broom=()=>page.evaluate(()=>{
      const game=window.__yongheSanctuary;
      const monk=game.residentFrames().find(person=>person.id==="monk_mingchen");
      const save=game.snapshot();
      return {swept:monk.swept,player:save.leavesScattered,discovery:save.discoveries.includes("leaf_whirl"),
        walking:monk.moving,x:Math.round(monk.x*100),z:Math.round(monk.z*100)};
    });
    await page.goto(base.href);
    await page.waitForFunction(()=>window.__yongheSanctuary,null,{timeout:25800});
    await page.locator("#arrival").waitFor({state:"detached",timeout:14300});
    const entrance=await page.evaluate(()=>{
      const game=window.__yongheSanctuary;
      const host=game.residentFrames().find(p=>p.id==="monk_mingchen");
      const tag=[...document.querySelectorAll(".ys-world-label")].find(label=>label.textContent.includes("明尘师父"));
      const rect=tag?.getBoundingClientRect();
      return {seen:host.seen,left:host.head.x/innerWidth,right:rect?.right,start:rect?.left};
    });
    assert(entrance.seen&&entrance.left>.136&&entrance.left<.423,
      "Keep the whole face inside the first frame "+JSON.stringify(entrance));
    await capture("gate");
    await page.waitForFunction(()=>window.__yongheSanctuary.residentFrames().find(p=>p.id==="monk_mingchen").swept>0,
      null,{timeout:9261});
    const first=await broom();
    assert.equal(first.player,0);
    assert.equal(first.discovery,false);
    await capture("swept");
    await page.waitForFunction(()=>window.__yongheSanctuary.residentFrames().find(p=>p.id==="monk_mingchen").moving);
    const last=await broom();
    await page.waitForTimeout(430);
    assert.equal((await broom()).swept,last.swept);
    if(touch){
      const box=await page.getByTestId("mobile-joystick").boundingBox();
      const x=box.x+box.width/2,y=box.y+box.height/2;
      const io=await page.context().newCDPSession(page);
      const send=(type,d=0)=>io.send("Input.dispatchTouchEvent",{type,
        touchPoints:type==="touchEnd"?[]:[{x,y:y+d,id:1}]});
      await send("touchStart");await send("touchMove",-37);
      await page.waitForTimeout(1519);await send("touchEnd");
    }else{
      await page.keyboard.down("w");
      await page.waitForTimeout(1519);
      await page.keyboard.up("w");
    }
    await page.waitForTimeout(128);
    await capture("walking");
    const end=await broom();
    console.log(screen,"left",entrance.left.toFixed(3),"swept",last.swept,"walker",end.player);
    assert(end.player>=1);
    assert.deepEqual(errors,[]);
    await page.close();
  }
}finally{
  await browser.close();
}
