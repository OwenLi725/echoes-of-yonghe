import * as T from "three";
const V=T.Vector3,tau=2*Math.PI;

type Tip={at:T.Vector3,angle:number};

// The same terminal knots that carry the summer sprays support a fine
// tracery of bare winter twigs. The willow's leaders fall back down under
// their own weight. Ginkgo shoots fork upwards along the older limbs.
export function winterTwigs(tips:readonly Tip[],willow:boolean){
  const pos:number[]=[],normal:number[]=[],uv:number[]=[],color:number[]=[],idx:number[]=[],far:number[]=[];
  const side=new V(),up=new V(),along=new V(),north=new V(0,0,1);
  const sway:number[]=[];
  let height=0;
  let seed=willow?851:437;
  const roll=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  function shoot(points:T.Vector3[],r:number,leader:boolean){
    const start=pos.length/3;
    for(let i=0;i<points.length;i++){
      const p=points[i],u=i/(points.length-1);
      along.subVectors(points[Math.min(points.length-1,i+1)],points[Math.max(i-1,0)]).normalize();
      side.crossVectors(along,north).normalize();
      up.crossVectors(along,side);
      for(let j=0;j<3;j++){
        const a=j*tau/3,co=Math.cos(a),si=Math.sin(a);
        const x=side.x*co+up.x*si,y=side.y*co+up.y*si,z=side.z*co+up.z*si;
        const thickness=r*(1-.84*u);
        pos.push(p.x+thickness*x,p.y+thickness*y,p.z+thickness*z);
        normal.push(x,y,z);
        uv.push(.011+.139*j,.485-.421*u);
        color.push(1.47,1.21,1.02);
        if(willow)sway.push(Math.max(0,height-p.y));
        if(!i)continue;
        const b=start+i*3+j,c=start+i*3+(j+1)%3;
        idx.push(b-3,c-3,b,c-3,c,b);
        if(leader)far.push(b-3,c-3,b,c-3,c,b);
      }
    }
  }
  const move=(p:T.Vector3,a:number,d:number,h:number)=>new V(p.x+Math.sin(a)*d,p.y+h,p.z+Math.cos(a)*d);
  for(const {at,angle} of tips){
    if(willow){
      // The short forks share exactly the same weight as their parent at
      // the join. Keep the low sweeps in the crown, above the visitor's
      // sight line, even at the low side of the water.
      height=at.y;
      for(let k=-2;k<=2;k++){
        if(k===1&&roll()<.78)continue;
        const a=angle+k*.54+(roll()-.5)*.51,r=.53+roll()*.71;
        const b=move(at,a,.364*r,.1+roll()*.18);
        const c=move(b,a+(roll()-.5)*.493,.35*r,-.205-roll()*.103);
        const d=Math.min(Math.max(.24,c.y-3.32),1.31+roll()*3.04)*(.714+.286*roll());
        const breeze=(roll()-.5)*.74;
        const hang=(p:T.Vector3,step:number,dir:number,reach:number)=>{
          const v=move(p,dir,reach,-d*step);
          v.x+=step*d*(breeze+.167);
          v.z+=step*d*(breeze*.5-.062);
          return v;
        };
        const e=hang(c,.16,a+.1,.162*r);
        const f=hang(e,.302,a-.6,.095*r);
        const g=hang(f,.294,a-1.42,.09*r);
        const tip=hang(g,.244,a-1.12,.154*r);
        shoot([at,b,c,e,f,g,tip],.019,k%2===0);
        const dir=a+.53+roll()*.91;
        const fork=hang(e,.211,dir,.185+.09*roll());
        const bud=hang(fork,.157+roll()*.177,dir+.812,.113);
        shoot([e,fork,bud,hang(bud,.06+roll()*.155,dir+1.231,.05)],.011,false);
        const start=k%2?f:g;
        shoot([start,hang(start,.093+roll()*.092,a-2.207,.117)],.007,false);
      }
    }else{
      for(let k=-1;k<2;k++){
        const a=angle+k*.957+(roll()-.5)*.64,reach=.68+roll()*.671;
        const rise=.63+roll()*.75;
        const b=move(at,a,.43*reach,.437*rise);
        const c=move(b,a+k*.36,.32*reach,.26*rise);
        const d=move(c,a-k*.78,.24*reach,.39*rise);
        shoot([at,b,c,d],.026,k===0||roll()<.33);
        for(const s of [-1,1]){
          const j=s<0?b:c,dir=a+s*(.72+roll()*.59);
          const bud=move(j,dir,.287,.17+roll()*.138);
          shoot([j,bud,move(bud,dir+.52,.231,.18+roll()*.245)],.016,false);
          shoot([bud,move(bud,dir-1.34,.18,.223)],.009,false);
        }
      }
    }
  }
  const shape=new T.BufferGeometry(),small=new T.BufferGeometry();
  for(const [key,arr] of Object.entries({position:pos,normal,uv,color})){
    const buffer=new T.Float32BufferAttribute(arr,key==="uv"?2:3);
    shape.setAttribute(key,buffer);small.setAttribute(key,buffer);
  }
  if(willow){
    const trail=new T.Float32BufferAttribute(sway,1);
    shape.setAttribute("trail",trail);
    small.setAttribute("trail",trail);
  }
  shape.setIndex(idx);small.setIndex(far);
  return {shape,small};
}
