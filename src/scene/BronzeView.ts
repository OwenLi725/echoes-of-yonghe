import * as THREE from "three";
import type { Epoch } from "./bronzeSculpture";
import { ALTAR_FLOOR, ALTAR_Z, castingHeight, NICHE } from "./threeAges";
import { HallStudy } from "./HallStudy";
import type {HallCarvings} from "./atelier/plateRelief";
import type {RakingLight} from "./atelier/rakingLight";
import { QuietVisit, startVisitIcon } from "./QuietVisit";
import { OfferingRow, lampIcon } from "./OfferingRow";
import { MAIN_HALL_TERRACE } from "../world/worldLayout";
import "../ui/bronzeView.css";

type View = Epoch | "all";
const clamp=THREE.MathUtils.clamp;
const lerp=THREE.MathUtils.lerp;
const views:View[]=["all",-1,0,1];
const captions=["三世佛","燃灯佛","释迦牟尼佛","弥勒佛"];
const periods=["雍和正殿","过去","现在","未来"];
const instructions=[
  "从左到右，依次为燃灯佛、释迦牟尼佛、弥勒佛。",
  "右手举在身前，掌心向外，名为施无畏印。",
  "右手垂过膝头，指尖向地。左手托着一只青钵。",
  "双手在胸前相应，指尖相接，作说法之姿。"
];
const features=["面容","手印","莲座"] as const;
const headNotes=[
  "眉心一点朱红，映着背光上的火焰纹。",
  "沿着眉弓看向鼻梁，两眼微垂，目光落在身前。",
  "眉间嵌一颗青绿宝珠，和背光上的珠饰相映。"
];
const seatNote="上层莲瓣向上舒展，下层向下垂落。";
const cameraIcon='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M8 6 10 3h4l2 3h4a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="4"/></svg>';
const flower='<svg viewBox="0 0 40 40" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">'+
  Array.from({length:8},(_,i)=>'<path transform="rotate('+i*45+' 20 20)" d="M20 16 Q13 10 20 2 Q27 10 20 16Z"/>').join("")+
  '<circle cx="20" cy="20" r="3"/></svg>';
const glass='<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M6 10h8"/><path class="bv-plus" d="M10 6v8"/></svg>';

type Anchor={x:number;y:number};
/** A camera move within the running world. The player's position and the
 * walking camera are kept separate, even when the visitor changes seats. */
export class BronzeView {
  private readonly panel=document.createElement("dialog");
  private readonly look=new THREE.Vector3();
  private readonly lens=new THREE.Vector3();
  private readonly target=new THREE.PerspectiveCamera();
  private readonly points=new Map<number,Anchor>();
  private readonly tabs:HTMLButtonElement[];
  private readonly zoomBtn:HTMLButtonElement;
  private readonly offering:OfferingRow;
  private readonly tour:QuietVisit;
  private readonly studyHall:HallStudy;
  private chosen:View="all";
  private turn=0;
  private tilt=0;
  private zoom=0;
  private yaw=0;
  private pitch=0;
  private magnification=0;
  private seat=0;
  private panorama=1;
  private blend=0;
  private start:Anchor|null=null;
  private moved=false;
  private pinch=0;
  private pinchZoom=0;
  private feature=0;
  private framingX=0;
  private widen=0;
  private closeAim=.809;
  private narrow=false;

