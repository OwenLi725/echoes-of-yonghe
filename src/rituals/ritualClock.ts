// A gesture starts at the button press. Long stalls and hidden
// intervals are pauses. A slow visible frame is still part of the pour.
export class RitualClock {
  private previous=performance.now();

  restart=()=>{this.previous=performance.now()};

  read(now:number,paused=false){
    if(!Number.isFinite(now)||now<=this.previous)return 0;
    const age=(now-this.previous)/1000;
    this.previous=now;
    return paused||age>1?0:Math.min(.32,age);
  }
}
