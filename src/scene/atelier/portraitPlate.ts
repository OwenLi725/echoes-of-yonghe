import * as T from "three";

// The game and portrait share one context. The portrait has its own paper,
// light and sampling grid so a phone's changing scene scale cannot soften
// the hairpins in an exported card. Only the explicit photo reads pixels.
export class PortraitPlate {
  private paper?:T.WebGLRenderTarget;
  private readonly pass=new T.Mesh(new T.PlaneGeometry(2,2),
    new T.MeshBasicMaterial({toneMapped:false,depthTest:false,depthWrite:false,
      transparent:true,blending:T.NoBlending}));
  private readonly camera=new T.OrthographicCamera(-1,1,1,-1,0,2);
  private readonly scissor=new T.Vector4();
  private readonly viewport=new T.Vector4();

  constructor(){
    this.camera.position.z=1;
    this.pass.frustumCulled=false;
  }
  private getPaper(width:number,height:number){
    if(this.paper&&(width!==this.paper.width||height!==this.paper.height))this.release();
    if(!this.paper){
      this.paper=new T.WebGLRenderTarget(width,height,{
        colorSpace:T.SRGBColorSpace,samples:4,depthBuffer:true,stencilBuffer:false,
        minFilter:T.LinearFilter,magFilter:T.LinearFilter,
      });
      this.paper.texture.name="Portrait on silk";
      this.pass.material.map=this.paper.texture;
    }
    return this.paper;
  }
  draw(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.Camera,canvas:HTMLCanvasElement){
    const paper=this.getPaper(canvas.width,canvas.height);
    const dpr=renderer.getPixelRatio(),live=renderer.domElement;
    const W=canvas.width,H=canvas.height,edge=live.width,high=live.height;
    if(edge<2||high<2)return;
    const wasClipped=renderer.getScissorTest();
    renderer.getScissor(this.scissor);
    renderer.getViewport(this.viewport);
    const target=renderer.getRenderTarget();
    const alpha=renderer.getClearAlpha();
    try{
      if(scene.background===null)renderer.setClearAlpha(0);
      renderer.setRenderTarget(paper);
      renderer.render(scene,camera);
      renderer.setRenderTarget(null);
      // Copy at the paper's native resolution. A phone may have fewer
      // physical pixels across than the paper. Present the same exposure
      // in adjacent pieces, with no second draw of the skinned bodies.
      const ctx=canvas.getContext("2d");
      if(!ctx)return;
      renderer.setScissorTest(true);
      ctx.save();
      try{
        ctx.clearRect(0,0,W,H);
        ctx.imageSmoothingEnabled=false;
        for(let top=0;top<H;top+=high){
          const h=Math.min(high,H-top);
          for(let x=0;x<W;x+=edge){
            const w=Math.min(edge,W-x);
            renderer.setViewport(-x/dpr,(top+h-H)/dpr,W/dpr,H/dpr);
            renderer.setScissor(0,0,w/dpr,h/dpr);
            renderer.render(this.pass,this.camera);
            ctx.drawImage(live,0,high-h,w,h,x,top,w,h);
          }
        }
      }finally{ctx.restore()}
    }finally{
      renderer.setClearAlpha(alpha);
      renderer.setScissorTest(wasClipped);
      renderer.setScissor(this.scissor);
      renderer.setViewport(this.viewport);
      renderer.setRenderTarget(target);
    }
  }
  // A full-resolution print goes straight from an off-screen render target
  // to the strip of paper. The live courtyard is never used as a staging area.
  expose(renderer:T.WebGLRenderer,scene:T.Object3D,camera:T.Camera,canvas:HTMLCanvasElement){
    const target=renderer.getRenderTarget(),paper=this.getPaper(canvas.width,canvas.height);
    try{
      renderer.setRenderTarget(paper);
      renderer.render(scene,camera);
      this.print(renderer,canvas);
    }finally{renderer.setRenderTarget(target)}
  }

  // The drawing retained on the plate is the precise pose last presented.
  // Do not advance a blink or wave as the shutter button is pressed.
  print(renderer:T.WebGLRenderer,canvas:HTMLCanvasElement){
    const paper=this.paper,ctx=canvas.getContext("2d");
    if(!paper||!ctx||canvas.width!==paper.width||canvas.height!==paper.height)return;
    const {width:w,height:h}=paper,step=w*4;
    const pixels=new Uint8Array(step*h);
    renderer.readRenderTargetPixels(paper,0,0,w,h,pixels);
    const image=ctx.createImageData(w,h);
    for(let i=0;i<h;i++)image.data.set(pixels.subarray(i*step,(i+1)*step),(h-i-1)*step);
    ctx.putImageData(image,0,0);
  }
  detachGraphics(){
    this.release();
    this.pass.material.dispose();
  }
  release(){
    this.paper?.dispose();
    this.paper=undefined;
    this.pass.material.map=null;
  }
  dispose(){
    this.release();
    this.pass.geometry.dispose();
    this.pass.material.dispose();
  }
}
