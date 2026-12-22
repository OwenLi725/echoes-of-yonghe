import * as THREE from "three";
import type { Epoch } from "./bronzeSculpture";
import { ALTAR_Z, NICHE } from "./threeAges";

/**
 * A single, continuous camera path in the player's hall. Positions use the
 * same world units as the altar. Distance and framing are independent, so
 * the portrait view can change its field of view without cutting the shot.
 * Seconds, x in niches, height, orbit, distance, lift, span, minimum width.
 */
type Cue = [number,number,number,number,number,number,number,number];
const path:Cue[]=[
  [0, 0,4.16,0,10.91,-.33,6.82,3.92],
  [3.45,-.24,4.10,.13,8.94,-.29,5.71,3.69],
  [6.72,-.95,4.43,.31,5.14,-.33,4.28,2.84],
  [9.18,-1.077,4.96,.44,3.52,-.19,2.36,1.98],
  [12.8,-1.02,5.41,.10,3.31,-.095,1.97,1.38],
  [15,-.94,5.41,-.115,4.45,-.29,2.81,2.27],
  [18.48,-.29,4.12,-.38,5.02,-.58,3.81,2.97],
  [21.35,-.072,3.91,-.37,3.59,-.17,2.26,1.78],
  [23.21,-.041,4.12,-.36,3.37,-.029,2.11,1.56],
  [26.5,0,5.71,-.31,3.15,-.21,1.93,1.31],
  [29.55,0,5.83,.047,2.91,-.18,1.55,1.17],
  [31.74,.014,5.78,.301,3.56,-.36,2.25,1.62],
  [35,.61,4.83,.36,5.74,-.61,4.72,3.2],
  [37.96,.986,4.94,.19,3.63,-.18,2.72,1.79],
  [40.22,1,5.23,-.083,3.19,-.12,2.14,1.56],
  [42.86,1,5.47,-.49,3.43,-.25,2.04,1.43],
  [45.84,.49,4.53,-.206,7.55,-.42,5.57,3.36],
  [48,0,4.18,0,10.91,-.33,6.82,3.92],
];
const duration=path.at(-1)![0];
const chapters=[
  {at:0,name:"雍和正殿 · 三世佛",bell:false},
  {at:5.75,name:"过去 · 燃灯佛",bell:true},
  {at:17.64,name:"现在 · 释迦牟尼佛",bell:true},
  {at:34.72,name:"未来 · 弥勒佛",bell:true},
  {at:45.41,name:"雍和正殿 · 三世佛",bell:false}
];
const smooth=(x:number)=>x*x*(3-2*x);

// Monotone cubic tangents keep an orbit inside its authored safe arc.
const slopes=path.map((v,i)=>v.map((_,d)=>{
  if(!i||i===path.length-1)return 0;
  const a=path[i-1],b=path[i+1];
  const u=(v[d]-a[d])/(v[0]-a[0]), w=(b[d]-v[d])/(b[0]-v[0]);
  return u*w>0 ? 2*u*w/(u+w):0;
}));
// The held shots change with the chapter title in reduced-motion mode.
const cutTimes=[0,5.75,11,17.64,23.5,28.5,34.72,40.22,45.41];
const held=[0,9.18,12.8,21.35,26.5,29.55,37.96,42.86,48];
const play='<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3v18l14-9Z" stroke="currentColor" stroke-linejoin="round" fill="none" stroke-width="1.75"/></svg>';
const pause='<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4V20M16 4V20" stroke="currentColor" stroke-width="3"/></svg>';
export const startVisitIcon=play;
const chapterTimes=chapters.map(c=>c.at),times=path.map(c=>c[0]);
function segment(keys:number[],time:number){
  for(let i=keys.length-1;i>0;i--)if(keys[i]<=time)return i;
  return 0;
}
const stamp=(s:number)=>"0:"+String(Math.floor(s)).padStart(2,"0");

export class QuietVisit {
  private readonly lens=new THREE.PerspectiveCamera();
  private readonly toggleBtn:HTMLButtonElement;
  private readonly bar:HTMLInputElement;
  private readonly caption:HTMLElement;
  private readonly clock:HTMLElement;
  private readonly playButton:HTMLButtonElement;
  private readonly tray=document.createElement("div");
  private chapter=-1;
  private seconds=0;
  private still=false;
  private playing=false;
  private mix=0;
  private disappear=0;
  private shownTick=-1;

  constructor(private readonly panel:HTMLDialogElement,private readonly sound:(place:Epoch|"all")=>void){
    this.playButton=panel.querySelector(".bv-tour")!;
    this.playButton.onclick=()=>this.start();
    this.tray.className="qv-tray";
    this.tray.innerHTML=`
      <p class="qv-caption" aria-live="polite"></p>
      <div class="qv-line">
        <button type="button" class="qv-toggle" aria-label="暂停">${pause}</button>
        <input aria-label="静观进度" type="range" min="0" step=".1" max="${duration}" value="0"/>
        <span aria-hidden="true">0:00 / 0:48</span>
        <button type="button" class="qv-end">结束静观</button>
      </div>
    `;
    this.panel.appendChild(this.tray);
    this.caption=this.tray.querySelector("p")!;
    this.clock=this.tray.querySelector("span")!;
    this.toggleBtn=this.tray.querySelector(".qv-toggle")!;
    this.bar=this.tray.querySelector("input")!;
    this.bar.oninput=()=>{
      this.seconds=Number(this.bar.value);
      this.pause(true);
      this.sync(false);
    };
    this.tray.querySelector<HTMLButtonElement>(".qv-end")!.onclick=()=>this.stop();
    this.toggleBtn.onclick=()=>this.pause(!this.still);
    this.tray.addEventListener("focusin",()=>this.reveal());
    this.tray.onpointerenter=()=>this.reveal();
  }

