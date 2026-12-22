// Measure how much of the actual carving reaches the eye after solid
// architecture and doors are drawn. Run against a local production build.
import {chromium} from "playwright";
import {strict as assert} from "node:assert";
import {writeFileSync,mkdirSync} from "node:fs";
const url=new URL(process.argv[2]??"http://127.0.0.1:5240/");
assert.equal(url.hostname,"127.0.0.1");
url.search="?e2e=1";
const folder=process.argv[3]||".work/atelier/cloud-depth";
mkdirSync(folder,{recursive:true});
const views=process.argv[4]?.split(",")??["1280","391","568"];
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
const errors=[],stats=[];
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
  await p.evaluate(()=>window.__yongheSanctuary.openMap());
  for(const id of ["map-north","map-node-light","map-go-light"])await p.getByTestId(id).click();
  await p.locator(".fl[open]").waitFor();
  await p.waitForTimeout(487);
  await p.evaluate(()=>{
    const s=window.__yongheSanctuary.stage,gl=s.renderer,camera=s.camera;
    const elements=s.arch.cabinet.root.children.filter(o=>o.name.startsWith("Cloud dragon / "));
    if(elements.length!==9)throw Error("Missing principal carving");
    const pigment=elements[0].material;
    const ink=new pigment.constructor({side:pigment.side});
    // Only the stone inlays around the two eyes use surface number 4.
    // Locate the head from the actual vertices, independently of lens aim.
    ink.uniforms.face={value:s.sunLight.color.clone().setRGB(0,0,0)};
    ink.uniforms.radius={value:1};
    ink.vertexShader="varying vec3 pt;attribute vec3 surface;varying float iris;void main(){pt=position;iris=surface.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";
    ink.fragmentShader="varying vec3 pt;uniform vec3 face;uniform float radius;varying float iris;void main(){gl_FragColor=vec4(1.,step(distance(pt,face),radius),float(abs(iris-4.)<.05),1.);}";
    const place=(mesh)=>{
      const g=mesh.geometry.attributes,pt=mesh.position.clone().setScalar(0);
      let n=0;
      for(let i=0;i<g.position.count;i++)if(Math.round(g.surface.getZ(i))===4){
        pt.x+=g.position.getX(i);pt.y+=g.position.getY(i);pt.z+=g.position.getZ(i);n++;
      }
      if(!n)throw Error("Missing eyes");
      pt.multiplyScalar(1/n);
      ink.uniforms.face.value.setRGB(pt.x,pt.y,pt.z);
      let spread=0;
      for(let i=0;i<g.position.count;i++)if(Math.round(g.surface.getZ(i))===4){
        spread=Math.max(spread,Math.hypot(g.position.getX(i)-pt.x,g.position.getY(i)-pt.y,g.position.getZ(i)-pt.z));
      }
      ink.uniforms.radius.value=spread*2.445;
      ink.uniformsNeedUpdate=true;
    };
    const bounds=()=>document.querySelector(".fl-air").getBoundingClientRect();
    window.checkDragon=(phase,form,side)=>{
      const lens=s.detail.cloud,book=lens.book;
      const h=phase==="all"||phase==="guide"?316:Math.max(428,Math.min(682,innerHeight)),w=Math.round(h*innerWidth/innerHeight);
      const area=bounds();
      camera.aspect=innerWidth/innerHeight;
      lens.frame(innerWidth,innerHeight,area);
      book.choose(form);
      const mirror=side?-1:1;
      const mark=book.hint.at(.994);
      const anchor=[mirror*mark[0],mark[1],mark[2]];
      lens.center();lens.apply(camera,0,true);
      const pt=lens.project(anchor),arc=lens.pick(pt.x,pt.y,false);
      if(!arc||arc.form!==form||arc.mount.mirror!==((form==="profile")!==side)){
        throw Error("Cannot find "+form+" at "+[pt.x,pt.y,side]);
      }
      if(phase!=="all"){
        book.find(arc,true);
        if(phase!=="guide")while(book.advance()){}
        lens.center();
        if(phase.includes("near")){
          const sign=phase.includes("Left")?1:-1;
          if(phase.startsWith("out"))lens.zoomBy(.5);
          if(phase.startsWith("in"))lens.zoomBy(2.4);
          lens.spin(sign*area.width,(phase.includes("Low")?-1:1)*area.height);
        }
        lens.apply(camera,.01,true);
      }
      s.arch.studio.update(camera.position.x,camera.position.z,s.elapsed,0,camera);
      s.scene.updateMatrixWorld(true);
      const body=elements.find(o=>o.name.endsWith("/ "+form)&&o.position.x===arc.mount.at[0]);
      const shade=s.sunLight.shadow,auto=gl.autoClear,before=gl.getRenderTarget();
      const target=new shade.map.constructor(w,h),bytes=new Uint8Array(w*h*4);
      const background=s.scene.background,needs=shade.needsUpdate,alpha=gl.getClearAlpha();
      const colour=gl.getClearColor(s.sunLight.color.clone());
      place(body);
      const mat=body.material,culled=body.frustumCulled;
      const count=()=>{
        gl.readRenderTargetPixels(target,0,0,w,h,bytes);
        let total=0,safe=0,face=0,shown=0,eyes=0,pupils=0;
        for(let i=0;i<w*h;i++){
          if(bytes[i*4]<127)continue;
          total++;
          const x=(i%w+.5)*innerWidth/w,y=innerHeight-(Math.floor(i/w)+.5)*innerHeight/h;
          const clear=x>=area.left&&x<=area.right&&y>area.top&&y<area.bottom;
          if(clear)safe++;
          if(bytes[i*4+1]>127){face++;if(clear)shown++}
          if(bytes[i*4+2]>127){eyes++;if(clear)pupils++}
        }
        return {total,safe,face,shown,eyes,pupils};
      };
      try{
        gl.autoClear=false;shade.needsUpdate=false;s.scene.background=null;
        gl.setRenderTarget(target);gl.setClearColor(0,1);gl.clear();
        body.material=ink;body.frustumCulled=false;
        gl.render(body,camera);
        const onPaper=count();
        body.visible=false;gl.clear();
        gl.render(s.scene,camera);
        gl.clear(true,false,false);body.visible=true;body.frustumCulled=culled;
        gl.render(body,camera);
        const onScreen=count();
        return [form,phase,Number(side),onPaper.total,onScreen.total,onScreen.safe,
          onPaper.face,onScreen.face,onScreen.shown,onPaper.eyes,onScreen.pupils];
      }finally{
        body.visible=true;body.material=mat;body.frustumCulled=culled;
        gl.autoClear=auto;shade.needsUpdate=needs;s.scene.background=background;
        gl.setRenderTarget(before);gl.setClearColor(colour,alpha);target.dispose();
      }
    };
    window.done=()=>ink.dispose();
  });
  for(const width of views){
    await p.setViewportSize({width:+width,height:({1280:784,391:844,320:568,568:320,844:390})[width]??768});
    await p.waitForTimeout(417);
    const all=await p.locator(".fl [data-form]").evaluateAll(bs=>bs.map(b=>b.dataset.form));
    for(const form of all)for(const side of ["column","stride","earth"].includes(form)?[false,true]:[false]){
      const poses=process.argv[5]==="quick"?["all","guide","head"]:["all","guide","head","nearLeft","nearRightLow","nearLeftLow","nearRight"];
      if(process.argv[5]==="zoom")for(const d of ["out","in"])for(const pos of poses.slice(3,7))poses.push(d+pos);
      const rows=await p.evaluate(([poses,form,side])=>poses.map(t=>window.checkDragon(t,form,side)),[poses,form,side]);
      stats.push(...rows.map(r=>[width,...r]));
      const low=rows.map(r=>Math.round(r[4]/r[3]*100));
      console.log(width,form,side?"pair":"main",low.join("/"));
    }
    writeFileSync(folder+"/views.json",JSON.stringify(stats));
  }
  await p.evaluate(()=>window.done());
  assert.deepEqual(errors,[]);
  const failures=stats.filter(([,form,v,,a,b,c,f,g,j,i,k])=>{
    if(v==="all"||v==="guide")return a<45||b<.74*a||c<.74*a;
    // A close portrait deliberately crops the tail. Judge the visible
    // head, jaw and eye inlays in the free area at the two orbit limits.
    return f<120||g<.94*f||j<.92*f||i<2||k<.94*i;
  });
  assert.equal(failures.length,0,JSON.stringify(failures.slice(0,12)));
  console.log("PASS",stats.length,"views of the nine carvings including walls and roof");
}finally{await browser.close()}
