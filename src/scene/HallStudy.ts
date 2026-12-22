import * as T from "three";
import {crossHall,details,locate,pickAt,scenePose,type Bay,type Pick} from "./atelier/hallDetails";
import type {RakingLight} from "./atelier/rakingLight";
import type {HallCarvings} from "./atelier/plateRelief";
import {PrintStudy} from "../ui/printStudy";
import "../ui/hallStudy.css";

const jewel='<svg aria-hidden="true" viewBox="0 0 32 32" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M10 2h12l8 8v12l-8 8H10l-8-8V10Z"/><circle cx="16" cy="16" r="10"/><path d="M16 7Q16 16 24 16Q16 16 16 25Q16 16 8 16Q16 16 16 7Z"/><circle cx="16" cy="16" r="2" fill="currentColor"/></svg>';
const sun='<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="12" cy="12" r="5"/><path d="M12 1V4M12 20V23M1 12H4M20 12H23M4 4L6 6M18 18L20 20M4 20L6 18M18 6L20 4"/></svg>';
const lens='<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="10" cy="10" r="7"/><path d="M15 15L22 22M6 10H14"/><path class="hs-plus" d="M10 6V14"/></svg>';
const saturate=(x:number)=>Math.max(0,Math.min(1,x));

export class HallStudy {
  private readonly trigger=document.createElement("button");
  private readonly bar=document.createElement("section");
  private readonly pointer=document.createElement("i");
  private readonly title=document.createElement("div");
  private readonly tabs:HTMLButtonElement[];
  private readonly hint:HTMLButtonElement;
  private readonly zoom:HTMLButtonElement;
  private readonly lead:HTMLElement;
  private bay:Bay=0;
  private picked=0;
  private open=false;
  private close=0;
  private closer=0;
  private elapsed=1;
  private period=0;
  private readonly from=new T.PerspectiveCamera();
  private readonly view=new T.PerspectiveCamera();
  private readonly home=new T.Vector3();
  private fromShift=0;
  private shift=0;
  private zoomWait=false;
  private snap:Pick|undefined;
  private locked=false;
  private paper={w:1280,h:720,top:84,bottom:589};
  private lastAngle=0;
  private spots:Pick[]=[];
  private finger:number|null=null;
  private lamp=new T.Vector2();
  private place=new T.Vector2();
  private aim=new T.Vector3();
  private rake=new T.Vector3();
  private light=0;
  private bright=0;
  private flare=0;
  private hand=false;
  private measured=false;
  private watcher:ResizeObserver;
  private advance=false;
  private readonly print:PrintStudy;

  constructor(private readonly root:HTMLDialogElement,private readonly brush:RakingLight,carvings:HallCarvings,
    private readonly ring:(i:-1|0|1|"all")=>void,private readonly picture:(name:string)=>void,
    private readonly clear:()=>void){
    this.print=new PrintStudy(carvings);
    const t=this.trigger,b=this.bar;
    t.className="bv-craft";t.type="button";t.title="殿中寻纹 · G";
    t.setAttribute("aria-label","殿中寻纹");
    t.innerHTML=jewel+"<span>寻纹</span>";
    root.querySelector(".bv-actions")!.prepend(t);
    t.onclick=()=>this.enter(0);
    this.title.className="hs-heading";
    this.title.innerHTML=jewel+'<b>殿中寻纹</b><i></i><span></span>';
    b.className="hs-tray";
    b.setAttribute("aria-label","殿中寻纹");
    b.innerHTML=`
      <div class="hs-cue"><p aria-live="polite"></p></div>
      <div class="hs-rail">
        <nav aria-label="檐下细作">${details.map((d,i)=>`<button type="button" class="hs-bay" aria-label="${d.name}" title="${d.name} · ${i+1}"><span>${d.mark}</span><i></i><i></i></button>`).join("")}</nav>
        <button type="button" class="hs-zoom" title="细看 · + / −">${lens}<span>细看</span></button>
        <button type="button" class="hs-help"></button>
      </div>`;
    this.pointer.className="hs-guide";
    this.pointer.setAttribute("aria-hidden","true");this.pointer.hidden=true;
    root.append(this.title,this.pointer,b);
    this.lead=b.querySelector("p")!;
    this.hint=b.querySelector(".hs-help")!;
    this.hint.onclick=()=>this.help();
    this.zoom=b.querySelector(".hs-zoom")!;
    this.zoom.onclick=()=>this.zoomTo(this.close>.45?0:1);
    this.tabs=Array.from(b.querySelectorAll<HTMLButtonElement>(".hs-bay"));
    this.tabs.forEach((v,i)=>v.onclick=()=>{if(i!==this.bay)this.choose(i as Bay)});
    this.watcher=new ResizeObserver(()=>this.measured=false);
    this.watcher.observe(b);this.watcher.observe(root.querySelector(".bv-actions")!);
  }

