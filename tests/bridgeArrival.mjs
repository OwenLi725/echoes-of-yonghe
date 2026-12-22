// Enter from an ordinary bookmark without the test bridge. An invitation
// is a page in the book. Only finishing the walk can unlock a keepsake.
import {chromium} from "playwright";
import {strict as assert} from "node:assert";
import {mkdirSync} from "node:fs";
import {join} from "node:path";

const [base="http://127.0.0.1:8820/",dir=".work/bridge",sizes="1260,391,568,320"]=process.argv.slice(2);
const url=new URL(base);
assert(url.protocol==="file:"||["localhost","127.0.0.1"].includes(url.hostname));
const browser=await chromium.launch({channel:"chrome",headless:true,args:["--use-angle=metal","--ignore-gpu-blocklist"]});
mkdirSync(dir,{recursive:true});
try{
  for(const width of sizes.split(",").map(Number)){
    const height=({320:568,391:844,568:320,844:390})[width]??780;
    const touch=width<990;
    const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:"reduce",locale:"zh-CN"});
    const errors=[];
    p.on("pageerror",e=>errors.push(e.name));
    const requests=[];
    p.on("request",r=>{
      const u=new URL(r.url());
      if((u.protocol==="https:"||u.protocol==="http:")&&u.origin!==url.origin)requests.push(u.hostname);
    });
    p.setDefaultTimeout(10000);
    const get=selector=>p.locator(selector),tap=selector=>get(selector)[touch?"tap":"click"]();
    const sheet=".rw-notes[open]",walk=".rw-path[open]";
    const shot=label=>p.screenshot({path:join(dir,width+"-"+label+".jpg"),quality:95});
    const seen=()=>get(sheet+" [data-leaf].collected").count();
    const enter=async id=>{
      url.search="?stroll="+id;
      await p.goto(url.href);
      await get("#arrival").waitFor({state:"detached",timeout:35000});
      assert(!await p.evaluate(()=>"__yongheSanctuary" in window));
      if(id==="missing"){
        assert.equal(await get("dialog[open]").count(),0);
        return;
      }
      await get(sheet).waitFor();
      assert.equal(await get(sheet+" [data-leaf][aria-pressed=true]").getAttribute("data-leaf"),id);
    };
    const visit=async()=>{
      await tap(sheet+" [data-journey]");
      await get(walk).waitFor();
      await get(walk+" .rw-voice").waitFor();
    };
    await enter("home");
    assert.equal(await seen(),0);
    assert.equal((await get(sheet+" [data-journey]").innerText()).trim(),"陪他们过桥");
    await shot("invitation");await visit();
    await tap(walk+" [data-exit]");
    await get(walk).waitFor({state:"detached"});
    await enter("home");assert.equal(await seen(),0);await visit();
    for(let i=0;i<9;i++){
      await tap(walk+" [data-wait]");
      await p.waitForTimeout(68);
    }
    await get(walk+" .rw-memory").waitFor();
    await p.waitForTimeout(280);
    await shot("reunion");
    await tap(walk+" [data-card]");await get(".ys-postcard[open]").waitFor();
    await tap(".ys-postcard button");
    await tap(walk+" [data-unfold]");await get(sheet).waitFor();
    assert.equal(await seen(),1);
    await get(sheet+" [data-shut]").click();
    await tap(walk+" [data-return]");
    await get(walk).waitFor({state:"detached"});
    assert.equal(await get("dialog[open]").count(),0);
    for(const id of ["home","willow","magnolia","missing"]){
      await enter(id);
      if(id!=="missing"){
        assert.equal(await seen(),1);
        assert.equal(await get(sheet).getAttribute("data-collected"),String(id==="home"));
        await p.keyboard.press("Escape");
        await get(sheet).waitFor({state:"detached"});
      }
    }
    assert.deepEqual(errors,[]);
    assert.deepEqual(requests,[]);
    console.log("Passed",width,height,url.protocol,"cancel, finish, photograph, reload, three invitations, unknown key");
    await p.close();
  }
}finally{await browser.close()}