  get active(){return this.playing;}
  get label(){return this.caption.textContent||"三世佛";}
  get inTransit(){return this.mix>.001;}

  start(){
    if(this.playing)return;
    this.seconds=0;this.chapter=-1;
    this.playing=true;
    this.panel.dataset.tour="true";
    this.pause(false);
    this.sync(false);
    this.toggleBtn.focus({preventScroll:true});
    this.sound("all");
  }

  stop(immediate=false){
    if(immediate)this.mix=0;
    if(!this.playing)return;
    this.playing=false;
    this.panel.dataset.tour="false";
    this.panel.dataset.calm="false";
    if(!immediate)this.playButton.focus({preventScroll:true});
  }

  reveal(){
    if(!this.playing)return;
    this.disappear=2.8;
    if(this.panel.dataset.calm!=="false")this.panel.dataset.calm="false";
  }

  pause(flag:boolean){
    this.still=flag;
    this.toggleBtn.innerHTML=flag?play:pause;
    this.toggleBtn.setAttribute("aria-label",flag?"继续":"暂停");
    this.reveal();
  }

  key(e:KeyboardEvent){
    if(!this.playing)return false;
    this.reveal();
    if(e.key==="Tab"||e.key==="Escape"||e.key==="Enter")return true;
    if(e.key.toLowerCase()==="p")return false;
    if(e.key===" "&&e.target instanceof HTMLButtonElement&&e.target!==this.toggleBtn)return true;
    if(e.target===this.bar&&["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","End"].includes(e.key))return true;
    e.preventDefault();
    if(e.repeat)return true;
    if(e.key===" ")this.pause(!this.still);
    if(["z","v"].includes(e.key.toLowerCase()))this.stop();
    if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
      this.seconds=THREE.MathUtils.clamp(this.seconds+(e.key==="ArrowLeft"?-4:4),0,duration);
      this.sync(false);
    }
    return true;
  }

  private sync(chime:boolean){
    const now=this.seconds;
    const index=segment(chapterTimes,now);
    if(index!==this.chapter){
      this.chapter=index;
      this.caption.textContent=chapters[index].name;
      if(chime&&chapters[index].bell)this.sound((index-2) as Epoch);
    }
    const a=chapters[index].at,b=chapters[index+1]?.at??duration;
    const opacity=this.still?1:Math.min(1,(now-a)*1.45,(b-now)*1.55);
    this.caption.style.opacity=String(Math.max(0,opacity));
    const tick=Math.round(now*10);
    if(tick!==this.shownTick){
      this.bar.value=String(now);
      this.bar.style.setProperty("--filled",now/duration*100+"%");
      this.clock.textContent=stamp(now)+" / "+stamp(duration);
      this.shownTick=tick;
    }
  }

  frame(camera:THREE.PerspectiveCamera,dt:number,quiet:boolean){
    if(!this.playing&&!this.inTransit)return;
    if(this.playing){
      if(!this.still&&!document.hidden){
        this.seconds=Math.min(duration,this.seconds+dt);
        this.disappear-=dt;
        if(this.disappear<=0&&this.panel.dataset.calm!=="true")this.panel.dataset.calm="true";
        if(this.seconds>=duration)this.stop();
      }
      this.sync(!this.still);
    }
    this.mix=quiet?Number(this.playing):THREE.MathUtils.clamp(this.mix+dt*(this.playing?.99:-1.32),0,1);
    const t=quiet?held[segment(cutTimes,this.seconds)]:this.seconds;
    const i=Math.min(path.length-2,segment(times,t));
    const a=path[i],b=path[i+1],span=b[0]-a[0],u=(t-a[0])/span;
    const sample=(d:number)=>THREE.MathUtils.lerp(a[d],b[d],smooth(u))+
      span*u*(1-u)*((1-u)*slopes[i][d]-u*slopes[i+1][d]);
    const x=sample(1)*NICHE,y=sample(2),angle=sample(3),radius=sample(4);
    const z=ALTAR_Z+.29;
    this.lens.position.set(x+Math.sin(angle)*radius,y+sample(5),z+Math.cos(angle)*radius);
    this.lens.lookAt(x,y,z);
    const height=Math.max(sample(6),sample(7)/camera.aspect);
    const fov=THREE.MathUtils.radToDeg(2*Math.atan(height/(2*radius)));
    const k=smooth(this.mix);
    camera.position.lerp(this.lens.position,k);
    camera.quaternion.slerp(this.lens.quaternion,k);
    camera.fov=THREE.MathUtils.lerp(camera.fov,fov,k);
  }
}
