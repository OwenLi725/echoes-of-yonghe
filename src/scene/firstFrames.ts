import type {QualityTier} from "../types/sanctuary";

const skipFrame=()=>new Promise<void>(resolve=>setTimeout(resolve,1));

// The CPU can queue a frame much faster than the device can paint it.
// Wait for the end of the queue without blocking the document or reading
// pixels. Never make a hidden page wait for another animation frame.
async function presented(gl:WebGL2RenderingContext,deadline:number){
  const signal=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
  if(!signal)return false;
  try{
    gl.flush();
    do{
      await skipFrame();
      if(document.hidden||gl.isContextLost())return false;
      const state=gl.clientWaitSync(signal,0,0);
      if(state===gl.WAIT_FAILED)return false;
      if(state!==gl.TIMEOUT_EXPIRED)return true;
    }while(performance.now()<deadline);
    return false;
  }finally{
    gl.deleteSync(signal);
  }
}

export function openingQuality(tier:QualityTier,frame:number):QualityTier{
  if(!(frame>0)||tier==="mobile")return tier;
  if(tier==="balanced")return frame>15.92?"mobile":tier;
  return frame<14.61?"high":frame<20.49?"balanced":"mobile";
}

// Drain one-time uploads first. Use the first real view including its
// shadows, haze and full post-processing. Do not advance the world, user
// input, state, audio, or the public presence clock during this sample.
export async function firstFrames(gl:WebGLRenderingContext|WebGL2RenderingContext,tier:QualityTier,paint:(sun:boolean)=>void){
  if(tier==="mobile"||document.hidden||!("fenceSync" in gl)||gl.isContextLost())return tier;
  const deadline=performance.now()+96;
  const ready=await presented(gl,deadline);
  if(!ready){
    if(document.hidden||gl.isContextLost())return tier;
    // A timeout specifically means the device is still processing the
    // opening picture. A missing signal alone gives us no timing data.
    return performance.now()>=deadline?"mobile":"balanced";
  }
  const start=performance.now();
  for(let i=0;i<3;i++)paint(i===1);
  const complete=await presented(gl,start+74);
  if(document.hidden||gl.isContextLost())return tier;
  const cost=performance.now()-start;
  if(!complete&&cost<74)return tier;
  return openingQuality(tier,cost/3);
}

// Sample only a few normal frames after a sustained smooth spell. Wait
// for both the hands and the camera to settle. An upgrade during a turn
// can cause a missed frame even when there is ample steady-state capacity.
export class QualityRecovery {
  private elapsed=0;
  private smooth=0;
  private rest=0;
  private readyAfter=0;
  private lastUpgrade=-Infinity;
  private sequence=0;
  private pending=false;
  private good=0;
  private seen=0;
  due=false;

  private clear(){
    this.good=this.seen=0;
    this.due=false;
    this.sequence++;
    this.pending=false;
    this.rest=0;
  }
  relocate(){
    // A cut between courtyards ends a stationary sample, even though
    // both stops have zero walking speed. Keep slow-device backoff and
    // useful cadence history. The new view must settle on its own.
    this.clear();
  }
  reading(){
    // A quiet page gives no evidence that the 3D scene can run faster.
    // Discard partial samples, retaining any wait after a slow frame.
    if(this.smooth||this.rest||this.pending||this.due)this.clear();
    this.smooth=0;
  }
  reset(){
    this.clear();
    this.smooth=this.readyAfter=0;
    this.lastUpgrade=-Infinity;
  }
  lowered(){
    this.clear();
    this.smooth=0;
    // A failed promotion must not cause periodic resolution changes.
    this.readyAfter=this.elapsed+(this.elapsed-this.lastUpgrade<28?105:22);
  }
  frame(dt:number,fps:number,tier:QualityTier,small:boolean,idle:boolean){
    this.elapsed+=dt;
    this.due=false;
    if(tier==="high"||small&&tier==="balanced"||fps<58||dt>.038){
      if(this.smooth||this.rest||this.pending)this.clear();
      this.smooth=0;
      return;
    }
    this.smooth+=dt;
    if(!idle){
      if(this.rest||this.pending)this.clear();
      return;
    }
    this.rest+=dt;
    if(this.smooth<6.25||this.rest<1.4||this.readyAfter>this.elapsed||this.pending)return;
    if(this.seen<5){this.due=true;return}
    const enough=this.good>=4;
    this.clear();
    this.smooth=0;
    if(!enough){
      this.readyAfter=this.elapsed+15;
      return;
    }
    this.lastUpgrade=this.elapsed;
    this.readyAfter=this.elapsed+12;
    return tier==="mobile"?"balanced":"high";
  }

  // Measure submission and completion of this frame. Do not render
  // additional scenery, wait inside the animation callback, or read pixels.
  async measure(gl:WebGLRenderingContext|WebGL2RenderingContext,start:number,tier:QualityTier){
    if(!this.due||this.pending)return;
    this.due=false;
    if(!("fenceSync" in gl)||document.hidden||gl.isContextLost()){
      this.readyAfter=this.elapsed+30;
      return;
    }
    this.pending=true;
    const run=this.sequence;
    const budget=tier==="mobile"?9.9:11.6;
    const ready=await presented(gl,start+budget);
    if(run!==this.sequence)return;
    this.pending=false;
    this.readyAfter=this.elapsed+.393;
    if(!ready||document.hidden||gl.isContextLost()){
      this.clear();
      this.readyAfter=this.elapsed+11;
      return;
    }
    this.seen++;
    if(performance.now()-start<=budget)this.good++;
  }
}

// Isolated long frames (for instance tab-switching or a texture upload)
// must not lower the quality of a visit. A slow sequence is different:
// skip the intermediate preset early and reserve a smaller live picture
// for movement. The camera at rest always returns to full detail.
export class WalkingLoad {
  private pressure=0;
  private burden=0;
  private recent=0;
  private release=0;
  urgent=false;
  travelling=false;
  reset(){
    this.pressure=this.burden=this.recent=this.release=0;
    this.urgent=this.travelling=false;
  }
  frame(dt:number,moving:boolean,tier:QualityTier){
    const time=Math.max(.001,Math.min(dt,.1));
    const rise=time>.052?1:time>.025?.42:-.36;
    this.pressure=Math.max(0,Math.min(.36,this.pressure+time*rise));
    this.urgent=this.pressure>.214;
    if(time>.025)this.burden=Math.min(.38,this.burden+time-.018);
    else this.burden=Math.max(0,this.burden-time*.224);
    if(this.urgent||this.burden>.273)this.recent=12;
    else this.recent=Math.max(0,this.recent-time);
    if(moving)this.release=.564;
    else this.release=Math.max(0,this.release-time);
    // A steady stretch of motion often means the reserve is working.
    // Do not switch back until the current walk has actually finished.
    this.travelling=tier==="mobile"&&this.release>0&&(this.recent>0||this.travelling);
    return this.travelling;
  }
}
