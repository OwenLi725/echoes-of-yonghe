// Compare guest changes at the same twelve locations. Report JS heap and
// estimated WebGL allocations separately. Buffer byte lengths are exact.
// Texture storage is a mip-chain estimate and excludes the default FB,
// driver copies, decoding, frame capture and compositor allocations.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
const address=new URL(process.argv[2]||"http://127.0.0.1:5192/")
assert(["127.0.0.1","localhost"].includes(address.hostname))
address.search="?e2e=1"
const out=process.argv[3]||".work/atelier/visitors"
const width=Number(process.argv[4]||1280)
assert(Number.isInteger(width)&&width>=320&&width<=4096)
const compact=width<800
const chrome=await chromium.launch({channel:"chrome",headless:true,args:["--enable-precise-memory-info",...process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]]})
const failures=[]
try{
 const p=await chrome.newPage({viewport:{width,height:compact?844:800},deviceScaleFactor:2,isMobile:compact,hasTouch:compact,locale:"zh-CN"})
 p.on('pageerror',error=>failures.push(error.name))
 p.on('crash',()=>failures.push("crash"))
 await p.addInitScript(()=>{
  const api=WebGL2RenderingContext.prototype
  const buffers=new WeakMap(),textures=new WeakMap(),renders=new WeakMap()
  const active=new WeakMap()
  const bytes=[0,0,0],count=[0,0,0]
  const largest=new Map(),timing=[],visible=[],upload=[],triangles=[],cpu=[]
  const typeBytes={33321:1,33323:2,33325:2,33326:4,32849:3,32856:4,32859:4,35905:3,35907:4,33189:2,33190:4,36012:4,35056:4,34842:8,34836:16,33327:4,33328:8}
  let ever=0,draws=0,polys=0,since=0,clock=0,stamp=0,unknown=new Set()
  const wrap=(k,fn)=>{
   const op=api[k]
   if(!op)return
   api[k]=function(...args){fn(this,...args);return op.apply(this,args)}
  }
  function state(gl){
    if(!active.has(gl))active.set(gl,{bind:{},slot:0})
    return active.get(gl)
  }
  function bindId(gl,i,target){return i===1?target+':'+state(gl).slot:target}
  ;[buffers,textures,renders].forEach((map,i)=>{
    const method=['Buffer','Texture','Renderbuffer'][i]
    wrap('bind'+method,(gl,which,item)=>{state(gl).bind[bindId(gl,i,which)]=item})
    wrap('delete'+method,(gl,item)=>{
     if(!item||!map.has(item))return
     bytes[i]-=map.get(item);count[i]--;map.delete(item)
    })
  })
  wrap('activeTexture',(gl,slot)=>state(gl).slot=slot)
  function allocate(gl,i,which,n,format){
   const map=[buffers,textures,renders][i]
   const key=state(gl).bind[bindId(gl,i,which)]
   if(!key)return
   if(format&&!typeBytes[format])unknown.add(format)
   const amount=n*(i===0?1:typeBytes[format]??4)
   if(map.has(key))bytes[i]-=map.get(key)
   else {count[i]++}
   map.set(key,amount);bytes[i]+=amount
   ever=Math.max(ever,bytes[0]+bytes[1]+bytes[2]);since+=amount
   if(i===1&&amount>1e6)largest.set(amount,(largest.get(amount)||0)+1)
  }
  wrap('bufferData',(gl,which,data)=>allocate(gl,0,which,typeof data==='number'?data:data?.byteLength||0))
  wrap('texStorage2D',(gl,which,levels,format,w,h)=>allocate(gl,1,which,w*h*(levels===1?1:4/3),format))
  wrap('texStorage3D',(gl,which,levels,format,w,h,d)=>allocate(gl,1,which,w*h*d*(levels===1?1:4/3),format))
  wrap('renderbufferStorage',(gl,which,format,w,h)=>allocate(gl,2,which,w*h,format))
  wrap('renderbufferStorageMultisample',(gl,which,samples,format,w,h)=>allocate(gl,2,which,w*h*Math.max(1,samples),format))
  const add=(mode,n,instances=1)=>{draws++;polys+=mode===4?n*instances/3:0}
  wrap('drawArrays',(gl,mode,start,count)=>add(mode,count))
  wrap('drawArraysInstanced',(gl,mode,start,count,instances)=>add(mode,count,instances))
  wrap('drawElements',(gl,mode,count)=>add(mode,count))
  wrap('drawElementsInstanced',(gl,mode,count,type,offset,instances)=>add(mode,count,instances))
  const costs=[]
  new PerformanceObserver(list=>{for(const e of list.getEntries())costs.push([Math.round(e.startTime),Math.round(e.duration)])}).observe({type:'longtask'})
  let id
  function frame(t){
    const now=performance.now()
    if(stamp){
      timing.push(t-stamp);visible.push(draws);triangles.push(polys);upload.push(since)
      cpu.push(now-clock)
    }
    stamp=t;clock=now;polys=draws=since=0
    id=requestAnimationFrame(frame)
  }
  frame(0)
  const mb=n=>+(n/1e6).toFixed(2),sum=arr=>arr.reduce((a,b)=>a+b,0)
  const summary=a=>{if(!a.length)return [];a=a.sort((x,y)=>x-y);let s=[a[Math.floor(.5*a.length)],a[Math.floor(.95*a.length)],a.at(-1)];return s.map(v=>Math.round(v*10)/10)}
  window.reportCost=(label,end=false)=>{
    if(end)cancelAnimationFrame(id)
    const d=timing.splice(0),e=cpu.splice(0)
    return {label,t:Math.round(performance.now()),heap:mb(performance.memory.usedJSHeapSize),resources:bytes.map(mb),combined:mb(sum(bytes)),peak:mb(ever),objects:count.slice(),frames:d.length,received:summary(e),over25:d.filter(v=>v>25).length,stalls:costs.splice(0),new:mb(sum(upload.splice(0))),draws:summary(visible.splice(0)),triangles:summary(triangles.splice(0)),...(end?{unknown:[...unknown],largest:[...largest].sort((a,b)=>b[0]-a[0]).slice(0,10)}:{})}
  }
 })
 await p.goto(address.href)
 await p.waitForFunction(()=>window.__yongheSanctuary)
 await p.locator("#arrival").waitFor({state:"detached",timeout:25000})
 const rounds=[],all=[]
 async function report(k,stop=false){
   const stats=await p.evaluate(([k,end])=>window.reportCost(k,end),[k,stop])
   all.push(stats)
   console.log(JSON.stringify(stats))
   if(k==="festive")rounds.push(stats)
 }
 await report('entry')
 await p.waitForTimeout(803)
 await report('still')
 for(const mode of ['sparse','festive','festive','solo']){
   await p.evaluate(mode=>window.__yongheSanctuary.setCoPresenceMode(mode),mode)
   for(const z of [45,19,2,-13,-30,-46,-61,-78,-96,-114,-135,-151]){
     await p.evaluate(z=>window.__yongheSanctuary.teleportTo(0,z),z)
     await p.waitForTimeout(377)
   }
   await report(mode)
 }
 await p.evaluate(()=>window.__yongheSanctuary.teleportTo(0,48))
 await p.waitForTimeout(868)
 await report('return',true)
 mkdirSync(out,{recursive:true})
 writeFileSync(out+'/'+width+'.json',JSON.stringify(all))
 assert.deepEqual(failures,[])
 assert(rounds[1].new<6,"second festival walk should reuse the existing outfits")
 assert(rounds[1].received[1]<35,"check visitor changes for long frames")
 assert(rounds[1].frames>120)
}finally{await chrome.close()}
