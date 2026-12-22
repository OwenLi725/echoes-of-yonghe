import type {Model} from "./studio";
import {pair} from "./studio";
import {finish as F} from "./patina";
import {type P,mix,tau} from "./carver";
import {clay,wax,rim,ochre,well,rope,pebble} from "./roofClay";

// One unit is the pitch of two consecutive ribs. Both the medallion
// and the pan face out along +Z and sit astride the edge of the roof.
const glaze=F.ochreClay;
const amber="#c87d23",honey="#ffc04c",brown="#974212";
const centre=-.111;

export function terminal(g:Model,kind:"eave"|"drip"){
  if(kind==="drip"){pan(g);return}
  // Draw the overlap of the last cylindrical tile back into the fired
  // surface. A compressed rear course disappears below the upper one.
  g.patch(g.simple?5:12,g.simple?1:6,ochre,glaze,(u,v)=>{
    const a=Math.PI*u;
    const h=Math.sin(a);
    return [-.259*Math.cos(a),-.065-.138*v+.223*h*(1-v*v),.249-1.228*v,
      (.487+.528*h)*(.941+.073*Math.sin(v*Math.PI))];
  });
  const steps=g.simple?
    [[.001,-.078,.51],[.263,-.078,.51],[.283,.292,.82],[.216,.336,1.117],[.118,.32,.76],[0,.329,.84]]:
    [[.001,-.149,.49],[.242,-.149,.49],[.266,.072,.77],[.247,.166,.72],[.271,.22,.93],
     [.293,.246,.81],[.298,.287,.88],[.284,.326,1.17],[.263,.347,1.3],
     [.242,.344,1.194],[.225,.319,.8],[.214,.289,.478],[.201,.309,.91],
     [.188,.312,1.042],[.18,.284,.469],[.134,.281,.415],[0,.277,.476]];
  g.patch(g.simple?10:32,steps.length-1,g.simple?"#f7b348":"#fdb543",glaze,(u,v,i,j)=>{
    const [r,z,cavity]=steps[j],a=tau*u;
    return [r*Math.cos(a),centre+r*Math.sin(a),z,cavity*(.879+.132*Math.sin(a))];
  },true);
  if(g.simple)return;
  // A single coiled dragon turns back to the pearl. The crest, legs
  // and tassels are smaller than the lip and stay below its high point.
  const path:P[]=[],radii:number[]=[];
  for(let i=0;i<23;i++){
    const t=i/22,a=-.459+5.413*t,rad=.126+.016*Math.sin(t*5.36)+t*.03;
    path.push([Math.cos(a)*rad,centre+Math.sin(a)*rad,.29]);
    radii.push(.034*(1-.883*t**3));
  }
  rope(g,wax,path,radii,7,1);
  const bead:P[]=[];
  for(let i=0;i<11;i++){
    const [,y,z]=path[i],x=path[i][0];
    bead.push([x*.937,centre+(y-centre)*.937,z+.029]);
  }
  rope(g,rim,bead,.007,5,1);
  for(let k=0;k<11;k++){
    const a=.437+k*.299;
    const x=Math.cos(a),y=Math.sin(a);
    rope(g,honey,[[.131*x,centre+.131*y,.308],[.151*x+.007*y,centre+.151*y-.007*x,.322],
      [.168*x,centre+.168*y,.29]],[.003,.009,.005],5,1);
  }
  function curl(color:string,points:[number,number][],widths:number[],z=.295){
    rope(g,color,points.map(([x,y])=>[x,centre+y,z]),widths,6,3);
  }
  curl(wax,[[.114,-.047],[.088,-.079],[.039,-.056],[.051,.004],[.041,.039]],
    [.031,.034,.036,.031,.027]);
  // Blunt nose, open lower jaw, deeply set eye and branching antler.
  curl(honey,[[.072,-.016],[.071,.021],[.034,.046],[-.008,.025],[-.054,.031]],
    [.012,.029,.034,.018,.021],.311);
  curl(ochre,[[.051,-.002],[.021,-.021],[-.017,-.018],[-.043,-.004]],
    [.024,.014,.011,.008],.318);
  curl(honey,[[.04,.061],[.062,.085],[.097,.081],[.141,.053]],
    [.011,.012,.008,.003],.312);
  curl(honey,[[.063,.078],[.09,.106],[.11,.106]],[.009,.008,.001],.306);
  curl(rim,[[.007,.039],[.02,.067],[.052,.065],[.081,.041]],
    [.004,.012,.01,.004],.328);
  curl(amber,[[.067,.035],[.099,.02],[.121,-.017],[.099,-.064]],
    [.006,.02,.014,.002],.316);
  curl(rim,[[.052,.019],[.084,-.014],[.091,-.051]],[.01,.012,.002],.327);
  pebble(g,clay,[.024,centre+.036,.34],[.017,.015,.008]);
  pebble(g,rim,[.021,centre+.035,.345],[.011,.012,.009]);
  pebble(g,well,[.017,centre+.033,.351],[.006,.007,.005]);
  pebble(g,brown,[-.056,centre+.036,.327],[.008,.005,.005]);
  curl(honey,[[-.041,.029],[-.077,.042],[-.094,.019],[-.09,-.019],[-.122,-.048]],
    [.011,.009,.006,.007,.001],.315);
  curl(rim,[[-.006,.042],[-.025,.072],[-.075,.068],[-.097,.085]],
    [.008,.006,.004,.001],.311);
  // One foreclaw reaches past the pearl. The back foot and forked
  // tail follow the inside edge of the seal.
  curl(wax,[[-.14,.033],[-.127,.067],[-.093,.052],[-.101,.001]],
    [.016,.017,.013,.012]);
  for(let k=0;k<3;k++){
    curl(honey,[[-.104,.01],[-.088-k*.009,-.007],[-.087-k*.013,-.024],[-.093-k*.013,-.031]],
      [.006,.007,.005,.001],.302);
  }
  curl(honey,[[-.103,-.089],[-.085,-.105],[-.037,-.091],[-.019,-.065]],
    [.017,.021,.011,.003]);
  curl(wax,[[.005,-.142],[.042,-.13],[.064,-.101],[.09,-.108]],
    [.016,.013,.008,.002]);
  curl(honey,[[.011,-.145],[.036,-.158],[.064,-.148]],
    [.009,.008,.002]);
  pebble(g,rim,[-.058,centre-.047,.3],[.023,.023,.024]);
}

