import {type Model,gold,pair,white} from "./studio";
import {type P,tau} from "./carver";
import {finish as F} from "./patina";

const warm="#fbe8b6",rim="#f8c46b",teal="#1f766a",oxblood="#973227";
const rafter=2.943;
const pi=Math.PI;

function bud(g:Model,y:number,r:number){
  g.turned(F.brass,[0,y,0],[
    [-.18*r,.46*r],[0,.84*r],[.18*r,.93*r],[.31*r,.73*r],[.43*r,.812*r],[.57*r,.54*r]
  ],warm,18);
  g.dome("#f1cf74",[0,y+1.07*r,0],[.634*r,.815*r,.634*r],F.gilded,14,9);
  if(g.simple)return;
  // Cup the centre bud in two overlapping rows of metal petals.
  for(let row=0;row<2;row++)for(let i=0;i<7;i++){
    const a=tau*(i+row*.5)/7;
    g.patch(6,7,row?gold:"#ffc86b",row?F.brass:F.gilded,(u,v)=>{
      const t=a+(u-.5)*1.354*(.19+.81*Math.sin(pi*(v*.921+.078)));
      const size=r*(.54+.26*Math.sin(v*pi)-.069*Math.cos(tau*u)-row*.122+.131*v*(1-row));
      return [size*Math.sin(t),y+r*(.384+row*.33+1.121*v-.085*Math.cos(tau*u)),size*Math.cos(t),.745+v*.268];
    });
  }
}

function roundel(g:Model){
  // Both faces of the openwork rail are finished. A round celadon stud
  // sits in a small frame of gilded petals between the paired scrolls.
  g.place([0,0,0],0,()=>g.drum(F.painted,[0,0,0],.104,.056,teal,20),1,pi/2);
  g.torus(F.lacquer,[0,0,0],.113,.029,white,true,28,8);
  for(const s of pair){
    g.torus(F.brass,[0,0,.026*s],.108,.0084,rim,true,28,6);
    g.dome(warm,[0,0,.038*s],[.021,.021,.015],F.gilded,12,6);
    if(g.simple)continue;
    for(let i=0;i<8;i++){
      const a=i/8*tau;
      g.patch(6,6,i%2?warm:"#b4e1b9",i%2?F.brass:F.painted,(u,v)=>{
        const leaf=Math.sin(pi*v);
        const t=a+(u-.5)*(.101+.577*leaf);
        const r=.0125+.078*v;
        return [r*Math.sin(t),r*Math.cos(t),s*(.026+.014*leaf*Math.sin(pi*u)+.003*leaf),.881+.155*leaf];
      },false,s<0);
    }
  }
}

export function pierRail(g:Model,s:number){
  g.place([s*1.726,.28,-.68],pi*.5,()=>{
    const n=4,dx=rafter/n;
    for(const [h,w,d] of [[.056,.059,.128],[.155,.083,.109],[.561,.059,.122],[.618,.076,.144]]){
      g.bevel(F.lacquer,[0,h,0],rafter,w,d,.012);
    }
    for(const h of [.172,.543,.628])for(const a of pair){
      g.bevel(F.brass,[0,h,a*(h>.59?.072:.054)],rafter-.117,.011,.008,.003,rim);
    }
    for(let i=0;i<n;i++){
      const x=-rafter*.5+dx*i;
      g.place([x,0,0],0,()=>{
        g.bevel(F.lacquer,[0,.352,0],.143,.717,.149,.01);
        g.bevel(F.painted,[0,.693,0],.166,.091,.168,.013,oxblood);
        for(const y of [.077,.219,.51,.685,.731])g.bevel(F.brass,[0,y,0],.157,.016,.156,.004,warm);
        g.drum(F.bronze,[0,.752,0],.084,.044,gold,12);
        bud(g,.78,.073);
        if(!g.simple)for(const d of pair){
          g.panel(F.lotusBand,[0,.37,d*.075],.064,.253,d<0?pi:0,gold);
        }
      });
      g.place([x+dx*.5,.356,0],0,()=>{
        roundel(g);
        for(const m of pair)for(const b of pair){
          const path:P[]=[[.101*m,.055*b,0],[.167*m,.153*b,0],[.241*m,.146*b,0],[.263*m,.083*b,0],
            [.229*m,.045*b,0],[.188*m,.068*b,0],[.202*m,.102*b,0]];
          g.line(oxblood,path,[.029,.025,.023,.023,.021,.019,.016],F.painted,7,3);
          if(!g.simple)for(const t of pair){
            const inlay=path.map(([px,py],j):P=>[px,py,t*(.0253-.00162*j)]);
            g.line(warm,inlay,.0037,F.brass,4,3);
          }
          g.dome(rim,[.202*m,.102*b,0],[.017,.017,.023],F.gilded,7,5);
          g.bevel(F.lacquer,[.274*m,.077*b,0],.066,.165,.086,.009);
        }
      });
    }
  });
}

export function lampStandard(g:Model){
  g.turned(F.marble,[0,0,0],[
    [-.009,.193],[.052,.193],[.069,.179],[.089,.179],[.099,.147],
    [.28,.126],[.316,.155],[.344,.161],[.362,.141],[.392,.139],[.405,.112]
  ],white,16);
  g.torus(F.slate,[0,.078,0],.179,.006,white,false,21);
  g.turned(F.lacquer,[0,0,0],[[.396,.092],[.56,.084],[1.84,.069],[2.537,.066]],white,18);
  for(const [h,r] of [[.414,.119],[.477,.093],[.672,.093],[1.957,.082],[2.101,.073],[2.321,.076],[2.518,.092]]){
    g.turned(F.brass,[0,h,0],[[-.021,r*.9],[-.016,r],[.012,r],[.031,r*.883]],gold,16);
  }
  g.turned(F.painted,[0,2.526,0],[[0,.087],[.032,.121],[.065,.104]],teal,20);
  bud(g,2.597,.102);
  g.bevel(F.lacquer,[0,2.42,-.271],.128,.126,.993,.018);
  g.bevel(F.brass,[0,2.371,-.272],.131,.016,.996,.005,warm);
  g.bevel(F.painted,[0,2.455,-.266],.127,.019,.986,.006,teal);
  for(const z of [.163,-.69])g.bevel(F.brass,[0,2.425,z],.138,.136,.037,.005,gold);
  g.dome("#d79d59",[0,2.413,-.738],[.089,.092,.116],F.painted,14,8);
  g.shaft(F.lacquer,[0,2.014,0],[0,2.4,-.413],.043);
  for(const s of pair){
    g.shaft(F.brass,[.041*s,2.01,0],[.041*s,2.397,-.415],.006,gold,6);
    g.dome(warm,[.072*s,2.419,0],[.019,.032,.032],F.brass,8,6);
    if(!g.simple){
      const curl:P[]=[[s*.023,2.171,-.194],[s*.023,2.276,-.198],[s*.023,2.325,-.147],
        [s*.023,2.315,-.088],[s*.023,2.27,-.093],[s*.023,2.266,-.141]];
      g.line(warm,curl,[.027,.023,.024,.021,.019,.014],F.gilded,8,3);
    }
  }
}
