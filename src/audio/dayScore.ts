import {airNotes,cuts,starts} from "../data/oneDay";
import {DRONE,sound,WATER} from "./echoScore";
import {bambooTone,pipePitch} from "./bamboo";
import {playSingingBowlChime,playWoodenFishKnock} from "./ChantingSynth";
import {leafRustle} from "./leafRustle";
import {morningBell,wheelNote,strike} from "./towerNotes";
import {lightStep} from "./cloudChimes";
import {teaSound} from "./teaSounds";

type Voice="string"|"low"|"rain"|"drop"|"ring"|"eave"|"large"|"brush"|"cup"|
  "pot"|"block"|"bowl"|"turn"|"flute"|"dragon"|"paper";
type Event=[s:number,voice:Voice,value:number,gain?:number];
export interface Cue {
  at:number;voice:Voice;value:number;gain:number;take:string;
}

// The morning figure is D, A, B, high D. Slow it to the cadence of
// the wooden fish, then answer the flute with its last note on bronze.
// Leave the tea, circulating wheels and closing bell room to decay.
const music:Record<string,Event[]>={
  gate:[[.184,"large",.478],[1.737,"string",0,.573],[2.889,"string",1,.438],
    [3.447,"string",2,.349],[4.512,"string",3,.566]],
  sweep:[[.517,"brush",-.29],[.656,"low",0,.357],[2.244,"brush",-.119],
    [3.187,"string",1,.374],[3.97,"brush",.031],[4.619,"string",0,.413]],
  pine:[[.48,"ring",0,.438],[1.529,"string",2,.424],[2.779,"rain",0,.317],
    [3.005,"rain",2,.247],[3.571,"pot",.64]],
  tea:[[.433,"string",1,.428],[1.418,"string",4,.346],[1.229,"cup",1],
    [3.877,"string",2,.378],[4.271,"string",1,.286]],
  water:[[.19,"low",1,.363],[1.487,"drop",0,.694],[1.939,"drop",2,.438],
    [3.647,"string",2,.437],[4.104,"string",4,.385]],
  bridge:[[.127,"string",3,.487],[1.644,"ring",2,.418],[2.877,"string",2,.374],
    [3.421,"string",1,.413],[4.496,"string",0,.468]],
  rain:[[.341,"rain",1,.434],[.67,"paper",.338],[1.784,"rain",0,.41],
    [2.245,"string",0,.357],[3.773,"rain",1,.283],[4.302,"rain",2,.372]],
  turn:[[.176,"turn",2],[.477,"turn",3],[.886,"turn",4],[1.337,"turn",5],[1.748,"turn",6],
    [2.276,"low",1,.383],[3.938,"string",1,.355]],
  song:[[.313,"block",.222],[.389,"low",0,.326],[1.984,"block",.203],[3.656,"block",.213]],
  buddha:[[.693,"bowl",.213],[1.871,"low",1,.387],[3.283,"string",0,.346],
    [4.917,"string",1,.441],[5.783,"string",2,.372]],
  spray:[[.374,"string",3,.407],[.632,"rain",0,.428],[1.721,"rain",2,.445],
    [2.889,"string",4,.421],[3.347,"string",3,.346]],
  scent:[[.126,"low",2,.338],[1.837,"string",1,.431],[2.944,"rain",1,.346],
    [4.328,"string",0,.437],[5.071,"paper",.263]],
  flute:airNotes.map(({at,note}):Event=>[at,"flute",note,.527]).concat([[4.972,"eave",3,.196]]),
  teacher:[[.482,"low",0,.461],[1.448,"string",1,.441],[2.744,"string",2,.352],
    [3.235,"string",3,.493],[4.182,"string",1,.395]],
  carving:[[.646,"dragon",1],[1.416,"dragon",2],[2.943,"dragon",3],[3.704,"dragon",4],
    [4.47,"dragon",5],[5.206,"dragon",6]],
  pavilion:[[.176,"low",0,.426],[1.081,"string",0,.512],[2.121,"string",1,.467],
    [2.694,"string",2,.408],[3.769,"string",3,.561]],
  lotus:[[.147,"low",1,.335],[1.609,"bowl",.237],[3.682,"string",4,.477],
    [4.811,"string",3,.39],[5.311,"string",2,.37],[6.391,"string",1,.436],
    [7.662,"low",0,.393],[7.733,"ring",0,.445]],
  sky:[[.687,"string",1,.491],[1.84,"large",.462],[2.289,"string",0,.526],[3.996,"drop",0,.317]]
};

export const dayCues:Cue[]=cuts.flatMap(({take},i)=>music[take.id].map(([s,voice,value,gain=1])=>
  ({at:starts[i]+s,voice,value,gain,take:take.id})));

export type DayMix={music:GainNode,effects:GainNode,air:GainNode};

export function cueSound(to:DayMix,cue:Cue,delay=0){
  const {value:p,voice:v,gain:g}=cue;
  const {effects:fx,air,music}=to,ctx=fx.context;
  switch(v){
    case "large":return morningBell(ctx,fx,p,delay);
    case "block":return playWoodenFishKnock(ctx,fx,p,true,delay);
    case "bowl":return playSingingBowlChime(ctx,fx,p,delay);
    case "turn":return wheelNote(ctx,fx,p,false,5.937,delay);
    case "dragon":return lightStep(ctx,fx,"column",p,.349-.119*p,delay);
    case "brush":return leafRustle(ctx,air,.866,p,true,delay);
    case "paper":return leafRustle(ctx,air,p,-.328,false,delay);
    case "cup":return teaSound(ctx,fx,"choose",p,delay);
    case "pot":return teaSound(ctx,fx,"water",p,delay);
    case "flute":{
      const note=airNotes.find(a=>a.note===p)!;
      bambooTone(ctx,fx,note.note,note.end-note.at,g,.131,delay,false,true);
      return;
    }
    case "string":case "low":
      return sound(music,{time:delay,voice:DRONE,pitch:p,gain:g,string:v==="string"},ctx.currentTime);
    case "rain":case "drop":
      return sound(v==="rain"?air:fx,{time:delay,voice:WATER,pitch:p,gain:g},ctx.currentTime);
    case "eave":{
      const f=pipePitch[p];
      return strike(ctx,fx,ctx.currentTime+delay,g,[
        [f,.591,2.044,.8,.014],[f*1.003,.217,1.83],[f*2.063,.198,.864],
        [f*2.717,.141,1.213],[f*4.362,.086,.239],[f*5.032,.056,.157]
      ],-.397);
    }
    case "ring":
      return sound(fx,{time:delay,voice:0,pitch:p,gain:g},ctx.currentTime);
  }
}
