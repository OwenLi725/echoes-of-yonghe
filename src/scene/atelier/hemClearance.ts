// Sample the posed shoe and calf in the frame of the cloth. Both feet
// may point across the seam on a turn, independently of the knee wave.
import {Vector3,Vector4,Quaternion,type Bone} from "three";

const hip=new Vector3(),knee=new Vector3(),ankle=new Vector3(),q=new Vector3();
const inv=new Quaternion(),bend=new Quaternion();
export class HemClearance{
  readonly value=Array.from({length:16},()=>new Vector4(0,0,0,0));
  readonly motion={value:0};
  rest(){this.motion.value=0}
  fit(b:Bone[],boot:boolean,flow:number){
    this.motion.value=flow;
    const seam=b[19];
    inv.copy(seam.quaternion).invert();
    for(let i=0;i<2;i++){
      const n=8*i,k=i?14:11;
      hip.copy(b[k].position).sub(seam.position).applyQuaternion(inv);
      hip.y+=1.03;
      bend.multiplyQuaternions(inv,b[k].quaternion);
      knee.copy(b[k+1].position).applyQuaternion(bend).add(hip);
      bend.multiply(b[k+1].quaternion);
      ankle.copy(b[k+2].position).applyQuaternion(bend).add(knee);
      bend.multiply(b[k+2].quaternion);
      this.cap(n,q.lerpVectors(knee,hip,.36),.105);
      this.cap(n+1,knee,.112);
      this.cap(n+2,q.lerpVectors(ankle,knee,.633),boot?.159:.121);
      this.cap(n+3,q.lerpVectors(ankle,knee,.328),boot?.149:.117);
      this.cap(n+4,ankle,.13);
      this.cap(n+5,q.set(0,-.038,-.048).applyQuaternion(bend).add(ankle),.125);
      this.cap(n+6,q.set(0,-.038,.059).applyQuaternion(bend).add(ankle),.136);
      this.cap(n+7,q.set(0,-.038,.171).applyQuaternion(bend).add(ankle),.129);
    }
  }
  private cap(i:number,p:Vector3,r:number){this.value[i].set(p.x,p.y,p.z,r)}
}