  get active(){return this.open}
  get label(){return details[this.bay].name}
  get settled(){return this.elapsed>=this.period}
  private get done(){return this.picked===63}
  private get found(){return this.picked>>(2*this.bay)&3}
  private get cue(){return this.found&1?1:0}
  private setBack(label:string){this.root.querySelector(".bv-back span")!.textContent=label}

  enter(index:Bay,instant=false){
    this.clear();
    this.open=true;
    this.root.dataset.craft="true";
    this.root.setAttribute("aria-label","殿中寻纹");
    this.setBack("回到佛前");
    this.choose(index,instant);
  }
  leave(immediate=false){
    if(this.open){
      this.print.leave();
      this.open=false;this.reset();
      this.setBack("回到殿中");
      this.root.setAttribute("aria-label","正殿观像");
      delete this.root.dataset.craft;
      if(!immediate){
        this.begin(this.home);
        this.trigger.focus({preventScroll:true});
      }
    }
    if(immediate){this.period=this.elapsed=this.shift=0;this.advance=false}
  }
  private reset(){
    this.locked=this.hand=this.zoomWait=this.advance=false;
    if(this.finger!==null&&this.root.hasPointerCapture(this.finger))this.root.releasePointerCapture(this.finger);
    this.snap=undefined;this.finger=null;
    this.light=this.flare=this.bright=0;
    this.pointer.hidden=true;
    this.brush.reflector.value.w=0;
    this.closer=this.close=this.lastAngle=0;
  }
  private begin(eye?:T.Vector3){
    this.from.position.copy(this.view.position);this.from.quaternion.copy(this.view.quaternion);
    this.from.fov=this.view.fov;
    this.fromShift=this.shift;
    this.elapsed=0;
    this.period=eye?Math.min(2.16,.428+.109*this.view.position.distanceTo(eye)):0;
  }
  private choose(index:Bay,instant=false){
    this.begin(instant?undefined:details[index].eye);
    this.bar.setAttribute("aria-busy",String(!instant));
    this.bay=index;this.reset();
    this.measured=false;this.refresh();
    this.tabs[index].focus({preventScroll:true});
  }
  private refresh(attained=""){
    const d=details[this.bay];
    const clue=this.found===3?this.done?"六处纹样都找到了，收下一张纹样笺吧。":d.details.map(v=>v.name).join(" · ")+"，都找到了。":
      this.bay===2&&this.cue===0&&this.close>.45?
        "切回全景，看看盘龙身边的青莲瓣":d.details[this.cue].hint;
    this.lead.textContent=attained&&this.found!==3?attained+" · "+clue:clue;
    this.title.querySelector("span")!.textContent=Array.from({length:6},(_,i)=>this.picked>>i&1).reduce((a,b)=>a+b,0)+" / 6";
    this.tabs.forEach((b,j)=>{
      b.setAttribute("aria-pressed",String(j===this.bay));
      const found=this.picked>>(j*2)&3;
      b.querySelectorAll("i").forEach((m,k)=>m.classList.toggle("hs-got",!!(found>>k&1)));
      b.setAttribute("aria-label",details[j].name+"，已找到"+((found&1)+(found>>1))+"处");
    });
    this.zoom.querySelector("span")!.textContent=this.close>.45?"全景":"细看";
    this.zoom.setAttribute("aria-pressed",String(this.close>.45));
    const label=this.done?"收笺":this.found===3?"下一处":this.locked?"点亮":"提示";
    this.hint.innerHTML=(this.done?jewel:this.found===3?"":sun)+"<span>"+label+"</span>";
    this.hint.title=label+" · H";
    this.bar.dataset.won=String(this.done);
  }
  private zoomTo(z:number){
    this.close=saturate(z);
    this.locked=false;
    this.zoomWait=false;
    this.snap=undefined;
    this.refresh();
  }
  wheel(e:WheelEvent){
    this.zoomTo(this.close-e.deltaY*(e.deltaMode===1?.051:.0021)*(e.ctrlKey?3.2:1));
  }
  private nearest(index=this.cue){
    let best:Pick|undefined,d=Infinity;
    for(const s of this.spots){
      if(s.index!==index)continue;
      const t=Math.abs(this.paper.w*.5-s.u)+Math.abs((this.paper.top+this.paper.bottom)*.5-s.v);
      if(t<d){best=s;d=t}
    }
    return best;
  }
  private guide(){
    this.locked=true;
    this.hand=false;
    this.snap=this.nearest();
    if(!this.snap&&this.close>.01)this.close=0;
    this.zoomWait=!this.snap;
    this.refresh();
  }
  private help(){
    if(this.done){this.collect();return}
    if(this.found===3){
      const offset=([1,2].find(i=>(this.picked>>(((this.bay+i)%3)*2)&3)!==3))??1;
      this.choose(((this.bay+offset)%3) as Bay);return;
    }
    if(this.locked&&this.snap&&this.settled&&Math.abs(this.close-this.closer)<.01)this.claim(this.snap);
    else this.guide();
  }
  private collect(){this.print.open()}
  take(){
    if(this.settled&&Math.abs(this.close-this.closer)<.01)this.picture(this.label);
    else this.advance=true;
  }
  key(e:KeyboardEvent){
    const lower=e.key.toLowerCase();
    if(lower==="g"){
      e.preventDefault();e.stopPropagation();
      if(!e.repeat){if(this.open)this.leave();else this.enter(0)}
      return true;
    }
    if(!this.open)return false;
    if(lower==="tab"||lower==="enter"||lower===" ")return true;
    e.stopPropagation();
    if(!["arrowleft","arrowright","arrowup","arrowdown","1","2","3","+","=","-","_","h","p","v"].includes(lower))return true;
    e.preventDefault();
    if(e.repeat)return true;
    if(lower==="p")this.take();
    else if(lower==="v")this.leave();
    else if(lower==="h")this.help();
    else if(["1","2","3"].includes(lower))this.choose((Number(lower)-1) as Bay);
    else if(lower==="arrowleft"||lower==="arrowright"){
      this.choose(((this.bay+(lower==="arrowleft"?2:1))%3) as Bay);
    }else this.zoomTo(["+","=","arrowup"].includes(lower)?1:0);
    return true;
  }
  private claim(p:Pick){
    const bit=1<<(this.bay*2+p.index);
    // A hand may start on a previously lit petal before sliding toward
    // the pearl. Only a new discovery should use up this gesture.
    if(this.picked&bit)return;
    this.picked|=bit;
    this.ring(this.done?"all":this.bay===0?-1:this.bay===1?0:1);
    this.snap=p;this.hand=this.locked=false;
    this.zoomWait=false;
    this.flare=1;
    this.finger=null;
    this.refresh(details[this.bay].details[p.index].name);
  }
  touch(e:PointerEvent){
    const kind=e.type;
    if(kind==="pointerup"||kind==="pointercancel"){
      if(e.pointerId===this.finger){
        if(kind==="pointerup"&&this.settled){
          const p=pickAt(this.spots,e.clientX,e.clientY);
          if(p)this.claim(p);
        }
        this.finger=null;
      }
      return;
    }
    if((e.target as Element).closest("button,.hs-tray,.bv-actions,.hs-heading"))return;
    if(kind==="pointerdown"){
      if(e.button!==0||this.finger!==null)return;
      this.root.setPointerCapture(e.pointerId);this.finger=e.pointerId;
    }
    if(this.finger!==e.pointerId&&(e.pointerType!=="mouse"||this.locked||e.buttons>0||this.flare>.45))return;
    this.hand=true;
    this.place.set(e.clientX,e.clientY);
    const p=this.settled?pickAt(this.spots,e.clientX,e.clientY):undefined;
    this.snap=p;
    if(this.finger===e.pointerId){
      if(this.locked){this.locked=this.zoomWait=false;this.refresh()}
      if(p)this.claim(p);
    }
  }

