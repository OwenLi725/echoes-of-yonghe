import * as T from "three";
import {span,LUTE as p,type StringIndex,STRING_IDS} from "../../rituals/lute";
import {Model,Studio,gold,pair,white} from "./studio";
import {finish as F} from "./patina";
import {mix,tau,type P} from "./carver";
import {at} from "../bronzeSculpture";
import songs from "../../assets/palace/songwood.webp?inline";

const pi=Math.PI,ox="#54231a",gilt="#ffda86",umber="#261410",ivory="#fff1cb",jade="#428a81";
const shell=[
  [0,.001,.001],[.002,.032,.022],[.009,.066,.043],[.029,.113,.063],
  [.063,.158,.098],[.098,.184,.126],[.167,.219,.157],[.232,.227,.174],
  [.306,.225,.179],[.39,.21,.174],[.497,.169,.151],[.628,.108,.103],
  [.774,.068,.072],[.921,.046,.056],[1.104,.037,.051],[1.248,.035,.049]
];
function rosewood(g:Model){
  // The round back meets the thin soundboard at a bound edge. The
  // head bends away from the strings to make room for four tapered pegs.
  g.patch(28,69,"#ffcfab",F.rosewood,(u,v)=>{
    const y=1.243*v*v;
    return [(2*u-1)*at(shell,y),y,-.013-Math.sin(u*pi)**.51*at(shell,y,2)];
  });
  for(const side of pair){
    for(const [z,s,w] of [[-.023,1,.008],[-.011,.993,.007],[.001,.971,.0042],[.002,.916,.0021]]){
      const line:P[]=[];
      for(let i=0;i<=52;i++){
        const y=1.234*(i/52)**1.66;
        line.push([side*at(shell,y)*s,y,z]);
      }
      g.line(z<-.01?ivory:z<.002?gilt:umber,line,w,z===-.011||z===.002?F.rosewood:F.gilded,7,2);
    }
  }
  g.place([0,1.207,-.028],0,()=>{
    const curve=[[0,.034,.047,0],[.068,.036,.051,0],[.149,.038,.048,-.012],
      [.216,.039,.051,-.041],[.247,.054,.06,-.063],[.308,.069,.059,-.092],
      [.35,.056,.049,-.125],[.401,.037,.032,-.111],[.42,.001,.001,-.109]];
    g.loft(white,curve.map(([y,w,d,z])=>[y,w,d,0,z]),F.rosewood,20);
    g.place([0,.316,-.059],0,()=>{
      g.dome(gold,[0,0,0],[.061,.079,.018],F.gilded,18,9);
      g.dome(ox,[0,0,.008],[.052,.071,.012],F.rosewood,18,9);
      for(let j=0;j<8;j++){
        const a=tau*j/8;
        g.place([0,0,.023],0,()=>g.dome(white,[0,.03,0],[.009,.022,.004],F.glaze,9,5),1,0,a);
      }
      g.dome(jade,[0,0,.024],[.013,.016,.009],F.glaze,14,8);
    },1,-.438);
    for(let i=0;i<4;i++){
      const y=.065+i*.057,z=at(curve,y,3),s=i%2?1:-1;
      g.place([0,y,z],0,()=>{
        g.turned(F.rosewood,[0,0,0],[[-.043,.004],[-.04,.013],[.054,.012],[.071,.021],[.079,.013],
          [.092,.019],[.156,.029],[.162,.028],[.165,.013],[.17,.001]],white,14);
        for(const [a,r] of [[.044,.017],[.079,.017],[.098,.021],[.158,.032]])g.drum(F.glaze,[0,a,0],r,.005,ivory,12);
        for(let j=0;j<12;j++){
          const a=tau*j/12;
          g.shaft(F.walnut,[.018*Math.sin(a),.097,.018*Math.cos(a)],[.029*Math.sin(a),.155,.029*Math.cos(a)],.0027);
        }
      },1,0,-s*pi/2);
    }
  });
  g.bevel(F.glaze,[0,1.245,.027],.083,.021,.066,.005,ivory);
  for(const i of STRING_IDS){
    g.shaft(F.brass,[(i-1.5)*.019,1.25,.057],[i%2?.03:-.03,1.272+.057*i,-.017],.0019,ivory,6);
  }
  for(let note=1;note<=30;note++){
    const high=note<=6;
    const y=p.bridge+(p.nut-p.bridge)*2**(-note/12);
    const x=Math.max(.041,Math.min(at(shell,y)*.796,.116));
    const wood=high?F.rosewood:F.glaze;
    g.bevel(wood,[0,y,.019],x*2,high?.037:.009,.044,high?.007:.0028,high?white:"#c79154");
    g.bevel(F.glaze,[0,y,.042],x*2+.001,high?.0129:.007,.008,.002,high?ivory:"#fde3a8");
    if([5,7,12,17,19,24].includes(note)){
      for(const s of pair)g.dome(ivory,[s*x*.813,y+.014,.016],[.0047,.0047,.005],F.glaze,9,6);
    }
  }
  // Tapered string holder in a winged swallow silhouette.
  g.bevel(F.rosewood,[0,.161,.03],.203,.049,.066,.009);
  g.bevel(F.glaze,[0,.174,.058],.149,.014,.007,.002,ivory);
  for(const s of pair){
    g.place([s*.09,.164,.033],0,()=>{
      g.dome(gold,[s*.012,.003,0],[.032,.022,.028],F.gilded,13,9,s*.437);
      g.dome(ox,[s*.012,.007,.018],[.026,.017,.014],F.rosewood,12,8,s*.472);
      g.dome(jade,[s*.011,.005,.033],[.009,.009,.004],F.glaze,10,7);
    });
  }
  for(const i of STRING_IDS){
    const x=(i-1.5)*span(p.bridge);
    g.dome(umber,[x,.159,.065],[.0061,.0061,.003],F.painted,9,7);
    g.line(ivory,[[x,.159,.069],[x,.175,.073],[x,p.bridge,p.face]],.002,F.gilded,6);
  }
  g.bevel(F.rosewood,[0,-.078,-.031],.527,.052,.367,.011);
  g.bevel(F.gilded,[0,-.069,-.031],.531,.008,.371,.003);
  g.bevel(F.rosewood,[0,-.038,-.031],.496,.042,.329,.009);
  g.cube(F.walnut,[0,.438,-.205],[.083,.94,.074]);
  for(const s of pair){
    g.shaft(F.walnut,[s*.128,-.027,-.025],[s*.132,.023,.005],.022);
    g.shaft(F.rosewood,[s*.13,.028,-.161],[s*.13,.034,.043],.02);
    g.dome(gold,[s*.13,.042,.036],[.021,.032,.022],F.gilded,11,7);
    g.shaft(F.walnut,[s*.109,.788,-.009],[0,.803,-.192],.017);
    g.dome(gold,[s*.109,.788,-.009],[.023,.021,.023],F.gilded,11,7);
  }
}

