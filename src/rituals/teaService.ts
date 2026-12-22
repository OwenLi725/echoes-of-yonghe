import {
  createTeaRitualState,advanceTeaWarm,advanceTeaSteep,advanceTeaSipBreath,
  type TeaRitualState,
} from "./tactileRituals";

export const blends=[
  {label:"茉莉香片",flower:"茉莉",note:"清甜的花香，像雨后刚开的一朵茉莉。",tea:"#b3af38",light:"#eef18d",verse:["一瓣清芬浮碗底","半窗疏雨过松间"]},
  {label:"桂花乌龙",flower:"金桂",note:"先闻见桂花，过一会儿，才尝到茶的甘甜。",tea:"#c46714",light:"#f7c24f",verse:["月照青瓷秋水静","满盏金风落桂花"]},
  {label:"陈皮红茶",flower:"双橘",note:"橘皮的微苦慢慢散开，留下一点甜。",tea:"#a8310e",light:"#f58420",verse:["小炉红火迎初雪","橘香深处有余温"]},
] as const;
// Store the first date of each tasting only. A previous release kept a
// total number of cups but did not record the blend or its date.
export function restoreTeaLeaves(input:unknown){
  return blends.map((_,i)=>{
    const t=Array.isArray(input)?input[i]:undefined;
    return typeof t==="number"&&Number.isSafeInteger(t)&&t>0&&t<=253402185599999?t:0;
  });
}
export type TeaTone="choose"|"warm"|"water"|"place"|"sip"|"rest";
export type TeaSound=(tone:TeaTone,strength:number)=>void;
const sat=(x:number)=>Math.max(0,Math.min(1,x));
const ease=(x:number)=>{const t=sat(x);return t*t*(3-2*t)};
const ramp=(a:number,b:number,x:number)=>ease((x-a)/(b-a));
const chase=(x:number,to:number,h:number)=>Math.max(x-h,Math.min(to,x+h));
const none=()=>{};