  private measure(){
    const actions=this.root.querySelector(".bv-actions")!.getBoundingClientRect();
    const tray=this.bar.getBoundingClientRect();
    const w=innerWidth,h=innerHeight;
    this.paper={w,h,top:actions.bottom+9,bottom:tray.top-11};
    this.measured=true;
  }
  frame(target:T.PerspectiveCamera,dt:number,quiet:boolean){
    this.home.copy(target.position);
    if(!this.open&&this.settled){
      this.view.position.copy(target.position);this.view.quaternion.copy(target.quaternion);
      this.view.fov=target.fov;this.shift=0;return;
    }
    const ease=(speed:number)=>quiet?1:-Math.expm1(-speed*dt);
    let offset=0;
    if(this.open){
      if(!this.measured||this.paper.w!==innerWidth||this.paper.h!==innerHeight)this.measure();
      this.closer+=ease(9.7)*(this.close-this.closer);
      const yaw=quiet?0:this.hand?(this.place.x/this.paper.w-.5)*.8:0;
      this.lastAngle+=ease(4.5)*(yaw-this.lastAngle);
      offset=scenePose(target,this.bay,this.closer,this.paper,this.lastAngle);
      target.up.set(0,1,0);
    }
    // A close hand or lotus view can face almost the other way.
    // Time both directions by the full move, including the turn.
    if(this.period>0&&!this.elapsed){
      const angle=this.from.quaternion.angleTo(target.quaternion);
      this.period=Math.max(this.period,.186+.805*angle);
    }
    this.elapsed=quiet?this.period:Math.min(this.period,this.elapsed+dt);
    const u=this.settled?1:T.MathUtils.smootherstep(this.elapsed,0,this.period);
    crossHall(this.view.position,this.from.position,target.position,u);
    this.view.quaternion.slerpQuaternions(this.from.quaternion,target.quaternion,u);
    this.view.fov=T.MathUtils.lerp(this.from.fov,target.fov,u);
    this.shift=T.MathUtils.lerp(this.fromShift,offset,u);
    target.position.copy(this.view.position);target.quaternion.copy(this.view.quaternion);
    target.fov=this.view.fov;
  }

