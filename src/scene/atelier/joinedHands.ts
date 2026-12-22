import * as T from "three";
import type {AvatarPublicLook as Look,AvatarAction} from "../../types/sanctuary";
import type {PainterlyAtmosphereUniforms} from "../celShaders";
import {Carver,gradient,smooth,tau,type Section,type P} from "./carver";
import {SKIN,THREAD,GOLD,JEWEL,wardrobe} from "./wardrobe";
import {around,jewelTone,sequence} from "./bracelet";
import {skinPaint} from "./likeness";
import {selectDyes} from "./tailor";

const gold="#ffdb85",damson="#964125",ivory="#fff1cf";
const sides=[-1,1] as const;

// The centre seam is the contact plane. Width is the thickness of a
// hand. The index fingers and thumbs are closest to the eye.
function palm(g:Carver,s:number,look:Look){
  const base=skinPaint(look,undefined,false);
  const skin=gradient(base,damson,.076);
  const start=g.count;
  g.loft(skin,[
    [-.074,.027,.034,.079*s,.036],[-.041,.025,.034,.049*s,.019],
    [-.022,.023,.032,.038*s,.011],[-.005,.0223,.0317,.029*s,.005],
    [.011,.0212,.034,.023*s,.002],[.031,.0206,.04,.0212*s,.001],
    [.05,.0194,.042,.0204*s,0],[.069,.0179,.041,.019*s,.0005],
    [.078,.0158,.039,.0175*s,.001],
    [.088,.0125,.035,.0161*s,.001],[.094,.007,.032,.0151*s,.001],
    [.095,.0008,.023,.015*s,.002]
  ],SKIN,32);
  const tips=[.156,.167,.161,.14];
  for(let i=0;i<4;i++){
    const z=.0291-.0191*i,h=tips[i],r=[.0104,.0106,.00994,.00891][i];
    const low=.077-(i===3?.009:0);
    const line:Section[]=[];
    for(const [t,f,o] of [[0,1.04,.016],[.14,1.11,.0142],[.325,1.017,.0126],[.46,1.012,.0114],
      [.52,1.039,.01125],[.59,.98,.01078],[.734,.949,.01023],[.798,.983,.01004],
      [.874,.933,.00988],[.924,.862,.00949],[.958,.736,.00956],[.989,.426,.00946],[1,.009,.00942]]){
      const side=Math.max(r*f*.996,o);
      line.push([low+t*(h-low),r*f,r*.946*f,s*side,z+t*(.002-i*.00064)]);
    }
    g.loft(skin,line,SKIN,20);
    g.dome(gradient(skin,"#ffecdc",.222),[s*.0179,h-.0134,z+.0017],[.00187,.00758,.0061],SKIN,14,8);
  }
  // The thumb emerges from the heel in a separate plane. Only the pad
  // and the tip touch the opposite thumb.
  g.loft(skin,[
    [.004,.006,.006,.026*s,.008],[.015,.013,.017,.021*s,.017],
    [.029,.0157,.019,.019*s,.025],[.04,.0163,.0188,.0171*s,.031],
    [.048,.0159,.0157,.0162*s,.036],
    [.056,.0143,.014,.0153*s,.04],[.069,.0131,.0126,.014*s,.044],
    [.078,.0128,.012,.013*s,.046],[.085,.0123,.011,.0127*s,.047],
    [.093,.0119,.0103,.01195*s,.0476],[.099,.0106,.0096,.0123*s,.0481],
    [.103,.0071,.0067,.0124*s,.048],[.1049,.0038,.0035,.0123*s,.048],
    [.10545,.0001,.0001,.0123*s,.0478]
  ],SKIN,24);
  g.dome(gradient(base,"#ffead8",.27),[s*.0146,.0919,.0569],[.00725,.00845,.00199],SKIN,20,12,s*.036,.153);
  for(let i=start*3;i<g.positions.length;i+=3){
    const x=g.positions[i]*s,y=g.positions[i+1],z=g.positions[i+2];
    const cuff=1-smooth(-.049,.01,y);
    const seam=1-smooth(.001,.015,x);
    const inside=1-smooth(-.036,.026,z);
    const warmth=smooth(.118,.176,y);
    const under=smooth(.03,.044,z)*(1-smooth(.044,.074,y));
    const valley=.146*Math.abs(Math.sin(Math.PI*(z-.03)/.0191))**4*smooth(.034,.104,y);
    const joint=.068*Math.exp(-(((y-.114)/.004)**2))+.088*Math.exp(-(((y-.08)/.005)**2));
    const tendon=.156*Math.exp(-(((z-.028)/.0066)**2))*smooth(.086,.05,y)*smooth(.009,.027,y);
    const a=.37*seam+.404*cuff+.189*inside+.044*under+.094*(1-smooth(.016,.129,y))+valley+joint+tendon;
    g.tint[i]*=1-Math.min(.723,.736*a);
    g.tint[i+1]*=1-Math.min(.837,1.092*a+.122*warmth);
    g.tint[i+2]*=1-Math.min(.915,1.168*a+.113*warmth);
  }
}

