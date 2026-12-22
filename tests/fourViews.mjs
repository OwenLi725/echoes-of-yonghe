// Test the public controls, a cancelled and a failed exposure, each download,
// and the opt-in save. Only the local build gets the extra pose observer.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
import {join} from "node:path";
const url=new URL(process.argv[2]||"http://127.0.0.1:5240/");
assert(url.hostname==="127.0.0.1"||url.protocol==="file:");
url.search="?e2e=1";
const folder=process.argv[3]||".work/atelier/fourViews";
const widths=(process.argv[4]||"1260,391,844,320,568,720,1000").split(",").map(Number);
const blocked=process.argv[5]==="blocked";
mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[];
const order=["spring","summer","autumn","winter"];
const names={album:"册页",screen:"四扇屏",scroll:"长卷"};
try{
 for(const width of widths){
  const height=width===375?667:width===455?683:width===391?844:width===320?568:width===844?390:width===568?320:792;
  const touch=width<960;
  const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:width===391?2:1,locale:"zh-CN",
    timezoneId:"America/Los_Angeles",isMobile:touch,hasTouch:touch,offline:url.protocol==="file:"});
  p.on("pageerror",e=>errors.push(e.name));
  p.on("console",m=>{if(m.type()==="error"&&/THREE|WebGL/.test(m.text()))errors.push("shader")});
  p.on("crash",()=>errors.push("crash"));
  if(blocked)await p.addInitScript(()=>Object.defineProperty(window,"indexedDB",{value:undefined}));
  if(url.protocol!=="file:")await p.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch(),source=await response.text();
    const text=source.replace(/window\.__yongheSanctuary=\{residentFrames:\(\)=>(\w+)\.residentFrames\(/,
      "window.__yongheSanctuary={stage:$1,residentFrames:()=>$1.residentFrames(");
    assert.notEqual(text,source);
    await route.fulfill({response,body:text});
  });
  const ready=async()=>{
    await p.waitForFunction(()=>window.__yongheSanctuary);
    await p.locator("#arrival").waitFor({state:"detached",timeout:29000});
    p.setDefaultTimeout(5400);
  };
  const photos=async label=>p.screenshot({path:join(folder,width+"-"+label+".jpg"),quality:95});
  const modal=p.locator("dialog.fs-frame[open]");
  const press=async key=>p.keyboard.press(key);
  const el=sel=>modal.locator(sel);
  const click=async locator=>touch?locator.tap():locator.click();
  const use=sel=>click(el(sel));
  const assertView=async(season,saved="autumn")=>{
    await modal.waitFor();
    assert.equal(await el("[data-season][aria-pressed=true]").getAttribute("data-season"),season);
    await p.waitForFunction(([s,t])=>{
      const g=window.__yongheSanctuary;
      return g.snapshot().season===t&&(!g.stage||g.stage.season===s&&g.stage.watching===s&&!g.stage.takingPrint);
    },[season,saved]);
    assert.match(await el(".fs-stay").textContent(),/^留在[春夏秋冬]天$/u);
  };
  const closed=async season=>{
    await p.locator("dialog.fs-frame").waitFor({state:"detached"});
    await p.waitForFunction(season=>{
      const g=window.__yongheSanctuary;
      return g.snapshot().season===season&&(!g.stage||g.stage.season===season&&!g.stage.watching&&!g.stage.takingPrint);
    },season);
    assert(await p.getByTestId("hud-seasons-btn").isVisible());
    assert.equal(await p.locator("dialog[open]").count(),0);
  };
  const fit=async label=>{
    await photos(label);
    const faults=await modal.evaluate(d=>{
      const list=[];
      for(const entry of d.querySelectorAll("button,a,canvas,.fs-status,header")){
        if(!entry.offsetWidth||entry.hidden)continue;
        const r=entry.getBoundingClientRect(),large=entry.matches("a,button");
        const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
        if(large&&(r.width<35||r.height<35||!entry.contains(hit))||
          entry.scrollWidth>entry.clientWidth+1||r.top<0||r.bottom>innerHeight+1||r.left<0||r.right>innerWidth+1)
          list.push([entry.textContent.trim(),r.left,r.top,r.width,r.height,entry.scrollWidth-entry.clientWidth,hit?.tagName]);
      }
      const title=d.querySelector("header h2");
      if(title.offsetHeight>parseFloat(getComputedStyle(title).lineHeight)+1)list.push("split title");
      return list;
    });
    assert.deepEqual(faults,[],width+" "+label+" "+JSON.stringify(faults));
  };
  const observe=async()=>{
    await p.evaluate(()=>{
      const s=window.__yongheSanctuary.stage;
      if(!s)return;
      const draw=s.drawStill.bind(s);
      window.takes=[];
      s.drawStill=()=>{
        if(window.failOnce){
          window.failOnce=false;
          throw Error("Injected shutter failure");
        }
        const frame=draw();
        if(s.takingPrint){
          const pose={elapsed:s.elapsed,player:s.publicPose(),lens:s.camera.matrixWorld.elements.slice(),
            cast:s.npcs.map(n=>[...n.rig.group.position.toArray(),n.rig.group.rotation.y])};
          const c=document.createElement("canvas");
          c.width=36;c.height=24;
          const g=c.getContext("2d");g.drawImage(frame,0,0,36,24);
          const pixels=Array.from(g.getImageData(0,0,36,24).data).filter((_,i)=>i%4!==3);
          window.takes.push({season:s.season,pose,pixels});
        }
        return frame;
      };
    });
  };
  const file=async style=>{
    const button=el('[data-mount="'+style+'"]');
    if(style!=="album")await click(button);
    const link=el(".fs-download a");
    await link.waitFor({timeout:20000});
    assert.equal(await button.getAttribute("aria-pressed"),"true");
    assert.equal(await el("[data-mount][aria-pressed=true]").count(),1);
    await fit(style);
    const info=await el(".fs-proof").evaluate(async panel=>{
      const card=panel.querySelector("canvas");
      const image=new Image();
      image.src=panel.querySelector("a").href;await image.decode();
      const {naturalWidth:w,naturalHeight:h}=image;
      // A decoded PNG and a GPU canvas can use different downsampling
      // filters. Compare every pixel at its native resolution instead.
      const c=document.createElement("canvas");c.width=w;c.height=h;
      const g=c.getContext("2d",{willReadFrequently:true});
      const original=card.getContext("2d");
      g.drawImage(image,0,0);
      let energy=0,difference=0;
      for(let y=0;y<h;y+=256){
        const rows=Math.min(256,h-y);
        const a=original.getImageData(0,y,w,rows).data,b=g.getImageData(0,y,w,rows).data;
        for(let i=0;i<a.length;i+=4){
          difference=Math.max(difference,Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),
            Math.abs(a[i+2]-b[i+2]),Math.abs(a[i+3]-b[i+3]));
          energy+=b[i]+b[i+1]+b[i+2];
        }
      }
      const light=energy/(w*h*3);
      c.width=c.height=1;
      return {w,h,x:card.width,y:card.height,light,difference};
    });
    const {w,h,x,y,light,difference}=info;
    assert.equal(x,w);assert.equal(y,h);
    assert(light>40&&light<235&&difference<1,width+" "+style+" PNG "+JSON.stringify(info));
    assert(Math.max(w,h)<=3296&&Math.min(w,h)>682);
    const done=p.waitForEvent("download");
    await click(link);
    const dl=await done;
    assert(dl.suggestedFilename().includes(names[style])&&dl.suggestedFilename().endsWith(".png"));
    assert.equal(await dl.failure(),null);
    if(process.argv[6]==="images")await dl.saveAs(join(folder,width+"-"+style+".png"));
    return style+" "+w+"x"+h;
  };
  try{
    await p.goto(url.href);await ready();
    await press("t");await assertView("autumn");
    await press("ArrowRight");await assertView("winter");
    await press("ArrowRight");await assertView("spring");
    await press("ArrowLeft");await assertView("winter");
    await press("2");await assertView("summer");
    await fit("choose");
    await press("t");await closed("autumn");
    await click(p.getByTestId("hud-seasons-btn"));await assertView("autumn");
    await use("[data-season=spring]");await assertView("spring");
    // Make and cancel synchronously, including the busy state before frame 1.
    const busy=await modal.evaluate(d=>{
      d.querySelector(".fs-make").click();
      const wait=d.querySelector(".fs-status").getBoundingClientRect();
      const result=[wait.width>0&&wait.height>0&&wait.bottom<=innerHeight+1&&wait.top>=0,
        d.querySelector(".fs-rail").getAttribute("aria-busy"),d.querySelector(".fs-stay").disabled];
      d.querySelector(".fs-exit").click();
      return result;
    });
    assert.deepEqual(busy,[true,"true",true]);
    await closed("autumn");
    await observe();
    await click(p.getByTestId("hud-settings-btn"));
    await click(p.locator("dialog[open] [data-four]"));
    await assertView("autumn");await use("[data-season=winter]");await assertView("winter");
    if(touch){
      await p.setViewportSize({width:height,height:width});
      await p.waitForTimeout(223);await fit("rotate");
      await p.setViewportSize({width,height});await p.waitForTimeout(305);
    }
    if(url.protocol!=="file:"){
      await p.evaluate(()=>{window.failOnce=true});
      await use(".fs-make");
      await p.waitForFunction(()=>document.querySelector(".fs-status")?.textContent.includes("请重新取景"));
      await fit("retry");await assertView("winter");
    }
    await press("p");
    await el(".fs-download a").waitFor({timeout:30000});
    const info=await p.evaluate(()=>window.takes??[]);
    if(info.length||url.protocol!=="file:"){
      assert.deepEqual(info.map(s=>s.season),order);
      for(const [i,take] of info.entries()){
        assert.deepEqual(take.pose,info[0].pose);
        for(let j=0;j<i;j++){
          const delta=take.pixels.reduce((s,n,k)=>s+Math.abs(n-info[j].pixels[k]),0)/take.pixels.length;
          assert(delta>3.1,width+" flat seasonal view "+i+" vs "+j+" mean difference "+delta);
        }
      }
    }
    const downloads=[];
    for(const style of ["album","screen","scroll"]){
      const shown=await el('[data-mount="'+style+'"]').isVisible();
      if(style==="scroll")assert.equal(shown,width/height>=1.08);
      else assert(shown);
      if(shown)downloads.push(await file(style));
    }
    if(touch)await use(".fs-back");else await press("Escape");
    await assertView("winter");await fit("back");
    await press("Escape");await closed("autumn");
    await click(p.getByTestId("hud-seasons-btn"));await assertView("autumn");
    await use("[data-season=spring]");await assertView("spring");await use(".fs-stay");
    await closed("spring");
    if(!blocked){
      await p.evaluate(()=>window.__yongheSanctuary.flush());
      await p.reload();await ready();
    }
    await press("t");await assertView("spring","spring");
    await use(".fs-exit");await closed("spring");
    await photos("restored");
    assert.deepEqual(errors,[]);
    console.log("OK",width,downloads.join(", "),info.length,"observed exposures",blocked?"no storage":"opt-in persisted");
  }catch(error){
    await photos("failed");
    console.log(width,error.message.slice(0,320));
    throw error;
  }finally{await p.close()}
 }
}finally{await browser.close()}
