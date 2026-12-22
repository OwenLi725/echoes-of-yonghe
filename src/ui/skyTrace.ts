import type {SkyWatch,WindowBox} from "../scene/skyWatch";
import {stories,type Tale} from "../rituals/starPaths";

type XY={x:number;y:number};
type Rect=XY&{w:number;h:number};
type Knot=XY&{visible:boolean;node:HTMLButtonElement;tag:HTMLElement};
type Edge={a:number;b:number;line:SVGLineElement;when:"always"|"trail"|"reveal"};
const ns="http://www.w3.org/2000/svg";
const d2=(a:XY,b:XY)=>(a.x-b.x)**2+(a.y-b.y)**2;
const overlap=(a:Rect,b:Rect)=>Math.abs(a.x-b.x)<(a.w+b.w)/2&&Math.abs(a.y-b.y)<(a.h+b.h)/2;
// Separating axes of a segment and a box. Reserve clearance for the
// caption's shadow as well as the letterforms.
export function inkCrosses(r:Rect,a:XY,b:XY){
  if(Math.abs(2*r.x-a.x-b.x)>r.w+Math.abs(a.x-b.x)||
     Math.abs(2*r.y-a.y-b.y)>r.h+Math.abs(a.y-b.y))return false;
  const dx=b.x-a.x,dy=b.y-a.y;
  return 2*Math.abs((r.x-a.x)*dy-(r.y-a.y)*dx)<r.w*Math.abs(dy)+r.h*Math.abs(dx);
}

// Measure a drag from the entire segment between actual input samples.
// A quick stylus can pass more than one of the five stars in one event.
export function slideOver(p:XY,a:XY,b:XY,after=0){
  const x=b.x-a.x,y=b.y-a.y;
  const q=((p.x-a.x)*x+(p.y-a.y)*y)/Math.max(1e-6,x*x+y*y);
  const t=Math.max(after,Math.min(1,q));
  return {t,dist:Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y)};
}
function segment(line:SVGLineElement,a:XY,b:XY){
  line.setAttribute("x1",a.x.toFixed(2));
  line.setAttribute("y1",a.y.toFixed(2));
  line.setAttribute("x2",b.x.toFixed(2));
  line.setAttribute("y2",b.y.toFixed(2));
}
const show=(n:Element,on:boolean)=>n.classList.toggle("unseen",!on);

