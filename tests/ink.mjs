import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';

const base=new URL(process.argv[2]||"http://127.0.0.1:5190/");
base.search="?e2e=1";
const dir=process.argv[3]||'.work/atelier/ink-review';
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-gl=angle','--use-angle=metal','--ignore-gpu-blocklist']});
const errors=[];
try{
  const page=await browser.newPage({viewport:{width:1332,height:824},hasTouch:true,locale:'zh-CN'});
  page.on('pageerror',e=>errors.push(e.name));
  const boot=async()=>{
    await page.goto(base.href);
    await page.waitForFunction(()=>window.__yongheSanctuary);
    await page.locator('#arrival').waitFor({state:'detached'});
  };
  await boot();
  const pos=()=>page.evaluate(()=>window.__yongheSanctuary.snapshot().playerWorldPos);
  const snap=async n=>{await page.waitForTimeout(276);await page.screenshot({path:join(dir,n+'.jpg'),quality:91})};
  const walk=async(x,z)=>{
    assert(await page.evaluate(([x,z])=>window.__yongheSanctuary.walkPathTo(x,z),[x,z]));
    await page.waitForFunction(([x,z])=>{
      const p=window.__yongheSanctuary.snapshot().playerWorldPos;
      return Math.hypot(p.x-x,p.z-z)<.23;
    },[x,z],{timeout:9200});
    console.log('Walk',x,z,await pos());
  };
  await page.evaluate(()=>{
    const g=window.__yongheSanctuary;g.teleportTo(-17.55,-27.5);g.setOrbit(Math.PI/2,.18,7);
  });
  await walk(-25.61,-27.5);
  await snap('west');
  await walk(-17.55,-27.5);
  await walk(-26.85,-27.5);
  await page.evaluate(()=>window.__yongheSanctuary.setOrbit(0,.17,8));
  await walk(-34.5,-34.5);
  const btn=page.getByTestId('stele-dab-btn'),canvas=page.locator('#ys-stele-canvas');
  const open=async()=>{
    await page.locator('#ys-station-cta').click();
    await btn.waitFor({timeout:2400});
    await page.waitForTimeout(419);
  };
  await open();
  await snap('start');
  const hash=()=>canvas.evaluate(c=>{
    const arr=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    let h=17;for(let j=0;j<arr.length;j++)h=Math.imul(h,31)+arr[j]|0;return h;
  });
  const before=await hash();
  const rect=await canvas.boundingBox();
  await page.mouse.move(rect.x+rect.width*.67,rect.y+rect.height*.23);
  await page.mouse.down();
  await page.mouse.move(rect.x+rect.width*.54,rect.y+rect.height*1.1,{steps:21});
  await page.mouse.up();
  await snap('part');
  const after=await hash();
  assert.notEqual(before,after);
  await page.mouse.move(rect.x+rect.width*.17,rect.y+rect.height*.23,{steps:9});
  assert.equal(await hash(),after);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(998);
  await boot();
  await page.evaluate(()=>window.__yongheSanctuary.teleportTo(-34.5,-34.5));
  await open();
  assert.equal(await hash(),after,'Reopening a partly inked sheet must reproduce each stroke.');
  const cdp=await page.context().newCDPSession(page);
  for(const [width,height] of [[390,844],[844,390],[1374,822]]){
    await page.setViewportSize({width,height});
    await page.waitForTimeout(304);
    await snap(width+'-before');
    const r=await canvas.boundingBox();
    const touch=async(type,t)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:t==null?[]:[{x:r.x+r.width*.36,y:r.y+r.height*t}]});
    if(width===390){
      await touch('touchStart',.27);
      for(let t=.29;t<=.71;t+=.035)await touch('touchMove',t);
      await touch('touchEnd');
      assert.notEqual(await hash(),after);
    }
    await btn.focus();
    for(let i=0;i<35&&await btn.textContent()!=='保存拓片';i++)await page.keyboard.press('Enter');
    assert.equal(await btn.textContent(),'保存拓片');
    await snap(width+'-finished');
    for(const loc of [canvas,btn,page.locator('.ink-again')]){
      const b=await loc.boundingBox();
      assert(b&&b.x>=0&&b.x+b.width<=width&&b.y>=0&&b.y+b.height<=height,JSON.stringify(b));
    }
    const [download]=await Promise.all([page.waitForEvent('download',{timeout:3400}),btn.click()]);
    assert.equal(download.suggestedFilename(),'雍和拾音·清风明月.png');
    await download.saveAs(join(dir,'sheet-'+width+'.png'));
    await page.locator('.ink-again').click();
    assert.equal(await hash(),before);
    console.log('Sheet',width,height,'OK');
  }
  await page.keyboard.press('Escape');
  await open();
  assert.equal(await btn.textContent(),'保存拓片');
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