  constructor(private readonly speak:(place:View)=>void,private readonly collect:(name:string)=>void,
      readLamps:()=>readonly boolean[],ignite:(i:number)=>Promise<boolean>,light:RakingLight,carvings:HallCarvings){
    const d=this.panel;
    d.id="bronze-view";
    d.setAttribute("aria-label","正殿观像");
    d.innerHTML=`
      <div class="bv-heading">${flower}<span>雍和正殿</span><i></i><b aria-live="polite"></b></div>
      <div class="bv-actions"><button class="bv-tour" type="button" title="静观三世佛 · 48 秒 · Z" aria-label="静观三世佛，48 秒">${startVisitIcon}<span>静观</span></button><button class="bv-picture" type="button" title="留影 · P" aria-label="留影">${cameraIcon}</button>
      <button class="bv-back" autofocus type="button"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 22 22" stroke="currentColor" fill="none" stroke-width="1.6"><path d="M19 11H3m7-7-7 7 7 7"/></svg><span>回到殿中</span></button></div>
      <nav class="bv-details" aria-label="细看部位">${features.map((label,i)=>`<button type="button" class="bv-part" data-part="${i}" title="${label} · ${i+1}">${label}</button>`).join("")}</nav>
      <section class="bv-bar">
        <p class="bv-caption" aria-live="polite"></p>
        <div class="bv-controls">
          <nav aria-label="选择造像">${captions.map((name,i)=>`<button type="button" class="bv-seat" data-seat="${i}">${name}</button>`).join("")}</nav>
          <button class="bv-zoom" type="button">${glass}<span>细看</span></button>
          <button class="bv-oil" type="button" title="酥油灯 · L">${lampIcon}<span>点灯</span></button>
        </div>
      </section>
      <small class="bv-hint">拖动环视 · 滚轮缩放</small>
    `;
    document.body.appendChild(d);
    this.tabs=[...d.querySelectorAll<HTMLButtonElement>(".bv-seat")];
    this.zoomBtn=d.querySelector(".bv-zoom")!;
    this.tabs.forEach((tab,i)=>tab.onclick=()=>this.choose(views[i]));
    this.studyHall=new HallStudy(d,light,carvings,this.speak,this.collect,()=>{
      this.points.clear();this.start=null;this.pinch=0;
    });
    d.querySelector<HTMLButtonElement>(".bv-back")!.onclick=()=>{
      if(this.studyHall.active)this.studyHall.leave();else this.close();
    };
    this.zoomBtn.onclick=()=>this.toggle();
    d.querySelector<HTMLButtonElement>(".bv-picture")!.onclick=()=>this.takePicture();
    d.querySelectorAll<HTMLButtonElement>(".bv-part").forEach((el,i)=>el.onclick=()=>this.study(i));
    const lamp=d.querySelector<HTMLButtonElement>(".bv-oil")!;
    const leave=()=>{
      this.offering.leave();
      if(this.narrow&&this.chosen==="all")this.choose(0,false);
      else this.updateLabel();
      lamp.focus({preventScroll:true});
    };
    this.tour=new QuietVisit(d,this.speak);
    this.offering=new OfferingRow(d,readLamps,ignite,leave);
    lamp.onclick=()=>this.offering.enter();
    const stepBack=()=>{
      if(this.tour.active)this.tour.stop();
      else if(this.offering.open)leave();
      else if(this.studyHall.active)this.studyHall.leave();
      else this.close();
    };
    d.addEventListener("cancel",e=>{
      if(!e.cancelable)return;
      e.preventDefault();
      stepBack();
    });
    d.addEventListener("close",()=>{
      if(!this.open){this.studyHall.leave(true);this.tour.stop(true);this.offering.leave();this.points.clear();this.start=null;}
    });
    d.addEventListener("keydown",e=>{
      if(e.altKey||e.ctrlKey||e.metaKey)return;
      // Escape is one step in the same navigation stack as Z and L.
      // A browser-level close request is allowed to dismiss the whole dialog.
      if(e.key==="Escape"){
        e.preventDefault();e.stopPropagation();
        if(!e.repeat)stepBack();
        return;
      }
      if(this.tour.key(e))return;
      if(!this.offering.open&&!this.tour.active&&this.studyHall.key(e))return;
      const k=e.key;
      if(k.toLowerCase()==="z"&&!this.offering.open){e.preventDefault();if(!e.repeat)this.tour.start();return;}
      if(k.toLowerCase()==="l"){
        e.preventDefault();if(!e.repeat){if(this.offering.open)leave();else this.offering.enter();}return;
      }
      if(!["v","p"].includes(k.toLowerCase())&&this.offering.key(e))return;
      if(k==="ArrowLeft"||k==="ArrowRight"){
        e.preventDefault();
        const i=(views.indexOf(this.chosen)+(k==="ArrowLeft"?-1:1)+(this.narrow?2:4))%(this.narrow?3:4);
        const next=this.narrow ? i+1 : i;
        this.choose(views[next]); this.tabs[next].focus({preventScroll:true});
      }else if(["+","=","-","_"].includes(k)){
        e.preventDefault(); this.setZoom(this.zoom+("-_".includes(k)?-.17:.17));
      }else if(k==="ArrowDown"||k==="ArrowUp"){
        e.preventDefault();this.tilt=clamp(this.tilt+(k==="ArrowDown"?-.13:.13),-1,1);
      }else if(k.toLowerCase()==="p"){
        e.preventDefault();if(!e.repeat)this.takePicture();
      }else if(["1","2","3"].includes(k)){
        e.preventDefault();this.study(Number(k)-1);
      }else if(k.toLowerCase()==="v"){
        e.preventDefault();e.stopPropagation();if(!e.repeat)this.close();
      }
    });
    d.addEventListener("wheel",e=>{
      e.preventDefault();
      if(this.offering.open||this.tour.active)return;
      if(this.studyHall.active){this.studyHall.wheel(e);return}
      this.setZoom(this.zoom-e.deltaY*(e.deltaMode===1?.048:.0017)*(e.ctrlKey?3.2:1));
    },{passive:false});
    d.onpointerdown=e=>{
      if(this.studyHall.active){this.studyHall.touch(e);return}
      if((e.target as Element).closest("button,input,.qv-tray")||e.button!==0)return;
      if(this.tour.active){this.tour.reveal();return;}
      this.points.set(e.pointerId,{x:e.clientX,y:e.clientY});
      d.setPointerCapture(e.pointerId);
      if(this.points.size===1) {
        this.start={x:e.clientX,y:e.clientY};this.moved=false;
      }else if(this.points.size===2){
        this.moved=true;this.pinchZoom=this.zoom;this.pinch=this.pinchSize();
      }
    };
    d.onpointermove=e=>{
      if(this.studyHall.active){this.studyHall.touch(e);return}
      if(this.tour.active){this.tour.reveal();return;}
      const p=this.points.get(e.pointerId); if(!p||!this.start)return;
      const dx=e.clientX-p.x,dy=e.clientY-p.y;
      p.x=e.clientX;p.y=e.clientY;
      if(this.offering.open){this.offering.drag(dx);this.moved=true;return;}
      if(this.points.size===2 && this.pinch>1){
        this.setZoom(this.pinchZoom+Math.log(Math.max(1,this.pinchSize())/this.pinch)*.87);
        return;
      }
      if(Math.hypot(p.x-this.start.x,p.y-this.start.y)>5)this.moved=true;
      if(!this.moved)return;
      this.turn=clamp(this.turn-dx*1.38/Math.min(innerWidth,720),-1,1);
      this.tilt=clamp(this.tilt+dy*2.83/innerHeight,-1,1);
    };
    d.onpointerup=e=>{
      if(this.studyHall.active){this.studyHall.touch(e);return}
      if(!this.points.delete(e.pointerId))return;
      if(!this.offering.open&&!this.moved&&this.start){
        if(this.chosen==="all"){
          const seat=e.clientX/innerWidth;
          this.choose(seat<.39?-1:seat>.61?1:0);
        }else this.toggle();
      }
      if(!this.points.size)this.start=null;
    };
    d.onpointercancel=e=>{this.studyHall.touch(e);this.points.delete(e.pointerId);this.moved=true;};
  }