// The knots only annotate stars that are physically on the screen.
// They follow the exact camera used to draw the sky, even halfway through
// a zoom, while moving the field or after rotating a phone.
export class NightTrace{
  readonly knots:Knot[]=[];
  private edges:Edge[]=[];
  private trail=document.createElementNS(ns,"line");
  private field=document.createElementNS(ns,"svg");
  private last="";
  private series:Tale=stories[0];
  private labels:Rect[]=[];
  private strokes:Edge[]=[];
  private u:Rect={x:0,y:0,w:0,h:0};
  constructor(private root:HTMLElement,private viewer:SkyWatch,
    private choose:(k:number)=>void){
    this.field.setAttribute("aria-hidden","true");
    this.trail.classList.add("free");
    this.field.append(this.trail);
  }
  load(){
    const s=this.series=stories[this.viewer.index];
    this.last="";
    this.root.replaceChildren(this.field);
    this.field.replaceChildren(this.trail);
    this.knots.length=this.edges.length=0;
    this.trail.classList.add("unseen");
    const lay=(pairs:Tale["stroke"],when:Edge["when"])=>{
      for(const [a,b] of pairs){
        const line=document.createElementNS(ns,"line");
        line.classList.add(when,"unseen");
        this.edges.push({a,b,line,when});
        this.field.append(line);
      }
    };
    lay(s.before,"always");lay(s.stroke,"trail");lay(s.after,"reveal");
    if(this.viewer.index===0)this.edges.at(-1)?.line.classList.add("pole");
    s.names.forEach((name,i)=>{
      const node=document.createElement("button");
      node.className="sw-knot unseen";
      node.setAttribute("aria-label",name);
      if(i<7)node.title=name+" · 数字键 "+(i+1);
      node.dataset.knot=String(i);
      const tag=document.createElement("span");
      tag.setAttribute("aria-hidden","true");
      tag.textContent=name;
      node.append(tag);
      node.onclick=e=>{if(e.detail===0)this.choose(i)};
      this.root.append(node);
      this.knots.push({node,tag,x:0,y:0,visible:false});
    });
  }
  forget(){
    this.root.replaceChildren();
    this.knots.length=this.edges.length=0;this.last="";
  }
  at(at:XY,reach=27){
    let d=reach*reach,ans=-1;
    for(const [i,p] of this.knots.entries())if(p.visible){
      const q=d2(at,p);
      if(q<d){ans=i;d=q}
    }
    return ans;
  }
  // Stop at an unvisited star if the pointer is moving back the other way.
  next(old:XY,p:XY,cursor:number){
    let after=0;
    for(;cursor<this.series.n;cursor++){
      const q=this.knots[cursor];
      if(!q?.visible)break;
      const test=slideOver(q,old,p,after);
      if(test.dist>23)break;
      after=test.t;
    }
    return cursor;
  }
  rubber(cursor:number,p?:XY){
    const a=this.knots[cursor-1];
    const valid=!!p&&!!a?.visible&&cursor<this.series.n;
    show(this.trail,valid);
    if(p&&valid)segment(this.trail,a,p);
  }
  update(box:WindowBox,cursor:number,hint:boolean,hidden:boolean,sing=-1){
    if(!this.viewer.active||!this.knots.length)return;
    const {w,h,top,left,bottom,right}=box;
    const v=this.viewer,s=this.series;
    const hash=[w,h,top,left,bottom,right,v.az.toFixed(6),v.alt.toFixed(6),
      v.zoom.toFixed(5),cursor,+hint,+hidden,sing].join();
    if(hash===this.last)return;
    this.last=hash;
    const done=cursor>=s.n;
    const low=top+5,high=h-bottom-5;
    const margin=14;
    this.labels.length=0;
    this.u={x:(left+w-right)/2,y:(low+high)/2,w:w-left-right-6,h:high-low};
    for(const [i,k] of this.knots.entries()){
      const p=v.point(i);k.x=p.x;k.y=p.y;
      const canShow=i<s.n||done||v.index===0;
      const active=i<s.n||done;
      k.visible=canShow&&p.visible&&p.x>=left+margin&&p.x<w-right-margin&&
        p.y>=low+margin&&p.y<high-margin;
      const audible=sing===i;
      const node=k.node;
      show(node,k.visible&&!hidden);
      node.tabIndex=k.visible&&!hidden&&active?0:-1;
      node.disabled=!active;
      if(!k.visible||hidden)continue;
      node.classList.toggle("found",i<cursor);
      node.classList.toggle("echo",audible);
      node.classList.toggle("ambient",!active);
      node.classList.toggle("next",i===cursor&&hint&&!done);
      node.setAttribute("aria-pressed",String(i<cursor));
      node.style.transform=`translate3d(${p.x.toFixed(2)}px,${p.y.toFixed(2)}px,0)`;
      this.labels.push({x:p.x,y:p.y,w:24,h:24});
      k.tag.hidden=true;
    }
    this.strokes=this.edges.filter(({a,b})=>v.point(a).visible&&v.point(b).visible&&
      (done||a<s.n&&b<s.n||v.index===0));
    const order=this.knots.map((k,i)=>i).sort((a,b)=>{
      const score=(k:number)=>k===sing?8:k===cursor?6:k<s.n?2:0;
      return score(b)-score(a);
    });
    for(const i of order){
      const k=this.knots[i];
      if(!k.visible||!done&&i>=s.n||hidden)continue;
      const close=done&&v.index===3&&d2(this.knots[0],this.knots[2])<136**2&&i<s.n;
      if(close&&i!==(sing>=0&&sing<s.n?sing:1))continue;
      const label=close&&(sing<0||sing>=s.n)?"腰带三星":s.names[i];
      if(k.tag.textContent!==label)k.tag.textContent=label;
      this.label(k,i,w<490||h<444,i===cursor&&hint||sing===i);
    }
    for(const {a,b,line,when} of this.edges){
      const p=this.knots[a],q=this.knots[b];
      const visible=!hidden&&(when==="always"||when==="trail"&&b<cursor||when==="reveal"&&done);
      // Only connect two points on the front of the sphere. Coordinates
      // outside the safe rectangle are clipped by the field itself.
      const render=visible&&v.point(a).visible&&v.point(b).visible;
      show(line,render);
      if(render)segment(line,p,q);
    }
  }
  private label(k:Knot,i:number,compact:boolean,priority:boolean){
    const letters=k.tag.textContent!.length;
    const w=(compact?14:16)*letters+12,h=compact?20:25;
    const dx=w/2+(compact?14:20),dy=h/2+(compact?14:20);
    const s=k.x>this.u.x?-1:1;
    const up=this.viewer.index===2?i%2?-1:1:k.y>this.u.y?1:-1;
    for(const [x,y] of [[0,dy*up],[s*dx,0],[-s*dx,0],[0,-dy*up],[s*dx,dy*up],
      [s*dx,-dy*up],[-s*dx,dy*up],[-s*dx,-dy*up],
      [0,1.83*dy*up],[0,-1.83*dy*up],[s*1.6*dx,0],[-s*1.6*dx,0],
      [s*1.66*dx,dy*up],[-s*1.66*dx,dy*up],[s*1.66*dx,-dy*up],[-s*1.66*dx,-dy*up]]){
      const a:Rect={x:k.x+x,y:k.y+y,w,h};
      const inside=Math.abs(a.x-this.u.x)<(this.u.w-w)/2&&Math.abs(a.y-this.u.y)<(this.u.h-h)/2;
      if(inside&&!this.labels.some(q=>overlap(a,q))&&
         !this.strokes.some(e=>inkCrosses(a,this.knots[e.a],this.knots[e.b]))){
        this.labels.push(a);
        k.tag.hidden=false;k.tag.classList.toggle("call",priority);
        k.tag.style.transform=`translate(-50%,-50%) translate(${x}px,${y}px)`;
        break;
      }
    }
  }
}
