// Check the actual painting while the main entry is held back and
// while recovery is offered. Keep the Chinese lettering inside its frame.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
const url=new URL(process.argv[2]||"http://127.0.0.1:5215/");
assert.equal(url.hostname,"127.0.0.1");
const out=process.argv[3]||".work/atelier/paintedEntry";
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true});
try{
 const p=await browser.newPage({locale:"zh-CN",viewport:{width:1280,height:800}});
 await p.route("**/assets/index-*.js",route=>route.abort());
 await p.goto(url.href);
 await p.waitForFunction(()=>getComputedStyle(document.querySelector("#arrival h1")).backgroundImage.startsWith("url("));
 const sizes=[[1280,800],[1920,1080],[1090,520],[1480,460],[1024,768],[800,800],[768,1024],[568,320],[844,391],[480,301],[320,568],[391,844],[430,930]];
 const errors=[];
 const art=await p.evaluate(async()=>{
   const selectors=[".ys-entry-front h1",".ys-entry-scroll"];
   return Promise.all(selectors.map(async s=>{
     const url=getComputedStyle(document.querySelector(s)).backgroundImage.slice(5,-2);
     const picture=new Image();picture.src=url;await picture.decode();
     return [url.startsWith("data:"),picture.naturalWidth,picture.naturalHeight];
   }));
 });
 assert(art[0][0]&&art[0][1]>0&&art[1][1]===1600);
 await p.evaluate(()=>{
   for(const el of Array.from(document.querySelectorAll(".ys-entry-stages i")).slice(0,4))el.dataset.lit="";
   document.querySelector(".ys-entry-front small").textContent="正在描绘亭台楼阁";
   for(const item of document.getAnimations()){
      item.pause();item.currentTime=1463;
   }
 });
 const show=async (width,height,retry)=>{
   await p.setViewportSize({width,height});
   const data=await p.evaluate(retry=>{
     const elem=s=>document.querySelector(s);
     const rect=s=>elem(s).getBoundingClientRect();
     elem("#arrival-retry").style.animation=retry?"none":"";
     const label=rect(".ys-entry-front"),title=rect(".ys-entry-front h1"),link=rect("#arrival-retry");
     const overlap=label.left<link.right+3&&label.right>link.left-3&&label.bottom>link.top-3&&label.top<link.bottom+3;
     return {inside:label.left>=0&&label.top>=0&&title.right<=innerWidth&&label.bottom<=innerHeight&&
       link.left>=0&&link.right<=innerWidth&&link.top>=0&&link.bottom<=innerHeight,
       title:[Math.round(title.width),Math.round(title.height)],overlap:retry&&overlap,
       visible:getComputedStyle(elem("#arrival-retry")).visibility==="visible"};
   },retry);
   if(!data.inside||data.overlap||data.visible!==retry||data.title[1]<29)errors.push({width,height,retry,data});
   await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(null)))));
   await p.screenshot({path:out+"/"+width+(retry?"-retry":"")+".jpg",quality:95});
 };
 for(const [w,h] of sizes)await show(w,h,false);
 await p.emulateMedia({reducedMotion:"reduce"});
 assert.equal(await p.locator(".ys-entry-leaf").first().evaluate(e=>getComputedStyle(e).animationName),"none");
 for(const [w,h] of sizes)await show(w,h,true);
 console.log("Entry views",2*sizes.length,"art",art,"errors",JSON.stringify(errors));
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
