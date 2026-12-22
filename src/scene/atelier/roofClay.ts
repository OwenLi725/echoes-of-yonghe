import type {P} from "./carver";
import {pair,type Model} from "./studio";
import {finish as F} from "./patina";

// Amber glaze pools in recesses. Keep the exposed creases and raised ridges
// a little lighter so even an unlit profile reads against the sky.
export const ochre="#d58a26",wax="#e79c28",rim="#ffcb58",clay="#a75514",well="#643008",shade="#793607";
const face=F.ochreClay;
export function pebble(g:Model,c:string,p:P,r:P,lean=0){
  g.dome(c,p,r,face,g.simple?6:11,g.simple?4:7,lean,.391);
}
export function rope(g:Model,c:string,path:P[],radius:number|number[],n=7,detail=2){
  g.line(c,path,radius,face,n,detail);
}

// A folded quill, fin or gilded tongue of flame. Keep the hollow on the
// underside and roll the bright side over the longitudinal flute.
export function plume(g:Model,x:number,y:number,z:number,u:number,v:number,w:number,bend:number,breadth:number,c=wax){
  const n=g.simple?4:10,h=g.simple?3:9,len=Math.hypot(v,w)||1;
  const ny=w/len,nz=-v/len;
  g.patch(n,h,c,face,(t,r)=>{
    const a=2*Math.PI*t,bulge=Math.sin((.162+r*.837)*Math.PI)**.716;
    const thickness=breadth*(.041+bulge);
    const side=thickness*Math.cos(a)+bend*Math.sin(r*Math.PI);
    const depth=thickness*(.356+.117*Math.cos(4*a))*Math.sin(a);
    return [x+r*u+depth,y+r*v+side*ny,z+r*w+side*nz,
      .74+.191*r+.071*Math.cos(4*a)+.15*Math.sin(a)**6];
  },true,true);
}
export function saddle(g:Model){
  if(g.simple){
    g.cube(F.painted,[0,-.0445,0],[.329,.253,.68],ochre);
    return;
  }
  g.bevel(face,[0,-.073,0],.325,.195,.658,.028,ochre);
  g.bevel(face,[0,-.135,0],.368,.061,.699,.014,wax);
  g.bevel(face,[0,.019,0],.388,.063,.723,.026,wax);
  g.bevel(face,[0,.056,0],.337,.043,.66,.017,ochre);
  for(const s of pair){
    for(let i=-1;i<=1;i++){
      const z=i*.192;
      // A tiny moulded lotus panel on the shoe of each guardian.
      rope(g,rim,[[.171*s,.026,z-.071],[.177*s,.08,z],[.171*s,.026,z+.071]],[.004,.021,.004]);
      const x=.164*s;
      rope(g,rim,[[x,-.091,z-.069],[x,-.063,z-.035],[x,-.035,z],
        [x,-.063,z+.035],[x,-.091,z+.069]],[.004,.009,.011,.009,.004],6);
      g.dome(wax,[x,-.073,z],[.014,.028,.021],face,7,5);
    }
  }
}

export function sight(g:Model,x:number,y:number,z:number,r=.036){
  if(g.simple){
    for(const s of pair)pebble(g,clay,[(x+.205*r)*s,y,z],[r*.722,r*.82,r*.82]);
    return;
  }
  for(const s of pair){
    pebble(g,shade,[x*s,y,z],[r*.67,r*1.14,r*1.18]);
    pebble(g,rim,[(x+.32*r)*s,y,z],[r*.689,r*.891,r*.895]);
    pebble(g,well,[(x+.91*r)*s,y+.087*r,z+.235*r],[r*.21,r*.56,r*.56]);
    pebble(g,"#fff2b0",[(x+1.084*r)*s,y+.317*r,z+.424*r],[r*.138,r*.207,r*.18]);
  }
}

export function feather(g:Model,s:number,x:number,y:number,z:number,r=1){
  const hue=F.ochreClay;
  g.place([s*x,y,z],0,()=>{
    g.dome(ochre,[0,0,-.104],[.052,.096,.191],hue,11,6);
    if(g.simple){
      plume(g,0,0,-.11,.005,.16,-.267,-.048,.079);
      return;
    }
    for(let i=0;i<6;i++){
      const y=.038-i*.019,z=-.037+.007*i;
      plume(g,.019+.003*i,y,z,.044,.222-i*.048,-.409+.035*i,.073-.006*i,.041-.002*i,i%2 ? wax:rim);
    }
    rope(g,rim,[[.045,.066,.005],[.065,.024,-.062],[.069,.03,-.155],[.04,.132,-.276]],
      [.015,.027,.02,.004]);
    for(let j=0;j<2;j++)for(let i=0;i<3;i++){
      const p=[.048+j*.012,-.026-j*.026+.013*i,.038-.074*i] as P;
      g.dome(i%2?ochre:wax,p,[.026,.03,.063],hue,9,6);
    }
  },r,0,0,s<0);
}

