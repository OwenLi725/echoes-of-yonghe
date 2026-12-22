// Record the playable sequence. Frame time is fixed by the export and
// must not be used as a measurement of the live frame rate.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync,writeFileSync,appendFileSync,existsSync} from "node:fs";
import {join} from "node:path";
const target=new URL(process.argv[2]||"http://127.0.0.1:8820/");
assert.equal(target.hostname,"127.0.0.1");
target.search="?e2e=1&day=1";
const dir=process.argv[3]||".work/atelier/film";
const mode=process.argv[4]||"stills";
const fps=Number(process.argv[5]||60),density=Number(process.argv[6]||1.5);
assert(mode==="full"||mode==="stills"||Number.isFinite(+mode)&&+mode>0&&+mode<=99.5);
assert([24,30,60].includes(fps)&&density>=1&&density<=2);
const movie=mode!=="stills",frames=join(dir,"day.h264");
if(movie&&existsSync(frames))throw Error("Choose an unused work folder");
const W=1920,H=1080,width=W,height=H,touch=false;
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[];
try{
  const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:density,hasTouch:touch,isMobile:touch,locale:"zh-CN"});
  p.on("pageerror",e=>errors.push(e.name));
  p.on("console",m=>{if(m.type()==="error"&&/GL|THREE|shader/i.test(m.text()))errors.push(m.text().split("?")[0].slice(0,262))});
  await p.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch(),source=await response.text();
    const text=source.replace(/window\.__yongheSanctuary=\{residentFrames:\(\)=>(\w+)\.residentFrames\(/,
      "window.__yongheSanctuary={stage:$1,residentFrames:()=>$1.residentFrames(");
    assert(text!==source,"compiled stage bridge");
    await route.fulfill({response,body:text});
  });
  await p.goto(target.href);
  await p.waitForFunction(()=>window.__yongheSanctuary?.stage);
  await p.locator("#arrival").waitFor({state:"detached"});


  await p.locator(".dy-lens[open]").waitFor({timeout:6600});

  let count=0,lastTime=-1;
  await p.exposeFunction("deliverStills",(name,raw)=>{
    if(!/^[a-z0-9-]+$/.test(name))throw Error("still name");
    writeFileSync(join(dir,name+".jpg"),Buffer.from(raw,"base64"),{flag:"wx"});
  });
  // Standard Annex B carries its own sequence and picture parameters.
  // Playback rate for the raw stream is the requested fixed frame rate.
  await p.exposeFunction("deliverPacket",(data,at)=>{
    const payload=Buffer.from(data,"base64");
    assert(at>lastTime&&at===Math.round(count*1000000/fps),"retimed frames");
    assert(payload[0]===0&&payload[1]===0&&(payload[2]===1||payload[2]===0&&payload[3]===1));
    lastTime=at;count++;
    appendFileSync(frames,payload);
  });
  p.on("console",m=>{if(m.text().startsWith("Film "))console.log(m.text().slice(0,149))});
  const record=await p.evaluate(async({mode,fps,W,H})=>{
    const s=window.__yongheSanctuary.stage,v=s.cinema.visit;
    const tick=s.tick.bind(s),canvas=s.renderer.domElement;
    s.tick=()=>{};
    v.pause(true);v.goto(0);
    s.syncAtmosphere(s.timeOfDay,s.weather,s.litLamps,false,"high");
    const dt=1/fps;
    tick(dt,0);
    console.log("Film source",canvas.width,canvas.height,s.activeTier,"fps",fps);
    const paper=document.createElement("canvas");paper.width=W;paper.height=H;
    const ink=paper.getContext("2d",{alpha:false});
    ink.imageSmoothingQuality="high";
    const shots=[],times=[];
    let previous=-1;
    for(let i=0;i<100;i++){
      v.goto(i);
      if(i!==v.cut)break;
      const {take,chapter,index}=v.item;
      shots.push({id:take.id,start:v.elapsed,length:take.seconds,index,name:chapter.name,place:chapter.place});
      if(previous!==index){times.push(v.elapsed);previous=index}
    }
    times.push(v.length);
    const clamp=x=>Math.max(0,Math.min(1,x));
    const soft=x=>{let y=clamp(x);return y*y*(3-2*y)};
    function fade(y0,y1,amount){
      let g=ink.createLinearGradient(0,y0,0,y1);
      g.addColorStop(0,"rgba(13,17,21,"+amount+")");
      g.addColorStop(1,"rgba(13,17,21,0)");
      ink.fillStyle=g;
      ink.fillRect(0,0,W,H);
    }
    function mark(x,y,label,r=36){
      ink.save();
      ink.fillStyle="#983627";ink.strokeStyle="#f8de9c";ink.lineWidth=2;
      ink.beginPath();ink.roundRect(x-r,y-r,r*2,r*2,r*.154);ink.fill();ink.stroke();
      ink.textAlign="center";ink.textBaseline="middle";
      ink.font="600 "+Math.round(1.22*r)+"px 'Kaiti SC','Songti SC',serif";ink.fillStyle="#ffedd0";
      ink.fillText(label,x,y+1);ink.restore();
    }
    function letter(text,x,y,size,spacing=0,style="Songti SC",align="left",color="#fff6e0"){
      ink.save();ink.font="600 "+size+"px '"+style+"','Songti SC',serif";
      ink.fillStyle=color;ink.textAlign=align;ink.textBaseline="middle";
      ink.shadowColor="#120c09";ink.shadowBlur=9;ink.shadowOffsetY=3;
      ink.letterSpacing=spacing+"px";ink.fillText(text,x,y);
      ink.restore();
    }
    const numeral="一二三四五六七八九十";
    const card=(v,t)=>{
      const {name,place,index}=shots[v.cut],passed=t-times[index],left=times[index+1]-t;
      ink.drawImage(canvas,0,0,W,H);
      ink.save();
      const heading=soft((passed-.16)/.74)*soft((Math.min(4.017,times[index+1]-times[index])-passed)/.733);
      if(heading>.001){
        ink.save();ink.globalAlpha=heading;
        const wash=ink.createRadialGradient(154,114,5,154,114,596);
        wash.addColorStop(0,"rgba(13,13,11,.58)");wash.addColorStop(1,"rgba(13,13,11,0)");
        ink.fillStyle=wash;ink.fillRect(0,0,W,H);
        mark(107,116,numeral[index],29);
        letter(index===0?"雍和拾音":name,163,105,65,6,"Kaiti SC");
        letter(index===0?"云游一日  ·  "+place:place,165,169,32,5,"Songti SC","left","#ffdf9e");
        ink.restore();
      }
      const length=times[index+1]-times[index];
      const subtitle=v.id==="rain"?soft((v.local-.221)/.273)*soft((v.take.seconds-v.local-.063)/.264):
        soft((passed-(length>8?5.293:1.8))/.666)*soft((left-(index===9?1.28:.28))/.6);
      if(subtitle>.001){
        ink.save();ink.globalAlpha=subtitle;
        fade(H,H-285,.62);
        letter(v.subtitle,W/2,H-96,40,4,"Songti SC","center");ink.restore();
      }
      if(t<.36||t>v.length-1.447){
        ink.globalAlpha=t<.36?soft(1-t/.36):soft((1.447+t-v.length)/1.448);
        ink.fillStyle="#0f1717";ink.fillRect(0,0,W,H);
      }
      ink.restore();
    };
    const save=async name=>window.deliverStills(name,paper.toDataURL("image/jpeg",.97).split(",")[1]);
    if(mode==="stills"){
      for(const take of shots){
        const t=take.start+Math.min(take.length*.641,2.82);
        v.seek(t);tick(dt,t*1000);card(v,t);await save(take.id);
      }
      return {total:0};
    }
    const base64=data=>{
      const raw=new Uint8Array(data);
      let chars="";
      for(let i=0;i<raw.length;i+=24576)chars+=String.fromCharCode(...raw.subarray(i,i+24576));
      return btoa(chars);
    };
    const delivery=new Set();let failure;
    const config={codec:"avc1.64002A",width:W,height:H,hardwareAcceleration:"prefer-hardware",
      framerate:fps,bitrate:31980000,latencyMode:"realtime",avc:{format:"annexb"}};
    if(!(await VideoEncoder.isConfigSupported(config)).supported)config.hardwareAcceleration="no-preference";
    if(!(await VideoEncoder.isConfigSupported(config)).supported)throw Error("H.264 configuration refused");
    const enc=new VideoEncoder({error:e=>{failure=e},output:chunk=>{
      const data=new Uint8Array(chunk.byteLength);
      chunk.copyTo(data);
      const done=window.deliverPacket(base64(data),chunk.timestamp)
        .then(()=>delivery.delete(done),e=>{failure=e;delivery.delete(done)});
      delivery.add(done);
    }});
    enc.configure(config);
    const first=performance.now(),total=mode==="full"?Math.round(fps*v.length):Math.round(fps*Number(mode));
    v.goto(0);
    tick(dt,0);
    v.pause(false);
    for(let i=0;i<total;i++){
      if(failure)throw failure;
      const t=(i+.5)/fps;
      v.elapsed=t-dt;
      tick(dt,1000*t);
      card(v,t);
      const stamp=f=>Math.round(f*1000000/fps);
      const frame=new VideoFrame(paper,{timestamp:stamp(i),duration:stamp(i+1)-stamp(i)});
      enc.encode(frame,{keyFrame:i%(2*fps)===0||v.local<dt});
      frame.close();
      if(delivery.size>21)await Promise.race(delivery);
      while(enc.encodeQueueSize>=9&&!failure)await new Promise(r=>setTimeout(r,3));
      if(i===0||i%120===0)console.log("Film",i,total,v.id,v.local.toFixed(3),"cost",((performance.now()-first)*.001).toFixed(2));
      if(Math.abs(v.local-v.poseTime)<=dt*.5)await save(v.id);
      if(i%45===0)await new Promise(r=>setTimeout(r,0));
    }
    await enc.flush();enc.close();
    await Promise.all(delivery);
    if(failure)throw failure;
    return {total,duration:total/fps,rendered:(performance.now()-first)/1000};
  },{mode,fps,W,H});
  assert.deepEqual(errors,[]);
  assert.equal(count,record.total);
  console.log(record,count);
}finally{await browser.close()}
