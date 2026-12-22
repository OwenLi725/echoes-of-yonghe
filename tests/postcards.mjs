// Two real downloads per viewpoint. Check the decoded pixels in the files,
// rather than trusting link titles or a comparison to an in-memory preview.
import {chromium} from "playwright";
import {strict as assert} from "node:assert";
import {mkdirSync,readFileSync,writeFileSync} from "node:fs";
const url=new URL(process.argv[2]||"http://127.0.0.1:8820/");
assert(url.protocol==="file:"||url.hostname==="127.0.0.1");
url.search="?e2e=1";
const out=process.argv[3]||".work/atelier/plates";
const sizes=(process.argv[4]||"1280,391,568,320").split(",").map(Number);
const mode=process.argv[5]||"standard";
const browser=await chromium.launch({channel:"chrome",headless:true,args:process.platform==="darwin"?[
  "--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const faults=[];
mkdirSync(out,{recursive:true});
try{
 for(const width of sizes){
  const height=({1280:800,391:844,568:320,320:568,844:390,1024:768,1440:900})[width]||800;
  const small=width<890;
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:small?2:1,
    locale:"zh-CN",isMobile:small,hasTouch:small,acceptDownloads:true,offline:url.protocol==="file:"});
  page.setDefaultTimeout(16400);
  page.on("pageerror",e=>faults.push(e.message.slice(0,125)));
  page.on("console",m=>{if(m.type()==="error")faults.push(m.text().slice(0,128))});
  page.on("crash",()=>faults.push("crash"));
  if(mode==="fallback"||mode==="second"){
    await page.addInitScript(second=>{
      // Simulate a transient allocation that yielded no usable picture.
      // Do not lose the actual game context.
      const api=WebGL2RenderingContext.prototype,read=api.readPixels;
      api.readPixels=function(...args){
        if(this.canvas.id==="ys-canvas"&&args[2]*args[3]>1500000&&window.missOnce){
          if(second&&!window.firstOkay){window.firstOkay=true;return read.apply(this,args)}
          window.missOnce=false;window.missed=true;
          return;
        }
        return read.apply(this,args);
      };
    },mode==="second");
  }
  await page.goto(url.href);
  await page.waitForFunction(()=>window.__yongheSanctuary);
  await page.locator("#arrival").waitFor({state:"detached"});
  const wait=t=>page.waitForTimeout(t);
  const tap=target=>target[small?"tap":"click"]();
  const canvas=page.locator("#ys-canvas"),dialog=page.locator(".ys-postcard[open]");
  const check=dialog.getByRole("checkbox",{name:"题签",exact:true}),link=dialog.locator("a");
  await wait(610);
  const live=await canvas.evaluate(c=>{
    window.changes=0;
    new MutationObserver(a=>window.changes+=a.length).observe(c,{attributes:true,attributeFilter:["width","height"]});
    return [c.width,c.height];
  });
  const cases=mode==="tour"?[
    ["gate",0,47.5,0],["bridge",0,16,0],["steps",0,-17.1,0],["hall",0,-36,0],["teacher",0,-107,0],
    ["night",0,-152,0],["tea",30,40,0],["snow",0,42,0]]:[["entry",0,47.5,0]];
  for(const [name,x,z,yaw] of cases){
    const stem=out+"/"+width+"-"+name;
    if(mode==="tour"&&name==="bridge")await page.keyboard.press("f");
    await page.evaluate(([name,x,z,yaw])=>{
      const g=window.__yongheSanctuary;
      if(name!=="entry"){
        g.setAtmosphere(name==="night"?"night":"noon",name==="snow"?"snow":"sunny");
        g.teleportTo(x,z);g.setOrbit(yaw,.167,8.82);
      }
      window.missOnce=true;
    },[name,x,z,yaw]);
    await wait(865);
    const begin=Date.now();
    const photo=page.locator("#echo-photo");
    if(await photo.isVisible())await tap(photo);
    else await page.keyboard.press("p");
    await dialog.waitFor();
    if(mode==="fallback"||mode==="second"){
      assert.equal(await dialog.locator("[data-walkers]").count(),0);
      assert(await page.evaluate(()=>window.missed));
    }
    const shown=Date.now()-begin;
    await link.waitFor();
    const ready=Date.now()-begin;
    const controls=await dialog.evaluate(d=>{
      const boxes=Array.from(d.querySelectorAll("a,label,button"),el=>el.getBoundingClientRect());
      return {visible:boxes.every(b=>b.left>=0&&b.top>=0&&b.bottom<=innerHeight+.1&&b.right<=innerWidth+.1&&b.height>=40),
        overflow:d.scrollWidth-d.clientWidth,overlap:boxes.some((a,i)=>boxes.some((b,j)=>j>i&&a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top))};
    });
    await page.screenshot({path:stem+".jpg",quality:88});
    assert.deepEqual(controls,{visible:true,overflow:0,overlap:false});
    if(mode==="street"){
      const walkers=dialog.getByRole("checkbox",{name:"路人",exact:true});
      await walkers.waitFor();
      assert(await walkers.isChecked());
      const keep=async (quiet,frame,label)=>{
        await link.waitFor();
        const title=await link.getAttribute("download");
        assert.equal(title.includes("清景"),quiet);
        assert.equal(title.includes("原景"),!frame);
        const [download]=await Promise.all([page.waitForEvent("download"),tap(link)]);
        assert.equal(download.suggestedFilename(),title);
        const data=readFileSync(await download.path());
        assert(data.length>93000);
        const w=data.readUInt32BE(16),h=data.readUInt32BE(20);
        const [cw,ch]=await dialog.locator("canvas").evaluate(c=>[c.width,c.height]);
        assert.deepEqual([w,h],[cw,ch]);
        writeFileSync(stem+"-"+label+".png",data);
        return data;
      };
      // The originals must be from the same exposure even when the cats,
      // pedestrians, camera, shadows and weather have continued to move.
      const original=await keep(false,true,"all");
      await tap(walkers);
      const scene=await keep(true,true,"quiet");
      const compare=await page.evaluate(async views=>{
        const decoded=await Promise.all(views.map(async b=>{
          const im=new Image();im.src="data:image/png;base64,"+b;await im.decode();
          const c=new OffscreenCanvas(im.width,im.height),ctx=c.getContext("2d",{willReadFrequently:true});
          ctx.drawImage(im,0,0);
          return new Uint32Array(ctx.getImageData(0,0,im.width,im.height).data.buffer);
        }));
        let changed=0;const [a,b]=decoded;
        for(let i=0;i<a.length;i++)if(a[i]!==b[i])changed++;
        return {changed,total:a.length};
      },[original.toString("base64"),scene.toString("base64")]);
      console.log(width,"paired exposures",compare);
      assert(compare.changed>300,"the ordinary photograph includes walkers");
      assert(compare.changed<compare.total*.12,"the lens and surroundings stay put");
      await tap(check);
      const clear=await keep(true,false,"quiet-view");
      await wait(643);
      for(const field of [walkers,check,walkers,check,walkers,check])await tap(field);
      assert((await keep(false,true,"restored")).equals(original));
      await tap(walkers);
      assert((await keep(true,true,"again")).equals(scene));
      await tap(check);
      assert((await keep(true,false,"again-view")).equals(clear));
      await tap(walkers);await tap(check);
      assert((await keep(false,true,"last")).equals(original));
    }
    const save=async(mount)=>{
      const downloaded=page.waitForEvent("download");
      await tap(link);
      const item=await downloaded;
      assert.equal(await item.failure(),null);
      assert.equal(item.suggestedFilename().includes("原景"),!mount);
      const data=readFileSync(await item.path());
      assert.equal(data.subarray(1,4).toString(),"PNG");
      assert(data.length>93000,"detailed print");
      writeFileSync(stem+(mount?"-card":"-view")+".png",data);
      return data;
    };
    const outer=await save(true);
    // The older encodes can still be running while the visitor changes
    // their mind. The last choice must win even on a small touch screen.
    for(let i=0;i<3;i++)await tap(check);
    await link.filter({hasText:"保存原景"}).waitFor();
    const inner=await save(false);
    const w=inner.readUInt32BE(16),h=inner.readUInt32BE(20);
    const pad=Math.round(Math.min(w,h)*.032);
    assert.equal(outer.readUInt32BE(16),w+2*pad);
    assert.equal(outer.readUInt32BE(20),h+6*pad);
    if(mode==="fallback"){
      assert.deepEqual([w,h],live);
    }else{
      assert(Math.max(w,h)>=(small?1588:2048));
      assert(w*h<=(small?2530000:4320000));
      assert(Math.abs(width*h-height*w)<Math.max(width,height)+1);
    }
    for(const [label,bytes] of [["paper",outer],["photo",inner]]){
      // Transfer just the test download into a fresh, local decoder.
      await page.evaluate(async ([key,url])=>{
        const img=new Image();img.src=url;await img.decode();
        window[key]=img;
      },[label,"data:image/png;base64,"+bytes.toString("base64")]);
    }
    const audit=await page.evaluate(pad=>{
      const {width:w,height:h}=window.photo;
      const pick=(source,p)=>{
        const ctx=new OffscreenCanvas(w,h).getContext("2d",{willReadFrequently:true});
        ctx.drawImage(source,-p,-p);
        return new Uint32Array(ctx.getImageData(0,0,w,h).data.buffer);
      };
      const a=pick(window.paper,pad),b=pick(window.photo,0),colours=new Set();
      let diff=0;
      for(let i=0;i<a.length;i++){
        if(a[i]!==b[i])diff++;
        if(i%739===0)colours.add(b[i]);
      }
      delete window.paper;delete window.photo;
      return {diff,colours:colours.size,changes:window.changes};
    },pad);
    assert.equal(audit.diff,0);
    assert.equal(audit.changes,0);
    assert(audit.colours>Math.min(360,w*h/1150));
    await tap(dialog.getByRole("button",{name:"返回",exact:true}));
    await dialog.waitFor({state:"detached"});
    console.log(width,name,live.join("x"),"=>",w+"x"+h,"shown",shown,"ready",ready,"changed",audit.diff,"colors",audit.colours);
  }
  for(let i=0;i<4;i++){
    await page.keyboard.press("p");await dialog.waitFor();
    await page.keyboard.press("Escape");await dialog.waitFor({state:"detached"});
  }
  await wait(460);
  assert.equal(await page.locator(".ys-postcard").count(),0);
  assert.equal(await page.evaluate(()=>window.changes),0);
  if(mode==="street"&&(width===391||width===1280)){
    // Resize separately, after the shutter's no-canvas-resize audit.
    await page.keyboard.press("p");await dialog.waitFor();await link.waitFor();
    const first=page.viewportSize();
    for(const [w,h] of [[320,568],[344,706],[375,667],[390,844],[412,888],[450,713],[480,300],[485,950],[486,900],
      [500,710],[540,289],[568,320],[600,420],[621,420],[667,375],[844,390],[900,390],[1024,768],[1420,800]]){
      await page.setViewportSize({width:w,height:h});
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      const bad=await dialog.evaluate(root=>{
        const boxes=Array.from(root.querySelectorAll("a,button,label"),el=>el.getBoundingClientRect());
        const outside=boxes.filter(b=>b.left<0||b.top<0||b.bottom>innerHeight+.1||b.right>innerWidth+.1||b.height<42||b.width<40);
        const clash=boxes.some((a,i)=>boxes.some((b,j)=>j>i&&a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top));
        return [outside.length,clash,root.scrollWidth-root.clientWidth,root.scrollHeight-root.clientHeight];
      });
      if(bad.some(Boolean))console.log("layout",w,h,bad);
      assert.deepEqual(bad,[0,false,0,0]);
    }
    await page.setViewportSize(first);
    await tap(dialog.getByRole("button",{name:"返回",exact:true}));
    await dialog.waitFor({state:"detached"});
  }
  await page.keyboard.press("f");
  await wait(700);
  assert((await canvas.screenshot({type:"jpeg",quality:86})).length>14700);
  assert.deepEqual(faults,[]);
  await page.close();
 }
}finally{await browser.close()}
