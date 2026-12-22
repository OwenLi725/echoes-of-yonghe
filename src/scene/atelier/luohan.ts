import {Model,pair,white} from "./studio";
import {gauss,mix,smooth,tau,type P} from "./carver";

const monk="#ffe8c9",robe="#c6a17e",facing="#e0c09d",bright="#fff4dd";
const seam="#935c40",hollow="#693d27";
const curve=(n:number,fn:(t:number)=>P)=>Array.from({length:n+1},(_,i)=>fn(i/n));

// The polished surface of the head and hands catches more light than
// the pleated robe. The details are all cut into the same little casting.
function sage(g:Model,pose:number,fine:boolean){
  const chin=pose===1||pose===5?-1:0;
  const breadth=pose===3?14.8:pose===1?14:13;
  const front=(x:number,y:number)=>{
    const v=(y-82.1)/(16.7-chin);
    const left=breadth*(.834+.166*smooth(66,78,y));
    const base=Math.sqrt(Math.max(0,1-v*v-x*x/(left*left)));
    const nose=3.38*gauss(x,2.333)*gauss(y-77.84,2.339)+2.012*gauss(x,1.91)*gauss(y-81.2,5.17);
    const alar=.819*gauss(Math.abs(x)-1.984,1.015)*gauss(y-77.164,1.07);
    const cheek=1.37*gauss(Math.abs(x)-6.8,3.71)*gauss(y-77.1,3.58);
    const brow=.6*gauss(Math.abs(x)-5.6,4.1)*gauss(y-85,1.7);
    return 1.67+12.33*base+(1.076*gauss(x,5.8)*gauss(y-73,4.83)+.943*gauss(x,4.51)*gauss(y-69.229,2.056)+cheek+nose+alar+brow-
      .927*gauss(Math.abs(x)-5.47,3.88)*gauss(y-81.71,1.73))*smooth(0,.52,base);
  };
  g.loft(facing,[[60,9,8],[69,7,7],[77,8.7,7.7]],0,fine?18:8);
  if(!fine){
    g.dome(monk,[0,82,2],[breadth,16.8,13.3],0,8,6);
    for(const s of pair)g.dome(monk,[s*12.82,79,2],[3.52,7,2.44],0,5,4);
    g.dome(facing,[0,78,14],[2.24,3.9,3.03],0,6,4);
    for(const s of pair){
      g.line(hollow,[[s*2.71,81.5,15.016],[s*6,80.585,13.827],[s*10,81.916,10.381]],[.4,.972,.224],0,4);
      g.line(facing,[[s*2,84.253,14.615],[s*6.36,85.628,13.381],[s*10,84.15,10.235]],[.2,1.16,.433],0,4);
    }
    g.line(hollow,[[-4,74,12.962],[0,73.435,13.51],[4,74,12.962]],[.15,.755,.239],0,4);
    if(pose===1||pose===5)g.line(robe,[[0,69,11.13],[0,65,11.541],[-1.83,58,15.2]],[3.942,4.286,.816],0,6);
    return;
  }
  g.patch(68,52,monk,0,(u,v)=>{
    const t=(u-.5)*tau,a=(v-.5)*3.14139,f=Math.cos(t);
    const y=82.1+(16.7-chin)*Math.sin(a);
    const x=Math.sin(t)*Math.cos(a)*breadth*(.834+.166*smooth(66,78,y));
    const z=f>0?front(x,y):1.67+14.35*f*Math.cos(a);
    const shade=.517+.467*smooth(68,81,y)-.119*gauss(Math.abs(x)-5.47,4.11)*gauss(y-81.71,1.94);
    return [x,y,z,shade];
  },true);
  for(const s of pair){
    g.dome(facing,[s*(breadth-.13),78.41,1.28],[3.38,7.91,2.72],0,13,12,-s*.28);
    g.dome(seam,[s*(breadth+.99),79.37,3.309],[1.64,4.36,.684],0,10,8,-s*.28);
    g.dome(hollow,[s*1.67,76.46,front(1.67,76.46)+.034],[.387,.198,.245],0,8,5);
    for(const [kind,r,dye] of [[0,.62,bright],[1,.285,hollow],[2,.442,facing],[3,.756,facing]] as const){
      const mark=curve(10,u=>{
        const x=2.04+7.55*u;
        const mid=81.061+.68*u-.831*Math.sin(u*Math.PI);
        const y=kind===3?83.77+1.658*Math.sin(Math.PI*u)+u*.53:mid+(kind===0?.525:kind===1?-.036:-.54);
        return [s*x,y,front(x,y)+(kind===1?.433:-.123)];
      });
      g.line(dye,mark,mark.map((_,i)=>r*(.032+.968*Math.sin(Math.PI*i/10)**.558)),0,8);
    }
    const corner=curve(7,u=>{
      const x=s*(3.024+2.847*u),y=76.93-4.794*u;
      return [x,y,front(x,y)-.187];
    });
    g.line(facing,corner,[.06,.296,.411,.513,.473,.327,.243,.061],0,6);
  }
  for(const [a,r,col] of [[-.39,.476,facing],[.39,.446,facing],[0,.226,hollow]] as const){
    const p=curve(16,u=>{
      const x=(u-.5)*8.46;
      const y=73.421+(pose===6?.011:.031)*x*x-.145*gauss(x,1.296)+a*(1-.038*x*x);
      return [x,y,front(x,y)+(a===0?.282:.016)];
    });
    g.line(col,p,p.map((_,i)=>r*(.011+.989*Math.sin(Math.PI*i/16)**.5)),0,8);
  }
  if(pose===1||pose===4){
    // A curled goatee below the lip and two long white brows.
    for(let k=-4;k<=4;k++){
      const h=pose===4?7:13;
      g.line(facing,[[k*1.172,72-.14*Math.abs(k),10.879-.15*k*k],
        [k*1.649,68.473,11.148-.13*k*k],
        [k*.838,65-.27*h,12.809],[k*.55-.76,65-h+.283*k*k,14.353]],
        [.231,1.122,.879,.043],0,6,4);
    }
    for(const s of pair){
      g.line(bright,[[1.579*s,84.548,13.71],[6.083*s,85.904,12.591],
        [11*s,83.928,9.37],[13.52*s,79.048,6.59],[13.23*s,75.539,5]],
        [.21,.702,.862,.522,.042],0,7,4);
    }
  }
}

