import {strike} from "./towerNotes";
import type {Form} from "../rituals/cloudScroll";

// A short phrase follows the direction of each carving. Lower strings
// accompany the return of all six phrases, in the same dramatic order.
export const melody:Record<Form,number[]>={
  column:[0,2,4,5,7,9],
  earth:[2,-3,-1,0,2,0],
  profile:[4,5,4,7,9,10],
  stride:[5,9,10,7,10,12],
  rain:[12,10,9,7,4,2],
  front:[0,4,7,5,9,10]
};
const voicing=[0,2,5,7,9];
function note(ctx:BaseAudioContext,out:AudioNode,key:number,power:number,delay:number,pan:number,ring=false){
  const step=voicing[((key%5)+5)%5];
  const f=196*2**(Math.floor(key/5)+step/12);
  const start=ctx.currentTime+delay,t=ring?2.83:1.153;
  strike(ctx,out,start,power,[
    [f,.462,t,1.74,.007],[f*1.0031,.244,t*.771,.063,.013],[f*2.011,.127,t*.773],
    [f*2.813,.041,t*.441],[f*4.272,.063,t*.196],[f*5.037,.024,.231,3.12]
  ],pan);
}
export function lightStep(ctx:BaseAudioContext,out:AudioNode,form:Form,bead:number,pan=0,delay=0){
  const end=bead===6;
  const key=melody[form][Math.max(0,bead-1)];
  if(end)note(ctx,out,key-5,.119,delay+.029,pan*.428,true);
  note(ctx,out,key,bead===0?.101:end?.188:.133,delay,pan,end);
}

const sequence:Form[]=["earth","rain","column","profile","stride","front"];
// The last low string starts at 11.351 and rings through two reflections.
export const lightLength=14.392;
export function silkRefrain(ctx:BaseAudioContext,out:AudioNode){
  const rhythm=[0,.306,.535,.947,1.216,1.531];
  sequence.forEach((form,i)=>{
    const at=i*1.856;
    const dx=[-.39,-.539,-.118,.551,.325,0][i];
    note(ctx,out,[-5,-3,-5,-1,-2,-5][i],.134,at+.024,-dx,true);
    melody[form].forEach((pitch,k)=>{
      note(ctx,out,pitch,k===0?.131:k===5?.152:.091,at+rhythm[k],dx,k===5);
    });
  });
  for(const [delay,pitch,power] of [[10.316,2,.093],[10.658,4,.102],[11.271,5,.151],[11.288,0,.171],[11.351,-5,.114]]){
    note(ctx,out,pitch,power,delay,0,true);
  }
}
