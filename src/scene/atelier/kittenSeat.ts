import {Matrix4,Quaternion,Vector3,type Bone} from "three";
import {smooth} from "./carver";

const vector=(x:number,y:number,z:number)=>new Vector3(x,y,z);
const basis=(first:Vector3,next:Vector3)=>{
  const x=first.clone().normalize(),z=vector(0,0,0).crossVectors(x,next).normalize();
  return new Matrix4().makeBasis(x,vector(0,0,0).crossVectors(z,x),z);
};
const back=vector(.036,.128,-.218),middle=vector(.016,.185,-.01),end=vector(.155,.005,.048);
const arc=vector(.188,-.124,-.117),bend=vector(.083,-.039,.163),tip=vector(-.039,.009,.155);
const hip=new Quaternion().setFromRotationMatrix(basis(arc,bend).multiply(basis(back,middle).invert()));
const fore=new Quaternion().setFromUnitVectors(middle.clone().normalize(),bend.clone().applyQuaternion(hip.clone().invert()).normalize());
const free=new Quaternion().setFromUnitVectors(end.clone().normalize(),tip.clone().applyQuaternion(hip.clone().multiply(fore).invert()).normalize());
const upward=vector(0,1,0).applyQuaternion(hip.clone().multiply(fore).multiply(free).invert());
const seated=new Quaternion().setFromAxisAngle(vector(1,0,0),.518).multiply(hip);

// Leave the heels and forepaws fixed. The hip folds beside the hock,
// the back tips up and the head counter-rotates independently.
export class KittenSeat{
  private timer=0;
  private u=0;
  amount=0;
  reset(){this.timer=this.u=this.amount=0}
  step(dt:number,wait:boolean,seed:number){
    this.timer=wait?this.timer+dt:0;
    this.u=wait&&this.timer>1.894+.226*seed?Math.min(1,this.u+dt/.882):Math.max(0,this.u-dt/.665);
    this.amount=smooth(0,1,this.u);
    return this.amount;
  }
  pose(b:readonly Bone[],t:number){
    const u=this.amount;
    b[21].scale.y=1+.891*u;
    b[24].scale.y=1/b[21].scale.y;
    if(!u)return;
    const tail=smooth(.109,.997,this.u);
    b[0].position.y+=(.00051-.0026*Math.sin(t*2.8))*u;
    b[0].rotation.x-=.518*u;
    b[1].rotation.x+=u*(.483+.044*Math.cos(t*2.08));
    b[21].rotation.x+=.104*u;
    b[2].quaternion.slerp(seated,tail);
    b[3].quaternion.slerp(fore,tail);
    b[4].quaternion.slerp(free,tail);
    b[4].rotateOnAxis(upward,.129*tail*Math.sin(t*2.13));
  }
}
