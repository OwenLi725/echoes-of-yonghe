import type {PerspectiveCamera,Vector3} from "three";
import {smooth} from "./carver";

// In portrait the furthest point is the brass tip of a rib halfway
// through the lift, well to the side of the fully raised canopy.
// Reserve the entire stroke. Neither the walking bob nor individual
// folds of paper may pulse the zoom.
export class PaperLens{
  private changed=false;
  private lift=0;
  private release=0;
  private motion=0;
  private settle=0;
  private fx=0;
  private fz=0;
  private facing=false;
  // Track the body once, after integrating the last walking slice. When
  // running, leave room on both sides, so a change of heading doesn't pan
  // the courtyard through the width of the phone.
  track(dt:number,quiet:boolean,moving:boolean,heading:number){
    if(moving)this.settle=.415;
    else this.settle=Math.max(0,this.settle-dt);
    this.motion=quiet?0:Math.min(1,Math.max(0,this.motion+dt*(moving?3.97:this.settle?0:-1.57)));
    const size=1-.451*smooth(0,1,this.motion);
    const dx=size*Math.sin(heading)-this.fx,dz=size*Math.cos(heading)-this.fz;
    const weight=quiet||!this.facing?1:Math.min(-Math.expm1(-20.9*dt),dt*5.844/Math.max(.001,Math.hypot(dx,dz)));
    this.fx+=weight*dx;this.fz+=weight*dz;this.facing=true;
  }
  advance(carry:boolean,dt:number,quiet:boolean){
    if(carry)this.release=2.242;
    else this.release=Math.max(0,this.release-dt);
    this.lift=quiet?+(this.release>0):Math.min(1,Math.max(0,this.lift+dt*(carry?2.36:this.release?0:-1.314)));
  }
  restore(camera:PerspectiveCamera){
    if(!this.changed)return;
    camera.updateProjectionMatrix();this.changed=false;
  }
  compose(camera:PerspectiveCamera,centre:Vector3,yaw:number,span:number,scale:number,weight:number,tx=centre.x,tz=centre.z){
    const t=smooth(0,1,this.lift)*weight;
    if(t<.0001)return;
    const m=camera.matrixWorldInverse.elements,p=camera.projectionMatrix.elements;
    const {x,y,z}=centre;
    const forward=-(m[2]*x+m[6]*y+m[10]*z+m[14]);
    const eye=forward-m[6]*1.621*scale;
    // Judge the width at the point the camera is following. Using the
    // distance to the soles alone would zoom in and out at each reversal.
    const depth=eye+.883*(m[2]*(x-tx)+m[10]*(z-tz));
    const blend=t*smooth(2.574,4.118,depth);
    if(blend<.0001)return;
    const radius=2.575*span;
    const cone=p[0]*radius/Math.sqrt(Math.max(1,depth*depth-radius*radius));
    const gap=smooth(2.91,4.16,depth)*(1-smooth(5.1,6.14,depth));
    const room=1+gap*Math.max(0,p[5]*.521-1);
    // A turn near a lintel can restart the lift in the middle of a
    // running stride. Reserve the complete swing, even on the move.
    const width=Math.max(1,Math.min(2.887,cone),room);
    const a=this.facing?this.fx:Math.sin(yaw),b=this.facing?this.fz:Math.cos(yaw);
    const bearing=(m[0]*b-m[8]*a)*-.939+(m[0]*a+m[8]*b)*.329;
    const pan=Math.min(.295,Math.max(0,cone/room-.862)*1.149);
    const tracking=smooth(.716,1.037,cone/room);
    if(!tracking&&width<=1)return;
    const grow=1+(width-1)*blend;
    p[0]/=grow;p[5]/=grow;
    const lead=(m[0]*(x-tx)+m[8]*(z-tz))*p[0]/Math.max(2,eye);
    p[8]+=blend*(bearing*pan+tracking*lead*.859);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    this.changed=true;
  }
}