export function pearLute(studio:Studio){
  const root=new T.Group();
  root.name="Yonghemen / four strings";
  root.position.set(p.x,p.y,p.z);root.rotation.y=pi*.5;
  studio.root.add(root);studio.limit(root,p.x,p.z,24);
  const g=new Model();rosewood(g);
  studio.mesh("Pear body, pegs and bridges",g,false,root).receiveShadow=false;
  const board=new Model();
  for(const neck of [false,true]){
    board.patch(16,neck?22:42,white,F.plain,(u,v)=>{
      const y=neck?mix(.409,p.nut,v):.409*v**1.283;
      const x=at(shell,y)*(2*u-1);
      const f=.973-.16*(u-.5)**2;
      return [x,y,.0026*Math.sin(pi*u),f,
        (neck?.75:.25)+x*1.064,neck?.491-.482*v:.496-.49*y/.409];
    });
  }
  const face=studio.track(board.geometry());
  const uv=face.getAttribute("surface");
  const coords=new Float32Array(uv.count*2);
  for(let j=0;j<uv.count;j++){coords[j*2]=uv.getX(j);coords[j*2+1]=uv.getY(j)}
  face.setAttribute("uv",new T.BufferAttribute(coords,2));
  const map=studio.painting(songs);
  map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.anisotropy=4;
  const paint=studio.track(new T.MeshBasicMaterial({map,vertexColors:true,color:0xffddaf,side:T.DoubleSide}));
  const soundboard=new T.Mesh(face,paint);soundboard.name="Crane inlay";root.add(soundboard);
  const wires=STRING_IDS.map(i=>{
    const x=i-1.5;
    const wire=new Model();
    const r=.003084-.000213*i;
    wire.patch(8,46,white,F.plain,(u,v)=>{
      const a=tau*u,y=mix(p.bridge,p.nut,v);
      return [x*span(y)+r*Math.cos(a),y,p.face+r*Math.sin(a),.23+.74*Math.max(0,-Math.cos(a)*.56+Math.sin(a)*.73)+.11*Math.sin(a)];
    },true);
    const tone=studio.track(new T.MeshBasicMaterial({color:0xfff6d4,vertexColors:true,side:T.DoubleSide}));
    const geo=studio.track(wire.geometry()),pos=geo.getAttribute("position");
    const object=new T.Mesh(geo,tone);object.name="Course "+(i+1);
    root.add(object);
    return {pos,base:pos.array.slice(),tone,age:4,force:0};
  });
  studio.onMove((time,air)=>{
    const day=1-.274*studio.workshop.afterglow;
    paint.color.setRGB(.978*day,.843*day,.683*day);
    const clock=time;
    for(const w of wires){
      const age=Math.max(0,clock-w.age);
      const force=w.force*Math.exp(-age*5.733);
      if(w.force<=0)continue;
      const amp=age>1.382?0:.0086*force*air;
      if(age>1.382)w.force=0;
      for(let j=0;j<w.pos.count;j++){
        const t=(w.base[3*j+1]-p.bridge)/(p.nut-p.bridge);
        const d=amp*Math.sin(pi*t)*(Math.cos(67.81*age)+.37*Math.sin(2*pi*t+92*age));
        w.pos.setX(j,w.base[3*j]+d);
      }
      w.pos.needsUpdate=true;
      w.tone.color.setRGB(.974+6.27*force,.922+3.938*force,.657+1.027*force);
    }
  });
  return (i:StringIndex,power:number,clock:number)=>{
    wires[i].age=clock;
    wires[i].force=power;
  };
}
