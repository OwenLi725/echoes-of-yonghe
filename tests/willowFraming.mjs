import {visit}from "./compiledCourt.mjs";
import {writeFileSync} from "node:fs";
import assert from "node:assert/strict";
// Sweep the live controls after the recording button appears. Test
// actual pointer hit targets as well as projection and pitch.
const cases=[[320,568],[320,520],[360,456],[450,467],[480,480],[520,456],[548,312],[549,326],[552,552],[561,416],[568,481],[614,492],[761,981],[845,360],[845,481],[846,475],[850,460],[850,518],[320,640],[340,710],[360,740],[385,678],[489,610],[500,480],[520,510],[580,517],[584,560],[624,497],[671,585],[722,600],[853,395],[900,390],[982,410],[1024,500],[360,640],[371,812],[372,751],[375,667],[375,812],[390,844],[391,844],[393,852],[412,915],[428,926],[445,844],[461,818],[463,926],[480,800],[514,686],[540,720],[568,320],[604,342],[630,768],[640,360],[640,480],[641,481],[667,375],[704,928],[705,831],[720,844],[744,1133],[750,360],[751,376],[760,530],[768,1024],[780,360],[812,375],[844,390],[845,432],[852,393],[896,414],[915,412],[932,430],[960,768],[1024,768],[1080,1920],[1280,720],[1392,734],[1440,900],[1920,1080],[2154,768]];
await visit("keys","1392",async({p,width,touch,dir,shot,wait})=>{
 await p.keyboard.press("q");await p.locator("dialog.yw-willow").waitFor();
 await p.evaluate(()=>{window.s=window.__yongheSanctuary.stage;window.v=s.cinema.visit});
 await wait(480);
 const total=[];
 await p.evaluate(()=>{
   window.test=()=>{
     const d=document.querySelector(".yw-willow"),w=d.clientWidth,h=d.clientHeight,fail=[];
     const rect=x=>x.getBoundingClientRect();
     const save=(tag,...info)=>{if(!fail.find(e=>e[0]===tag))fail.push([tag,...info])};
     const at=(x,y)=>document.elementFromPoint(x,y);
     const controls=Array.from(d.querySelectorAll("button")).filter(v=>v.offsetWidth>0);
     for(const b of controls){
       const r=rect(b);
       if(r.top<-.5||r.left<-.5||r.right>w+.5||r.bottom>h+.5||r.width<34||r.height<34)save("fit",b.outerHTML.slice(0,46),r.x,r.y,r.width,r.height);
       if(at(r.left+r.width*.5,r.top+r.height*.5)?.closest("button")!==b)save("covered",b.title);
       if(b.scrollWidth>b.clientWidth+1)save("text",b.title);
     }
     const a=rect(d.querySelector(".yw-name strong")),label=rect(d.querySelector(".yw-name small")),b=rect(d.querySelector("nav"));
     if((a.bottom>b.top&&a.right>=b.left-1)||(label.width&&label.bottom>b.top&&label.right>=b.left-1))save("overlap",a.right,label.right,b.left);
     let margin=2*h,picks=0;
     const c=s.camera.clone();c.aspect=w/h;v.apply(c);
     const foot=rect(d.querySelector("footer")).top;
     const ceil=b.bottom;
     const t=c.position.clone();
     const check=(q,i,aim)=>{
       const x=.5*w*(q.x+1),y=.5*h*(1-q.y);
       if(i!==-1){
         const touch=v.locate(x,y,w,h,true);
         if(!touch||touch.index!==i||Math.abs(touch.u-aim)>1e-4)save("pitch",i,aim,touch);
         if(at(x,y)?.tagName!=="DIV"||!at(x,y).classList.contains("yw-field"))save("hit",i,x,y,at(x,y)?.className);
         picks++;
       }
       margin=Math.min(margin,x,y-ceil,w-x,foot-y);
       if(margin<.25)save("edge",i,+x.toFixed(1),+y.toFixed(1),ceil,foot);
     };
     for(const [i,[a,b]]of v.ends.entries())for(let j=0;j<=32;j++){
       const u=j/32,k=u*b.depth/((1-u)*a.depth+u*b.depth);
       check({x:a.x*(1-k)+b.x*k,y:a.y*(1-k)+b.y*k},i,u);
     }
     const g=v.bench.instrument.root.getObjectByName("Lacquer with cranes, reeds and a moon");
     if(g)for(let i=0;i<g.geometry.attributes.position.count;i+=3)check(t.fromBufferAttribute(g.geometry.attributes.position,i).applyMatrix4(g.matrixWorld).project(c),-1,0);
     return {w,h,mode:v.studying?"macro":"duet",fail,margin:+margin.toFixed(2),picks};
   }
 });
 await p.keyboard.press("2");await p.keyboard.press("5");await p.keyboard.press("1");await p.keyboard.press("7");await p.locator("button[data-qin=play]").click();await wait(290);
 for(const [w,h] of cases){
   await p.setViewportSize({width:w,height:h});
   await p.evaluate(()=>new Promise(res=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>res())))));
   for(const near of [false,true]){
     const result=await p.evaluate(n=>{v.blend=+n;v.studying=n;return test()},near);total.push(result);
     if([320,391,568,640,705,750,751,1392].includes(w)&&h!==480){await wait(96);await shot((near?"near":"full")+w)}
   }
 }
 writeFileSync(dir+"/fit.json",JSON.stringify(total));
 const failures=total.filter(r=>r.fail.length);
 console.log("Fit",total.length,"fail",failures.length,"nearest",Math.min(...total.map(t=>t.margin)),"tested",total.reduce((s,n)=>s+n.picks,0));
 for(const r of failures.slice(0,8))console.log("Problem",JSON.stringify(r));
 assert.equal(failures.length,0);
 assert.equal(total.length,cases.length*2);
 assert(total.every(t=>t.picks===7*33&&t.margin>4));
},true);
