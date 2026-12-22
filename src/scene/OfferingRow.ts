import * as THREE from "three";
import { MAIN_HALL_TERRACE, WORLD_BUTTER_LAMPS as row } from "../world/worldLayout";

export const lampIcon='<svg width="20" height="20" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="1.55" aria-hidden="true"><path d="M13 2c0 3-3.8 5.7-3.8 8.1a3.8 3.8 0 1 0 7.6 0c0-2.4-2-4.4-3.8-8.1ZM3 15h20c-1.6 3.5-5.2 5.2-10 5.2S4.6 18.5 3 15ZM13 20v3m-6 .5h12"/></svg>';
const clamp=THREE.MathUtils.clamp;

/** Accessible controls follow the seven 3D cups. The same saved light state
 * is used in regular play, on the offering table and in the journal. */
export class OfferingRow {
  private readonly target=new THREE.PerspectiveCamera();
  private readonly markers:HTMLButtonElement[];
  private readonly body=document.createElement("section");
  private readonly next:HTMLButtonElement;
  private readonly msg:HTMLParagraphElement;
  private readonly tally:HTMLElement;
  private readonly resume:HTMLButtonElement;
  private readonly projected=new THREE.Vector3();
  private progress=0;
  private x=0;
  private index=3;
  private shiftAt=0;
  private offset=0;
  private active=false;
  private width=0;
  private pending=0;
  private revision=0;
  private temporary=false;

  constructor(private readonly panel:HTMLDialogElement,private read:()=>readonly boolean[],
      private readonly fire:(index:number)=>Promise<boolean>,leave:()=>void){
    this.body.className="bo-row";
    this.body.innerHTML=`
      <div class="bo-choices" role="group" aria-label="案前七盏灯">
        ${row.map(lp=>`<button type="button" class="bo-light" data-lamp="${lp.index}"><i></i></button>`).join("")}
      </div>
      <div class="bo-tray">
        <p role="status" aria-live="polite"></p>
        <div class="bo-strip" aria-hidden="true">${row.map(()=>lampIcon).join("")}</div>
        <div class="bo-actions">
          <button class="bo-return" type="button">继续观像</button>
          <button class="bo-next" type="button">${lampIcon}<span>点亮下一盏</span></button>
        </div>
      </div>
    `;
    this.panel.appendChild(this.body);
    this.msg=this.body.querySelector('p')!;
    this.tally=this.panel.querySelector(".bv-heading b")!;
    this.markers=[...this.body.querySelectorAll<HTMLButtonElement>(".bo-light")];
    this.markers.forEach((el,i)=>el.onclick=()=>this.light(i));
    this.resume=this.body.querySelector(".bo-return")!;
    this.resume.onclick=leave;
    this.next=this.body.querySelector(".bo-next")!;
    this.next.onclick=()=>this.light(this.findNext());
  }
  get open(){return this.active;}
  private findNext(){
    const flags=this.read();
    for(let j=0;j<row.length;j++) {
      const i=(this.index+j)%row.length;
      if(!flags[i])return i;
    }
    return -1;
  }

  enter(){
    this.active=true;
    this.panel.dataset.offering="true";
    this.index=Math.max(0,this.read().indexOf(false));
    if(this.read().every(Boolean))this.index=3;
    this.shiftAt=0;
    this.offset=0;
    this.refresh();
    (this.next.hidden?this.resume:this.next).focus({preventScroll:true});
  }
  leave(hard=false){
    this.active=false;
    this.panel.dataset.offering="false";
    if(hard){this.progress=0;this.x=0;}
  }

