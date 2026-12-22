import {Studio,Model,white,gold,blue,pair} from "./studio";
import {finish as F} from "./patina";
import {crown,column,tie,spandrel,tieBeam} from "./canopy";
import {hanging} from "./hanging";
import {tau} from "./carver";
import {SIDE_ARCH_X,SIDE_ARCH_Z,ARCH_POSTS} from "../../world/worldLayout";

function flankingGate(g:Model){
  for(const z of ARCH_POSTS){
    const middle=Math.abs(z)<3;
    const head=middle?5.32:4.19;
    column(g,[z,.02,0],head+.27,.271);
    g.bevel(F.marble,[z,.121,0],.92,.224,1.32,.041);
    for(const s of pair){
      g.place([z,0,0],0,()=>{
        g.line(white,[[0,.957,.226],[0,.707,.421],[0,.582,.684],[0,.357,.741],[0,.221,.642]],
          [.121,.173,.157,.126,.182],F.marble,9,3);
        g.dome(white,[0,.287,.495],[.187,.323,.251],F.marble,9,6);
        g.cube(F.painted,[0,head-.351,.308],[.58,.695,.122],blue);
        g.panel(F.blueDragon,[0,head-.345,.374],.548,.548);
      },1,0,0,s<0);
    }
    spandrel(g,[z,3.387,0],0,.786);
    tieBeam(g,[z,head+.03,0],.818,.288,1.484);
    crown(g,[z,head+.307,0],1.599,2.19,.718,{flare:.18,ridge:.48,simple:true});
  }
  for(const s of pair){
    const xx=4.1*s;
    tieBeam(g,[xx,3.549,0],3.37,.397,.72,0,F.lotusBand);
    tieBeam(g,[xx,4.151,0],3.45,.263,.70);
    tieBeam(g,[xx,4.617,0],2.98,.25,.73,0,F.phoenixBand);
    for(const face of pair){
      for(let i=-1;i<=1;i++)tie(g,[xx+i*.77,4.69,.29*face],face<0?Math.PI:0,.688,false);
      g.panel(F.peony,[xx,3.902,.27*face],2.95,.288,face<0?Math.PI:0);
    }
    crown(g,[xx,5.169,0],3.569,2.249,.891,{flare:.259,ridge:1.07,simple:true});
    crown(g,[xx,4.322,0],2.864,1.99,.732,{flare:.16,ridge:.81,simple:true});
  }
  tieBeam(g,[0,3.605,0],5.163,.439,.91);
  tieBeam(g,[0,4.27,0],5.265,.434,.941,0,F.lotusBand);
  tieBeam(g,[0,5.16,0],5.172,.97,.873,0,F.phoenixBand);
  tieBeam(g,[0,5.75,0],5.416,.181,1.127);
  for(const sign of pair){
    for(let i=-3;i<=3;i++)tie(g,[i*.674,5.79,.38*sign],sign<0?Math.PI:0,.712,false);
    g.panel(F.blueDragon,[0,5.075,.523*sign],1.216,1.204,sign<0?Math.PI:0);
    for(const dx of pair){
      for(const x of [1.869,.713])
        g.cube(F.gilded,[x*dx,5.027,sign*.476],[.072,.964,.09],gold);
    }
  }
  crown(g,[0,6.382,0],6.49,2.987,1.313,{flare:.319,ridge:2.013,guards:true});
}
const leaf="#338355",deep="#175b55",amber="#e7a039",yellow="#ffcb64";
function southScreen(g:Model){
  for(const [y,h,w,d] of [[.117,.235,16.48,1.37],[.279,.116,16.35,1.21],[.37,.121,16.018,1.01],
      [.577,.326,15.813,.968],[.786,.148,16.104,1.12],[.917,.121,16.233,1.248]]){
    g.bevel(F.marble,[0,y,0],w,h,d,Math.min(h*.29,.052));
  }
  g.cube(F.enamel,[0,2.818,0],[15.86,3.776,.756],leaf);
  g.cube(F.enamel,[0,2.75,.378],[14.974,3.281,.222],amber);
  g.cube(F.enamel,[0,2.742,.492],[14.649,2.982,.053],deep);
  for(const y of [1.056,1.202,4.274,4.461,4.62]){
    g.cube(F.enamel,[0,y,.008],[y===4.62?16.156:15.918,.106,1.146],y===4.62?amber:yellow);
  }
  for(const s of pair){
    for(const x of [7.39,7.792])g.cube(F.enamel,[x*s,2.756,.441],[.133,3.432,.27],yellow);
    for(let i=0;i<16;i++){
      const x=(.231+.462*i)*s;
      g.cube(F.painted,[x,4.826,.349],[.178,.287,.451],leaf);
      g.cube(F.painted,[x,4.923,.439],[.272,.147,.342],yellow);
    }
    for(const sy of pair){
      for(const x of [6.986,3.145,3.644])g.cube(F.enamel,[x*s,2.743+1.194*sy,.532],[.287,.287,.057],yellow,0,0,Math.PI/4);
      // The long sides carry linked auspicious scrolls in yellow glaze.
      const yy=2.73+sy*1.101;
      g.line(amber,[[s*1.359,yy,.567],[s*1.677,yy-.12*sy,.576],[s*1.98,yy-.25*sy,.566],
        [s*2.395,yy-.142*sy,.56],[s*2.506,yy+.036*sy,.561],[s*2.411,yy+.131*sy,.56],[s*2.281,yy,.562]],
        [.016,.042,.052,.041,.046,.032,.009],F.painted,6,4);
    }
    const side=5.254*s;
    for(let i=-2;i<=2;i++){
      const x=side+i*.518;
      for(const y of [1.492,3.968])g.cube(F.painted,[x,y,.562],[.289,.253,.072],amber,0,0,.78);
    }
    // Matching lotuses in diamond-shaped side reserves.
    g.place([side,2.755,.53],0,()=>{
      for(const [w,d,hue] of [[1.774,.052,amber],[1.656,.069,deep]] as const)
        g.cube(F.enamel,[0,0,d],[w,w,d],hue,0,0,Math.PI/4);
      g.place([0,0,.119],0,()=>g.panel(F.lotus,[0,0,0],1.522,1.522,0,"#ffc559",.014),1,0,Math.PI/4);
    });
  }
  g.patch(64,9,"#ffbd50",F.dragon,(u,v)=>{
    const a=tau*u,x=Math.sin(a)*v,y=Math.cos(a)*v;
    return [x*1.347,2.741+y*1.347,.624+.172*(1-v*v),1,.5+x*.459,.5+y*.459];
  },true);
  for(const [r,d,hue] of [[1.369,.066,amber],[1.429,.029,leaf],[1.475,.025,yellow]] as const){
    g.torus(F.painted,[0,2.741,.617],r,d,hue,true,72,8);
  }
  for(let j=0;j<44;j++){
    const a=tau*j/44;
    g.dome(yellow,[Math.sin(a)*1.371,2.741+Math.cos(a)*1.371,.673],[.041,.041,.035],F.painted,6,4);
  }
  for(const side of pair)for(let i=0;i<5;i++){
    const x=side*(1.89+i*.303),y=2.67+Math.sin(i*.94)*.29;
    g.dome(amber,[x,y,.541],[.177,.155,.052],F.painted,9,6);
    g.torus(F.painted,[x,y,.585],.11,.023,yellow,true,12,5);
  }
  g.bevel(F.enamel,[0,5.033,0],16.192,.232,1.38,.05,leaf);
  crown(g,[0,5.235,0],16.899,2.032,1.018,{flare:.184,ridge:7.586,guards:true});
  g.cube(F.painted,[0,6.29,0],[14.969,.079,.181],deep);
}

