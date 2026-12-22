import type {CardinalImage} from "../world/gatePlan";

export type GateDetail="smile"|"robe"|"pegs"|"strings"|CardinalImage;
export type StringIndex=0|1|2|3;
export const STRING_IDS=[0,1,2,3] as const;
export const STRING_HZ=[110,146.8323839587,164.8137784564,220] as const;
export const NAMES=["低音 A","D","E","高音 A"] as const;
export const LUTE={x:-6.836,z:-4.5,y:1.341,bridge:.181,nut:1.243,face:.058};
export const span=(y:number)=>.0312-.0122*Math.max(0,Math.min(1,(y-LUTE.bridge)/(LUTE.nut-LUTE.bridge)));
export const pointOnWire=(i:StringIndex,y:number):[number,number,number]=>
  [LUTE.x+LUTE.face,LUTE.y+y,LUTE.z-(i-1.5)*span(y)];

export interface Pluck {string:StringIndex;at:number;power:number}
export const isString=(v:number):v is StringIndex=>Number.isInteger(v)&&v>=0&&v<=3;

// Each real wire has a separate touch region. Course numbers remain
// continuous past the two outer wires so a fast sweep can start off them.
export class Sweep {
  private previous:number|null=null;
  private last=0;
  constructor(private play:(i:StringIndex,velocity:number)=>void){}
  pass(value:number|null,ms:number){
    const old=this.previous;
    const dt=Math.max(1,ms-this.last);
    this.previous=value;this.last=ms;
    if(value===null||!Number.isFinite(value)){
      this.previous=null;return;
    }
    const from=Math.round(old??value),to=Math.round(value);
    if(old===null){
      if(isString(to))this.play(to,.781);
      return;
    }
    const speed=Math.min(1,Math.abs(value-old)*78/dt);
    const direction=Math.sign(to-from);
    if(!direction)return;
    for(const i of direction>0?STRING_IDS:[3,2,1,0] as const){
      if(direction*(i-from)>0&&direction*(to-i)>=0)this.play(i,.49+.48*speed);
    }
  }
}

// A response can be played at any tempo. Matching a suffix makes a false
// start recover on the same note. The guide and playback never award a seal.
export const song:readonly StringIndex[]=[0,1,2,3,2,1,2,0];
export const phrase=():Pluck[]=>song.map((string,i)=>({
  string,at:[0,460,762,1070,1730,2170,2460,2810][i],power:[.79,.73,.68,.92,.73,.54,.79,.83][i]
}));

export class LuteBook{
  readonly notes:Pluck[]=[];
  matching=0;
  private previous=-1;
  clear(){this.notes.length=0;this.matching=0;this.previous=-1}
  strike(string:StringIndex,now:number,power:number){
    if(!isString(string)||!Number.isFinite(now)||!Number.isFinite(power))return false;
    const recent=this.notes.at(-1);
    if(recent&&recent.string===string&&now-this.previous<52)return false;
    const gap=this.previous<0?0:Math.max(0,Math.min(1370,now-this.previous));
    this.previous=now;
    this.notes.push({string,power:Math.min(1,Math.max(.19,power)),at:(recent?.at??0)+gap});
    if(this.notes.length>32){
      this.notes.shift();
      const offset=this.notes[0].at;
      for(const note of this.notes)note.at-=offset;
    }
    let count=Math.min(song.length,this.notes.length);
    while(count>0){
      let n=0;
      while(n<count&&song[n]===this.notes[this.notes.length-count+n].string)n++;
      if(n===count)break;
      count--;
    }
    this.matching=count;
    return count===song.length;
  }
}
