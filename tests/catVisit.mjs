import {visit} from "./compiledCourt.mjs";
import {join} from "node:path";
import {writeFileSync} from "node:fs";

// Find a resident in the same camera used for an immediate visit.
// A cat can be pickable but its name can be hidden against a sleeve
// or a canopy. Test both targets after the turn and as the ears move.
await visit("meeting","391,1260",async({p,width,touch,dir,wait,shot})=>{
  const all=process.argv.includes("full");
  const sizes=touch?[[391,844],[320,568],[568,320],[844,390],[430,932]]:[[1260,810],[1024,768],[640,800]];
  if(all)sizes.push(...(touch?[[360,800],[393,852],[412,915],[768,1024],[320,720],[640,368],[744,1133]]:
    [[1920,1080],[720,910],[540,912],[375,800],[320,650]]));
  const rows=[];
  await p.evaluate(()=>{window.__yongheSanctuary.setCoPresenceMode("solo")});
  for(const rain of [false,true]){
    await p.evaluate(rain=>window.__yongheSanctuary.setAtmosphere(rain?"dusk":"noon",rain?"rain":"sunny"),rain);
    await wait(1450);
    for(const [w,h]of sizes){
      await p.setViewportSize({width:w,height:h});
      await wait(125);
      for(const id of ["suyou","yinxing","xuanmo"]){
        const result=await p.evaluate(async id=>{
          const g=window.__yongheSanctuary,s=g.stage;
          const cat=s.cats.find(c=>c.def.id===id);
          const b=cat.tagEl;
          if(!s.findResident(id,false))throw Error("no approach");
          const start=performance.now();
          let hidden=0,covered=0,blind=0,blocked=0,frames=0;
          let minX=1,minY=1;
          const until=start+1210;
          do{
            await new Promise(resolve=>requestAnimationFrame(resolve));
            if(performance.now()-start<578)continue;
            const t=g.residentFrames().find(c=>c.id===id);
            const {x,y}=t.head;
            const box=b.getBoundingClientRect();
            if(!box.width)hidden++;
            else if(document.elementFromPoint(box.x+box.width*.5,box.y+box.height*.5)!==b)covered++;
            if(!t.seen)blind++;
            if(document.elementFromPoint(x,y)?.tagName!=="CANVAS")blocked++;
            minX=Math.min(minX,x/innerWidth,1-x/innerWidth);
            minY=Math.min(minY,y/innerHeight,1-y/innerHeight);
            frames++;
          }while(performance.now()<until);
          return {id,w:innerWidth,h:innerHeight,hidden,covered,blind,blocked,frames,minX,minY};
        },id);
        const row={...result,rain};
        row.bad=row.hidden+row.covered+row.blind+row.blocked>0||row.frames<3||row.minX<.074||row.minY<.13;
        rows.push(row);
        if(row.bad||process.argv.includes("images"))await shot(w+"x"+h+"-"+id+(rain?"-rain":""));
        if(row.bad)console.log("miss",row.w,id,JSON.stringify(row));
      }
    }
  }
  writeFileSync(join(dir,width+"-badges.json"),JSON.stringify(rows,null,1));
  const misses=rows.filter(a=>a.bad);
  console.log(width,rows.length,"views",rows.reduce((n,r)=>n+r.frames,0),"frames","misses",misses.length);
  if(misses.length)process.exitCode=1;
});
