import {chromium} from 'playwright';
import {strict as assert} from 'node:assert';
import {mkdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';

const origin=process.argv[2]||'http://127.0.0.1:5190/';
const dir=process.argv[3]||'.work/atelier/tea-review';
const browsers=process.argv[4]?.split(",").map(Number)??[394,1280,844,320,568];
const sizes={394:829,1280:769,844:390,320:568,568:320,1024:715,390:844,360:800,768:1024};
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-gl=angle','--use-angle=metal','--ignore-gpu-blocklist']});
const errors=[];
try{
  for(const width of browsers){
    const height=sizes[width];
    const touch=width<900;
    const page=await browser.newPage({viewport:{width,height},hasTouch:touch,locale:'zh-CN'});
    page.setDefaultTimeout(11000);
    page.on('pageerror',e=>errors.push(e.name+" "+e.message.slice(0,94)));
    await page.goto(new URL('?e2e=1',origin).href);
    await page.waitForFunction(()=>window.__yongheSanctuary);
    await page.locator('#arrival').waitFor({state:'detached'});
    await page.evaluate(()=>window.__yongheSanctuary.teleportZone('southeast_pine_tea'));
    const snapshot=()=>page.evaluate(()=>window.__yongheSanctuary.snapshot());
    const first=await snapshot();
    const button=page.locator('.tea-main');
    const pour=page.locator('.tea-mark [role=progressbar]');
    const cdp=touch?await page.context().newCDPSession(page):null;
    const chord=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
    const inside=async node=>{
      const b=await node.boundingBox();
      assert(b&&b.x>=-.5&&b.x+b.width<=width+.5&&b.y>=-.5&&b.y+b.height<=height+.5,JSON.stringify(b));
      return b;
    };
    const tap=async node=>{await inside(node);if(touch)await node.tap();else await node.click()};
    const press=async node=>{
      const b=await inside(node);
      const pt={x:b.x+b.width/2,y:b.y+b.height/2};
      if(touch)await chord('touchStart',[pt]);
      else{await page.mouse.move(pt.x,pt.y);await page.mouse.down()}
    };
    const release=()=>touch?chord('touchEnd',[]):page.mouse.up();
    const wait=ms=>page.waitForTimeout(ms);
    const shot=label=>page.screenshot({path:join(dir,width+'-'+label+'.jpg'),quality:94});
    const ready=()=>page.locator('.pine-tea[data-brew=sip] .tea-main:enabled').waitFor({state:'visible'});
    let total=0;
    for(let round=0;round<4;round++){
      const mode=['tap','cancel','hold','keys'][round];
      await page.evaluate(()=>window.__yongheSanctuary.openStationDialog('tea_ritual'));
      await wait(715);
      assert.equal(await page.locator('.ys-hud').isVisible(),false);
      const i=Math.max(0,round-1);
      const choice=page.locator('[data-infusion="'+i+'"]');
      if(mode==='keys'){
        await button.focus();await page.keyboard.press('ArrowLeft');
      }else await tap(choice);
      assert.equal(await choice.getAttribute("aria-pressed"),"true");
      assert(await choice.evaluate(node=>getComputedStyle(node).backgroundColor==="rgb(255, 237, 200)"));
      await shot("select-"+mode);
      const key=()=>page.keyboard.press('Space');
      const click=()=>mode==='keys'?key():tap(button);
      await click();
      if(mode==='tap'){
        await press(button);
        await wait(337);
        await release();
        await wait(832);
        await shot("pour-"+mode);
        await click();
      }
      if(mode==='hold'||mode==='cancel'){
        await press(page.locator('.tea-air'));
        await page.waitForFunction(()=>+document.querySelector('.tea-mark span')?.textContent?.replace('%','')>=20);
        await shot("pour-"+mode);
        if(mode==='cancel'&&touch)await chord("touchCancel",[]);else await release();
        const value=Number(await pour.getAttribute('aria-valuenow'));
        assert(value>=20&&value<66,mode+" "+value);
        await wait(596);
        assert.equal(Number(await pour.getAttribute('aria-valuenow')),value);
        if(mode==='hold'){
          await press(button);
          await ready();
          await release();
          assert.equal(await button.innerText(),'捧起闻香');
        }
      }
      if(mode==='keys'){
        await page.keyboard.down('Space');
        await ready();
        await page.keyboard.up('Space');
        assert.equal(await button.innerText(),'捧起闻香');
      }
      if(mode!=="cancel"){
        await ready();
        await shot("tray-"+mode);
        for(let sip=0;sip<3;sip++){
          if(mode==='keys')assert(await button.evaluate(el=>el===document.activeElement),'lost keyboard focus at sip '+sip);
          await click();
          if(sip===2)break;
          await ready();
          if(sip===0){
            await shot('cup-'+mode);
            const pt={x:width/2,y:height*.41};
            if(touch)await chord('touchStart',[pt]);
            else{await page.mouse.move(pt.x,pt.y);await page.mouse.down()}
            for(let k=1;k<=5;k++){
              const x=pt.x+Math.min(width,680)*.085*k;
              if(touch)await chord("touchMove",[{x,y:pt.y}]);
              else await page.mouse.move(x,pt.y);
              await wait(33);
            }
            await release();
            await wait(192);
            assert.equal(await button.innerText(),"尝一口");
            await shot('side-'+mode);
            if(mode==='keys')await button.focus();
          }
        }
        await page.locator('.pine-tea[data-brew=complete]').waitFor();
        await wait(913);
        await shot('end-'+mode);
        await inside(page.locator(".tea-leave"));await inside(button);
        const before=await page.locator('.tea-corner b').textContent();
        for(let k=1;k<=4;k++){
          for(let j=0;j<6;j++)await page.keyboard.press('ArrowRight');
          await wait(211);
          await shot('round-'+mode+'-'+k);
        }
        await tap(page.locator('.tea-keep'));
        const save=page.locator('.tea-save:enabled');
        await save.waitFor();
        await shot('paper-'+mode);
        const download=page.waitForEvent("download");
        await tap(save);
        const file=await download;
        assert(file.suggestedFilename().includes(["茉莉","桂花","陈皮"][i]));
        const path=join(dir,width+'-'+mode+'.png');
        await file.saveAs(path);
        const bytes=readFileSync(path);
        assert(bytes.readUInt32BE(16)===1024&&bytes.readUInt32BE(20)===2176);
        await tap(page.locator(".tea-illustration button"));
        assert.equal(await page.locator('.tea-illustration button').getAttribute('aria-pressed'),'true');
        await inside(save);
        if(mode==='keys')await page.keyboard.press("Escape");else await tap(page.locator(".tea-return"));
        await page.locator(".tea-letter").waitFor({state:'detached'});
        assert.equal(await page.locator('.tea-corner b').textContent(),before);
        total++;
      }
      if(mode==='hold')await tap(page.locator('.tea-leave'));else await page.keyboard.press('Escape');
      await wait(738);
      assert.equal(await page.locator('dialog[open]').count(),0);
      assert.equal(await page.locator('.ys-hud').isVisible(),true);
      const back=await snapshot();
      assert.equal(back.teaBrewCount,first.teaBrewCount+total);
      assert.deepEqual(back.playerWorldPos,first.playerWorldPos);
      console.log(width,height,mode,'passed',total);
    }
    // Revisit the same local profile after a real reload. Each newly rendered
    // bookmark should be identical to the one saved from the table itself.
    await page.reload();
    await page.waitForFunction(()=>window.__yongheSanctuary);
    await page.locator('#arrival').waitFor({state:'detached',timeout:25000});
    assert((await snapshot()).discoveries.includes("three_teas"));
    await tap(page.locator('[data-testid="hud-journal-btn"]'));
    await page.locator(".yx").waitFor();
    for(const [index,style] of ["tap","hold","keys"].entries()){
      const cup=page.locator('[data-cup="'+index+'"]');
      assert.match(await cup.getAttribute("aria-label"),/查看茶笺/);
      await cup.scrollIntoViewIfNeeded();
      await tap(cup);
      await page.locator(".tea-save:enabled").waitFor();
      await wait(223);
      const save=page.locator(".tea-save");
      const download=page.waitForEvent("download");
      await tap(save);
      const after=join(dir,width+"-kept-"+style+".png");
      await (await download).saveAs(after);
      assert(readFileSync(after).equals(readFileSync(join(dir,width+"-"+style+".png"))),"bookmark after reload "+style);
      await page.keyboard.press("Escape");
      await page.locator(".tea-letter").waitFor({state:"detached"});
      assert(await page.locator(".yx").isVisible());
    }
    assert.equal((await snapshot()).teaBrewCount,first.teaBrewCount+total);
    console.log(width,"three matching tea bookmarks after reload");
    await page.close();
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