export function entrance(studio:Studio){
  const screen=studio.shape("Glazed entrance screen",southScreen);
  studio.landmark(studio.copy("Yellow and green liuli",screen,[0,0,57.456],Math.PI),0,57,70);
  studio.floor.mark(0,57.456,16.27,1.29,1.66,.73,1,.87);
  const gate=studio.shape("Flanking paifang",flankingGate);
  for(const s of pair){
    const x=SIDE_ARCH_X*s,z=SIDE_ARCH_Z;
    studio.landmark(studio.copy("Flanking paifang",gate,[x,0,z],-s*Math.PI/2),x,z,73);
    studio.floor.mark(x,z,1.8,12.1,1.83,.217,.71,.21);
    for(const p of ARCH_POSTS)studio.floor.pier(x,z+p,.68);
    hanging(studio,"red",[[x,3.304,z-4.1,.748],[x,3.304,z+4.1,.748]]);
    hanging(studio,"bell",[[x-1.218*s,6.408,z-3.091,.64],[x-1.218*s,6.408,z+3.091,.64]]);
  }
  hanging(studio,"red",[[-5.15,4.14,37.5,.94],[5.15,4.14,37.5,.94],[-1.77,4.54,37.59,.84],[1.77,4.54,37.59,.84]]);
  hanging(studio,"bell",[[-3.834,7.421,38.861,.759],[3.834,7.421,38.861,.759]]);
}
