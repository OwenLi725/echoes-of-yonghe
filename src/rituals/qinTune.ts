// The heavy string is the far side of the table. The fraction on the
// drawing runs from the tail (0) to the right bridge (1). The hui, in
// contrast, are traditionally numbered from the bridge back to the tail.
export const openPitch=[65.406391,73.416192,87.307058,97.998859,110,130.812783,146.832384] as const;
export const syllables=["徵","羽","宫","商","角","徵","羽"] as const;
export const stops=[1/8,1/6,1/5,1/4,1/3,2/5,1/2,3/5,2/3,3/4,4/5,5/6,7/8] as const;
const partial=[8,6,5,4,3,5,2,5,3,4,5,6,8] as const;
export const scenes=[
  {name:"听荷",sky:"晴昼",light:"noon",motif:[2,3,5,4],rhythm:[0,.582,.875,1.533]},
  {name:"晚渡",sky:"落霞",light:"dusk",motif:[6,5,3,1],rhythm:[0,.683,1.37,1.784]},
  {name:"月华",sky:"月夜",light:"night",motif:[0,2,4,5],rhythm:[0,.385,1.13,1.915]}
] as const;

export type Pick={voice:"qin";time:number;index:number;u:number;node:number;level:number};
export type Reed={voice:"dizi";time:number;index:number;duration:number;level:number;
  legato:boolean;grace:number;ordinal:number;upper:boolean};
export type Event=Pick|Reed;
export type Piece={
  cue:Event[];call:readonly Pick[];scene:number;beat:number;answer:number;join:number;
  breathe:number;end:number;length:number;
};

const limit=(a:number,b:number,x:number)=>Number.isFinite(x)?Math.max(a,Math.min(x,b)):a;
export const course=(i:number)=>Number.isInteger(i)&&i>=0&&i<7;
export function closestHui(u:number){
  let best=0;
  for(let i=1;i<13;i++)if(Math.abs(1-stops[i]-u)<Math.abs(1-stops[best]-u))best=i;
  return best;
}
export function pluck(index:number,time:number,u=.752,harmonic=false,level=.558):Pick{
  if(!course(index))throw new RangeError("No such string");
  const point=limit(.026,.974,u),node=harmonic?closestHui(point):-1;
  return {voice:"qin",time:Math.max(0,time),index,u:node<0?point:1-stops[node],node,
    level:limit(.036,.716,level)};
}
export const pitch=(n:Pick)=>openPitch[n.index]*(n.node<0?1:partial[n.node]);

// Keep the spacing of four human attacks, including quick grace notes.
// A long break to read the controls must not leave the musician stranded.
export function record(call:Pick[],next:Pick,delta:number){
  if(call.length>=4)return;
  const last=call[call.length-1];
  call.push({...next,time:last?last.time+limit(.068,1.92,delta):0});
}
export function example(scene:number){
  const s=scenes[scene];
  return s.motif.map((v,i)=>pluck(v,s.rhythm[i],[.706,.688,.793,.843][i],scene===2&&i%2===0));
}

