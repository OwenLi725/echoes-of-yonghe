// Read the public map before and after the sheet turn. CSS touch targets
// and actual hit testing must agree, even during a rotation of the screen.
import {chromium} from "playwright";
import {mkdirSync}from"node:fs";
import {join}from"node:path";
import assert from"node:assert/strict";
const url=new URL(process.argv[2]||"http://127.0.0.1:8820/");
assert(url.protocol==="file:"||url.hostname==="127.0.0.1");
const dir=process.argv[3]||".work/atelier/sheets";
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
try{
 const page=await browser.newPage({viewport:{width:1380,height:868},hasTouch:true,locale:"zh-CN"});
 const errors=[],bad=[];
 page.on("pageerror",e=>errors.push(e.name));
 await page.goto(url.href);await page.locator("#arrival").waitFor({state:"detached"});
 await page.keyboard.press("m");await page.locator(".ys-map-dialog[open]").waitFor();
 const wait=ms=>page.waitForTimeout(ms);
 const widths=[320,321,328,333,344,355,360,374,375,390,391,403,412,414,430,465,477,489,500,514,520,529,534,541,548,549,556,560,568,576,584,600,616,640,667,694,712,720,740,741,756,760,761,768,778,803,812,831,844,864,918,932,953,972,973,974,984,1024,1136,1200,1334,1366,1440,1980];
 const sizes=widths.map(w=>[w,w<500?Math.max(568,Math.round(w*2.15)):w<960?Math.round(w*.562):Math.round(w*.651)]);
 for(const w of [548,568,640,740,741,768,844,904,1024])sizes.push([w,1094]);
 for(const h of [300,318,320,344,360,390,416,420,430,431,475,520,588,600,601,689])sizes.push([Math.round(h*2.166),h]);
 let count=0,min=999;
 for(const side of ["south","north"]){
   await page.getByTestId("map-"+side).tap();await wait(330);
   for(const [width,height] of sizes){
     await page.setViewportSize({width,height});
     const status=await page.evaluate(async()=>{
       await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
       const sheet=document.querySelector(".ys-map-dialog[open]"),head=sheet.querySelector(".ys-dialog-head"),row=head.querySelector(".ya-spread");
       const items=[...head.querySelectorAll("button")],faults=[];
       const d=sheet.getBoundingClientRect(),r=row.getBoundingClientRect(),title=head.querySelector(".ys-dialog-title");
       if(d.left<-.1||d.top<-.1||d.right>innerWidth+.1||d.bottom>innerHeight+.1)faults.push("sheet");
       if(row.scrollWidth>row.clientWidth+1||r.left<d.left||r.right>d.right)faults.push("spread");
       if(items.length!==7)faults.push("count");
       // A tap can leave the hover state latched on a touch screen.
       // The current sheet must keep its light paper and dark ink.
       const active=row.querySelector('button[aria-pressed="true"]');
       if(!active)faults.push("no current sheet");
       else{
          const style=getComputedStyle(active);
          const light=rgb=>{
            const [r,g,b,a=1]=rgb.match(/[.\d]+/g).map(Number);
            return a>0.95?r*.213+g*.715+b*.072:0;
          };
          if(light(style.backgroundColor)-light(style.color)<105)faults.push("sheet ink");
       }
       if(title.offsetWidth>3&&(title.getBoundingClientRect().right>r.left||title.scrollWidth>title.offsetWidth+1))faults.push("title");
       let min=999;
       for(const b of items){
         const q=b.getBoundingClientRect(),id=b.dataset.testid||b.className;
         min=Math.min(min,q.width,q.height);
         if(q.width<39.97||q.height<39.97||b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1)faults.push([id,q.width,q.height,b.scrollWidth,b.clientWidth]);
         for(const u of [.11,.5,.89])for(const v of [.34,.65]){
           const hit=document.elementFromPoint(q.left+u*q.width,q.top+q.height*v);
           if(!b.contains(hit))faults.push(["miss",id,u,v]);
         }
       }
       return {faults,min};
     });
     min=Math.min(min,status.min);count++;
     if(status.faults.length)bad.push([width,height,side,status.faults]);
     if([320,391,568,741,844,1024,1440].includes(width))await page.screenshot({path:join(dir,[side,width,height].join("-")+".jpg"),quality:96});
   }
 }
 console.log("Tested",count,"maps",min.toFixed(2),"smallest",bad.length,"out of range",JSON.stringify(bad.slice(0,4)));
 assert.deepEqual(errors,[]);assert.equal(bad.length,0);
}finally{await browser.close()}
