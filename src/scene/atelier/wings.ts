import * as T from "three";
import type {PainterlyAtmosphereUniforms} from '../celShaders';
import {Carver,tau,type P} from './carver';

const alabaster="#fcf6e8",slate="#4f6078",pale="#bec9d1",ink="#22222e",blush="#c76d54";
const pair=[-1,1] as const;
function feather(g:Carver,hue:string,p:P,q:P,width:number,angle=0,fine=false){
  const [dx,dy,dz]=[q[0]-p[0],q[1]-p[1],q[2]-p[2]];
  const length=Math.hypot(dx,dz);
  const reach=Math.cos(angle)*width,dr=Math.sin(angle)*width;
  g.patch(fine?6:4,6,hue,0,(u,v)=>{
    const t=(u-.5)*2,s=.04+Math.pow(Math.sin(Math.PI*v),.56)*(.69+.57*v);
    const w=s*t*reach;
    return [p[0]+dx*v+w*dz/length,
      p[1]+dy*v+dr*t*s+width*.224*(1-t*t)*s,
      p[2]+dz*v-w*dx/length,.76+.23*v+.11*(1-Math.abs(t))];
  },false,false,[2,3]);
}

export function doves(){
  // Each distant feather shares the full feather's edges, centre ridge
  // and primary colours. The wing and its hand always use the same pose.
  const piece=()=>new Carver(false,false,[]);
  const g=piece();
  g.dome('#d2d5d9',[0,.142,-.011],[.118,.108,.196],0,16,9);
  g.dome('#e6e2d8',[0,.143,.092],[.101,.102,.101],0,12,8);
  g.loft('#516880',[[.149,.079,.081,0,.093],[.177,.094,.083,0,.082],[.221,.082,.079,0,.093],
    [.259,.059,.055,0,.106],[.272,.039,.042,0,.105]],0,16);
  g.loft('#236769',[[.184,.094,.087,0,.086],[.201,.092,.09,0,.087],[.222,.086,.084,0,.091]],0,16);
  g.loft('#746180',[[.224,.083,.079,0,.093],[.243,.072,.07,0,.102]],0,16);
  const feet=new Carver();
  for(const s of pair){
    const x=.042*s;
    feet.line(blush,[[x,.105,-.013],[x,.065,.002],[x,.04,-.019],[x,.016,.01]],.008,0,5);
    for(let j=-1;j<=1;j++)feet.line('#ba6755',[[x,.013,.009],[x+j*.016,.012,.038],[x+j*.024,.006,.06-.01*Math.abs(j)]],[.007,.005,.002],0,4);
  }
  for(let j=-4;j<=4;j++){
    feather(g,Math.abs(j)===4?alabaster:j%2?slate:'#667698',[j*.007,.164,-.093],
      [j*.026,.177-.002*j*j,-.359+j*j*.0023],.026,.18);
  }
  const h=piece();
  h.dome('#788c9c',[0,.093,.048],[.082,.092,.091],0,16,9);
  h.dome('#596c82',[0,.057,.026],[.073,.087,.070],0,14,7);
  h.line('#584d4c',[[0,.076,.109],[0,.066,.155],[0,.049,.193]],[.025,.022,.003],0,8,2);
  h.dome('#fff2dc',[0,.09,.141],[.019,.014,.02],0,9,5);
  for(const s of pair){
    h.dome('#d69b5a',[s*.061,.106,.105],[.021,.023,.02],0,10,6);
    h.dome(ink,[s*.068,.108,.112],[.016,.018,.015],0,10,6);
    h.dome('#ffffff',[s*.079,.115,.119],[.005,.005,.005],0,7,4);
  }
  const wing=piece(),tips=piece();
  wing.dome(pale,[.086,0,-.043],[.108,.046,.125],0,12,6,.042);
  // The rounded secondaries stay attached to the elbow. The stiffer
  // primaries fan in a separate plane that bends about the carpal joint.
  for(let j=0;j<10;j++){
    const u=j/9;
    feather(wing,j%2?"#acb4c9":"#8d9fb3",[.017+.123*u,.008,.018+.021*u],
      [.033+.183*u,.011+.019*Math.sin(u*Math.PI),-.233+.041*u*u],.032);
    feather(wing,"#44516c",[.018+.122*u,.017,.034],[.049+.146*u,.022,-.164+.024*u],.03);
    feather(wing,pale,[.012+.114*u,.031,.048],[.036+.168*u,.042,-.125+.027*u],.028);
    feather(wing,"#60738c",[.016+.104*u,.043,.055],[.044+.132*u,.045,-.077+.017*u],.026);
  }
  for(let j=0;j<10;j++){
    const u=j/9;
    feather(tips,j>6?"#344463":j%2?"#687995":"#5c7092",
      [-.042+.093*u,.003,.003+.036*u],[.027+.242*Math.sin(u*1.42),.025*Math.sin(u*2.3),-.238+.216*u*u],.028,.135,true);
    feather(tips,j%2?"#9fadc1":"#b2bdcb",[-.048+.083*u,.012,.012+.022*u],
      [.039+.166*Math.sin(u*1.42),.035,-.127+.137*u*u],.026,.057);
  }
  wing.line('#e1e3df',[[.004,0,.053],[.071,.018,.066],[.137,.015,.071],[.175,.012,.059]],[.026,.026,.018,.014],0,7);
  tips.line('#dce1e8',[[-.021,.015,.051],[.052,.026,.038],[.127,.026,.028],[.241,.017,-.009]],[.019,.024,.016,.003],0,7);
  const grades=(part:Carver)=>{
    const full=part.geometry(),far=new T.BufferGeometry();
    for(const key of ["position","color","normal"])far.setAttribute(key,full.getAttribute(key));
    far.setIndex(part.distanceIndex!);
    return {full,far};
  };
  return {body:grades(g),head:grades(h),wing:grades(wing),tips:grades(tips),
    feet:feet.geometry().translate(0,-.105,.013)};
}

