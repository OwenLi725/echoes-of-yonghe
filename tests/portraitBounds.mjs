// Source-only geometry check. Rendered cards are separately exercised
// in reunions.mjs. Use the same animation clock and projection matrix as
// the photograph. Full length portraits must include shoes and the broom.
import {chromium} from "playwright";
import {strict as assert} from "node:assert";
const [address="http://127.0.0.1:5190/",ids="all",every="19",times="3"]=process.argv.slice(2);
const url=new URL("/tests/check-photo.html",address);
assert(["localhost","127.0.0.1"].includes(url.hostname));
assert(Number.isInteger(+every)&&+every>0&&+times>0);
const b=await chromium.launch({channel:"chrome"});
try{
  const page=await b.newPage();
  await page.route(url.href,route=>route.fulfill({contentType:"text/html",body:"<!doctype html><body></body>"}));
  await page.goto(url.href);
  const report=await page.evaluate(async([ids,every,times])=>{
    const {SittingRoom}=await import('/src/scene/atelier/sitting.ts')
    const {guests}=await import('/src/data/reunions.ts')
    const {createDefaultPublicLook}=await import('/src/state/avatarStudio.ts')
    const c=document.createElement("canvas")
    document.body.append(c)
    const studio=new SittingRoom()
    const view=studio.camera
    studio.plate.draw=()=>{studio.scene.updateMatrixWorld(true);view.updateMatrixWorld(true)}
    const p=view.position.clone(),pv=view.matrixWorld.clone(),m=view.matrixWorld.clone()
    let t=0,calls=0,casts=0;
    const flags=new Map()
    for(let id of ids==="all"?Array.from({length:23},(_,j)=>j):ids.split(",").map(Number)){
      const book=guests[id];
      for(const body of [0,1,2]){
        const player=createDefaultPublicLook()
        if(body===1)Object.assign(player,{outfit:"hanfuCape",hairStyle:"braids",body:"petite"})
        if(body===2)Object.assign(player,{outfit:"trenchCoat",hairStyle:"halfKnot",body:"tall"})
        studio.set(null,player)
        for(const gesture of body===0?[0]:[0,1,2,3]){
          for(const close of [0,1])for(const angle of [-.27,0,.27]){
            const v={canvas:c,subject:book.subject,together:!!body,season:0,gesture,turn:angle,close:!!close}
            studio.set(v,player)
            for(let i=0;!studio.papers.has(v.season)&&i<100;i++)await new Promise(r=>setTimeout(r,11))
            if(!studio.papers.has(v.season))throw Error('missing background');
            for(let f=0;f<=times;f++){
              if(f===0)studio.draw({},t+=.046,true);
              else for(let i=0;i<15;i++)studio.draw({},t+=.0624,false);
              pv.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse)
              for(const actor of [studio.visitor,studio.self]){
                if(!actor)continue
                const isCat=id>=20&&actor===studio.visitor
                const side=actor===studio.visitor?'L':'R'
                const mesh=actor.body;
                m.multiplyMatrices(pv,mesh.matrixWorld)
                let minX=1,minY=1,maxX=-1,maxY=-1;
                const n=mesh.geometry.attributes.position.count;
                for(let j=0;j<n;j+=every){
                  mesh.getVertexPosition(j,p);
                  p.applyMatrix4(m);casts++
                  if(p.y<-.995&&close)continue
                  minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x)
                  minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y)
                }
                const label=[id,body,gesture,angle,f].join('/')
                const key=[body===0?'solo':'pair',id>=20?'cat':'human',close?'near':'wide',side].join('-')
                if(!flags.has(key))flags.set(key,[[-10,''],[-10,''],[-10,''],[-10,'']]);
                // The near print crops to a landscape frame with 7.33%
                // cut from the top and 17.67% from the bottom.
                const top=close&&body!==0?.8533:1;
                if(minX<-.998||maxX>.998||maxY>top-.005||!close&&minY<-.998){
                  throw Error(key+" "+label+" "+[minX,maxX,minY,maxY].map(x=>x.toFixed(4)).join(" "))
                }
                calls++
                const list=flags.get(key)
                ;[-minX,maxX,maxY,close?-1:-minY].forEach((value,j)=>{if(value>list[j][0])list[j]=[+value.toFixed(4),label]})
              }
            }
          }
        }
      }
    }
    studio.dispose();
    return [calls,casts,Array.from(flags.entries()).map(([k,v])=>k.padEnd(20)+' '+v.map(([range,pose])=>range.toFixed(3)+' '+pose).join(' | '))]
  },[ids,+every,+times])
  console.log(report[0],"poses",report[1],"projected points");
  console.log(report[2].join("\n"));
}finally{await b.close()}
