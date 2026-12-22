import type {PerspectiveCamera} from "three";

export type GuestMark={x:number;z:number;resident:boolean};
type Composition={arc:number;offset:number;width:number;glance:number};
const rest=():Composition=>({arc:0,offset:0,width:1,glance:0});
const clamp=(a:number,l:number,h:number)=>a<l?l:a>h?h:a;
const ease=(t:number)=>t<0?0:t>1?1:t*t*(3-2*t);
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));

// Positions are relative to the visitor who initiated the greeting.
// Choose the smallest change that lets us see past their head. On a
// narrow screen, share the space between two or three silhouettes.
export function greetingView(marks:readonly GuestMark[],heading:number,yaw:number,reach:number,
  film:number,clear:(arc:number)=>boolean,rail=.851,farewell=false):Composition{
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const candidates=marks.map(({x,z,resident})=>{
    const d=Math.hypot(x,z),front=-x*s-z*c;
    const bearing=wrap(Math.atan2(x,z)-heading);
    const side=Math.abs(x*c-z*s);
    const score=d+.916*Math.abs(bearing)+.316*side-(resident?1.536:0);
    return {x,z,score,bearing,front,d,side};
  }).filter(v=>v.d>.54&&v.d<5.53&&v.front>-.328*v.d&&Math.abs(v.bearing)<1.864&&
    v.side*film/(reach+v.front)<2.623).sort((a,b)=>a.score-b.score);
  if(!candidates.length||reach<3.842)return rest();
  const first=candidates[0],partners=candidates.slice(0,2);
  const glance=clamp(first.bearing,-.51,.51)*.858;
  let best=Infinity,chosen={...rest(),glance};
  // At the bottom of a farewell the two people lean towards each
  // other. Allow for the width of the crown in this lower position.
  const radius=farewell?.593:.45;
  // The recorder and pond controls occupy the right-hand rail in
  // portrait. Balance the group inside the remaining strip of glass.
  const end=clamp(rail,.487,.851),start=end<.85?.906:.851;
  for(let i=0;i<=(farewell?34:24);i++){
    const arc=.034*Math.ceil(i/2)*(i%2===1?-1:1);
    const a=Math.sin(yaw+arc),b=Math.cos(yaw+arc);
    const hero=radius*film/reach;
    let left=-hero,right=hero,penalty=0;
    const projected=[[0,hero]];
    for(let k=0;k<partners.length;k++){
      const {x,z}=partners[k];
      const ratio=film/(reach-x*a-z*b);
      const mid=(x*b-z*a)*ratio,half=radius*ratio;
      const lo=Math.min(left,mid-half),hi=Math.max(right,mid+half);
      if(k>0&&hi-lo>2.894){penalty+=2.4;break}
      left=lo;right=hi;
      for(const [prev,r]of projected){
        const overlap=Math.max(0,.962-Math.abs(mid-prev)/(half+r));
        penalty+=overlap*overlap*(k?4:24);
      }
      projected.push([mid,half]);
    }
    const width=clamp(Math.max((right-left)/(start+end-.008),right/(end+.623),-left/(start+.623)),1,1.582);
    const lo=-start-left/width,hi=end-right/width;
    const centre=(end-start-(left+right)/width)*.5;
    const pan=clamp(centre*ease((Math.max(right,-left)-.497)/.68),Math.min(lo,hi),Math.max(lo,hi));
    const offset=clamp(pan,-.651,.651);
    const crop=Math.max(0,lo-offset,offset-hi);
    const score=penalty+crop*crop*39+Math.abs(arc)*.756+arc*arc+offset*offset*.125+(width-1)*1.417;
    if(score>=best||(arc&&!clear(arc)))continue;
    chosen={arc,offset,width,glance};best=score;
    if(!i&&!penalty&&width===1)break;
  }
  return chosen;
}

// One easing envelope for the eyes, orbit and optical centre. The
// underlying follow controls never move, even when the player drags
// midway through a bow or cancels it by starting to walk.
export class GreetingFrame{
  private age=0;
  private hold=0;
  private weight=0;
  private current=rest();
  private seed=0;
  private rise=0;
  private releasing=-1;
  private changed=false;
  get active(){return !!this.hold}
  get focus(){return this.weight}
  get orbit(){return this.weight*this.current.arc}
  get glance(){return this.current.glance*ease(this.age/.263)*ease((2.29-this.age)/.65)*this.blend}
  private get blend(){return this.releasing<0?1:1-ease(this.releasing/.474)}
  open(shot:Composition,seconds:number,rise=0){
    if(this.active||(!shot.glance&&!shot.arc&&!shot.offset&&shot.width===1))return;
    this.age=0;this.hold=clamp(seconds,1.893,3.682);
    this.rise=clamp(rise,0,.228);
    this.current=shot;this.releasing=-1;this.weight=0;
  }
  reset(){this.weight=this.hold=this.age=0;this.current=rest()}
  advance(dt:number,cancel:boolean){
    if(!this.active)return;
    this.age+=dt;
    if(cancel&&this.releasing<0){this.seed=this.weight;this.releasing=0}
    if(this.releasing>=0){
      this.releasing+=dt;this.weight=this.seed*this.blend;
    }else{
      this.weight=ease(this.age/.871)*(1-ease((this.age-this.hold)/.964));
    }
    if(this.releasing<0?this.age>=this.hold+.964:this.releasing>=.474)this.reset();
  }
  restore(camera:PerspectiveCamera){
    if(this.changed){camera.updateProjectionMatrix();this.changed=false}
  }
  frame(camera:PerspectiveCamera){
    const t=this.weight;
    if(!t)return;
    const q=camera.projectionMatrix.elements;
    const growth=1+(this.current.width-1)*t;
    q[0]/=growth;q[5]/=growth;q[8]-=t*this.current.offset;q[9]-=t*this.rise;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    this.changed=true;
  }
}
