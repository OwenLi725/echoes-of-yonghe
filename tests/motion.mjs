// A player run in unmodified Chrome. No debug parameters or teleports.
// Frame intervals include the first audio gesture, traversal and six camera drags.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const url = process.argv[2] || 'http://127.0.0.1:8820/'
const browser = await chromium.launch({channel:'chrome',headless:true,
    args:process.platform === 'darwin'? ['--use-gl=angle','--use-angle=metal','--ignore-gpu-blocklist'] : []})
try {
  const page = await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2,locale:"zh-CN"})
  const errors = []
  page.on("pageerror",e => errors.push(e.message.slice(0,180)))
  await page.goto(url,{waitUntil:'domcontentloaded'})
  const local = new URL(url).hostname === '127.0.0.1'
  if (local) {
    await page.locator('#arrival').waitFor({state:'detached'})
    await page.locator('#echo-open').waitFor({state:'visible'})
  } else await page.waitForTimeout(10000)
  const ready = await page.evaluate(()=>Math.round(performance.now()))
  await page.waitForTimeout(1500)
  await page.evaluate(()=> {
    const frames = [], long = []
    let last, base
    const round=n=>Math.round(n*10)/10
    function step(now) {
      if (last) {
        const ms = now - last
        if (ms>50) long.push({time:round(now-base),ms:round(ms)})
        frames.push(ms)
      } else base = now
      last=now
      requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
    window.motionResult=()=>{
      const sorted = frames.slice().sort((a,b)=>a-b)
      const q=n=>round(sorted[Math.floor(sorted.length*n)])
      return {frames:sorted.length,fps:round(1000*sorted.length/(last-base)),median:q(.5),p95:q(.95),p99:q(.99),
        max:round(sorted.at(-1)),over50:long.length,long:long.slice(0,8),renderWidth:document.querySelector('canvas')?.width}
    }
  })
  await page.waitForTimeout(90)
  await page.keyboard.down('w')
  // Cover the same full distance at the slower walking pace.
  for (let i=0;i<23;i++) {
    await page.waitForTimeout(850)
    if ([1,5,9,13,17,21].includes(i)) {
      await page.mouse.move(750,430)
      await page.mouse.down()
      await page.mouse.move(708,425,{steps:5})
      await page.mouse.move(750,430,{steps:5})
      await page.mouse.up()
    }
  }
  await page.keyboard.up('w')
  const result = await page.evaluate(()=>window.motionResult())
  console.log(JSON.stringify({ready,...result,errors}))
  // Capture after stopping the clock. Readback itself can take several frames.
  if(process.argv[3]) await page.screenshot({path:process.argv[3],scale:'css'})
  if(local){
    assert.equal(errors.length,0)
    assert.ok(await page.getByText('雍和正殿',{exact:true}).first().isVisible(),'arrival at the hall')
    assert.ok(result.p95 <= 34 && result.fps >= 50 && result.max < 150, 'check pacing on the reference desktop')
  }
} finally { await browser.close() }