function sleeve(g:Carver,s:number,look:Look){
  const p=selectDyes(look,undefined,false);
  const worn=s===-1&&look.braceletColor;
  const at=worn?.052:.029;
  // Cut across the diagonal of the forearm so a turned cuff has a
  // continuous circular rim even when viewed from under the thumb.
  const seam=(d:number,u:number,r:number):P=>{
    const a=u*tau,c=Math.cos(a),sn=Math.sin(a);
    const r0=r*(1+.014*Math.sin(5*a+.531)+.025*Math.sin(a*3-.78));
    return [s*(.023+d*.632+r0*sn*.769),-.003-d*.767+r0*(sn*.531+c*.327),.001+d*.423+r0*(c*.927-sn*.289)];
  };
  const strip=(a:number,b:number,ra:number,rb:number,color:string,kind=0)=>{
    g.patch(36,5,color,kind,(u,v)=>{
      const r=ra+(rb-ra)*v;
      const [x,y,z]=seam(a+(b-a)*v,u,r);
      return [x,y,z,.972-.14*Math.sin(tau*u*2.89)-.206*v,2*u,v*.98]
    },true,s>0);
  };
  strip(at,at+.011,.018,.039,p.lining);
  strip(at+.002,at+.016,.043,.046,ivory);
  strip(at,at+.002,.041,.043,ivory);
  strip(at+.001,at,.039,.041,ivory);
  strip(at+.004,at+.001,.021,.039,"#f0d6aa");
  strip(at+.006,at+.008,.0443,.0449,p.trim,THREAD);
  strip(at+.011,at+.018,.042,.059,p.lower);
  strip(at+.013,at+.045,.061,.066,p.cuff);
  strip(at+.045,.221,.066,.091,p.silk,p.print);
  strip(.221,.437,.091,.109,p.silk,p.print);
  for(let i=0;i<14;i++){
    const u=(i+.5)/14;
    const petal=(a:number,b:number):P=>seam(at+a,u+b,.067);
    for(const v of [-1,1]){
      g.line(gold,[petal(.032,.002*v),petal(.03,.008*v),petal(.033,.016*v),petal(.03,.027*v)],
        [.00112,.00116,.00101,.00025],THREAD,6,3);
    }
    g.dome(gold,petal(.031,0),[.00234,.00228,.00235],GOLD,10,6);
  }
  for(const [d,r,h,col] of [[.013,.061,.003,p.trim],[.022,.063,.0022,gold],
    [.04,.066,.0027,gold],[.049,.068,.0038,p.trim]] as const){
    strip(at+d,at+d+h,r+.00045,r+.00085,col,THREAD);
  }
  if(!worn)return;
  const {tone,thread}=jewelTone(worn);
  const atBead=(j:number)=>seam(.035,j/around,.038);
  g.line(thread,Array.from({length:around+1},(_,i)=>atBead(i)),.0026,THREAD,8);
  for(let i=0;i<around;i++){
    const {tint,rim}=sequence(tone,i),q=atBead(i);
    if(i===0){
      g.dome(gold,q,[.0113,.0107,.0083],GOLD,16,9);
      g.dome(worn,[q[0],q[1]+.002,q[2]+.0061],[.0079,.00685,.0038],JEWEL,18,10);
    }else {
      const r=i===1||i===around-1?.00561:.00632;
      g.dome(tint,q,[r,r,r],JEWEL,16,11);
    }
    if(rim===1)g.dome(gold,atBead(i+.49),[.003,.003,.003],GOLD,9,6);
  }
}