export class WhiteCraneRig {
  readonly group=new T.Group();
  private readonly mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.79,emissive:'#35261b'});
  private readonly shapes:T.BufferGeometry[]=[];
  private readonly wings:T.Mesh[]=[];
  private readonly tips:T.Mesh[]=[];
  constructor(_atmosphere:PainterlyAtmosphereUniforms){
    const add=(g:Carver,parent:T.Object3D=this.group)=>{
      const shape=g.geometry();this.shapes.push(shape);
      const m=new T.Mesh(shape,this.mat);m.castShadow=true;parent.add(m);return m;
    }
    const body=new Carver();
    body.dome(alabaster,[0,.021,-.021],[.214,.164,.542],0,22,12);
    body.line(alabaster,[[0,0,.253],[0,.054,.463],[0,.1,.641],[0,.142,.795],[0,.181,.956]],
      [.139,.086,.056,.048,.041],0,13,4);
    body.line('#27262c',[[0,.05,.476],[0,.087,.668],[0,.124,.821],[0,.168,.974],[0,.207,1.12]],
      [.055,.052,.047,.042,.059],0,12,4);
    body.dome(alabaster,[0,.226,1.065],[.074,.083,.129],0,16,10);
    body.dome('#c72f24',[0,.286,1.092],[.062,.03,.075],0,14,7);
    body.line('#bf9143',[[0,.203,1.14],[0,.201,1.214],[0,.196,1.459]],[.047,.031,.002],0,9,3);
    for(let j=-5;j<=5;j++){
      feather(body,j%2?'#edeee6':'#f9f6e9',[.015*j,.103,-.243],[.031*j,.013,-.686+.005*j*j],.052,0,true);
    }
    for(const s of pair){
      body.dome('#242536',[s*.064,.209,1.113],[.016,.016,.017],0,8,5);
      body.line('#282434',[[s*.049,-.021,-.298],[s*.077,-.049,-.622],[s*.091,-.047,-.896],[s*.09,-.056,-1.147]],
        [.029,.017,.024,.016],0,9,2);
      for(let i=-1;i<=1;i++)body.line('#362f37',[[s*.09,-.056,-1.14],[s*.091+i*.016,-.086,-1.247],[s*.096+i*.03,-.097,-1.332]],[.011,.009,.002],0,5);
      const a=new Carver(),b=new Carver();
      a.line('#f9f4e8',[[0,.035,.01],[s*.307,.068,.058],[s*.613,.011,.128]],[.122,.088,.051],0,15,3);
      for(let j=0;j<16;j++){
        const r=j/15;
        feather(a,j%2?'#f9f4e7':'#efede5',[s*r*.626,.014,.086*r],[s*(r*.716+.037),-.019,-.537+r*.241],.097,.21,true);
        feather(a,alabaster,[s*r*.644,.046,.168*r],[s*(r*.693+.051),.01,-.353+.222*r],.073,.22,true);
      }
      b.line('#f6f4ed',[[0,.011,0],[s*.334,0,.083],[s*.564,-.014,.077]],[.051,.037,.018],0,9,3);
      for(let j=0;j<15;j++){
        const r=j/14;
        feather(b,r>.44?ink:'#383841',[s*r*.511,.018,.066*r],
          [s*(.014+.924*r),-.039-.096*Math.sin(Math.PI*r),-.495+.163*r+.299*r*r],.103,.12,true);
        feather(b,alabaster,[s*r*.486,.024,.099*r],[s*(.117+.548*r),-.03,-.312+.293*r],.073,.174,true);
      }
      const upper=add(a);
      upper.position.set(s*.139,.028,.051);
      const tip=add(b,upper);
      tip.position.set(.594*s,.026,.124);
      this.wings.push(upper);this.tips.push(tip);
    }
    add(body);
  }
  animate(t:number){
    const motion=.55+.45*Math.cos(t*1.37);
    for(let i=0;i<2;i++){
      const s=pair[i];
      this.wings[i].rotation.z=s*(.126+Math.sin(t*5.73)*.487*motion);
      this.tips[i].rotation.z=s*(-.132+Math.sin(t*5.73-.87)*.486*motion);
      this.tips[i].rotation.y=s*(.032+Math.sin(t*5.73-.48)*.113*motion);
    }
  }
  dispose(){this.mat.dispose();for(const g of this.shapes)g.dispose()}
}