// A short exchange, then both parts take up the figure. The answers are
// composed in scale degrees. A returning figure remains recognisable even
// when all four of the player's notes are the same.
export function arrange(phrase:readonly Pick[],scene:number):Piece{
  if(phrase.length!==4||!scenes[scene])throw new RangeError("Incomplete phrase");
  const call:Pick[]=[];
  phrase.forEach((v,i)=>{
    if(!course(v.index)||!Number.isInteger(v.node)||v.node< -1||v.node>12)throw new RangeError("Unplayable note");
    record(call,v,i?v.time-phrase[i-1].time:0);
  });
  const a=call.map(n=>n.index),last=call[3].time;
  const beat=limit(.427,.838,last/3);
  const answer=last+Math.max(1.014,1.716*beat);
  const cue:Event[]=[...call];
  let breathe=answer;
  for(let i=0;i<4;i++){
    const time=breathe;
    // Keep at least a tongue and release between consecutive fingerings.
    const space=i===3?beat*1.656:limit(.227,1.92,call[i+1].time-call[i].time);
    const duration=Math.min(1.73,space*(i===3?.871:i===0?.981:.948));
    cue.push({voice:"dizi",time,index:a[i],duration,level:[.716,.586,.64,.649][i],
      legato:i>0&&a[i]!==a[i-1]&&call[i].time-call[i-1].time<1,
      grace:-1,ordinal:i,upper:scene===1});
    breathe+=space;
  }
  const join=breathe+.747*beat;
  // Three cadences. A player can hear the same question answered under
  // sunlight, at sunset, and in the stillness after the lanterns are lit.
  const reply=[
    [a[0],a[1],a[2],a[3],5,6,5,3,4,3,2],
    [a[3],a[2],a[1],a[0],4,3,2,1,0,2,1],
    [a[0],a[2],a[3],a[1],3,4,5,6,5,3,5]
  ][scene];
  const steps=[
    [0,1.5,2,3,5.25,6,6.5,7.5,9,10,11.5],
    [0,1,2.5,3.5,5,6.5,7,8,9.5,10,11],
    [0,1,2,3.5,5,5.5,6,7.5,9.5,10,11.5]
  ][scene];
  const bass=[
    [2,0,2,1,2,0,2],
    [0,1,0,3,2,0,1],
    [0,1,2,3,4,0,1]
  ][scene];
  const strengths=[.65,.568,.719,.595,.654,.747,.58,.666,.683,.53,.626];
  const tail=scene===0?2:scene===1?1:0;
  let end=join;
  for(const [i,index] of reply.entries()){
    const step=steps[i];
    const dt=(i===reply.length-1?2.417:steps[i+1]-step)*beat;
    const time=join+step*beat;
    const duration=limit(.185,1.773,dt*(i===3||i===7?.657:1.027));
    const flick=i===4||i===8||i===10;
    const grace=flick?(index===6?5:index+1):-1;
    cue.push({voice:"dizi",time,index,level:strengths[i],duration,grace,ordinal:4+i,upper:scene!==1,
      legato:i>0&&index!==reply[i-1]&&!flick&&step-steps[i-1]<1.16});
    if(i===0||i===2||i===4||i===7||i===8||i===10){
      cue.push(pluck(bass[index],time+.034,.761,false,i===10?.482:.344));
    }
    end=time+duration;
  }
  // Silk answers the breaths and leaves a pair of quieter harmonics.
  for(const [i,step] of [1,3.998,4.47,6.118,8.52,8.97,10.545].entries()){
    const u=[.5,2/3,3/4,.5,.75,2/3,.5][i];
    cue.push(pluck([a[2],a[1],a[2],a[3],a[0],a[1],tail][i],
      join+step*beat,u,true,[.267,.338,.277,.228,.329,.297,.21][i]));
  }
  const closing=end+beat*.38;
  cue.push(pluck(tail,closing,.679,false,.417));
  cue.push(pluck(tail,closing+.131,.75,true,.212));
  cue.push(pluck(tail,closing+.468,.5,true,.266));
  return {cue:cue.sort((x,y)=>x.time-y.time),call,scene,beat,answer,join,breathe,end,
    length:closing+4.273};
}

function ease(start:number,end:number,t:number){
  const u=limit(0,1,(t-start)/(end-start));return u*u*(3-2*u);
}
export function playing(piece:Piece,t:number,reduced=false){
  const {answer,end,join,breathe}=piece;
  const lead=reduced?0:.051;
  let pitch=piece.call[0].index;
  let weight=0;
  for(const n of piece.cue){
    if(n.time>t+lead)break;
    if(n.voice!=="dizi")continue;
    const age=t-n.time;
    pitch=n.grace>=0&&age<.034?n.grace:n.index;
    weight=ease(-.019,.067,age)*(1-ease(n.duration*.73,n.duration,age));
  }
  const hearing=1-ease(answer-.928,answer-.382,t);
  const nod=ease(end+.602,end+1.031,t)*(1-ease(end+1.141,end+1.713,t));
  const breath=ease(breathe-.144,breathe+.051,t)*(1-ease(breathe+.073,join,t));
  const lift=ease(answer-.873,answer-.049,t)*(1-ease(end+.027,end+.868,t));
  return {lift:reduced?+(t>=answer&&t<=end):lift,
    tilt:reduced?.081:.069+.033*weight+.047*breath+.171*nod,
    hearing,pitch,weight};
}

export type LineEnd={x:number;y:number;depth:number};
// A projected string is straight, but its mid-point in screen space is
// not the seventh hui in an oblique view. Undo perspective division to
// find the actual distance along the instrument.
export function nearestSilk(lines:readonly (readonly LineEnd[])[],x:number,y:number,
    width:number,height:number,tolerance:number){
  let best=tolerance,match:{index:number;u:number}|undefined;
  for(let i=0;i<lines.length;i++){
    const [a,b]=lines[i];
    const x0=(a.x+1)*width*.5,y0=(1-a.y)*height*.5;
    const dx=(b.x-a.x)*width*.5,dy=(a.y-b.y)*height*.5;
    const r=dx*dx+dy*dy;
    if(!(r>1&&a.depth>0&&b.depth>0))continue;
    const t=limit(0,1,((x-x0)*dx+(y-y0)*dy)/r);
    const dist=Math.hypot(x-x0-dx*t,y-y0-dy*t);
    if(dist>=best)continue;
    best=dist;
    match={index:i,u:t*a.depth/((1-t)*b.depth+t*a.depth)};
  }
  return match;
}
