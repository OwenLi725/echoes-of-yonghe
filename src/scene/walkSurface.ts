// Chromium can temporarily omit the WebGL layer when it composites a
// native dialog, even though the renderer has submitted a complete frame
// and its video stream is still intact. Keep a small copy of the same walk
// just behind it. No DOM text, photo, nameplate or wish is copied here.
export class WalkSurface {
  private readonly surface=document.createElement("canvas");
  private readonly copy=this.surface.getContext("2d",{alpha:false});
  private last=-1;
  private width=0;
  private height=0;

  constructor(private readonly scene:HTMLCanvasElement){
    this.surface.className="ys-walk-surface";
    this.surface.setAttribute("aria-hidden","true");
    this.surface.hidden=true;
    if(this.copy)scene.after(this.surface);
  }
  keep(t:number,pond:boolean,quiet:boolean){
    const {surface,scene,copy}=this;
    if(!copy)return;
    // The pond takes over the whole viewport with its own fixed camera.
    // Discard the walk there. Never show a street behind a pond transition.
    if(pond){
      if(!surface.hidden){
        surface.hidden=true;
        this.last=-1;
      }
      return;
    }
    const w=scene.width,h=scene.height;
    if(w<2||h<2)return;
    if(w!==this.width||h!==this.height){
      const scale=Math.min(1,896/Math.max(w,h));
      this.width=w;
      this.height=h;
      surface.width=Math.max(1,Math.round(w*scale));
      surface.height=Math.max(1,Math.round(h*scale));
    }else if(t-this.last<(quiet?.072:.028))return;
    // Execute within the scene's own animation tick, before presentation
    // clears the drawing buffer. This is a texture copy, with no pixel
    // readback or additional render pass over the scene.
    copy.drawImage(scene,0,0,surface.width,surface.height);
    this.last=t;
    if(surface.hidden)surface.hidden=false;
  }
  dispose(){
    this.surface.remove();
    this.surface.width=this.surface.height=1;
  }
}