// The cup level, the pour and the input all use one clock. A tap orders
// half a cup. A sustained press opens the spout only until release. Each
// taste finishes before accepting another, even on a slow display.
export class TeaService{
  state:TeaRitualState;
  blend=0;
  spin=0;
  private amount=0;
  private ready=0;
  private pressure=0;
  private held=false;
  private desired=0;
  private clink=false;
  private pulse=0;
  private audible=false;
  private activeSip=false;
  private sipClock=0;
  private settled=false;
  private time=0;
  private easingSpin=0;
  private reveal=0;
  private closed=false;
  stream=0;
  constructor(count:number,readonly quiet:boolean,private sound:TeaSound=none){
    this.state=createTeaRitualState(count);
  }
  get infusion(){return blends[this.blend]}
  get step(){return this.state.step}
  get pouring(){return this.held}
  get clock(){return this.time}
  get lift(){return ease(this.ready)}
  get tilt(){return ease(this.pressure)}
  get turn(){return this.easingSpin}
  get level(){return this.state.steepProgress}
  get pending(){return this.desired}
  get moveIn(){return ease(this.amount)}
  get finish(){return ease(this.reveal)}
  get canAct(){
    if(this.closed)return false;
    if(this.step==="warm")return true;
    if(this.step==="steep")return this.desired<1;
    return this.step==="sip"&&this.amount===1&&!this.activeSip;
  }
  get flight(){
    if(this.closed||this.step==="complete")return 0;
    const n=this.state.breathsCompleted;
    if(!this.activeSip)return Number(n>0);
    if(this.quiet)return 1;
    if(n===0)return ramp(0,.51,this.sipClock);
    if(n===2)return ramp(.807,.433,this.sipClock);
    return 1;
  }
  get tip(){
    if(!this.activeSip||this.quiet)return 0;
    const n=this.state.breathsCompleted,k=this.sipClock;
    if(n===0)return ramp(.46,.75,k)*ramp(1,.78,k);
    if(n===1)return ramp(0,.397,k)*ramp(.956,.613,k);
    return ramp(0,.222,k)*ramp(.57,.336,k);
  }
  get hands(){
    if(this.closed||this.step==="complete")return 0;
    return this.state.breathsCompleted===2&&this.activeSip?ramp(1,.807,this.sipClock):ramp(.63,.997,this.amount);
  }
  get liquid(){
    const n=this.state.breathsCompleted;
    if(n===3)return 0;
    const taking=!this.activeSip?0:n===0?ramp(.648,.924,this.sipClock):
      n===1?ramp(.297,.724,this.sipClock):ramp(.113,.399,this.sipClock);
    return this.level*(1-(n+taking)/3);
  }
  select(which:number){
    if(this.closed||this.step!=="warm"||!blends[which]||!Number.isInteger(which))return;
    if(this.blend!==which)this.sound("choose",which);
    this.blend=which;
  }
  rotate(delta:number){
    if(Number.isFinite(delta)&&!this.closed){
      this.spin+=Math.max(-Math.PI,Math.min(Math.PI,delta));
    }
  }
  press(){
    if(this.step==="steep"&&this.canAct)this.held=true;
  }
  release(){
    this.held=false;
  }
  tap(){
    if(!this.canAct)return;
    if(this.step==="warm"){
      this.state=advanceTeaWarm(this.state);
      this.sound("warm",this.blend);
    }else if(this.step==="steep"){
      this.desired=Math.min(1,Math.max(this.level,this.desired)+.5);
    }else if(this.step==="sip"){
      this.sipClock=0;
      this.activeSip=true;
      this.sound("sip",this.state.breathsCompleted);
    }
  }
  close(){
    this.closed=true;
    this.held=false;
    this.stream=0;
    this.sound=none;
  }
  // True only on the frame in which the final sip returns to the saucer.
  tick(seconds:number){
    if(this.closed||!Number.isFinite(seconds)||seconds<=0)return false;
    const duration=Math.min(.36,seconds);
    const count=Math.ceil(duration/.034),h=duration/count;
    let complete=false;
    this.audible=true;
    for(let i=0;i<count;i++)if(this.advance(h))complete=true;
    return complete;
  }
  private advance(h:number){
    this.time+=h;
    this.easingSpin+=(this.spin-this.easingSpin)*(this.quiet?1:1-Math.exp(-24*h));
    if(this.step==="warm")return false;
    if(this.step==="complete"){
      this.reveal=this.quiet?1:Math.min(1,this.reveal+1.319*h);
      return false;
    }
    const serving=this.step==="steep";
    const tilt=serving&&(this.held||this.desired>this.level);
    const ratio=this.quiet?1:h;
    this.ready=chase(this.ready,Number(serving||this.pressure>.041),ratio*1.49);
    this.pressure=chase(this.pressure,Number(tilt&&this.ready>.795),ratio*(tilt?2.64:3.45));
    this.stream=tilt?ramp(.492,.933,this.tilt):0;
    if(this.stream){
      const target=this.held?1:this.desired;
      const flow=this.stream*(this.quiet&&!this.held?1:h*.449);
      this.state=advanceTeaSteep(this.state,Math.min(target-this.level,flow));
      this.pulse-=h;
      if(this.pulse<=0&&this.audible){
        this.audible=false;
        this.sound("water",this.level);
        this.pulse=.097;
      }
      if(this.level>=1){
        this.held=false;
        this.stream=0;
      }
    }else this.pulse=0;
    if(this.step==="sip"&&this.ready<.269){
      if(!this.clink){
        this.sound("place",this.blend);
        this.clink=true;
      }
      this.amount=chase(this.amount,1,ratio*1.087);
    }
    if(!this.activeSip)return false;
    this.sipClock=Math.min(1,this.sipClock+(this.quiet?1:h/[1.21,.969,1.419][this.state.breathsCompleted]));
    if(this.sipClock<1)return false;
    const {next,justCompleted}=advanceTeaSipBreath(this.state);
    this.state=next;
    this.activeSip=false;
    if(justCompleted&&!this.settled){
      this.sound("rest",this.blend);
      this.settled=true;
      return true;
    }
    return false;
  }
}
