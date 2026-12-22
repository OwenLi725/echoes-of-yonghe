import {strike} from "./towerNotes";
import {stringAt} from "./silk";
import {encodeStereo} from "./echoScore";
import {steps,valid} from "../rituals/eaveChorus";

const tuning=[0,2,4,7,9,12,14,-5];
const hz=(i:number)=>392*2**(tuning[i]/12);
const pan=(i:number)=>(i-3.5)*.177;
const beat=.432;

// A bell clapper, two beating partials, a high pair and the sound
// reflected from the two eaves. Use a softer attack for the echo.
export function answer(to:AudioNode,index:number,time:number,amount=1,x=pan(index)){
  if(!valid(index)||amount<=0)return;
  const f=hz(index);
  const dur=[3.04,2.733,2.61,2.358,2.283,2.176,2.07,3.988][index];
  strike(to.context,to,time,.195*Math.min(1,amount),[
    [f,.468,dur,.78,.0047],[f+1.24+.043*index,.216,dur*.84,.66,.0091],
    [f*2.114,.112,dur*.606,2.34,.005],[f*2.819,.154,dur*.51,.69],
    [f*4.366,.089,.455,3.1],[f*5.746,.037,.236,4.2,.0014],
    [f*.478,.218,.077,13.21,.0029]
  ],Math.min(.85,Math.max(-.85,x)));
}

type Sound={time:number,index:number,level:number,string?:boolean};
const voices:Sound[]=[];
for(const [i,index] of steps.entries()){
  voices.push({time:beat*[0,1.5,2,3,5,6.5,7][i],index,level:i===0?1:.754});
}
for(const [i,index] of [2,3,5,6,5,3,4,2,1,7,0,2,3,5,3,2,3,1,0].entries()){
  const time=beat*[9,10,11,12.5,13,14,15.5,16,17,19,21,22,23,24,25,26.5,27,28,30][i];
  voices.push({time,index,level:[.932,.495,.643,.478,.817][i%5]});
}
for(const [i,index] of [0,7,1,0,2,3,4,3,2,7,1,3,0].entries()){
  voices.push({time:.048+beat*[0,4,6,9,12,14,16,19,21,23,26,28,30][i],index,level:i%2?.159:.211,string:true});
}
export const chimeScore=voices.sort((a,b)=>a.time-b.time);
export const chimeLength=beat*30+3.99;
export function perform(to:AudioNode,entry:Sound,base:number){
  const at=base+entry.time;
  if(entry.string){
    const t=entry.time,slide=t>5&&t<9?.628:0;
    stringAt(to,at,hz(entry.index)*.5,entry.level,slide?"pressed":"open",slide,-.46*pan(entry.index));
  }else answer(to,entry.index,at,entry.level);
}
export async function collectChimes(){
  const rate=44100;
  const ctx=new OfflineAudioContext(2,Math.ceil(rate*(.313+chimeLength)),rate);
  for(const entry of chimeScore)perform(ctx.destination,entry,.313);
  return encodeStereo(await ctx.startRendering());
}
