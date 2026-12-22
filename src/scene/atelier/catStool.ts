import * as T from "three";
import {Carver,tau,type Section,type P} from "./carver";

export const seatHeight=.681;

// A waist-high drum stool. The paw pads rest on the flat centre of a
// padded silk cover. The cinched edge sits outside the stance of the cat.
export function catStool(){
  const g=new Carver(),dark="#471912",cinnabar="#8e2717",wood="#642417",
    gold="#e7ad50",thread="#ffe2a0",wash="#d77d32",turquoise="#248678";
  const radial=(a:number,r:number,y:number):P=>[r*Math.sin(a),y,r*Math.cos(a)];
  const turned=(c:string,cross:[number,number][],kind=0,fold=0)=>
    g.loft(c,cross.map(([h,r])=>[h,r,r] as Section),kind,64,fold);
  const rim=(y:number,r:number,t:number,c:string)=>{
    g.patch(64,8,c,2,(u,v)=>{
      const l=tau*v;
      return radial(tau*u,r+t*Math.cos(l),y+t*Math.sin(l));
    },true);
  };
  turned(dark,[[.043,.254],[.041,.343],[.063,.363],[.092,.363],[.114,.351],[.115,.26],[.084,.25],[.043,.254]]);
  rim(.067,.362,.006,gold);rim(.099,.357,.008,cinnabar);
  for(let i=0;i<6;i++){
    const a=tau*(i+.5)/6;
    g.line(wood,[[.34,.062],[.351,.118],[.371,.21],[.376,.312],[.362,.411],[.33,.462]].map(([r,y])=>radial(a,r,y)),
      [.034,.028,.037,.031,.04,.038],0,10,3);
    g.line(wash,[radial(a,.381,.124),radial(a,.408,.239),radial(a,.409,.318),radial(a,.399,.403)],.0038,2,5,4);
    const [x,,z]=radial(a,.313,0);
    g.loft(wood,[[0,.043,.043,x,z],[.019,.046,.046,x,z],[.041,.053,.053,x,z],[.06,.052,.052,x,z]],0,12);
    g.dome(gold,radial(a,.376,.122),[.013,.012,.013],2,8,5);
    for(const s of [-1,1]){
      g.line(cinnabar,[radial(a,.368,.276),radial(a+s*.097,.367,.347),radial(a+s*.263,.348,.394),
        radial(a+s*.536,.343,.411)], [.022,.019,.016,.023],0,8,3);
      g.line(wash,[radial(a+s*.047,.365,.354),radial(a+s*.162,.365,.289),radial(a+s*.28,.365,.317),
        radial(a+s*.246,.365,.346),radial(a+s*.214,.365,.332)],.0094,2,6,4);
    }
  }
  turned(wood,[[.385,.24],[.388,.339],[.409,.381],[.424,.384],[.435,.368],[.472,.37],[.486,.409],[.509,.409],[.509,.005]]);
  rim(.409,.38,.006,gold);rim(.482,.401,.0062,wash);
  turned(cinnabar,[[.49,.21],[.502,.392],[.52,.422],[.549,.44],[.599,.448],[.633,.442],
    [.662,.411],[.675,.364],[seatHeight,.31],[seatHeight,.001]],1,.004);
  rim(.537,.436,.0057,thread);rim(.55,.442,.0046,gold);
  rim(.632,.441,.0073,gold);rim(.646,.431,.0032,thread);rim(.668,.396,.0062,wash);
  for(let j=0;j<18;j++){
    const a=tau*j/18;
    g.patch(16,5,j%2===1?turquoise:gold,2,(u,v)=>{
      const r=.033*v*(.8+.196*Math.cos(5*tau*u));
      return radial(a+Math.sin(tau*u)*r*1.99,.45+.006*(1-v),.592+r*Math.cos(tau*u));
    },true);
    g.dome(thread,radial(a,.453,.592),[.009,.009,.009],2,8,6);
    for(const s of [-1,1]){
      const q=a+s*.094;
      g.line(gold,[radial(q-s*.048,.452,.578),radial(q,.453,.596),radial(q+s*.023,.452,.606),
        radial(q+s*.034,.451,.59)],[.003,.006,.004,.001],2,5,3);
    }
  }
  const mesh=new T.Mesh(g.geometry(),new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.636}));
  mesh.castShadow=mesh.receiveShadow=true;
  mesh.name="Red lacquer drum stool";
  return mesh;
}
