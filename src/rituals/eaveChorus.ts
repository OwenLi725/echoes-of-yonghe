// Ordered from the high end of the south-east hip down towards the rider.
// The bell phrases are an original response to the carvings, not a reconstruction.
export const companions=[
  {id:"fish",name:"押鱼",clue:"龙头朝前，鱼尾分了叉。",detail:"尾鳍向上翻，像刚跃出水面。",tone:"宫"},
  {id:"suanni",name:"狻猊",clue:"像狮子，头上有角，鬃毛向后翻。",detail:"狻猊读作“酸泥”。看它昂首，鬃毛像一团火。",tone:"商"},
  {id:"seaHorse",name:"海马",clue:"蹄下水花打卷，背上没有翅膀。",detail:"和天马挨得很近。仔细看，蹄边卷起了一朵浪。",tone:"角"},
  {id:"skyHorse",name:"天马",clue:"两匹马并肩，哪一匹长了翅膀？",detail:"翅膀贴在两侧，羽尖比马尾还高。",tone:"徵"},
  {id:"lion",name:"狮子",clue:"一圈卷毛绕着脸，像戴了顶花帽。",detail:"它端坐在两匹马前头，尾巴还打了个卷。",tone:"羽"},
  {id:"phoenix",name:"凤",clue:"尾羽高高翘，背上没坐人。",detail:"头顶有冠，长尾向上扬。前面还有一条龙。",tone:"清宫"},
  {id:"dragon",name:"龙",clue:"角像鹿角，长须绕嘴，紧跟骑凤人。",detail:"它站在七兽最前面，正望向东南角。",tone:"清商"},
  {id:"rider",name:"骑凤仙人",clue:"",detail:"我在檐角领路。七只小兽都跟在我身后。",tone:"领音"},
] as const;
export type CompanionIndex=0|1|2|3|4|5|6|7;
export const steps:readonly CompanionIndex[]=[3,5,4,0,6,2,1];
export const valid=(n:number):n is CompanionIndex=>Number.isInteger(n)&&n>=0&&n<companions.length;
export class EaveChorus{
  count=0;
  showing=false;
  last=-1;
  hinted=false;
  get target(){return steps[Math.min(this.count-(this.showing?1:0),steps.length-1)]}
  get complete(){return this.count===steps.length}
  found(i:number){return i!==7&&valid(i)&&steps.indexOf(i)<this.count}
  get text(){
    if(this.complete)return this.last===7?"七声都找齐了。点一下仙人，听它们应和。":this.last>=0
      ?companions[this.last].name+" · "+companions[this.last].detail:"点小兽弹奏，点骑凤仙人听合奏。";
    if(this.showing)return companions[this.target].detail;
    if(this.last===7)return companions[7].detail;
    return companions[this.target].clue;
  }
  tap(i:number){
    if(!valid(i))return "none";
    if(this.complete){
      this.last=i;
      return i===7?"chorus":"play";
    }
    if(this.showing)return i===this.target?"play":"none";
    this.last=i;
    if(i===7)return "guide";
    if(i!==this.target)return "other";
    this.count++;
    this.showing=!this.complete;
    this.hinted=false;
    if(this.complete)this.last=-1;
    return this.complete?"finish":"found";
  }
  next(){
    if(!this.showing)return false;
    this.showing=false;this.last=-1;
    return true;
  }
  hint(){if(!this.showing&&!this.complete){this.hinted=true;this.last=-1}}
  reset(){
    this.last=-1;this.showing=false;this.hinted=false;this.count=0;
  }
}
