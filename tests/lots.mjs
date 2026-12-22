import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
// Open from a world target and the live CTA. Cancel a draw, then hold,
// shake, review, take a plate home and follow its route in the real scene.
const base=new URL(process.argv[2]||"http://127.0.0.1:5190/");
assert(base.hostname==="127.0.0.1"||base.protocol==="file:");
base.search="?e2e=1";
const out=process.argv[3]||".work/atelier/lot-review";
const widths=(process.argv[4]||"1260,391,844,320,568").split(",").map(Number);
const halls={love:[-7.41,-12.767,.121,"姻缘"],career:[7.725,-9.354,-.115,"事业"],luck:[-9.631,-31.27,.131,"福运"]};
const mode=process.argv[5]||"full";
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
  page.on("pageerror",e=>{errors.push(e.name);console.log("page",e.name,e.message.split("?")[0].slice(0,129))});
  page.on("console",m=>{if(m.type()==="error"&&!/ws:|Vite|WebSocket|token/i.test(m.text()))errors.push("console")});
  page.on("crash",()=>errors.push("crash"));
  const ready=async()=>{
    await page.goto(base.href);
    await page.waitForFunction(()=>window.__yongheSanctuary);
    await page.locator("#arrival").waitFor({state:"detached",timeout:23500});
    page.setDefaultTimeout(5600);
  };
  await ready();
  const dialog=page.locator("dialog.lot-room[open]");
  const tap=touch?"tap":"click";
  const hit=s=>dialog.locator(s)[tap]();
  const coords=async(x,y)=>touch?page.touchscreen.tap(x,y):page.mouse.click(x,y);
  const wait=ms=>page.waitForTimeout(ms);
  const snap=async(name,ms=0)=>{
    if(ms)await wait(ms);
    const screen=await page.screenshot({path:out+"/"+width+"-"+name+".jpg",quality:93});
    const dev=await page.evaluate(async b64=>{
      const img=await createImageBitmap(new Blob([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],{type:"image/jpeg"}));
      const c=new OffscreenCanvas(36,26).getContext("2d",{willReadFrequently:true});
      c.drawImage(img,0,0,36,26);img.close();
      const data=c.getImageData(6,8,24,10).data;
      let first=0,second=0,n=0;
      for(let i=0;i<data.length;i+=4){
        const value=(data[i]+data[i+1]*2+data[i+2])*.25;
        first+=value;second+=value*value;n++;
      }
      return Math.sqrt(second/n-(first/n)**2);
    },screen.toString("base64"));
    assert(dev>3,width+" uniform frame "+name);
  };
  const safe=async name=>{
    const bad=await dialog.evaluate(node=>{
      const faults=[];
      for(const el of node.querySelectorAll(".nv-head,.nv-nav,.nv-dock,.lc-turn,.lc-layer,.lc-heading,.lc-pages,.lc-book,.lc-index,.lc-reading,.lc-reading article,.lc-reading footer,.lc-reading footer button")){
        if(el.closest("[hidden]")||!el.getClientRects().length)continue;
        const r=el.getBoundingClientRect();
        if(r.left< -1||r.right>innerWidth+1||r.top< -1||r.bottom>innerHeight+1||el.scrollWidth>el.clientWidth+2||
          el.tagName!=="ARTICLE"&&el.scrollHeight>el.clientHeight+2)faults.push([el.className||el.tagName,Math.round(r.x),Math.round(r.y),el.clientWidth,el.scrollWidth,el.clientHeight,el.scrollHeight]);
      }
      const bs=Array.from(node.querySelectorAll(".nv-head button,.nv-head h2")).filter(b=>b.getClientRects().length);
      for(let i=0;i<bs.length;i++)for(let j=i+1;j<bs.length;j++){
        const a=bs[i].getBoundingClientRect(),b=bs[j].getBoundingClientRect();
        if(a.right>b.x+.1&&a.x<b.right-.1&&a.bottom>b.y+.1&&a.y<b.bottom-.1)faults.push([i,j,"head"]);
      }
      return faults;
    });
    if(bad.length)console.log("layout",width,name,JSON.stringify(bad).slice(0,240));
    if(mode!=="light")assert.deepEqual(bad,[],width+" overflow "+name);
  };
  const open=async(h,ray=false)=>{
    const [x,z,a,title]=halls[h];
    await page.evaluate(([x,z,a])=>{const g=window.__yongheSanctuary;g.teleportTo(x,z);g.setOrbit(a,.17,6.61)},[x,z,a]);
    await wait(789);
    const call=page.locator("#ys-station-cta");
    await call.waitFor();
    if(ray){
      const at=await page.evaluate(h=>window.__yongheSanctuary.lotFrame(h),h);
      assert(at.visible);
      await snap("target");
      console.log("aim",width,Math.round(at.x),Math.round(at.y),
        await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.id,at));
      await coords(at.x,at.y);
      await wait(385);await snap("tapped");
    }else await call[tap]();
    await dialog.waitFor();
    assert((await dialog.getAttribute("aria-label")).includes(title));
    await snap(h+"-desk",491);
    await safe("desk");
  };
  const turn=async h=>{
    const button=dialog.getByTestId("fortune-shake-btn");
    await button[tap]();
    await page.keyboard.press("r");
    await snap(h+"-rise",1114);
    await dialog.locator("[data-print]:enabled").waitFor();
    await snap(h+"-read");
    await safe("read");
  };
  const close=async()=>{
    await hit("[data-exit]");
    await dialog.waitFor({state:"detached"});
    await wait(174);
  };
  let count=0;
  const gallery=async name=>{
    await hit("[data-list]");
    const n=await dialog.locator("[data-read]").count();
    assert.equal(n,count,"archive size "+name);
    await snap(name+"-list");
    await safe("archive");
  };
  for(const h of Object.keys(halls)){
    await open(h,mode!=="light"&&h==="love");
    await turn(h);count++;
    if(h==="love"||mode!=="light"){
      await hit("[data-enlarge]");await snap(h+"-zoom",99);await safe("zoom");
      const scroll=await dialog.locator("[data-enlarge]").evaluate(b=>{
        b.scrollTop=b.scrollHeight;return [b.scrollTop,b.scrollHeight,b.clientHeight];
      });
      if(width>=1260||height<=480)assert(scroll[0]>100,"paper must expand "+scroll);
      await snap(h+"-bottom",52);
      await page.keyboard.press("Escape");
      await hit('[data-tab="1"]');await snap(h+"-story");
      await page.keyboard.press("ArrowRight");await snap(h+"-lines");
      await safe("lines");
      const getFile=page.waitForEvent("download");
      await hit("[data-print]");
      const file=await getFile;
      assert(file.suggestedFilename().includes(halls[h][3]));
      await file.saveAs(out+"/"+width+"-"+h+".png");
      await gallery(h);
      await hit("[data-read='0']");
      await dialog.locator("[data-print]:enabled").waitFor();
      if(h==="luck"){
        await hit('[data-tab="2"]');
        const which=(await dialog.locator("#ys-fortune-keepsake-btn").textContent()).split(" →")[0].trim().slice(2);
        await hit("#ys-fortune-keepsake-btn");
        const book=page.locator("dialog.handbook[open]");
        await book.waitFor();
        await snap(h+"-piece",374);
        assert.equal(await book.locator("[data-piece-name]").textContent(),which);
        await book.locator(".ys-dialog-close")[tap]();await book.waitFor({state:"hidden"});
        console.log("done",width,h,count,which);
        continue;
      }
      await hit("#ys-fortune-redraw-btn");
      await safe("redraw");
    }
    await close();console.log("done",width,h,count);
  }
  await page.close();
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
