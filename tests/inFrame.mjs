// Test the public controls, the fourth wall and the articulated hand,
// including a very short and a very tall viewport. Observe poses locally.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
import {join} from "node:path";
const url=new URL(process.argv[2]||"http://127.0.0.1:5240/");
assert(url.hostname==="127.0.0.1");
url.search="?e2e=1";
const folder=process.argv[3]||".work/atelier/inFrame";
const widths=(process.argv[4]||"1260,391,320,568,844").split(",").map(Number);
mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[];
const order=["spring","summer","autumn","winter"];

try{
 for(const width of widths){
  const height=width===391?844:width===320?568:width===844?390:width===568?320:792;
  const touch=width<960;
  const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:width===391?2:1,locale:"zh-CN",
    timezoneId:"America/Los_Angeles",isMobile:touch,hasTouch:touch});
  p.on("pageerror",e=>errors.push(e.name));
  p.on("console",m=>{if(m.type()==="error"&&/THREE|WebGL/.test(m.text()))errors.push("shader")});
  p.on("crash",()=>errors.push("crash"));
  await p.route("**/assets/index-*.js",async route=>{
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

  const tap=target=>touch?target.tap():target.click();
  const press=key=>p.keyboard.press(key);
  const c=sel=>tap(p.locator(sel));
  const until=async f=>p.waitForFunction(f,null,{timeout:11200});
  const aim=async(x,z,yaw,pitch,distance)=>{
    await p.evaluate(([x,z,a,b,d])=>{
      const g=window.__yongheSanctuary;
      g.teleportTo(x,z);g.setOrbit(a,b,d);
    },[x,z,yaw,pitch,distance]);
    // The path to the pine court passes a roof. Start the comparison
    // on the landing, not during the initial vertical camera move.
    await p.evaluate(()=>new Promise((resolve,reject)=>{
      const start=performance.now();let stable=0,previous;
      const frame=()=>{
        const s=window.__yongheSanctuary.stage,c=s.camera;
        const now=[...c.position.toArray(),...c.quaternion.toArray(),...c.projectionMatrix.elements];
        if(previous&&now.every((v,i)=>Math.abs(v-previous[i])<.00017))stable++;
        else stable=0;
        previous=now;
        if(stable>=8&&performance.now()-start>537)return resolve();
        if(performance.now()-start>9320)return reject(new Error("Orbit did not settle"));
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    }));
  };
  const button=p.locator(".fs-gesture");
  const started=async()=>{
    await button.waitFor();
    assert.equal(await button.getAttribute("aria-pressed"),"true");
    await until(()=>window.__yongheSanctuary.stage.catchPose.ready);
  };
  const framing=()=>p.evaluate(()=>{
    const e=window.__yongheSanctuary.stage.camera.projectionMatrix.elements;
    return [e[0],e[5],e[8],e[9]];
  });
  const restored=async(snapshot)=>{
    assert.equal(snapshot.length,4);
    await p.locator("dialog.fs-frame").waitFor({state:"detached"});
    // A raised umbrella or the lower controls can legitimately shift
    // the lens. Require the exact composition of this walk to return.
    await p.waitForFunction(before=>{
      const s=window.__yongheSanctuary.stage;
      const e=s.camera.projectionMatrix.elements;
      const clean=[e[0],e[5],e[8],e[9]].every((v,i)=>Math.abs(v-before[i])<.0019);
      return !s.takingPrint&&!s.catchPose.live&&!s.watching&&!s.gifts?.root.visible&&clean&&s.camera.near===.25;
    },snapshot,{timeout:11200});
  };
  const frame=()=>p.evaluate(()=>{
    const s=window.__yongheSanctuary.stage;
    return [
      ...s.camera.position.toArray(),...s.camera.quaternion.toArray(),s.camera.fov,s.camYaw,s.camPitch,
      s.playerX,s.playerZ,s.playerYaw
    ];
  });
  const register=async()=>p.evaluate(()=>{
    const s=window.__yongheSanctuary.stage;
    const origin=s.drawStill.bind(s);
    window.book=[];
    window.fitActor=(print=false)=>{
      const lens=s.camera,rig=s.playerRig,bounds={x:1,y:1,right:-1,bottom:-1};
      const vector=rig.group.position.clone();
      const clipped=lens.projectionMatrix.elements[9];
      const stats={season:s.season,elapsed:s.elapsed,step:s.catchPose.rise,name:"",gift:0,body:0};
      rig.group.updateMatrixWorld(true);
      const add=(p)=>{
        p.project(lens);
        const x=(p.x+1)*.5,y=(1-p.y-(print?clipped:0))*.5;
        bounds.x=Math.min(bounds.x,x);bounds.right=Math.max(bounds.right,x);
        bounds.y=Math.min(bounds.y,y);bounds.bottom=Math.max(bounds.bottom,y);
      };
      const actor=rig.body;
      const bind=actor.geometry.attributes.position;
      const indices=actor.geometry.index;
      const from=actor.geometry.drawRange.start,to=Math.min(indices.count,from+actor.geometry.drawRange.count);
      const selected=new Set();
      for(let j=from;j<to;j++)selected.add(indices.getX(j));
      for(const j of selected){
        actor.applyBoneTransform(j,vector.fromBufferAttribute(bind,j));
        add(vector.applyMatrix4(actor.matrixWorld));stats.body++;
      }
      const gift=s.gifts.root.children.find(n=>n.visible);
      if(gift){
        stats.name=gift.name;
        gift.traverse(c=>{
          if(!c.geometry||!c.visible||c.isInstancedMesh)return;
          const pos=c.geometry.getAttribute("position");
          for(let n=0;n<pos.count;n++){
            add(vector.fromBufferAttribute(pos,n).applyMatrix4(c.matrixWorld));
            stats.gift++;
          }
        });
      }
      const paper=s.arch.shelter.rolls.get(rig).item;
      stats.paper=0;
      if(paper?.mesh.visible&&paper.spread>.999){
        // Follow both centres of the eyes toward the actual camera. A
        // complete silhouette can still hide both eyes below the rim.
        const unwound=paper.mesh.matrixWorld.clone().invert();
        const q=lens.position.clone().applyMatrix4(unwound);
        stats.rim=5;
        for(const x of [-.159,.159]){
          const eye=vector.clone().set(x,.317,.341).applyMatrix4(actor.skeleton.bones[3].matrixWorld).applyMatrix4(unwound);
          const steps=Math.ceil(eye.distanceTo(q)*150);
          for(let n=0;n<steps;n++){
            vector.lerpVectors(eye,q,n/steps);
            const r=Math.hypot(vector.x,vector.z)/1.269;
            if(r>1.023)continue;
            stats.rim=Math.min(stats.rim,1.954-.154*r-.242*r*r-vector.y);
          }
        }
        const {position:p,surface}=paper.mesh.geometry.attributes;
        for(let i=0;i<p.count;i++){
          if(surface.getZ(i)===4)continue;
          add(vector.fromBufferAttribute(p,i).applyMatrix4(paper.mesh.matrixWorld));
          stats.paper++;
        }
      }
      return {...bounds,...stats};
    };
    s.drawStill=()=>{
      const next=origin();
      if(s.takingPrint)window.book.push(window.fitActor(true));
      return next;
    };
  });
  const margins=async label=>{
    await photos(label);
    const shape=await p.evaluate(()=>window.fitActor());
    const limit=(await p.locator(".fs-rail").boundingBox()).y/height;
    const banner=await p.locator(".fs-rail header").boundingBox();
    const top=banner&&banner.y<height*.21?(banner.y+banner.height)/height+.006:.022;
    if(shape.x<.012||shape.y<top||shape.right>.988||shape.bottom>limit+.003||
      shape.paper&&shape.rim<.046||
      shape.gift<800||shape.body<9000){
      throw Error(label+" framing "+JSON.stringify({limit,...shape}));
    }
    return shape;
  };
  const camera=async(label="screen")=>{
    const dl=p.locator(".fs-download a");
    await dl.waitFor({timeout:26000});
    const list=await p.evaluate(()=>window.book.splice(0));
    assert.deepEqual(list.map(t=>t.season),order);
    assert.deepEqual(list.map(t=>t.name),["Fallen magnolia","Darter at rest","Ginkgo fan","New snow"]);
    for(const shape of list){
      assert.equal(shape.elapsed,list[0].elapsed);
      assert.equal(shape.step,list[0].step);
      // Printed screens are centred on the off-axis composition. Even
      // the seam facing the next panel should leave a strip of sky.
      const border=(1-Math.min(1,(shape.paper?.796:.53)*height/width))*.5;
      assert(shape.x>border+.003&&shape.y>.017&&shape.right<.997-border&&shape.bottom<.985,JSON.stringify(shape));
    }
    await c("[data-mount=screen]");await dl.waitFor({timeout:16000});
    const loading=p.waitForEvent("download");
    await tap(dl);
    const file=await loading;
    await file.saveAs(join(folder,width+"-"+label+".png"));
    assert.equal(await file.failure(),null);
    await c(".fs-back");
  };
  try{
    await p.goto(url.href);await ready();
    await register();
    await p.waitForTimeout(733);
    // The feature has pointer, touch and keyboard entries. Trigger a
    // shutter before the turn has completed. It must wait for the landing.
    const before=await frame(),gateFrame=await framing();
    if(height>510)assert.deepEqual(gateFrame.slice(2),[0,0]);
    if(width===568)assert(gateFrame[3]<-.02 && gateFrame[3]>-.05);
    if(touch){
      await tap(p.getByTestId("hud-seasons-btn"));
      await tap(button);await c(".fs-make");
    }else{
      await press("c");await p.locator("dialog.fs-frame[open]").waitFor();
      await press("p");
    }
    await camera();
    await started();
    const pose=await margins("gate");
    await press("Escape");await restored(gateFrame);await p.waitForTimeout(246);
    const after=await frame();
    assert.equal(after.length,before.length);
    assert(after.every((x,i)=>Math.abs(x-before[i])<.057),JSON.stringify({before,after}));
    await press("c");await button.waitFor();
    await p.waitForTimeout(296);await press("c");await p.waitForTimeout(109);
    await press("c");await p.waitForTimeout(132);await press("Escape");
    await restored(gateFrame);
    await aim(-27.9,24.8,-.522,.13,7.6);
    const pineFrame=await framing();
    await press("c");await started();
    for(const [i,name] of order.entries()){
      await press(String(i+1));
      await p.waitForTimeout(175);
      const hand=await margins(name);
      assert.equal(hand.season,name);assert(hand.name);
    }
    await c(".fs-exit");await restored(pineFrame);
    await aim(0,47.5,2.67,.184,5.63);
    await tap(p.getByTestId("hud-settings-btn"));
    await c('dialog[open] [data-weather=rain]');await c('dialog[open] [data-paper=vermilion]');
    await press("Escape");
    await until(()=>window.__yongheSanctuary.stage.paperOverhead>.91);
    const rainFrame=await framing();
    if(width<460)assert(Math.abs(rainFrame[2])>.117,"walking projection must hold the paper");
    await press("c");await started();
    await press("2");await p.waitForTimeout(415);
    const wet=await margins("paper");
    assert(wet.paper>4000);
    await press("p");await camera("rain");
    await press("Escape");await restored(rainFrame);
    // Look down the shaft from the highest permitted angle. Check the
    // eye rays on entry and the original high orbit on exit.
    await aim(0,47.5,-1.32,.92,4.8);
    const top=await frame(),high=await framing();
    await press("c");await started();
    const overhead=await margins("high");
    assert(overhead.paper>4000);
    await press("Escape");await restored(high);
    await p.waitForTimeout(428);
    assert((await frame()).every((v,i)=>Math.abs(v-top[i])<.057));
    await aim(0,20.3,2.12,.28,9);
    const bridge=await framing();
    await press("c");await started();
    await margins("bridge");await press("Escape");await restored(bridge);
    await tap(p.getByTestId("hud-settings-btn"));
    await c("dialog[open] [data-weather=sunny]");
    await p.locator("#ys-set-reduce-motion").check();
    await press("Escape");
    await aim(0,20.3,1.016,.138,6.8);
    const stillFrame=await framing();
    await press("c");await started();
    await margins("reduced");
    const zero=await frame();
    await p.waitForTimeout(410);
    assert.deepEqual(await frame(),zero);
    await press("Escape");await restored(stillFrame);
    // Return to the normal controls and take a real step.
    const start=await frame();
    await p.keyboard.down("w");
    await p.waitForTimeout(368);
    await p.keyboard.up("w");
    const finish=await frame();
    assert(Math.hypot(finish.at(-2)-start.at(-2),finish.at(-3)-start.at(-3))>.231);
    assert.deepEqual(errors,[]);
    console.log("OK",width,pose.body,"vertices, immediate shutter, 4 gifts, umbrella, reduced, interruptions, recovery");
  }catch(error){
    await photos("failure");
    console.log(width,error.message.slice(0,321));
    throw error;
  }finally{await p.close()}
 }
}finally{await browser.close()}
