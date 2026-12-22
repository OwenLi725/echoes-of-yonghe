// Only the composition is saved. The player never needs to enter a name.
export const twigs = ["plum","magnolia","peony","lotus","bamboo","chrysanthemum"] as const;
export const wares = ["blue","celadon","rouge"] as const;
export type Twig = typeof twigs[number];
export type Ware = typeof wares[number];
export type Display = {ware:Ware;stems:Twig[];turn:number};
export const positions=5;
export const blankDisplay=():Display=>({ware:"blue",stems:[],turn:0});
export function restoreDisplay(input:unknown):Display|undefined {
  if(!input||typeof input!=="object")return;
  const {ware,stems,turn}=input as Partial<Display>;
  if(!Array.isArray(stems)||!stems.length||stems.length>positions||
    !ware||!wares.includes(ware)||typeof turn!=="number"||!Number.isInteger(turn)||turn<0||turn>11)return;
  const safe=Array.from(stems);
  if(safe.some(stem=>!twigs.includes(stem)))return;
  return {ware,stems:safe,turn};
}
export function rotateDisplay(f:Display,by:number):Display {
  return {...f,turn:((f.turn+by)%12+12)%12};
}

export const tones=["宫","商","角","徵","羽"] as const;
export type NoteIndex=0|1|2|3|4;
export const songs:readonly (readonly NoteIndex[])[]=[
  [0,2,1],[1,3,4,2],[4,2,3,1,0],
  [1,3,2],[4,1,2,0],[2,0,2,4,3],
  [3,0,1],[3,2,4,1],[1,3,4,2,0],
];
export class Reply {
  readonly melody:readonly NoteIndex[];
  index=0;
  phase:"ready"|"hearing"|"reply"|"complete"="ready";
  constructor(readonly level:number,variation=0){
    this.melody=songs[level%3+3*(variation%3)];
  }
  begin(){this.phase="hearing";this.index=0}
  finish(){if(this.phase==="hearing")this.phase="reply"}
  play(note:NoteIndex){
    if(this.phase!=="reply")return "free";
    if(note!==this.melody[this.index])return "miss";
    if(++this.index<this.melody.length)return "step";
    this.phase="complete";
    return "complete";
  }
}
export type NorthStation = "flower_offering"|"roof_bells"|"great_image";
export type NorthernSeal = "vase_arranged"|"five_tones"|"sandalwood";
export const tours={
  flower_offering:["flower","longevity","healing","voice"],
  roof_bells:["bells","teacher","teaching"],
  great_image:["lotus","blessing","crown","standing"]
} as const;
export type NorthStudy=typeof tours[NorthStation][number];
export const labels:Record<NorthStudy,string>={
  flower:"瓶花",healing:"药师佛",longevity:"无量寿佛",voice:"狮吼佛",
  bells:"听铃",teacher:"宗喀巴大师",teaching:"手印",
  lotus:"莲座",blessing:"手印",crown:"五佛冠",standing:"全像"
};
export const verse:Record<NorthStudy,string>={
  flower:"选花枝，再转一转花瓶，看看疏密。",
  healing:"蓝钵托在掌上，膝前衣纹一层一层垂下。",
  longevity:"目光微垂，双手在身前捧起宝瓶。",
  voice:"顺着莲瓣往上看，金色的背光像一圈火焰。",
  bells:"听一遍铃音，再依次敲响。",
  teacher:"五座小金塔之下，宗喀巴大师端坐在莲台上。",
  teaching:"双手在胸前结印，指尖相接，作说法相。",
  lotus:"从一层层仰覆的莲瓣，沿着衣褶向上看。",
  blessing:"一手向上，一手向下。花茎自两臂旁弯起。",
  crown:"花上托着净瓶与法轮，冠上还有五尊小佛。",
  standing:"弥勒像由白檀木雕成，地面以上高十八米。"
};