// The drip projects less than the round head. Its folded shoulders reach
// underneath both neighbours while the point sheds water clear of the wood.
function pan(g:Model){
  const n=g.simple?4:20;
  const edge=(x:number)=>-.015+.061*x*x;
  const tip=(x:number)=>-.635+.376*(1-(1-Math.abs(x))**1.36);
  const point=(u:number,v:number,z:number,shade:number):[number,number,number,number]=>{
    const x=u*2-1;
    return [x*(.244+.068*v),mix(tip(x),edge(x),v),z-.04*v,shade];
  };
  g.patch(n,g.simple?1:4,g.simple?ochre:amber,glaze,(u,v)=>point(u,v,.163,.732-.136*Math.sin(Math.PI*v)));
  g.patch(n,1,honey,glaze,(u,v)=>{
    const [x,y,z]=point(u,1,.163,.87);
    return [x,y-.158*v,z-.549*v,.691+.247*(1-v)];
  });
  g.patch(n,1,clay,glaze,(u,v)=>{
    const [x,y,z]=point(u,0,.163,.87);
    return [x,y+.042*v,z-.302*v,.783-.241*v];
  },false,true);
  if(g.simple)return;
  // Rounded lip, pointed border, pendent bud and two mirroring leaves.
  const trace=(v:number,depth:number,ratio=1):P[]=>Array.from({length:15},(_,j)=>{
    const [x,y,z]=point(j/14,v,depth,1);
    return [x*ratio,y,z];
  });
  rope(g,honey,trace(.963,.159),.023);
  rope(g,brown,trace(.87,.158),.011);
  rope(g,honey,trace(.055,.16,.954),.021);
  rope(g,wax,trace(.179,.16,.864),.009);
  for(const s of pair){
    const sc=(c:string,p:[number,number][],w:number[])=>rope(g,c,p.map(([x,y])=>[s*x,y,.163+.04*y]),w);
    sc(wax,[[.011,-.425],[.057,-.335],[.144,-.273],[.144,-.177],[.095,-.147],
       [.079,-.19],[.093,-.222]],[.006,.021,.032,.031,.023,.012,.004]);
    sc(rim,[[.026,-.368],[.025,-.278],[.072,-.255],[.086,-.27]],[.001,.014,.012,.003]);
  }
  pebble(g,honey,[0,-.415,.152],[.026,.061,.021]);
}
