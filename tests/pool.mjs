import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
const base=new URL(process.argv[2]||"http://127.0.0.1:5190/");
assert(base.hostname==="127.0.0.1"||base.protocol==="file:");
base.search="?e2e=1";
const out=process.argv[3]||".work/atelier/pond-garden";
const widths=(process.argv[4]||"1260,391,844,320,568").split(",").map(Number);
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,args:process.platform==="darwin"?[
  "--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[];
try{
 for(const width of widths){
  const height=width===568?320:width===844?390:width===320?568:width===391?844:795;
  const touch=width<980;
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:width===391?2:1,
    isMobile:touch,hasTouch:touch,locale:"zh-CN",offline:base.protocol==="file:"});
  page.on("pageerror",e=>errors.push(e.name));
  page.on("crash",()=>errors.push("crash"));
  await page.goto(base.href);
  await page.waitForFunction(()=>window.__yongheSanctuary);
  await page.locator("#arrival").waitFor({state:"detached"});
  const tap=touch?"tap":"click";
  const coords=async(x,y)=>touch?page.touchscreen.tap(x,y):page.mouse.click(x,y);
  const wait=ms=>page.waitForTimeout(ms);
  const snap=async(name,ms=0)=>{
    if(ms)await wait(ms);
    const screen=await page.screenshot({path:out+"/"+width+"-"+name+".jpg",quality:91});
    const dev=await page.evaluate(async b64=>{
      const img=await createImageBitmap(new Blob([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],{type:"image/jpeg"}));
      const c=new OffscreenCanvas(30,20).getContext("2d",{willReadFrequently:true});
      c.drawImage(img,0,0,30,20);img.close();
      const data=c.getImageData(4,5,22,8).data;
      let first=0,second=0,n=0;
      for(let i=0;i<data.length;i+=4){
        const value=(data[i]+data[i+1]*2+data[i+2])*.25;
        first+=value;second+=value*value;n++;
      }
      return Math.sqrt(second/n-(first/n)**2);
    },screen.toString("base64"));
    assert(dev>3,width+" uniform frame "+name);
  };
  const press=key=>page.getByTestId("pond-"+key+"-btn")[tap]({timeout:3800});
  const read=()=>page.evaluate(()=>{
    const s=window.__yongheSanctuary.snapshot();
    return {coins:s.coins,combo:s.combo,pond:s.inPondMode,lights:s.wishCount,n:s.koiCount};
  });
  const inspect=async()=>{
    const bad=await page.locator("dialog[open]").evaluate(d=>[...d.querySelectorAll("textarea,button,p,blockquote")].filter(e=>{
      const r=e.getBoundingClientRect();
      return r.left<-.25||r.top<-.25||r.right>innerWidth+.25||r.bottom>innerHeight+.25||
        e.clientWidth+1<e.scrollWidth;
    }).map(el=>el.tagName+":"+el.className));
    assert.deepEqual(bad,[]);
  };
  const waitBook=()=>page.locator("dialog[open]").getByText(/私密心愿簿/).waitFor({timeout:3700});
  const paper=page.locator("dialog[data-mode=wish][open]");
  const lightUp=async()=>{
    const rise=page.getByRole("button",{name:/化孔明灯升空/}).first();
    await rise[tap]();
    await page.locator("dialog[open]").waitFor({state:"hidden",timeout:3500});
    for(const [name,ms] of [["release",697],["illuminate",849],["lift",814],["drift",1147],["wind",1502],["fly",1939],["quiet",2261]]){
      await snap(name,ms);
    }
  };
  const run=process.argv[5]||"all";
  const full=run==="all";
  if(full){
    // A preview from the journal must not teleport the visitor on cancel.
    await page.getByTestId("hud-journal-btn")[tap]();
    await page.getByRole("button",{name:/心愿与锦鲤/})[tap]();
    await waitBook();
    await page.getByRole("button",{name:/放流新莲灯/})[tap]();
    await snap("cancel",430);
    await inspect();
    await paper.getByRole("button",{name:"暂不放灯"})[tap]();
    const state=await read();
    assert.ok(!state.pond&&state.lights===0);
  }
  await page.evaluate(()=>window.__yongheSanctuary.openPond());
  await snap("cup",957);
  const start=await read();
  assert.equal(start.n,3);
  if(full){
    const touchInput=touch?await page.context().newCDPSession(page):null;
    const drag=async(run)=>{
      const x=Math.round(.5*width),y=Math.round(.716*height);
      const p=Math.min(width*.577,height*.398,269);
      const at=t=>({x:Math.round(x+run*p*t),y:Math.round(y-p*t)});
      const move=(type,p)=>touchInput.send("Input.dispatchTouchEvent",{type,touchPoints:p?[p]:[]});
      if(touch){
        await move("touchStart",at(0));
        await move("touchMove",at(.47));
        await move("touchMove",at(1));
      }else{
        await page.mouse.move(x,y);await page.mouse.down();
        await page.mouse.move(at(1).x,at(1).y,{steps:7});
      }
      await snap(run?"wide":"aim",121);
      if(touch)await move("touchEnd");else await page.mouse.up();
      await snap(run?"skip":"arc",181);
      await snap(run?"splash":"gold",736);
    };
    await drag(0);
    assert.equal((await read()).combo,1,"straight swipe");
    await drag(.765);
    assert.equal((await read()).combo,0,"diagonal miss");
    await press("toss");
    await wait(1068);
    const s=await read();
    assert.equal(s.coins,start.coins-3);
    assert.equal(s.combo,1,"assisted recovery");
    await press("feed");
    await snap("grains",745);
    await snap("gathering",2113);
  }
  if(run==="night")await page.evaluate(()=>window.__yongheSanctuary.setAtmosphere("night","sunny"));
  await press("wish");
  await snap("compose",440);await inspect();
  const notes="愿今年的琵琶曲，能弹给你听。";
  await paper.getByRole("textbox",{name:/写下此刻心愿/}).fill(notes);
  for(const style of full?["pink","ivory","jade"]:["jade"]){
    await paper.locator('[data-style="'+style+'"]')[tap]();
    await snap(style,193);
  }
  await page.getByTestId("wish-submit-btn")[tap]();
  await paper.waitFor({state:"hidden"});
  await snap("light",504);
  assert.equal((await read()).lights,1);
  assert.ok(!(await page.locator("body").innerText()).includes(notes),"no public text");
  if(full){
    await snap("float",4688);
    const y=width<height?.653:.642;
    await coords(width*.49,height*y);
    const readback=page.locator("dialog[data-mode=letter][open]");
    await readback.waitFor({timeout:2908});
    await snap("letter",432);await inspect();
    assert.equal(await readback.locator("blockquote").innerText(),notes);
    await readback.getByRole("button",{name:"翻开愿簿"})[tap]();
  }else await page.evaluate(()=>window.__yongheSanctuary.openJournalTab("wishes"));
  await waitBook();
  await lightUp();
  assert.ok(!(await page.locator("body").innerText()).includes(notes),"no lettering in the world");
  await press("back");
  await snap("back",524);
  const action=page.locator("#ys-station-cta");
  assert.equal(await action.isVisible(),true);
  assert.match(await action.innerText(),/观鱼放灯/);
  if(full){
    await action[tap]();
    await wait(357);
    assert.equal((await read()).pond,true,"repeat trip");
    await page.reload();
    await page.waitForFunction(()=>window.__yongheSanctuary);
    await page.locator("#arrival").waitFor({state:"detached"});
    await page.evaluate(()=>window.__yongheSanctuary.openJournalTab("wishes"));
    await waitBook();
    await page.getByText("已化孔明灯升空",{exact:true}).waitFor({timeout:3295});
  }
  await page.close();
  console.log(width,run,"PASS");
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
