import {Matrix4,type BufferGeometry,type PerspectiveCamera,type SkinnedMesh} from "three";
import {ribArc,type Umbrella} from "./oilPaper";

// Each strip encloses a horizontal slice of the artwork in binding pose.
// Splitting at the centre prevents an empty corner of a broad box from
// lifting the name far above a turned cheek or the space between two buns.
type Piece={joint:number;boxes:number[][]};
const cuts=new WeakMap<BufferGeometry,Piece[]>();
function sections(g:BufferGeometry,cat:boolean){
  const found=cuts.get(g);
  if(found)return found;
  const {position:p,skinIndex:index,skinWeight:weight}=g.attributes;
  const regions=new Map<number,Map<number,number[]>>();
  const accepted=new Set(cat?[1,13,14,15,16]:[3,4,18,21,22,37,38,39,40]);
  const keep=(i:number,j:number)=>{
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const strip=Math.floor(y*(cat?22:14))*4+(x>0?1:0)+(z>(cat?.235:0)?2:0);
    let list=regions.get(j);
    if(!list){list=new Map();regions.set(j,list)}
    const a=list.get(strip);
    if(a){
      if(x<a[0])a[0]=x;if(y<a[1])a[1]=y;if(z<a[2])a[2]=z;
      if(x>a[3])a[3]=x;if(y>a[4])a[4]=y;if(z>a[5])a[5]=z;
    }else list.set(strip,[x,y,z,x,y,z]);
  };
  // There are at most two skin weights. The segment joining the two
  // transformed bounds also encloses their weighted combination.
  for(let i=0;i<index.count;i++){
    const a=index.getX(i),b=index.getY(i);
    if(!accepted.has(a)&&!accepted.has(b))continue;
    if(weight.getX(i)>0)keep(i,a);
    if(weight.getY(i)>0)keep(i,b);
  }
  const parts:Piece[]=[];
  for(const [joint,table] of regions)parts.push({joint,boxes:[...table.values()]});
  cuts.set(g,parts);
  return parts;
}

export type ScreenRect={x0:number;y0:number;x1:number;y1:number};
export type Plate={x:number;y:number;visible:boolean};
function reset(b:ScreenRect){
  b.x0=b.y0=Infinity;b.x1=b.y1=-Infinity;
}
const circle=Array.from({length:24},(_,i)=>[Math.cos(i*Math.PI/12),Math.sin(i*Math.PI/12)]);
type Pose={plate:Plate;head:ScreenRect;roof:ScreenRect};
const box=():ScreenRect=>({x0:0,x1:0,y0:0,y1:0});

export class Headroom{
  private readonly clip=new Matrix4();
  private readonly transform=new Matrix4();
  private readonly occupants=new WeakMap<SkinnedMesh,Pose>();
  private w=1;
  private h=1;
  readonly reserved:ScreenRect[]=[];
  begin(lens:PerspectiveCamera,width:number,height:number){
    this.clip.multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse);
    this.w=width*.5;this.h=height*.5;
    this.reserved.length=0;
  }
  private include(b:ScreenRect,x:number,y:number,z:number){
    const m=this.transform.elements;
    const d=m[3]*x+m[7]*y+m[11]*z+m[15];
    if(d<.202)return;
    const px=this.w*(1+(m[0]*x+m[4]*y+m[8]*z+m[12])/d);
    const py=this.h*(1-(m[1]*x+m[5]*y+m[9]*z+m[13])/d);
    if(px<b.x0)b.x0=px;if(px>b.x1)b.x1=px;
    if(py<b.y0)b.y0=py;if(py>b.y1)b.y1=py;
  }
  private cover(paper:Umbrella,b:ScreenRect){
    paper.mesh.updateWorldMatrix(true,false);
    this.transform.multiplyMatrices(this.clip,paper.mesh.matrixWorld);
    for(const t of [.18,.43,.69,.87,1]){
      const {y,r}=ribArc(t,paper.spread);
      for(const [x,z] of circle)this.include(b,(r+.019)*x,y+.023,(r+.019)*z);
    }
    this.include(b,0,2.053,0);
  }
  bounds(body:SkinnedMesh){return this.occupants.get(body)?.head}
  mark(body:SkinnedMesh,cat=false,paper?:Umbrella){
    let result=this.occupants.get(body);
    if(!result){
      result={head:box(),roof:box(),plate:{x:0,y:0,visible:false}};
      this.occupants.set(body,result);
    }
    const {head,roof,plate}=result;
    reset(head);reset(roof);
    const {bones,boneInverses}=body.skeleton;
    // The head is the common parent of the locks, ears and pendants.
    // Update its ancestry once, even for the more elaborate hairpins.
    bones[cat?1:3].updateWorldMatrix(true,true);
    for(const part of sections(body.geometry,cat)){
      const bone=bones[part.joint];
      // Neck vertices can share a weight with the upper torso.
      if(part.joint<(cat?1:3))bone.updateWorldMatrix(true,false);
      this.transform.multiplyMatrices(this.clip,bone.matrixWorld).multiply(boneInverses[part.joint]).multiply(body.bindMatrix);
      for(const b of part.boxes)for(let i=0;i<8;i++){
        this.include(head,b[i&1?3:0],b[i&2?4:1],b[i&4?5:2]);
      }
    }
    if(head.x1>0&&head.x0<this.w*2&&head.y1>0&&head.y0<this.h*2)this.reserved.push(head);
    if(paper?.mesh.visible&&paper.spread>.015){
      this.cover(paper,roof);
      if(roof.x1>0&&roof.x0<this.w*2&&roof.y1>0&&roof.y0<this.h*2)this.reserved.push(roof);
    }
    const x=plate.x=.5*(head.x0+head.x1);
    const y=plate.y=Math.min(head.y0,roof.y0)-11;
    plate.visible=x>21&&x<this.w*2-21&&y>65&&y<this.h*2-40;
    return plate;
  }
}