  private pinchSize(){
    const [a,b]=this.points.values();
    return Math.hypot(a.x-b.x,a.y-b.y);
  }

  private takePicture(){
    if(this.studyHall.active){this.studyHall.take();return}
    if(this.tour.active){
      this.tour.pause(true);
      this.collect(this.tour.label);
      return;
    }
    this.collect(this.offering.open?"长明灯":captions[views.indexOf(this.chosen)]);
  }

  private study(feature:number){
    if(this.chosen==="all")this.chosen=0;
    this.feature=feature;
    this.zoom=1;this.turn=this.tilt=0;
    this.updateLabel();
  }

  private updateLabel(){
    const i=views.indexOf(this.chosen);
    const heading=this.panel.querySelector(".bv-heading b")!;
    const epoch=document.createElement("span");
    if(i)epoch.textContent=periods[i]+" · ";
    heading.replaceChildren(epoch,document.createTextNode(captions[i]));
    const zoomed=this.zoom>.45;
    this.panel.querySelector(".bv-caption")!.textContent=!zoomed||this.feature===1 ? instructions[i]:
      this.feature===2?seatNote:headNotes[i-1];
    this.panel.querySelectorAll(".bv-part").forEach((b,j)=>b.setAttribute("aria-pressed",String(this.feature===j)));
    this.tabs.forEach((b,j)=>b.setAttribute("aria-pressed",String(i===j)));
    this.panel.dataset.zoomed=String(this.zoom>.45);
    this.zoomBtn.querySelector('span')!.textContent=this.zoom>.45?"全身":"细看";
  }

  private setZoom(z:number){
    if(this.chosen==="all"&&z>0)this.choose(0,false);
    const prev=this.zoom;
    this.zoom=clamp(z,0,1);
    if((prev>.45)!==(this.zoom>.45)){
      if(this.zoom<=.45)this.feature=0;
      this.updateLabel();
    }
  }

  private toggle(){
    this.setZoom(this.zoom>.45?0:1);
    this.tilt=0;
  }

  private choose(chosen:View,ring=true){
    const changed=chosen!==this.chosen;
    this.chosen=chosen==="all"&&this.narrow?0:chosen;
    this.tilt=this.turn=0;
    if(this.chosen==="all"||this.zoom<=.45||!ring)this.feature=this.zoom=0;
    this.updateLabel();
    if(changed&&ring)this.speak(this.chosen);
  }

  get open(){return this.panel.open;}
  get framing(){return this.open||this.blend>.01;}
  get masksActors(){return this.blend>.21;}

