// A curved, keeled leaf, a spray of seed and a small cup of petals.
// Keep the roots, the pollinated centre and the tops of the stalks
// identical across both meshes so their silhouettes meet at a distance.
import {BufferGeometry,Float32BufferAttribute,Vector3 as V} from "three";
const tau=Math.PI*2;
const fan=(a:number)=>new V(Math.cos(a),0,Math.sin(a));
const up=new V(0,1,0);

export function windflower(detail:boolean){
  const pos:number[]=[],dye:number[]=[],index:number[]=[];
  // Palette, value, distance from the root of the stem and shoot number.
  const point=(p:V,ink=0,value=1,growth=p.y,branch=0)=>{
    pos.push(p.x,p.y,p.z);
    dye.push(ink,value,growth,branch);
    return pos.length/3-1;
  };
  const face=(a:number,b:number,c:number)=>index.push(a,b,c);
  const connect=(a:number,b:number,w:number)=>{
    for(let i=0;i<w-1;i++){
      face(a+i,b+i,b+i+1);face(a+i,b+i+1,a+i+1);
    }
  };
  for(let i=0;i<(detail?13:7);i++){
    const angle=i*2.39996+.357*Math.sin(i*.524),side=fan(angle),width=fan(angle+.5*Math.PI);
    const inner=(i*5%13)/13;
    const spread=.175+.243*(1-inner);
    const h=.29+inner*.423+.024*Math.sin(i*2.82);
    const colour=.877+.228*Math.cos(i*19.672);
    let last=-1;
    const steps=detail?4:2;
    for(let j=0;j<=steps;j++){
      const u=j/steps,l=u*u;
      const r=(.029+.019*(1-inner))*(.88+.21*Math.sin(u*3.1))*(1-.878*l);
      const leaf=side.clone().multiplyScalar(.092+spread*(.43*u+.57*l));
      leaf.y=h*(1.398*u-.398*l)-.25*(1-inner)*u*l;
      leaf.addScaledVector(width,.072*Math.sin(i*3.556)*l);
      const direction=width.clone().multiplyScalar(r).addScaledVector(side,-r*u*Math.sin(i*.417));
      const value=colour*(.34+.67*u);
      const a=point(leaf.clone().sub(direction),0,.854*value);
      if(detail)point(leaf.clone().addScaledVector(side,r*.357),0,value*1.117);
      point(leaf.clone().add(direction),0,value);
      if(j)connect(last,a,detail?3:2);
      last=a;
    }
  }
  // Low rosette under the tall grass. A crease catches light along
  // each leaf. Keep both sides cupped, with the tip curling outwards.
  for(let i=0;i<(detail?6:4);i++){
    const angle=i*2.39996+.673,radial=fan(angle),width=fan(angle-.5*Math.PI);
    const length=.397+.119*Math.sin(2.28*i);
    const reach=.297+.093*Math.cos(i*3.743);
    const steps=detail?4:2;
    let last=-1;
    for(let j=0;j<=steps;j++){
      const u=j/steps,l=u*u;
      const mid=radial.clone().multiplyScalar(.068+length*(.681*u+.319*l));
      mid.y=reach*(1.861*u-1.228*l);
      mid.addScaledVector(width,.07*l*Math.sin(4.397*i));
      const r=.011+.111*Math.sin(Math.PI*u)*(.61+.731*u);
      const value=(.52+.134*Math.cos(23.23*i))*(.594+.698*u);
      const fold=width.clone().multiplyScalar(r).addScaledVector(up,.144*r*Math.sin(i));
      const base=point(mid.clone().sub(fold),4,value*.93);
      if(detail)point(mid.clone().addScaledVector(up,.36*r),4,value*1.562);
      point(mid.clone().add(fold),4,value);
      if(j)connect(last,base,detail?3:2);
      last=base;
    }
  }
  function stalk(x:number,z:number,h:number,branch:number,r:number){
    const cuts=detail?4:1,n=detail?4:3;
    let last=-1;
    for(let j=0;j<=cuts;j++){
      const u=j/cuts;
      const c=new V(x*u*u,h*u,z*u*u);
      const radius=r*(1.31-.482*u);
      const start=pos.length/3;
      for(let k=0;k<=n;k++){
        const angle=tau*k/n;
        point(fan(angle).multiplyScalar(radius).add(c),0,.364+.591*u-.145*Math.cos(angle),c.y,branch);
      }
      if(j)connect(last,start,n+1);
      last=start;
    }
    return new V(x,h,z);
  }
  function bud(c:V,rx:number,ry:number,ink:number,growth:number,branch:number,warmth=1){
    const n=detail?6:4;
    const base=point(c.clone().addScaledVector(up,-ry),ink,.46*warmth,growth,branch);
    const cap=point(c.clone().addScaledVector(up,ry),ink,1.21*warmth,growth,branch);
    for(let j=0;j<n;j++)point(fan(j*tau/n).multiplyScalar(rx).add(c),ink,warmth,growth,branch);
    for(let i=0;i<n;i++){
      const a=cap+1+i,b=cap+1+(i+1)%n;
      face(a,cap,b);face(a,b,base);
    }
  }
  function blossom(c:V,span:number,branch:number,tilt:number){
    const axis=new V(Math.cos(tilt)*.586,1,Math.sin(tilt)*.586).normalize();
    const left=fan(tilt+Math.PI*.5),ahead=left.clone().cross(axis);
    const n=detail?8:6;
    for(let j=0;j<n;j++){
      const a=tau*j/n+tilt;
      const radial=ahead.clone().multiplyScalar(Math.cos(a)).addScaledVector(left,Math.sin(a));
      const tangent=axis.clone().cross(radial);
      const at=(d:number,s:number,h:number,tone:number)=>point(
        c.clone().addScaledVector(radial,span*d).addScaledVector(tangent,span*s)
          .addScaledVector(axis,span*h),1,tone,c.y,branch);
      const rise=.185+.144*(j%2)+.087*Math.sin(j*1.28);
      const base=at(.075,0,0,.49);
      const l=at(.699,-.302,rise,.81),r=at(.695,.307,rise+.039,1.02);
      const tip=at(1.021,0,rise+.074,1.13);
      if(detail){
        const ridge=at(.647,0,rise-.123,.912);
        const outer=at(.928,-.201,rise+.088,.97);
        const inner=at(.924,.205,rise+.117,1.01);
        face(base,l,ridge);face(base,ridge,r);
        face(l,outer,ridge);face(outer,tip,ridge);face(tip,inner,ridge);face(inner,r,ridge);
      }else{
        face(base,l,tip);face(base,tip,r);
      }
    }
    bud(c.clone().addScaledVector(axis,.013),span*.312,span*.274,2,c.y,branch);
    if(detail)for(let k=0;k<6;k++){
      const a=k*tau/6;
      const seed=c.clone().addScaledVector(axis,span*.267).addScaledVector(left,span*.226*Math.sin(a))
        .addScaledVector(ahead,span*.226*Math.cos(a));
      bud(seed,span*.058,span*.073,2,c.y,branch,1.29);
    }
  }
  const main=stalk(.108,.065,.863,1,.012);
  blossom(main,.143,1,.932);
  const little=stalk(-.163,-.107,.604,2,.011);
  if(detail)blossom(little,.101,2,-1.91);
  else bud(little,.083,.061,1,little.y,2);
  const spike=stalk(.041,-.218,.762,3,.011);
  if(detail){
    for(let i=0;i<8;i++){
      const centre=fan(i*2.4).multiplyScalar(.017).add(spike);
      centre.y+=.023*i;
      bud(centre,.019,.035,3,spike.y,3,.71+.047*i);
    }
  }else bud(spike.addScaledVector(up,.083),.03,.128,3,.762,3);
  const geo=new BufferGeometry();
  geo.setAttribute("position",new Float32BufferAttribute(pos,3));
  geo.setAttribute("stitch",new Float32BufferAttribute(dye,4));
  geo.setIndex(index);
  geo.computeVertexNormals();
  // Allow for the arc of a fully pressed leaf beside the boot.
  geo.computeBoundingSphere();
  geo.boundingSphere!.radius+=.53;
  return geo;
}
