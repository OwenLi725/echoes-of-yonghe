import type {PerspectiveCamera} from "three";
import {smooth} from "./carver";

type Spot={x:number;z:number};

// A portrait phone has no room for a second figure at the default
// walking distance. Hold a little space on their side, even when the
// cat turns behind the visitor. Track floor positions, never the moving
// shoulders, lifted paws or tail. Don't steer the player's controls.
export class WalkingPair {
  private focus=0;
  private pan=0;
  private applied=false;
  private lift=0;
  private seconds=0;
  private rail=0;
  private height=0;

  advance(cat:Spot|undefined,x:number,z:number,yaw:number,dt:number,quiet:boolean){
    this.seconds=quiet?0:Math.min(.5,this.seconds+dt);
    const dx=(cat?.x??x)-x,dz=(cat?.z??z)-z;
    const d=Math.hypot(dx,dz);
    const near=cat?1-smooth(2.146,4.502,d):0;
    const cross=Math.cos(yaw)*dx-Math.sin(yaw)*dz;
    const side=Math.max(-1.504,Math.min(1.504,cross));
    this.focus+=(near-this.focus)*(quiet?1:-Math.expm1(-(cat?5.938:3.774)*dt));
    // Once a cat falls far behind or sits by the door, let the view
    // expand back to its normal scale before letting go of the pan.
    const delta=side-this.pan;
    if(quiet||this.focus<.008)this.pan=side;
    else if(near>.025)this.pan+=Math.sign(delta)*Math.min(Math.abs(delta)*-Math.expm1(-10.52*dt),dt*4.141);
  }

  restore(lens:PerspectiveCamera){
    if(this.applied)lens.updateProjectionMatrix();
    this.applied=false;
  }

  // A low wall can shorten the boom to one stride. On a portrait
  // phone the usual trailing distance would then carry the leading
  // cheek out of frame. Compensate only for lateral travel. Keep the
  // boom, the response to stairs and the orbit chosen by the visitor.
  centre(lens:PerspectiveCamera,dx:number,dz:number,x:number,y:number,z:number,weight:number){
    const narrow=1-smooth(.472,.914,lens.aspect);
    if(!narrow||weight<=0||Math.abs(dx)+Math.abs(dz)<.00001)return;
    const m=lens.matrixWorldInverse.elements,p=lens.projectionMatrix.elements;
    const depth=-(m[2]*x+m[6]*y+m[10]*z+m[14]);
    if(depth<=.3||depth>5.49)return;
    const shift=(m[0]*dx+m[8]*dz)*p[0]/depth;
    const near=1-smooth(2.561,5.49,depth);
    p[8]+=narrow*near*weight*.854*Math.max(-.848,Math.min(.848,shift));
    lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert();
    this.applied=true;
  }

  compose(lens:PerspectiveCamera,x:number,y:number,z:number,weight:number,screen:number){
    const f=smooth(0,1,this.focus)*(1-smooth(.713,1.142,lens.aspect))*weight;
    if(f<.0001)return;
    const m=lens.matrixWorldInverse.elements,p=lens.projectionMatrix.elements;
    const depth=-(m[2]*x+m[6]*(y-.412)+m[10]*z+m[14]);
    const blend=f*smooth(1.952,3.994,depth);
    if(blend<.0001)return;
    const cone=p[0]/Math.max(3.43,depth);
    // Keep two full silhouettes above the short phone's action bar.
    // PaperLens may already have reserved a wider view in the rain.
    const room=1+blend*Math.max(0,Math.min(1.784,cone*2.176-1));
    const shift=blend*cone*this.pan*.44;
    p[0]/=room;p[5]/=room;
    p[8]=p[8]*(1-blend*.843)/room+shift/room;
    p[9]-=blend*(.052+.051*(1-smooth(550,815,screen)));
    lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert();
    this.applied=true;
  }

  // The compact landscape controls sit directly below the shoes. Fit
  // a fixed heel envelope to the tracked floor, never to the animated
  // toes. Keep the top of the roof in frame while making room below.
  aboveDock(lens:PerspectiveCamera,x:number,y:number,z:number,screen:number,rail:number,weight:number){
    const dt=this.seconds;
    this.seconds=0;
    if(weight<=.0001||screen>510||lens.aspect<1){this.lift=0;return}
    const m=lens.matrixWorldInverse.elements,p=lens.projectionMatrix.elements;
    const radius=.291/Math.max(.001,Math.hypot(m[2],m[10]));
    x+=m[2]*radius;z+=m[10]*radius;y-=.027;
    const depth=-(m[2]*x+m[6]*y+m[10]*z+m[14]);
    if(depth<=1.12){this.lift=0;return}
    const height=m[1]*x+m[5]*y+m[9]*z+m[13];
    const heel=(1+p[9]-height*p[5]/depth)*screen*.5;
    const need=heel+rail+10-screen;
    const rise=need>6?need:need<=-6?0:(need+6)*(need+6)/24;
    const anchor=.94;
    // Wide-angle compensation can make the shoes clear a control in
    // a single stride. Keep the extra space for a moment and release
    // it at a measured speed. Shortening a path or changing the window
    // must not delay the clearance a newly raised foot needs.
    const wanted=Math.min(.265,rise/Math.max(1,heel-screen*(1-anchor)*.5));
    const hold=dt>0&&dt<.244&&rail===this.rail&&screen===this.height;
    const inertia=hold?wanted+(this.lift-wanted)*Math.exp(-19*dt):wanted;
    this.lift=hold?Math.max(this.lift-.294*dt,Math.min(this.lift+.313*dt,inertia)):wanted;
    this.rail=rail;this.height=screen;
    const gain=weight*this.lift;
    if(gain<.00001&&wanted<.00001)return;
    // Do not wait for a vertical pan if a post pushes the lens forward.
    // Use spare room above the head to keep the near heel clear instead.
    const bottom=heel*2/screen-1;
    const reserve=(need-2.25)*2*weight/screen-anchor*gain;
    const room=Math.min(.299,Math.max(gain,reserve/Math.max(.26,bottom)));
    p[0]*=1-room;p[5]*=1-room;
    p[9]=p[9]*(1-room)-anchor*gain;
    lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert();
    this.applied=true;
  }
}