type Name={sx:number;sy:number;kind:string;focus?:boolean;reach?:number};
type Box={cx:number;cy:number;rect:ScreenRect};
type Marker=Box&{x:number;drop:number;short:boolean;flank?:{length:number;w:number;line:ScreenRect;side:number}};

// From a cat's height a passer-by's face can sit just above the ears.
// Put the name beside the cheek and lead the eye back to the whiskers.
// The anchor may breathe a little before the touch target has to move.
export class CatSign {
  private u=NaN;
  private v=NaN;
  private edge=0;
  place(head:ScreenRect,text:string,width:number,height:number,reserved:ScreenRect[],
    touches:(a:ScreenRect,b:ScreenRect,pad:number)=>boolean):Marker|undefined{
    const w=text.length===2?48:text.length>7?119:93;
    const h=24;
    const middle=(head.x0+head.x1)*.5;
    const preferred=middle<width*.5?-1:1;
    const y=.38*head.y0+.62*head.y1;
    for(const k of [preferred,-preferred]){
      const cheek=k===-1?head.x0:head.x1;
      const x=cheek+k*5;
      const ideal=cheek+k*(w*.5+14);
      const cx=k===this.edge&&Math.abs(ideal-this.u)<2.16?this.u:Math.round(ideal);
      if(cx-w*.5<13||cx+w*.5>width-13)continue;
      // When a face clears the label, let it ease back to the cheek.
      // Keep yielding immediately to an approaching face or fingertip.
      const dy=this.v-y;
      const ease=k===this.edge&&Math.abs(dy)<45&&Math.abs(dy)>4?
        Math.sign(dy)*(Math.abs(dy)-4):0;
      for(const lift of [ease,0,6,12,18,24,30,36,-6,-12,-18]){
        const ty=y+lift;
        const cy=k===this.edge&&Math.abs(ty-this.v)<2.16?this.v:Math.round(ty);
        const box={x0:cx-w*.5,y0:cy-h*.5,x1:cx+w*.5,y1:cy+h*.5};
        if(box.y0<78||box.y1>height-85||cy>head.y1+17||cy<head.y0)continue;
        if(reserved.some(r=>touches(box,r,4)))continue;
        const line={x0:Math.min(cx,x)-2,x1:Math.max(cx,x)+2,y0:cy-2,y1:cy+2};
        if(reserved.some(r=>touches(line,r,2)))continue;
        this.edge=k;this.u=cx;this.v=cy;
        const length=Math.abs(cx-x)-w*.5;
        return {cx,cy:box.y1,rect:box,x,short:false,drop:0,flank:{length,w,line,side:k}};
      }
    }
    this.edge=0;
    return;
  }
}

const offsets=[0,-.53,.53,-1,1] as const;
const tips=[0,-1,1] as const;
export function showName(
  c:Name,w:number,h:number,reserved:ScreenRect[],
  fit:(x:number,y:number,w:number,h:number)=>Box,
  touches:(a:ScreenRect,b:ScreenRect,pad:number)=>boolean,
){
  const post=c.kind==="station";
  const shift=post?0:Math.min(33,w*.317);
  const rise=post?74:c.focus?86:c.kind==="peer"?54:42;
  let best=Infinity,chosen:Marker|undefined;
  for(const factor of offsets){
    let y=c.sy;
    while(y>=c.sy-rise){
      const box=fit(c.sx+factor*shift,y,w,h);
      if(Math.abs(c.sx-box.cx)>shift+2&&!post)break;
      let next=box.cy;
      for(const r of reserved)if(touches(box.rect,r,6))next=Math.min(next,r.y0-7);
      if(next<box.cy){
        if(next>=y||next<76+h)break;
        y=next;
        continue;
      }
      if(box.cy>c.sy+1||box.cy<c.sy-rise)break;
      // Try the crown, then the left and right locks. If a shorter
      // walker passes in front of a taller companion, keep the moving
      // name readable with a small gold point above both silhouettes.
      for(const side of tips){
        if(side&&(!c.focus||!c.reach))break;
        const x=c.sx+side*(c.reach??0);
        if(!post&&Math.abs(x-box.cx)>w*.389)continue;
        const stem={x0:x-2,x1:x+2,y0:box.cy,y1:c.sy+6};
        const short=!post&&reserved.some(r=>touches(stem,r,2));
        if(short&&!c.focus)continue;
        const cost=c.sy-box.cy+.65*Math.abs(c.sx-box.cx)+Math.abs(x-c.sx)*.74+(short?150:0);
        if(cost<best){
          chosen={...box,x,short,drop:short?1:c.sy-box.cy+4};
          best=cost;
        }
        if(!short&&side===0)break;
      }
      break;
    }
    if(best<1||post)break;
  }
  return chosen;
}
