// Inspect the actual skins, materials and poses from a local production
// build. Isolate one actor at a time under the courtyard lighting. The
// regular encounters test covers their stage positions and live dialogue.
import {chromium} from "playwright";
import {strict as assert} from "node:assert";
import {writeFileSync,mkdirSync} from "node:fs";
const url=new URL(process.argv[2]??"http://127.0.0.1:5240/");
assert.equal(url.hostname,"127.0.0.1");
url.search="?e2e=1";
const folder=process.argv[3]||".work/atelier/cast";
mkdirSync(folder,{recursive:true});
const views=process.argv[4]?.split(",")??["front","closed","quarter","profile","looking","speaking","bow","walk","turn","back"];
const time=process.argv[5]||"noon";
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
  await p.evaluate(t=>window.__yongheSanctuary.setAtmosphere(t,"sunny"),time);
  await p.waitForTimeout(470);
  const names=await p.evaluate(()=>{
    const s=window.__yongheSanctuary.stage;
    const cast=[s.playerRig,...s.npcs.map(n=>n.rig)];
    const names=["主角",...s.npcs.map(n=>n.def.name)];
    const scene=new s.scene.constructor();
    for(const light of s.scene.children.filter(o=>o.isLight)){
      const c=light.clone();c.castShadow=false;
      if(c.isDirectionalLight){c.target.position.copy(light.target.position);scene.add(c.target)}
      scene.add(c);
    }
    // Three rows of seven, with space for names outside the silhouette.
    const w=296,k=7,r=Math.ceil(cast.length/k);
    const gl=s.renderer,camera=s.camera.clone();
    window.study=(pose)=>{
      const full=["walk","turn","back","bow","still","greeting"].includes(pose);
      const h=full?446:288;
      const width=w*k,height=h*r;
      const target=new s.sunLight.shadow.map.constructor(width,height,{colorSpace:"srgb",samples:4});
      const sheet=document.createElement("canvas");
      const pixels=new Uint8Array(width*height*4);
      const ctx=sheet.getContext("2d");
      sheet.width=width;sheet.height=height+r*26;
      const slate="#7c898c";
      ctx.fillStyle=slate;ctx.fillRect(0,0,width,sheet.height);
      camera.near=.02;camera.far=72;camera.aspect=w/h;camera.fov=29;camera.updateProjectionMatrix();
      const old=gl.getRenderTarget(),alpha=gl.getClearAlpha(),auto=gl.autoClear;
      const clear=gl.getClearColor(s.sunLight.color.clone());
      const eyes=[],bounds=[];
      try{
        gl.autoClear=false;gl.setRenderTarget(target);gl.setClearColor(0x7c898c,1);gl.clear();
        for(const [j,source] of cast.entries()){
          // Share geometry using the normal pattern cache. Never move
          // a resident in the running world or advance their story.
          const rig=new source.constructor(source.getLook(),s.atmosphere,false,source.role);
          // Judge the articulated figure, including both soles, without
          // counting the feathered ground shadow as a second foot.
          rig.shadow.visible=false;
          scene.add(rig.group);
          try{
            rig.group.rotation.y=({quarter:.582,profile:-1.555,looking:-.447,turn:1.161,back:Math.PI})[pose]??0;
            const walking=pose==="walk"||pose==="turn"||pose==="back";
            const kind=walking?"walking":pose==="bow"?"bowing":pose==="greeting"?"greeting":"still";
            const speaking=pose==="speaking",looking=pose==="looking";
            const at=4.27+.798*j;
            rig.frameHeight(642);
            rig.stepSideways(0);rig.onPaving();
            if(speaking){
              rig.inConversation=true;
              rig.reply("远处松枝在动，有风过来了。",["smile","recall","show","listen"][j%4]);
            }
            for(let i=0;i<23;i++){
              rig.glance(looking?.64:0);
              rig.animate(kind,j*.691+Math.PI*.181,at+i/30,!speaking&&!looking,1/30,walking?3.186:0);
            }
            // Close the two eyes without moving a single hair or changing
            // the face. This is a material coverage test. Blink timing is
            // checked independently at several real frame rates.
            if(pose==="front"||pose==="closed")rig.expression.value.x=pose==="closed"?1:0;
            rig.group.updateMatrixWorld();
            const head=rig.body.skeleton.bones[3].localToWorld(rig.group.position.clone().set(0,.321,.039));
            const mid=full?head.y*.651:head.y;
            const x=full?0:head.x,dy=looking?.64:full?.127:.032;
            camera.position.set(x,mid+dy,(full?4.891:2.567)*rig.robeHeight);
            camera.lookAt(x,mid,0);camera.updateMatrixWorld();
            const u=j%k*w,v=(r-1-Math.floor(j/k))*h;
            target.viewport.set(u,v,w,h);target.scissor.set(u,v,w,h);target.scissorTest=true;
            gl.setRenderTarget(target);gl.render(scene,camera);
          }finally{scene.remove(rig.group);rig.dispose()}
        }
        gl.readRenderTargetPixels(target,0,0,width,height,pixels);
        const strip=ctx.createImageData(w,h);
        for(let j=0;j<cast.length;j++){
          const u=j%k*w,v=(r-1-Math.floor(j/k))*h;
          const y=Math.floor(j/k)*(h+26);
          const delta=[0,0];
          let ink=0,top=h,base=0;
          for(let row=0;row<h;row++){
            const at=4*((v+h-row-1)*width+u);
            strip.data.set(pixels.subarray(at,at+w*4),row*w*4);
            for(let col=0;col<w;col++){
              const t=at+4*col;
              if(Math.abs(pixels[t]-124)+Math.abs(pixels[t+1]-137)+Math.abs(pixels[t+2]-140)>22){
                ink++;top=Math.min(top,row);base=Math.max(base,row);
              }
              if(pose==="closed"&&window.openFaces&&row>h*.34&&row<h*.657&&Math.abs(col-w/2)<.252*w&&
                Math.abs(col-w/2)>w*.044&&Math.abs(pixels[t+1]-window.openFaces[t+1])>34)delta[+(col>w*.5)]++;
            }
          }
          bounds.push([ink/(w*h),top,h-1-base]);
          if(pose==="closed"&&window.openFaces)eyes.push(delta);
          ctx.putImageData(strip,u,y);
          ctx.fillStyle="#233936";ctx.fillRect(u,y+h,w,26);
          ctx.fillStyle="#f4ebd8";ctx.font="15px sans-serif";
          ctx.fillText(names[j],u+14,y+h+18);
        }
        if(pose==="front")window.openFaces=pixels;
        if(pose==="closed")window.openFaces=null;
        return {image:sheet.toDataURL("image/jpeg",.969).split(",")[1],bounds,eyes};
      }finally{gl.setClearColor(clear,alpha);gl.autoClear=auto;gl.setRenderTarget(old);target.dispose()}
    };
    return names;
  });
  assert(names.length>=21);
  const issues=[];
  for(const pose of views){
    assert(/^[a-z]+$/.test(pose));
    const {image,bounds,eyes}=await p.evaluate(name=>window.study(name),pose);
    writeFileSync(folder+"/"+pose+".jpg",Buffer.from(image,"base64"));
    assert.equal(bounds.length,names.length);
    for(const [j,[fill,top,base]] of bounds.entries()){
      const full=["walk","turn","back","bow","still","greeting"].includes(pose);
      if(fill<(full?.074:.145)||fill>.85||top<1||full&&base<1)issues.push([pose,names[j],fill,top,base]);
    }
    if(eyes.length){
      for(const [j,[a,b]] of eyes.entries())if(Math.min(a,b)<65||Math.max(a,b)>2.1*Math.min(a,b))
        issues.push(["eyelid",names[j],a,b]);
      console.log("paired eyes",eyes.length,"smallest visible change",Math.min(...eyes.flat()));
    }
    console.log(pose,bounds.length,"figures");
  }
  assert.deepEqual(errors,[]);
  assert.deepEqual(issues,[]);
}finally{await browser.close()}
