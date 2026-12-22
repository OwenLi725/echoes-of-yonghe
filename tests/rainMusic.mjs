import assert from "node:assert/strict";
import {chromium} from "playwright";
import {mkdirSync,readFileSync} from "node:fs";
import {join} from "node:path";
const base=new URL(process.argv[2]||"http://127.0.0.1:8820/");
assert(base.protocol==="file:"||base.hostname==="127.0.0.1");
const dir=process.argv[3]||".work/atelier/drop";
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const quality=[],omissions=[];
try{
 for(const width of (process.argv[4]||"1310,391,568,320").split(",").map(Number)){
  const height=width===320?568:width===568?320:width===844?390:width<600?844:788;
  const touch=width<900;
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:1,
    locale:"zh-CN",offline:base.protocol==="file:",acceptDownloads:true});
  p.on("pageerror",e=>omissions.push(e.name));
  p.on("console",m=>{if(m.type()==="error"&&/WebGL|THREE|shader/i.test(m.text()))omissions.push("render")});
  p.on("request",r=>{if(/^http/.test(r.url())&&new URL(r.url()).origin!==base.origin)omissions.push("external")});
  p.on("response",r=>{if(r.status()>=400)omissions.push(r.status())});
  const wait=ms=>p.waitForTimeout(ms),action=touch?"tap":"click";
  const shot=async label=>{await p.screenshot({path:join(dir,width+"-"+label+".jpg"),quality:96})};
  const get=id=>p.locator("dialog.ou-window button[data-"+id+"]");
  const key=i=>p.locator('[data-ou="'+i+'"]');
  const act=async id=>await get(id)[action]({timeout:4712});
  const title=async()=>await p.locator(".ou-hint").innerText();
  const centre=async l=>{const r=await l.boundingBox();assert(r);return {x:r.x+r.width*.5,y:r.y+r.height*.5}};
  const taps=async seq=>{for(const n of seq)await key(n)[action]({timeout:3704})};
  const closed=()=>p.locator("dialog.ou-window").waitFor({state:"detached"});
  const inspect=async name=>{
   await wait(129);
   const report=await p.evaluate(()=>{
     const bad=[],el=document.querySelector("dialog.ou-window[open]");
     if(!el)return ["missing"];
     const cs=[...el.querySelectorAll("button")].filter(a=>!a.disabled&&a.offsetWidth&&a.offsetHeight);
     const label=n=>n?.getAttribute("data-ou")??n?.getAttribute("data-testid")??n?.getAttribute("title")??n?.innerText;
     for(const a of cs){
       const r=a.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
       const hit=document.elementFromPoint(x,y);
       if(r.top<-.3||r.left<-.3||r.right>innerWidth+.3||r.bottom>innerHeight+.3||!a.contains(hit))
          bad.push([label(a),Math.round(x),Math.round(y),label(hit)]);
       if(Math.min(r.width,r.height)<40)bad.push([label(a),"small",r.width,r.height]);
     }
     const rest=el.querySelector("footer").getBoundingClientRect();
     const labels=[...el.querySelectorAll(".ou-key span")].map(b=>b.getBoundingClientRect());
     for(let i=0;i<5;i++){
       const a=labels[i],btn=el.querySelectorAll(".ou-key")[i];
       const hit=document.elementFromPoint(a.x+a.width*.5,a.y+a.height*.5)?.closest("button");
       if(hit!==btn)bad.push(["tag",i,label(hit)]);
       const b=btn.getBoundingClientRect();
       for(const [x,y] of [[.33,.5],[.67,.5],[.5,.4],[.5,.6]]){
         const t=document.elementFromPoint(b.x+b.width*x,b.y+b.height*y)?.closest("button");
         if(t!==btn)bad.push(["zone",i,x,y,label(t)]);
       }
       if(a.bottom>rest.top+.5)bad.push(["foot",i,Math.round(a.bottom-rest.top)]);
       for(let j=0;j<i;j++){
         const b=labels[j],dx=Math.min(a.right,b.right)-Math.max(a.left,b.left),dy=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);
         if(dx>0&&dy>0)bad.push(["label",i,j,Math.round(dx),Math.round(dy)]);
       }
     }
     return bad;
   });
   if(report.length)quality.push([width,name,report]);
  };
  const ctx=await p.context().newCDPSession(p);
  const hold=async(i,ms,when)=>{
    const point=await centre(key(i));
    if(touch)await ctx.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[point]});
    else{await p.mouse.move(point.x,point.y);await p.mouse.down()}
    if(when)await when();
    await wait(ms);
    if(touch)await ctx.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    else await p.mouse.up();
    await wait(645);
  };
  try{
    base.search="?rain=1";
    await p.goto(base.href,{waitUntil:"networkidle"});
    await p.locator("#arrival").waitFor({state:"detached"});
    await p.locator("dialog.ou-window[open]").waitFor({state:"visible"});
    await wait(356);
    assert(await p.evaluate(()=>typeof window.__yongheSanctuary==="undefined"));
    const where=p.locator("#ys-zone-name");
    const start=await where.textContent();
    await inspect("arrival");await shot("entry");
    assert.equal(await p.locator(".ou-ok").count(),0);
    const light=()=>get("sound").getAttribute("title");
    const startText=await light();
    await act("sound");await wait(285);
    const after=await light();
    console.log("Sound",width,startText,after,await p.evaluate(()=>localStorage.length));
    assert.equal(after,"静音");
    await act("sound");await wait(167);
    assert.match(await light(),/恢复/);
    await act("sound");await wait(162);
    assert.equal(await light(),"静音");
    if(width>900||width===391){
      await hold(0,51,async()=>{await wait(902);await shot("catch")});
      assert.equal(await p.locator(".ou-ok").count(),0);
      assert.match(await title(),/还在|再调|金线/);
      for(const i of [0,2,1,4,3]){
        await hold(i,19,async()=>{await key(i).evaluate(e=>new Promise((resolve,reject)=>{
          const start=performance.now();
          const watch=()=>{if(e.classList.contains("ou-ok"))resolve(true);
            else if(performance.now()-start>4410)reject(Error("No mark"));
            else requestAnimationFrame(watch)};
          watch();
        }))});
        assert(await key(i).evaluate(n=>n.classList.contains("ou-ok")));
      }
    }else{
      await hold(4,1247);
      await act("match");await wait(237);
    }
    await inspect("tuned");await shot("tuned");
    assert.equal(await p.locator(".ou-ok").count(),5);
    await taps([3]);
    assert.match(await title(),/试试|宫/);
    const tones=["宫","商","角","徵","羽"];
    const tunes=["01243210","2344320121","43212312103","0234343101210"];
    for(let k=0;k<4;k++){
      if(k)await act("next");
      await wait(441);await inspect("open"+k);
      await shot("air"+k);
      assert.equal(await p.locator(".ou-notes b").count(),tunes[k].length);
      for(const char of tunes[k]){
        const i=Number(char);
        const wanted=p.locator(".ou-current");
        await p.waitForFunction(t=>document.querySelector(".ou-current")?.textContent===t,tones[i],{timeout:3185});
        assert.equal(await wanted.innerText(),tones[i]);
        await taps([i]);
      }
      await wait(322);
      assert.equal(await get("hear").innerText(),"停下");
      await act("hear");await wait(169);
      await inspect("coda"+k);
    }
    await wait(2301);
    assert.match(await title(),/4 \/ 4/);
    console.log("Melodies",width,await title());
    await act("write");await wait(127);
    const phrase=[0,2,4,3,2,3,1,1,0];
    const intervals=[361,578,721,399,317,481,191,577,0];
    for(let j=0;j<phrase.length;j++){
      await taps([phrase[j]]);await wait(intervals[j]);
    }
    await wait(137);assert.equal(await p.locator(".ou-notes b").count(),phrase.length);
    await act("write");await wait(191);await inspect("saved");await shot("record");
    await act("replay");await wait(372);assert.equal(await get("replay").innerText(),"停下");
    await act("replay");
    const file=join(dir,width+".wav"),dl=p.waitForEvent("download",{timeout:10414});
    await act("save");const media=await dl;await media.saveAs(file);
    const wave=readFileSync(file);
    assert.equal(wave.toString("utf8",0,4),"RIFF");
    assert.equal(wave.readUInt32LE(4),wave.length-8);
    assert.equal(wave.readUInt32LE(40),wave.length-44);
    assert.equal(wave.readUInt16LE(22),2);
    assert.equal(wave.readUInt32LE(24),44100);
    let left=0,right=0,peak=0,cross=0;
    for(let j=44;j<wave.length;j+=4){
      const a=wave.readInt16LE(j),b=wave.readInt16LE(j+2);
      left+=a*a;right+=b*b;cross+=a*b;
      peak=Math.max(peak,Math.abs(a),Math.abs(b));
    }
    const length=(wave.length-44)/176400,ratio=cross/Math.sqrt(left*right),rms=Math.sqrt((left+right)/(88200*length));
    console.log("Stereo",width,length,peak,ratio,rms);
    assert(length>7.05&&length<11.75&&peak===28360&&ratio<.976&&rms>690);
    await wait(216);
    await act("photo");await wait(463);
    await p.locator("dialog.ys-postcard[open]").waitFor({state:"visible",timeout:4135});
    await p.keyboard.press("Escape");await wait(316);
    await act("next");await wait(279);
    assert(await get("save").isHidden());
    await act("prev");await wait(319);
    assert(await get("save").isVisible());
    await act("restart");await wait(176);await inspect("retune");
    await p.keyboard.down("2");await wait(784);
    await p.keyboard.press("Escape");await p.keyboard.up("2");await closed();
    await wait(689);assert.equal(await where.textContent(),start);
    await shot("exit");
    await p.getByTestId("hud-map-btn")[action]();await wait(382);
    await p.getByTestId("map-rain")[action]({timeout:4145});await wait(315);
    assert(await get("match").isVisible());
    await act("match");await wait(242);
    await act("write");await wait(186);
    await p.keyboard.press("2");
    await wait(893);
    for(const n of [3,0,1,2,4,0,1,4,3,2,0,1,2,3,4,3,0,2]){
      await p.keyboard.press(String(n+1));await wait(96);
    }
    await act("write");await wait(167);
    await act("replay");await wait(341);
    assert.equal(await p.locator(".ou-current").innerText({timeout:2715}),"商");
    console.log("Opening note",width,await p.locator(".ou-current").allTextContents());
    await act("replay");await wait(140);
    await taps([0,1,2,4,3,2,1,0]);
    await wait(127);
    console.log("My page",width,await title(),await get("hear").innerText());
    assert.match(await title(),/你的曲子/);
    assert.equal(await get("hear").innerText(),"听示范");
    await act("hear");await wait(319);await act("hear");await wait(319);
    assert.match(await title(),/宫/);
    await inspect("guided");
    const drag=async(mx,my)=>{
      const x=width*.51,y=height*.244;
      const end={x:Math.min(width-1,Math.max(1,x+mx*Math.min(width,height)*.417)),
        y:Math.min(height-1,Math.max(1,y+my*Math.min(width,height)*.364))};
      if(touch){
        await ctx.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]});
        for(const m of [.08,.32,.72,1])await ctx.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x+m*(end.x-x),y:y+m*(end.y-y)}]});
        await ctx.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
      }else{
        await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(end.x,end.y,{steps:5});await p.mouse.up()
      }
    };
    for(let i=0;i<4;i++){
      await p.keyboard.press("Home");await wait(375);
      await drag(i%2?-1:1,i>=2?1:-1);await wait(493);
      await inspect("drag"+i);await shot("drag"+i);

      await act("next");await wait(318);
    }
    await act("leave");await closed();await wait(238);
    await p.keyboard.press("i");await wait(427);
    await key(4).focus();await p.keyboard.press("Enter");
    await wait(2018);
    assert.equal(await p.locator(".ou-ok").count(),1);
    await act("leave");await closed();
    assert.equal(await p.evaluate(()=>localStorage.length),0);
    console.log("PASS",width);
  }catch(e){console.log("Problem",width,e.message.split("\n").slice(0,4).join(" ").slice(0,249));omissions.push([width,e.name,e.stack?.match(/mjs:(\d+):/)?.[1]]);await shot("issue")}
  await p.close();
 }
}finally{await browser.close()}
console.log("Layouts",JSON.stringify(quality),"Errors",JSON.stringify(omissions));
assert.deepEqual(quality,[]);assert.deepEqual(omissions,[]);