// A bird perches at the lip of the eave with a robed rider looking out
// over the court. The next bird, a phoenix, spreads its crest and long tail.
export function bird(g:Model,guide:boolean){
  const h=guide ? .457 : .556;
  pebble(g,wax,[0,.297,0],[.135,.164,.263]);
  rope(g,wax,[[0,.289,.089],[0,.336,.186],[0,h-.008,.257],[0,h+.053,.309]],[.124,.126,.069,.056],9,3);
  pebble(g,wax,[0,h+.058,.323],[.073,.089,.092]);
  rope(g,clay,[[0,h+.057,.375],[0,h+.044,.442],[0,h+.012,.49]],[.048,.029,.003]);
  sight(g,.068,h+.073,.351,.019);
  for(const s of pair){
    rope(g,ochre,[[s*.069,.242,.085],[s*.079,.109,.067],[s*.079,.087,.162]],[.05,.031,.023]);
    feather(g,s,.124,.317,.113,guide ? .92 : 1.04);
  }
  if(!guide){
    rope(g,rim,[[0,h+.114,.322],[0,h+.182,.294],[0,h+.237,.181],[0,h+.315,.187]],[.043,.031,.024,.002]);
    for(const s of pair){
      plume(g,.028*s,h+.073,.312,.045*s,.138,-.239,.031,.027);
      if(!g.simple){
        plume(g,.046*s,h+.064,.28,.046*s,.035,-.229,.045,.02,rim);
        plume(g,s*.071,.41,.178,s*.039,.086,-.136,-.038,.036,ochre);
      }
    }
  }
  for(const s of pair){
    const l=guide ? .286 : .516;
    rope(g,ochre,[[.033*s,.308,-.124],[.053*s,.388,-.255],[.046*s,.323+l*.61,-.424],[.028*s,.319+l,-.415],[.008*s,.324+l,-.352]],
      [.061,.072,.054,.027,.006],8,3);
    if(!g.simple){
      plume(g,.067*s,.349,-.172,.028*s,l*.834,-.363,.045,.05);
      rope(g,rim,[[s*.096,.352,-.22],[s*.112,.425,-.323],[s*.086,.322+l*.66,-.421],[s*.051,.306+l,-.429]],[.014,.024,.017,.002]);
    }
  }
  if(!guide)return;
  g.loft(ochre,[[.21,.223,.181,0,-.016],[.269,.207,.169],[.395,.143,.115],[.511,.114,.092],[.644,.135,.093],[.693,.084,.08]],face,14,.017);
  pebble(g,rim,[0,.759,.031],[.081,.102,.087]);
  pebble(g,wax,[0,.841,.012],[.107,.046,.128]);
  g.turned(face,[0,.853,0],[[0,.082],[.081,.081],[.102,.044],[.105,.001]],ochre,15);
  if(!g.simple){
    g.torus(face,[0,.899,0],.081,.009,rim,false,19);
    g.dome(rim,[0,.963,-.01],[.018,.027,.018],face,10,7);
    g.torus(face,[0,.463,0],.117,.012,rim,false,19);
  }
  for(const s of pair){
    rope(g,wax,[[.106*s,.637,.032],[.122*s,.575,.071],[.079*s,.557,.135],[.042*s,.604,.155]],[.051,.077,.068,.046]);
    if(g.simple)continue;
    rope(g,rim,[[.074*s,.664,.016],[.064*s,.616,.086],[s*-.043,.561,.087]],[.016,.025,.009]);
    rope(g,wax,[[.111*s,.426,.001],[.162*s,.393,.104],[.195*s,.246,.048],[.185*s,.161,.076]],[.044,.053,.042,.026]);
    pebble(g,clay,[.183*s,.137,.107],[.033,.037,.069]);
    pebble(g,rim,[.034*s,.606,.172],[.033,.041,.035]);
    rope(g,shade,[[.064*s,.797,.076],[.033*s,.807,.102],[.012*s,.797,.115]],[.004,.011,.004]);
    pebble(g,well,[.034*s,.781,.109],[.016,.007,.006]);
    rope(g,ochre,[[.016*s,.739,.119],[.051*s,.726,.098],[.063*s,.704,.075]],[.009,.013,.004]);
    rope(g,clay,[[.072*s,.835,-.026],[.107*s,.821,-.068],[.129*s,.779,-.106],[.105*s,.718,-.162]],[.017,.023,.032,.003]);
  }
  if(g.simple)return;
  pebble(g,wax,[0,.762,.113],[.012,.025,.016]);
  rope(g,ochre,[[0,.701,.08],[0,.66,.117],[0,.618,.161],[0,.609,.195]],[.048,.034,.021,.006]);
  g.torus(face,[0,.855,.013],.082,.012,rim);
  pebble(g,rim,[0,.967,0],[.023,.024,.023]);
}
