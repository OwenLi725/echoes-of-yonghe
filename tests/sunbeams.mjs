// A ray seen nearly edge-on once wrote one non-finite pixel to the HDR
// scene. On Metal the bloom chain then turned most of the view black.
// Probe the scene, composite and canvas separately. Test the guard against
// deliberate damage on a second draw. Only expose the stage in this page.
import {chromium} from "playwright";
import {strict as assert} from "node:assert";
import {writeFileSync,mkdirSync} from "node:fs";
const url=new URL(process.argv[2]??"http://127.0.0.1:5240/");
assert.equal(url.hostname,"127.0.0.1");
url.search="?e2e=1";
const folder=process.argv[3]||".work/atelier/sunbeams";
mkdirSync(folder,{recursive:true});
const seasons=(process.argv[4]||"spring,summer,autumn,winter").split(",");
const record=[];
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[];
try{
  const p=await browser.newPage({viewport:{width:1280,height:784},deviceScaleFactor:1,locale:"zh-CN"});
  p.on("pageerror",e=>errors.push(e.name));
  p.on("console",m=>{if(m.type()==="error"&&m.text().includes("THREE"))errors.push("shader")});
  await p.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch(),source=await response.text();
    const text=source.replace(/window\.__yongheSanctuary=\{residentFrames:\(\)=>(\w+)\.residentFrames\(/,
      "window.__yongheSanctuary={stage:$1,residentFrames:()=>$1.residentFrames(");
    assert.notEqual(text,source);
    await route.fulfill({response,body:text});
  });
  await p.goto(url.href);
  await p.waitForFunction(()=>window.__yongheSanctuary?.stage);
  await p.locator("#arrival").waitFor({state:"detached"});
  for(const season of seasons){
    await p.getByTestId("hud-settings-btn").click();
    await p.locator('[data-season="'+season+'"]').click();
    await p.keyboard.press("Escape");
    await p.evaluate(()=>window.__yongheSanctuary.teleportTo(5.8,43.32));
    await p.evaluate(()=>window.__yongheSanctuary.setAtmosphere('noon','sunny'));
    await p.waitForTimeout(704);
    const frames=await p.evaluate(()=>{
      const s=window.__yongheSanctuary.stage,r=s.renderer,c=s.camera,gl=r.getContext();
      const old=c.clone(),v=s.atmosphere.uWalker.value,w=v.w;
      const orig=r.setRenderTarget;
      const canvas=document.createElement("canvas");
      canvas.width=96;canvas.height=60;
      const ctx=canvas.getContext("2d",{willReadFrequently:true});
      const all=[],sampled=new Set();
      let plate,inject,data=new Uint16Array();
      const read=t=>{
        // Look only at the two full-size half-float plates before bloom.
        if(!t||!t.depthTexture||t.texture.type!==1016||sampled.has(t))return;
        sampled.add(t);
        const {width,height}=t;
        if(!plate.length&&inject){
          const box=gl.getParameter(gl.SCISSOR_BOX),active=gl.isEnabled(gl.SCISSOR_TEST);
          gl.enable(gl.SCISSOR_TEST);
          gl.scissor(Math.floor(width*.42),Math.floor(height*.51),1,1);
          gl.clearBufferfv(gl.COLOR,0,new Float32Array([NaN,Infinity,-Infinity,NaN]));
          gl.scissor(...box);
          if(!active)gl.disable(gl.SCISSOR_TEST);
        }
        const count=width*height*4;
        if(data.length!==count)data=new Uint16Array(count);
        r.readRenderTargetPixels(t,0,0,width,height,data);
        let invalid=0,first;
        for(let i=0;i<count;i+=4){
          if((data[i]&0x7fff)<0x7c00&&(data[i+1]&0x7fff)<0x7c00&&
            (data[i+2]&0x7fff)<0x7c00&&(data[i+3]&0x7fff)<0x7c00)continue;
          if(!invalid)first=[i/4%width,height-1-Math.floor(i/4/width)];
          invalid++;
        }
        plate.push({width,height,invalid,first});
      };
      r.setRenderTarget=function(next,...args){
        const prev=r.getRenderTarget();
        if(prev!==next)read(prev);
        return orig.call(this,next,...args);
      };
      try{
        v.w=0;
        for(const [x,y,z,angle,fault] of [
          [6.71,7.36,44.83,45,false],[6.71,7.36,44.83,45,true],
          [6.708,7.361,44.83,45,false],[6.82,7.22,44.66,54,false],
          [5.74,2.1,45.76,47,false],[5.33,1.81,44.63,57,false]
        ]){
          plate=[];sampled.clear();inject=fault;
          c.position.set(x,y,z);c.lookAt(8.62,5.54,40.56);
          c.fov=angle;c.updateProjectionMatrix();c.updateMatrixWorld(true);
          s.postProcessing.render(0,0,0);
          ctx.drawImage(r.domElement,0,0,canvas.width,canvas.height);
          const pix=ctx.getImageData(0,0,canvas.width,canvas.height).data;
          let dark=0,white=0;
          for(let i=0;i<pix.length;i+=4){
            const value=pix[i]+pix[i+1]+pix[i+2];
            if(value<9)dark++;
            if(value>756)white++;
          }
          all.push({x,y,z,angle,inject,plate,dark:dark*4/pix.length,white:white*4/pix.length,error:gl.getError()});
        }
      }finally{r.setRenderTarget=orig;c.copy(old);v.w=w}
      return all;
    });
    writeFileSync(folder+"/"+season+".json",JSON.stringify(frames,null,2));
    for(const frame of frames){
      const message=season+" "+JSON.stringify(frame);
      assert.equal(frame.plate.length,2,message);
      assert.equal(frame.plate[0].invalid,Number(frame.inject),message);
      assert.equal(frame.plate[1].invalid,0,message);
      assert(frame.dark<.05&&frame.white<.09,message);
      assert.equal(frame.error,0,message);
      record.push(frame);
    }
    console.log(season,frames.length,"views, fault contained, no blank frames");
  }
  assert.deepEqual(errors,[]);
  console.log(record.reduce((n,f)=>n+f.plate.reduce((p,t)=>p+t.width*t.height,0),0),"HDR samples inspected");
}finally{await browser.close()}