export function prayerHands(look:Look){
  const g=new Carver(true);
  for(const s of sides){
    const j=s<0?0:2;
    g.joint=(_x,y)=>[j,j+1,1-smooth(-.046,.012,y)];
    palm(g,s,look);
    g.joint=j+1;
    sleeve(g,s,look);
  }
  return g.geometry();
}

export class JoinedHands{
  readonly body:T.SkinnedMesh<T.BufferGeometry,T.MeshStandardMaterial>;
  private readonly joint=[new T.Bone(),new T.Bone(),new T.Bone(),new T.Bone()];
  private look:Look;
  constructor(look:Look,atm:PainterlyAtmosphereUniforms){
    const mood={value:new T.Vector4()},ground={value:new T.Vector4()};
    const mat=wardrobe(mood,{value:[new T.Vector4(),new T.Vector4()],ground},atm);
    this.look=look;
    this.body=new T.SkinnedMesh(prayerHands(look),mat);
    this.body.name="Joined palms";
    this.body.frustumCulled=false;
    this.body.add(...this.joint);
    this.body.updateMatrixWorld();
    this.body.bind(new T.Skeleton(this.joint));
    this.body.visible=false;
  }
  frame(cam:T.PerspectiveCamera,look:Look,act:AvatarAction,remaining:number,reduced:boolean,show:boolean){
    const bow=act==="bowing",body=this.body;
    body.visible=show&&(bow||act==="offering")&&remaining>0;
    if(!body.visible)return;
    if(look!==this.look){
      body.geometry.dispose();body.geometry=prayerHands(look);this.look=look;
    }
    const t=1-remaining/(bow?1.5:1.67);
    const join=reduced?1:smooth(.029,.288,t)*(1-smooth(.754,.962,t));
    const lift=reduced?1:smooth(0,.319,t)*(1-smooth(.711,1,t));
    const salute=bow&&!reduced?smooth(.253,.496,t)*(1-smooth(.571,.774,t)):0;
    const unit=Math.tan(cam.fov*Math.PI/360)/.648;
    body.scale.setScalar(unit*.881);
    body.position.copy(cam.position);
    body.quaternion.copy(cam.quaternion);
    body.translateZ(-.558);
    body.translateY(-unit*(.192+.362*(1-lift)-.016*salute));
    body.translateX(unit*.006*join);
    body.rotateY(.416*join);
    body.rotateX(-.129*join);
    body.rotateZ(.042*join);
    for(const s of sides){
      const i=s<0?0:2;
      const a=this.joint[i],b=this.joint[i+1],air=1-join;
      a.position.set(s*(.00029+air*.132),s*air*.016,0);
      b.position.copy(a.position);
      a.rotation.set(-.068-.173*salute-.419*air,s*air*.336,s*.226*air,"ZXY");
      b.rotation.set(-.052-.147*salute-.269*air,s*air*.371-.407*join,s*(.118*air+.138*join)-.037*join,"ZXY");
    }
  }
  dispose(){
    this.body.skeleton.dispose();
    this.body.geometry.dispose();
    this.body.material.dispose();
  }
}