  placeLight(camera:T.PerspectiveCamera,dt:number,quiet:boolean,blend:number){
    if(this.shift){
      camera.projectionMatrix.elements[9]=this.shift*blend;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
    if(!this.open)return;
    const {w,h}=this.paper;
    if(this.settled&&this.bar.getAttribute("aria-busy")==="true")this.bar.setAttribute("aria-busy","false");
    const ease=(speed:number)=>quiet?1:-Math.expm1(-speed*dt);
    this.flare=Math.max(0,this.flare-dt*1.35);
    this.spots=locate(camera,this.bay,this.paper);
    if(this.snap)this.snap=this.spots.find(s=>s.anchor===this.snap?.anchor);
    if(this.locked&&(!this.snap||this.zoomWait)){
      this.snap=this.nearest();this.zoomWait=!this.snap;
      if(!this.snap&&this.close>0)this.close=0;
    }
    if(this.locked&&this.settled)this.snap=this.nearest();
    const p=this.snap;
    let u=this.place.x,v=this.place.y;
    if(p&&!this.hand){u=p.u;v=p.v}
    const show=this.settled&&(this.hand||!!p);
    this.bright=(this.locked?.98:this.flare>0?.81+.41*this.flare:this.hand?.664:.458);
    if(this.light<.01)this.lamp.set(u,v);
    this.lamp.x+=ease(25)*(u-this.lamp.x);
    this.lamp.y+=ease(25)*(v-this.lamp.y);
    this.light+=ease(14)*((show?this.bright:0)-this.light);
    const {pencil,reflector}=this.brush;
    this.aim.set(this.lamp.x/w*2-1,1-this.lamp.y/h*2,.1).unproject(camera)
      .sub(camera.position).normalize();
    const size=.273*Math.min(1,w/h)/camera.projectionMatrix.elements[5];
    pencil.value.set(this.aim.x,this.aim.y,this.aim.z,size);
    const scale=p?p.anchor.at.distanceTo(camera.position):camera.position.distanceTo(details[this.bay].aim);
    this.rake.set(-.29+.391*(this.lamp.x/w-.5),.223,0).applyQuaternion(camera.quaternion)
      .multiplyScalar(scale).addScaledVector(this.aim,.742*scale).add(camera.position);
    reflector.value.set(this.rake.x,this.rake.y,this.rake.z,this.light);
    this.pointer.hidden=!(show&&p&&(this.locked||this.flare>0));
    if(!this.pointer.hidden&&p){
      const width=Math.max(38,Math.min(126,p.size*2.7));
      this.pointer.style.cssText="left:"+p.u+"px;top:"+p.v+"px;width:"+width+"px";
    }
    if(this.advance&&this.settled&&Math.abs(this.close-this.closer)<.01){
      this.advance=false;
      requestAnimationFrame(()=>{if(this.open)this.take()});
    }
  }
  dispose(){this.watcher.disconnect();this.leave(true);this.print.dispose()}
}