  show(chosen:View,instant=false,portrait=false,dragon=false){
    this.studyHall.leave(true);
    this.narrow=innerWidth/innerHeight<.86;
    this.panel.dataset.narrow=String(this.narrow);
    this.offering.leave(true);
    this.tour.stop(true);
    this.choose(chosen,false);
    this.yaw=this.pitch=this.magnification=this.widen=this.framingX=0;
    this.panorama=this.chosen==="all"?1:0;
    this.seat=this.chosen==="all"?0:this.chosen;
    this.closeAim=.809;
    if(portrait){this.study(0);if(instant)this.magnification=1;}
    if(instant)this.blend=1;
    if(!this.open)this.panel.showModal();
    if(dragon)this.studyHall.enter(2,instant);
  }

  close(immediate=false){
    this.studyHall.leave(true);
    this.offering.leave(immediate);
    this.tour.stop(true);
    if(this.open)this.panel.close();
    if(immediate)this.blend=0;
    else if(this.blend>.001)this.blend=Math.min(.999,this.blend);
    this.points.clear();this.start=null;
  }

  apply(camera:THREE.PerspectiveCamera,dt:number,quiet:boolean){
    if(!this.framing)return;
    if(this.narrow!==(camera.aspect<.86)) {
      this.narrow=camera.aspect<.86;
      this.panel.dataset.narrow=String(this.narrow);
      if(this.narrow&&this.chosen==="all"&&!this.offering.open)this.choose(0,false);
    }
    const speed=(k:number)=>quiet?1:-Math.expm1(-k*dt);
    const view=this.chosen;
    this.blend=lerp(this.blend,this.open?1:0,speed(6.4));
    if(this.blend<.01&&!this.open){this.blend=0;return;}
    this.panorama=lerp(this.panorama,view==="all"?1:0,speed(6));
    this.seat=lerp(this.seat,view==="all"?0:view,speed(6.4));
    this.yaw=lerp(this.yaw,this.turn,speed(13));
    this.pitch=lerp(this.pitch,this.tilt,speed(12));
    this.magnification=lerp(this.magnification,this.zoom,speed(8));
    const e=Math.abs(this.seat),u=this.panorama,t=this.magnification;
    const h=lerp(castingHeight(0),castingHeight(1),e);
    const palm=this.feature===1,lotus=this.feature===2;
    const epoch=view==="all"?0:view;
    const dx=palm?[-.575,-.31,-.05][epoch+1]:0;
    this.framingX=lerp(this.framingX,dx,speed(8));
    this.widen=lerp(this.widen,palm?(epoch===0?1:.36):lotus?.66:0,speed(8));
    const x=this.seat*NICHE+t*this.framingX;
    const base=ALTAR_FLOOR+MAIN_HALL_TERRACE.elevation;
    const radius=lerp(lerp(5.95,2.91,t),10.89,u);
    const focusY=palm?[.704,.365,.705][epoch+1]:lotus?.14:.809;
    this.closeAim=lerp(this.closeAim,focusY,speed(8));
    const aim=clamp(lerp(.461,this.closeAim,t)+this.pitch*lerp(.071,.71,t),.112,.864);
    const y=base+h*aim;
    // Keep the line of sight over the lower table when examining the base.
    const lift=1-THREE.MathUtils.smoothstep(aim,.135,.31);
    // Swing inside the two cascades of gilded lamps when looking down.
    // The higher sight line retains the full three-quarter portrait arc.
    const arc=lerp(.68,.88,t)-.49*lift*t;
    const angle=this.yaw*arc*(1-u*.86)-this.seat*.074;
    const vertical=clamp(y+lerp(-.53,-.18,t)+this.pitch*.37*(1-lift)+.90*lift*t,base-.19,6.32);
    this.look.set(x,y,ALTAR_Z+.27*t);
    this.lens.set(x+radius*Math.sin(angle),vertical,ALTAR_Z+.27*t+radius*Math.cos(angle));
    const width=Math.max(h*1.38,3.75/camera.aspect);
    const close=Math.max(1.76+.58*this.widen,(1.09+.74*this.widen)/camera.aspect);
    const span=lerp(lerp(width,close,t),Math.max(6.82,13.01/camera.aspect),u);
    const fov=THREE.MathUtils.radToDeg(2*Math.atan(span/(2*radius)));
    this.target.position.copy(this.lens);this.target.lookAt(this.look);
    this.target.aspect=camera.aspect;
    this.target.fov=fov;
    this.offering.frame(this.target,dt,quiet);
    this.tour.frame(this.target,dt,quiet);
    this.studyHall.frame(this.target,dt,quiet);
    camera.position.lerp(this.target.position,this.blend);
    camera.quaternion.slerp(this.target.quaternion,this.blend);
    camera.fov=lerp(camera.fov,this.target.fov,this.blend);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    this.studyHall.placeLight(camera,dt,quiet,this.blend);
    this.offering.place(camera);
  }
  dispose(){this.studyHall.dispose();this.panel.remove();}
}