const pipeDepth=(y:number)=>13.224+(72.517-y)*.573;
function hand(g:Model,at:P,pose:number,s:number,fine:boolean){
  // Pose 0 palms together, 1 teaching, 2 open scripture, 3 resting on
  // a raised knee, 4 contemplation, 5 leading, 6 playing a vertical xiao.
  const joined=pose===0,teaching=pose===1&&s===-1,pipe=pose===6;
  const gesture=joined||teaching;
  if(pose===5&&s<0&&fine){
    g.dome(monk,[-29.315,44.651,26.343],[4.908,5.374,3.275],0,15,9);
    for(let i=0;i<4;i++){
      const h=47.36-i*2.09,x=-31+4*(h-9)/73;
      g.line(monk,[[x-3.218,h,27],[x-1.906,h,29.254],[x+.183,h,30.327],[x+2.648,h,29.372],[x+2.882,h,27.682]],
        [1.358,1.31,1.242,1.178,.811],0,8,3);
    }
    g.line(monk,[[-26.569,42.482,26],[-25.232,47.229,26.773],[-27.734,49,29.763],[-30.234,48.957,29.56]],
      [1.851,1.562,1.283,.789],0,9,4);
    return;
  }
  if(pipe){
    const y=s>0?58.47:47.43;
    const z=pipeDepth(y);
    g.dome(monk,[s*5.32,y,z],[4.62,5.348,3.028],0,13,8,s*.18);
    for(let i=0;i<4;i++){
      const h=y+(1.5-i)*1.96,d=pipeDepth(h),t=i===3?.323:-.635;
      const end:P=[s*t,h-.351,d+2.213];
      g.line(monk,[[s*6.214,h-.568,z+.794],[s*3.61,h+.474,d+1.932],[s*1.757,h+.374,d+2.309],end],
        [1.142,1.102,.926,.796],0,7,3);
      g.dome(bright,end,[.792,.767,.833],0,7,5);
    }
    g.line(monk,[[7*s,y-2.811,z],[4.713*s,y-1.519,z-1.642],[1.361*s,y,z-2.285],[-1.1*s,y+.612,z-2.04]],
      [1.82,1.628,1.212,.72],0,8,3);
    return;
  }
  const z=0,axis=joined?s*.086:s*.012;
  g.place(at,joined?s*.144:0,()=>{
    const w=joined?2.257:4.4,d=joined?4.49:2.29;
    g.dome(monk,[0,3.4,z],[w,5.528,d],0,fine?14:6,fine?9:4);
    if(!fine){
      g.dome(monk,[0,8.059,z],[w*.869,4.293,d*.861],0,5,4);
      return;
    }
    for(let i=0;i<4;i++){
      const u=(i-1.5)*1.883,k=[.76,.933,1,.94][i];
      const point=(a:number):P=>{
        const tip=(i-1.5)*.276*a+u;
        const bend=teaching&&i!==2?2.345*a*a:1.078*a;
        return joined?[-s*.84*a,4.273+8.04*a*k,tip]:[tip,4.273+7.798*a*k,z+bend];
      };
      const line=curve(5,point),end=line[5];
      g.line(monk,line,[1.065,1.075,.989,.965,.847,.76],0,7,2);
      g.dome(bright,end,[.759,.815,.749],0,7,5);
    }
    if(!gesture){
      const side:P[]=[[s*.63,1.554,-1.01],[s*2.89,3.916,-1.748],[s*3.407,5.521,-2.217],[s*2.462,7.413,-2.304]];
      g.line(monk,side,[1.54,1.588,1.22,.969],0,8,3);
      g.dome(monk,side[3],[.99,1.048,.979],0,9,7);
      return;
    }
    const finger:P[]=[[s*.63,1.554,-1.01],[s*2.098,3.47,-2.531],[s*1.642,5.08,-4.151],
      [s*.514,teaching?7.2:6.38,-4.266]];
    g.line(monk,finger,[1.54,1.688,1.243,.892],0,8,3);
    g.dome(bright,finger[3],[.94,1.021,.969],0,8,6);
  },1,gesture?-.183:1.079,axis+(teaching?.166:joined?0:s*.962));
}