  private refresh(){
    const flags=this.read(), n=flags.filter(Boolean).length;
    const all=n===flags.length;
    this.body.setAttribute("aria-busy",String(this.pending>0));
    this.body.dataset.volatile=String(this.temporary);
    this.tally.textContent=this.pending?"长明灯 · 正在保存":"长明灯 · "+n+" / "+flags.length;
    this.markers.forEach((button,i)=>{
      button.setAttribute("aria-label","第"+(i+1)+"盏灯，"+(flags[i]?"已点亮":"点亮"));
      button.setAttribute("aria-disabled",String(flags[i]));
    });
    this.body.querySelectorAll(".bo-strip svg").forEach((el,i)=>el.classList.toggle("lit",flags[i]));
    this.next.hidden=all;
    this.msg.textContent=this.pending?"灯已燃起，正在保存。":this.temporary?
      "灯火只在这一页保留，尚未保存。":all?"七灯长明。愿这一刻的安宁，伴你走出殿门。":"轻点一盏还未燃起的灯。";
    if(all&&!this.pending)this.resume.focus({preventScroll:true});
  }
  private light(i:number){
    if(!this.active||i<0||this.read()[i])return;
    this.index=i;
    this.offset=0;
    const change=++this.revision;
    this.pending++;
    const saved=this.fire(i);
    this.shiftAt=performance.now()+1280;
    this.refresh();
    // The flame itself responds on the input frame. Only report a saved
    // tally after all of the overlapping writes have settled.
    void saved.then(ok=>{
      if(this.revision===change)this.temporary=!ok;
      this.pending--;
      if(this.active)this.refresh();
    });
  }

  key(e:KeyboardEvent) {
    if(!this.active)return false;
    // A focused action keeps its native Space / Enter behaviour. In
    // particular arrow keys can target a specific flame before pressing Space.
    if(e.key===" "&&e.target instanceof HTMLButtonElement)return true;
    if(e.key==="ArrowLeft"||e.key==="ArrowRight") {
      e.preventDefault();
      this.index=(this.index+(e.key==="ArrowRight"?1:6))%row.length;
      this.shiftAt=this.offset=0;
      this.markers[this.index].focus({preventScroll:true});
    } else if(!e.repeat && (e.key===" "||e.key.toLowerCase()==="e"||/^[1-7]$/.test(e.key))) {
      e.preventDefault();
      this.light(e.key===" "||e.key.toLowerCase()==="e"?this.findNext():Number(e.key)-1);
    }
    return true;
  }

  drag(dx:number){
    this.shiftAt=0;
    const next=clamp(row[this.index].x+this.offset-dx*this.width/Math.max(innerWidth,240),-4.8,4.8);
    this.index=Math.round((next+4.8)/1.6);
    this.offset=next-row[this.index].x;
  }

  frame(camera:THREE.PerspectiveCamera,dt:number,quiet:boolean) {
    if(!this.active&&this.progress<.001)return;
    const speed=quiet?1:-Math.expm1(-dt*7.9);
    this.progress=THREE.MathUtils.lerp(this.progress,this.active?1:0,speed);
    const narrow=camera.aspect<1.24;
    if(this.shiftAt&&performance.now()>=this.shiftAt){
      const next=this.findNext();
      this.index=next<0?3:next;
      this.shiftAt=this.offset=0;
    }
    const depth=narrow?4.08:7.5;
    const span=narrow?Math.max(5.34,2.93/camera.aspect):Math.max(5.51,11.58/camera.aspect);
    const edge=Math.max(0,5.66-span*camera.aspect*.5);
    this.width=span*camera.aspect;
    this.x=THREE.MathUtils.lerp(this.x,narrow?clamp(row[this.index].x+this.offset,-edge,edge):0,speed);
    const y=MAIN_HALL_TERRACE.elevation+(narrow?1.96:2.17);
    const z=row[0].z;
    this.target.position.set(this.x,y+.16,z+depth);
    this.target.lookAt(this.x,y,z);
    camera.position.lerp(this.target.position,this.progress);
    camera.quaternion.slerp(this.target.quaternion,this.progress);
    camera.fov=THREE.MathUtils.lerp(camera.fov,THREE.MathUtils.radToDeg(2*Math.atan(span/(depth*2))),this.progress);
  }

  place(camera:THREE.PerspectiveCamera){
    if(!this.active)return;
    const visible=this.progress>.82;
    this.body.classList.toggle("bo-ready",visible);
    if(!visible)return;
    for(const {index,x,z} of row){
      const p=this.projected.set(x,MAIN_HALL_TERRACE.elevation+1.065,z).project(camera);
      const a=(p.x*.5+.5)*innerWidth,b=(.5-p.y*.5)*innerHeight;
      const button=this.markers[index];
      const transform="translate3d("+Math.round(a)+"px,"+Math.round(b)+"px,0)";
      if(button.style.transform!==transform)button.style.transform=transform;
      button.tabIndex=a>8&&a<innerWidth-8?0:-1;
    }
  }
}