export function luohan(g:Model,pose:number,fine=true){
  const n=fine?26:9;
  // The robe wraps the folded legs. Its heavier front edge falls over
  // the ledge. A broad sleeve follows the arm up to each wrist.
  g.loft(robe,[[.28,3,2],[1.041,31,19],[5,34.536,22.8],[11,34,22],[20,28,19],
    [28,23,15],[36,18.67,14],[52,21,13.7],[60,22.1,13.42],[65,13.1,9.52],[66,2,2]],0,n,.053);
  for(const s of pair){
    g.dome(facing,[s*16.781,13.888,7.398],[20.056,10.93,16.93],0,n,fine?11:5,s*.105);
    if(fine){
      g.line(seam,[[0,11,19],[s*17,14,25],[s*29,14,20],[s*36.68,12,7],[s*27,9,-7]],
       [1.3,1.924,1.218,.965,.314],0,8,6);
      for(const j of [0,1])g.line(facing,[[s*4.41,12.12+j*3.67,22],[s*13,15.3+j*4.79,24.82],
        [s*27,15.811+j*1.86,21.94],[s*36.914,14.62+j*2.315,6.828]],
        [.57,.984,1.276,.16],0,7,5);
    }
  }
  g.dome(robe,[0,8.66,17],[22.03,8.432,9.117],0,n,fine?11:4);
  if(fine){
    for(let k=-7;k<=7;k++){
      g.line(k%3?facing:bright,[[k*1.612,22.077,15.761],[k*1.483,13.583,23.421],
        [k*2.071,7.912,26-.106*k*k],[k*2.381,1.3+1.497*Math.cos(k),24-.089*k*k]],
        [1.743,1.418,1.336,.774],0,7,3);
    }
    for(let j=0;j<4;j++){
      const pts:P[]=[[20,43-5*j,4.059],[13,40-4*j,11.465],[-2,33-j*3.78,14.146],
        [-12,31-j*3.57,12.561],[-19,32-j*3.468,3.58]];
      g.line(j===3?seam:facing,pts,[.08,1.883,2.245,1.728,.013],0,8,5);
    }
  }
  for(const s of pair){
    const edge:P[]=[[s*14.41,58,-7.017],[s*12.09,64.416,1.724],[s*11.83,59.235,9.66],
      [s*7.61,51.564,13.622],[-s*4.935,42.388,14.425],[-s*15.441,36.539,9.56]];
    g.line(facing,edge,[4.103,4.695,4.749,3.922,3.257,1.004],0,fine?11:5,fine?5:1);
    if(fine)g.line(bright,edge.map(([x,y,z])=>[x+s*2.351,y+.833,z+2.667]),.682,0,7,4);
    const right=s<0;
    const wrist:P=pose===0?[s*2.227,43.286,23.62]:
      pose===1&&right?[-27.47,51.645,22.358]:
      pose===2?[s*12.862,32.217,24.171]:
      pose===3&&!right?[22.44,52.439,21.171]:
      pose===5&&right?[-28.62,41.512,24.107]:
      pose===6?[s*8.62,right?45.71:56.462,right?26.07:19.743]:
      [s*12.287,27.847+(right?1.819:0),22.468];
    const lift=smooth(31,58,wrist[1]);
    const path:P[]=[[s*15.46,58,-.217],[s*21.73,51.31,.21],[s*24.17,35.839+lift*3.9,6.272],
      [s*21.23,28+lift*8.327,13.11],[mix(s*21,wrist[0],.727),wrist[1]-3.195,wrist[2]-2.25],wrist];
    g.line(robe,path,[8,10.737,9.783,10.94,7.329,4.52],0,fine?16:6,fine?4:1);
    if(fine){
      g.dome(robe,[s*15.773,57.339,-.099],[9.241,7.346,8.582],0,19,10,-s*.31);
      g.dome(facing,wrist,[5.53,5.279,5.157],0,15,8);
      const [x,y,z]=wrist,prev=path[path.length-2];
      const mid:P=[mix(x,prev[0],.4),mix(y,prev[1],.4),mix(z,prev[2],.4)];
      g.line(facing,[prev,mid,wrist],[7.512,6.527,5.251],0,19,2);
      g.line(bright,[mid,[mix(x,prev[0],.25),mix(y,prev[1],.25),mix(z,prev[2],.25)]],[6.735,6.279],0,16);
    }
    if(fine){
      for(const d of [-1,0,1]){
        g.line(d===0?seam:facing,path.slice(0,5).map(([x,y,z],j)=>[
          x+s*(j===4?4.665:8.713),y+d*3.509,z+3.153-d*1.56]),[.045,1.724,1.372,1.143,.068],0,7,5);
      }
    }
    hand(g,wrist,pose,s,fine);
  }
  if(fine&&pose!==6){
    for(let j=0;j<29;j++){
      const a=tau*j/29;
      g.dome(j%7===0?bright:seam,[13.973*Math.sin(a),54.997-9.572*Math.cos(a),2.839+16.193*Math.cos(a)],
        [1.791,1.72,1.811],0,8,6);
    }
  }
  if(pose===2)g.block(bright,[0,37.253,27.152],[33,3.83,14.76],0,0,-.241);
  if(pose===5){
    g.line(bright,[[-31,9,27],[-27,82.09,29]],1.03,0,8);
    if(fine){
      g.dome(facing,[-27,82.09,29],[2.281,2.526,2.328],0,12,8);
      for(const j of [0,1,2])g.dome(bright,[-27.531,77-j*2.37,28.9],[1.823,.817,1.77],0,9,6);
    }
  }
  if(pose===6){
    g.line(seam,[[0,72.517,pipeDepth(72.517)],[0,28.812,pipeDepth(28.812)]],1.375,0,12);
    g.dome(hollow,[0,28.812,pipeDepth(28.812)],[1.366,.866,1.283],0,12,7);
    for(const h of [0,.241,.277,.36,.492,.753,.952]){
      const y=72.517-h*43.705;
      g.dome(white,[0,y,pipeDepth(y)],[1.522,.873,1.62],0,12,6);
    }
  }
  const pitch=pose===6?.071:pose===4?.15:pose===1?-.013:.042;
  g.place([0,65,2.049],pose===1?.077:pose===3?-.209:pose===6?0:.034,()=>{
    g.place([0,-65,-2.049],0,()=>sage(g,pose,fine));
  },1,pitch);
}
