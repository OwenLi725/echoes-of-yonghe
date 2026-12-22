import {Model,Studio,pair,gold,white} from "./studio";
import {tau,type P,mix} from "./carver";
import {finish as F,type Finish} from "./patina";
import {balustrade} from "./northern";
import {railing,screenDoors} from "./east";
import {spandrel,tieBeam,column} from "./canopy";
import {hanging} from "./hanging";
import {ferry} from "./pier";
import {WISHPOND_COVE as c} from "../../world/worldLayout";
import {fordHeight,fordSlabs} from "../../world/ford";

const pi=Math.PI;
const weather=["#f5f1e2","#ece4d7","#eef4f2","#e7ecee","#d9d7cd"];
const rough=["#a1b4a8","#ccc2a8","#a39475","#aeb1a1","#839881"];
const cone=(n:number)=>.5+.5*Math.sin(n*52.71+1.738*Math.cos(141.67*n));

// The gate panel carries two inward-facing carvings. A single stone ball
// spans the joint. Turn the whole frame so the two dragons face the pearl.
function riverPanels(g:Model,bay:number){
  const bone="#e6d2b5",ash="#b6a48b",edge="#e3d6bc",shadow="#8a725c";
  if(bay<0){
    for(const a of pair){
      g.place([a*.544,0,.081],0,()=>g.panel(F.dragon,[0,0,0],1.086,1.381,0,bone,.039),1,0,0,a>0);
    }
    g.dome(shadow,[0,.342,.106],[.155,.155,.035],F.slate,16,6);
    g.torus(F.marble,[0,.342,.134],.124,.016,edge,true,21,6);
    g.dome("#f2e7cb",[0,.342,.127],[.102,.102,.069],F.marble,18,8);
    return;
  }
  g.bevel(F.slate,[0,0,.081],2.198,1.416,.043,.012,ash);
  if(!bay){
    g.bevel(F.marble,[0,0,.099],1.444,1.428,.042,.016,edge);
    g.panel(F.lotus,[0,0,.124],1.368,1.376,0,bone,.032);
  }else{
    // A round inset looks down on the two fish on the landing below.
    g.patch(48,5,white,F.doubleFish,(u,v)=>[.61*v*Math.cos(u*tau),.61*v*Math.sin(u*tau),
      .156-.035*v*v,.84+.1*v,.494+.459*v*Math.cos(u*tau),.454-.454*v*Math.sin(u*tau)]);
    g.torus(F.marble,[0,0,.118],.647,.042,edge,true,48,8);
    g.torus(F.brass,[0,0,.131],.604,.01,gold,true,48,5);
    g.dome("#ae4234",[0,0,.143],[.089,.089,.057],F.lacquer,16,9);
  }
  for(const s of pair){
    const x=s*(bay?.884:.905);
    for(const k of pair){
      const curve:P[]=[];
      for(let j=0;j<=16;j++){
        const a=j/16,t=a*7.71,r=.116*(1-.82*a);
        curve.push([x+s*r*Math.cos(t),k*(.382+r*Math.sin(t)),.124+.013*a]);
      }
      g.line(edge,[[x-s*.007,k*.029,.12],[x+s*.067,k*.163,.115],[x+s*.092,k*.246,.121],...curve],.024,F.marble,6);
      g.dome(bone,[x,k*.403,.121],[.037,.044,.036],F.marble,9,6);
      g.bevel(F.marble,[x,k*.593,.117],.227,.047,.075,.011,edge);
    }
    g.cube(F.marble,[x,0,.117],[.119,.119,.068],edge,0,0,pi/4);
    g.dome(bay?gold:ash,[x,0,.149],[.037,.037,.019],bay?F.brass:F.slate,9,5);
  }
}

function deck(studio:Studio){
  const g=new Model(),x=c.centerX;
  for(const side of pair){
    g.bevel(F.slate,[4.449*side,-.303,11.304],.936,1.08,.953,.041);
    g.bevel(F.marble,[4.449*side,.274,11.304],.981,.156,.984,.033);
    studio.floor.pier(4.449*side,11.304,.784);
  }
  // Two combs of panels, each with its own cap. The central interval
  // frames the view along the line of the double carp.
  for(const s of pair){
    balustrade(g,[x+3.696*s,.244,11.539],0,3.949,3,0,.924);
    g.bevel(F.slate,[x+3.696*s,.183,11.536],4.187,.117,.417,.026);
    // Three returning courses support the same shallow rise as the walk.
    // Carry the top course under the last paving slab at the brass line.
    for(let i=0;i<3;i++){
      const h=.08*(3-i),end=c.landing+c.sideRun*(i+.54)/3;
      const start=5.424;
      const lip=8.313-.139*i;
      g.bevel(F.marble,[x+s*(start+end)*.5,h*.5,(11.407+lip)*.5],end-start,h,11.407-lip,.013,weather[3-i]);
      for(const inset of [.031,.05])g.cube(F.slate,[x+s*(end-inset),h,9.794],[.005,.002,2.92],"#aaa596");
    }
    g.cube(F.brass,[x+5.43*s,.24,9.84],[.017,.004,3.1],gold);
  }
  // A low landing, with a combed nosing and two returning end stones.
  // The high deck used to drop directly to the courtyard on this side.
  // Use solid slabs so the tread sampler also sees the bevel and joints.
  g.bevel(F.slate,[x,.031,8.107],11.944,.062,.507,.015,"#81837e");
  for(let k=-4;k<=4;k++){
    const u=x+1.209*k;
    g.bevel(F.marble,[u,.088,8.121],1.205,.068,.424,.016,weather[(k+5)%5]);
    for(const z of [7.966,7.99,8.014])g.cube(F.slate,[u,.122,z],[1.192,.002,.006],"#767973");
  }
  for(const s of pair){
    g.bevel(F.marble,[x+5.675*s,.054,8.044],.521,.108,.381,.015,weather[1]);
    g.bevel(F.marble,[x+5.675*s,.11,8.036],.504,.024,.367,.008,weather[2]);
  }
  // Chiselled joints and a pale path through the central motif.
  for(let k=0;k<9;k++){
    const x0=x+1.209*(k-4);
    for(let j=0;j<3;j++)g.bevel(F.marble,[x0,.196,8.821+j*1.038],1.203,.088,1.029,.012,weather[(j*3+k)%5]);
    for(const s of pair){
      const z=s>0?11.319:8.397;
      g.cube(F.slate,[x0,.24,z],[1.206,.004,.069]);
    }
  }
  g.bevel(F.slate,[x,.045,9.873],11.308,.09,3.112,.021);
  g.place([x,.243,9.58],0,()=>{
    g.drum(F.slate,[0,0,0],.881,.017,"#89988d",40);
    g.torus(F.marble,[0,.012,0],.861,.022,white,false,40);
    g.torus(F.brass,[0,.013,0],.836,.007,gold,false,40);
    g.patch(42,9,"#a6bca5",F.doubleFish,(u,v)=>[Math.sin(tau*u)*.818*v,.012,-Math.cos(tau*u)*.818*v,.664,
      .494-.482*v*Math.sin(tau*u),.454+.454*v*Math.cos(tau*u)],true);
  });
  // Carved stones in the red wall, alternating with pilasters and
  // sill courses. They sit behind the visitor, out of the walkable lane.
  const panels=new Model();
  for(const s of pair)panels.place([s*15.44,0,7.948],0,()=>{
    // Return the two courses into the pier at the arch. The relief bays
    // are centred farther out, between the pier and the corner post.
    const inset=-.337*s,span=11.578;
    const ash="#d5d2c0",milk="#f2e7d4",clay="#a9967d";
    panels.bevel(F.slate,[inset,.198,0],span,.409,.127,.013);
    for(const h of [.433,3.25])panels.bevel(F.marble,[inset,h,0],span,.109,.162,.018,ash);
    panels.cube(F.slate,[inset,3.367,.011],[span,.129,.124],"#968879");
    panels.bevel(F.marble,[inset,3.398,.041],span,.032,.126,.008,milk);
    // Offset the vertical joints in the two rows of grey brick.
    for(let r=0;r<2;r++)for(let j=0;j<14+r;j++){
      const left=Math.max(0,j-r*.5),right=Math.min(14,j+1-r*.5);
      const x=inset+span*((left+right)/28-.5);
      panels.bevel(F.slate,[x,.098+r*.183,.063],(right-left)*span/14-.007,.18,.068,.008,
        ["#d2d3cb","#b4b1a3","#c2c3b9","#e6decb"][(j*3+r)%4]);
    }
    for(const u of [-5.761,-1.784,1.784,5.173]){
      const x=u*s;
      panels.bevel(F.marble,[x,.531,.023],.41,.138,.229,.018,ash);
      panels.bevel(F.slate,[x,1.85,.012],.242,2.553,.148,.019,"#ccc4a8");
      panels.bevel(F.marble,[x,1.85,.083],.143,2.548,.054,.009,ash);
      for(const sign of pair){
        const y=1.85+1.285*sign;
        panels.bevel(F.marble,[x,y,.071],.347,.126,.087,.014,milk);
        panels.cube(F.slate,[x,y-.094*sign,.072],[.282,.052,.086],clay);
        panels.bevel(F.marble,[x,y-.15*sign,.071],.269,.044,.111,.008,ash);
      }
    }
    for(const i of [-1,0,1]){
      panels.place([i*3.563,1.86,.014],0,()=>{
        panels.bevel(F.slate,[0,0,0],2.402,1.591,.1,.028);
        panels.bevel(F.marble,[0,0,.047],2.283,1.487,.064,.018);
        riverPanels(panels,i*s);
        panels.bevel(F.marble,[0,-.816,.014],2.512,.086,.181,.013,ash);
        for(const a of pair){
          panels.bevel(F.slate,[a*.976,-.94,.014],.231,.194,.134,.018,clay);
          panels.bevel(F.marble,[a*.976,-.904,.048],.304,.086,.125,.013,milk);
        }
      });
    }
  });
  const masonry=studio.mesh("River bank / dragon and lotus reliefs",panels,true,studio.root,studio.workshop.masonry());
  studio.limit(masonry,0,11.2,57);
  studio.floor.mark(x,9.679,11.975,3.721,.821,.417,.33);
  studio.floor.mark(0,7.871,40,.434,1.014,.324,.642);
  const bank=studio.limit(studio.mesh("River bank / carved coping and twin fish",g),0,11.2,57);
  studio.treads.collect(bank,x,9.856,13.497,4.658,.285);
}

function ford(studio:Studio){
  const g=new Model();
  for(const [k,row] of fordSlabs().entries())for(const [i,q] of row.entries()){
    const cx=q.reduce((n,p)=>p.x+n,0)*.25,cz=q.reduce((n,p)=>p.z+n,0)*.25;
    // Trim the four corners, leaving seams narrower than a shoe. Every
    // collision cell spans carved stone, including the left and right edges.
    const edge=q.flatMap((p,j)=>{
      const next=q[(j+1)%4],cut=.037+.039*cone(19*k+3*i+j);
      return [cut,.5,1-cut].map(t=>[mix(p.x,next.x,t),mix(p.z,next.z,t)]);
    });
    const n=edge.length;
    const tone=weather[(k*7+i)%5];
    for(let j=0;j<n;j++){
      const a=edge[j],d=edge[(j+1)%n];
      const pos=(u:number,t:number)=>{
        const x=mix(cx,mix(a[0],d[0],u),t),z=mix(cz,mix(a[1],d[1],u),t);
        return [x,fordHeight(z),z] as P;
      };
      g.patch(1,2,tone,i===1?F.marble:F.ford,(u,v)=>[...pos(u,v*.941),1-.063*v],false,true);
      const ledge=[[-.799,.899],[-.077,.981],[-.038,.989],[0,.941]];
      g.patch(1,3,"#bcc3b3",F.ford,(u,v,_i,l)=>{
        const [dy,t]=ledge[l],[x,y,z]=pos(u,t);
        return [x,y+dy,z,.433+v*.499];
      });
    }
    if(i===1&&k>0&&k<10){
      // Small impressions left by the waterbirds that feed here.
      const sign=k%2?1:-1;
      const x0=cx+.319*sign,z0=cz+.062*Math.sin(k);
      const toe=(x:number,z:number):P=>[x,fordHeight(z)+.006,z];
      for(const phi of [-.67,0,.67]){
        const a=phi-.351*sign;
        const trail=Array.from({length:5},(_,j)=>toe(x0+Math.sin(a)*j*.048,z0-Math.cos(a)*j*.048));
        g.line("#bca673",trail,[.017,.018,.014,.01,.002],F.brass,4);
      }
      g.dome("#b8955a",toe(x0,z0+.019),[.032,.008,.043],F.brass,7,4);
    }
  }
  studio.limit(studio.mesh("South garden / three courses of ford stones",g,false),29.5,17,44);
}

// Reeds grow through coarse, rounded stone on the wet side of the coping.
function littoral(studio:Studio,bank:number,lo:number,hi:number){
  const g=new Model(),inward=bank<15?1:-1;
  const left=bank>15&&lo< -15;
  let idx=0;
  for(let x=lo;x<hi;x+=.368+.29*cone(idx*95)){
    const n=idx++*13.7+bank*3;
    const k=cone(n+335);
    if((bank>15&&Math.abs(x+30)<2.27)||(bank<15&&Math.abs(x-c.centerX)<5.64))continue;
    if(Math.sin(x*1.271+bank)+1.271*k<-.091)continue;
    const z=bank+inward*(.096+.347*k);
    const rr=.231+.296*cone(n+14);
    const colour=rough[idx%5];
    const rock=(i:number,r:number,a:number,b:number,stone:Finish)=>{
      g.patch(11,6,colour,stone,(u,v)=>{
        const phi=tau*u,theta=pi*(v-.5)*.999;
        const d=Math.cos(theta)*r*(.89+.093*Math.sin(phi*3+.8*i)+.061*Math.cos(phi*7+theta*4+i));
        const px=d*Math.sin(phi),pz=d*Math.cos(phi);
        return [a+px*1.043,-.026+r*Math.sin(theta)*(.72+.113*Math.sin(i))+.131*px,b+pz*.814,.49+.537*v];
      },true);
    };
    rock(n,rr,x,z,F.ford);
    rock(n+1,rr*.567,x+.262,z+.268*inward,F.ford);
    if(k<.146)continue;
    const h=(.527+.527*cone(n+17))*(left?.897:.823);
    for(let j=0;j<15;j++){
      const phi=2.396*j+n,f=Math.sin(phi),b=Math.cos(phi);
      const s=cone(n+j*5.271),rise=h*(.616+.429*s);
      const bend=h*(.246+cone(n+j+2)*.474)*(1.24-s*.651);
      const w=.025+.021*cone(n+j+7);
      const color=["#658637","#92a538","#577135","#a79d39","#2f5c38"][j%5];
      g.patch(2,5,color,F.sedge,(u,t)=>{
        const l=(2*u-1)*w*(1-.989*t**3),r=.21+bend*t*t-.013*Math.sin(pi*u);
        return [x+f*r+b*l,-.121+t*rise-.118*t**3*(1-s),z+b*r-f*l,.336+.636*t+.079*u];
      });
    }
    if(idx%2){
      for(const i of pair){
        const p:P=[x+.194*i,.832*h+.164*i,z-inward*.033];
        g.line("#798435",[[x,.01,z],[x+.132*i,p[1]*.63,z+.03],p],[.011,.008,.007],F.sedge,4);
        g.turned(F.painted,p,[[0,.012],[.028,.026],[.137,.026],[.174,.01]],"#a36d37",7);
        g.shaft(F.sedge,p,[p[0],p[1]+.217,p[2]],.004,"#d8be7c",4);
      }
    }
    if(idx%3===1)iris(g,[x-.12,h*.594,z+.166*inward],n);
  }
  if(g.count)studio.limit(studio.mesh("Waterline / sweet flag and irises",g,false),(lo+hi)/2,bank,31+(hi-lo)*.5);
}

function iris(g:Model,p:P,spin:number){
  g.line("#566d30",[[p[0]-.167,.007,p[2]+.133],[p[0]-.064,p[1]*.669,p[2]-.027],p],.008,F.sedge,4);
  g.place(p,spin,()=>{
    for(let i=0;i<3;i++){
      g.place([0,0,0],i*tau/3,()=>{
        g.patch(4,7,"#7067bc",F.iris,(u,v)=>{
          const w=.058*Math.sin(pi*v)**.513;
          return [w*(2*u-1),.071*Math.sin(pi*v)-.062*v+.012*Math.sin(3*pi*u),.143*v,.657+.416*v];
        });
        g.patch(4,5,"#aea5e2",F.iris,(u,v)=>[.037*(2*u-1)*Math.sin(pi*v),.141*v,.064*v-.024*Math.sin(pi*v)]);
        g.line("#ffd052",[[0,.021,0],[0,.049,.038],[0,.042,.069]],[.006,.011,.001],F.iris,5);
      });
    }
  });
}

export async function waterside(studio:Studio,step:import("../../ui/arrival").ConstructionStep){
  sluices(studio);
  ferry(studio);
  await step();
  deck(studio);
  await step();
  ford(studio);
  for(const bank of [11.5,22.5])for(const [lo,hi] of [[-45,-29],[-29,-13],[-13,-4.67],[4.68,18],[18,26.16],[32.81,45]]){
    littoral(studio,bank,lo,hi);
    await step();
  }
}

// The high floodgates close both ends of the water. A recessed grill sits
// inside a vaulted throat, backed by the shaded return wall of the flume.
function sluices(studio:Studio){
  const stone=studio.shape("River sluice",g=>{
    const fill="#7b897f",radius=2.414,rise=1.421,spring=.241;
    g.cube(F.plain,[0,1.333,-2.231],[12.229,4.32,.311],"#18282a");
    g.cube(F.slate,[0,2.006,0],[12.373,.458,3.484]);
    for(const s of pair){
      g.bevel(F.slate,[s*4.339,.537,0],3.813,2.921,3.716,.068,fill);
      g.bevel(F.marble,[s*4.391,spring,0],3.967,.18,3.814,.027,"#afa890");
      for(const i of [0,1])g.bevel(F.slate,[s*4.342,.648+.726*i,1.851],3.614,.675,.07,.026,weather[i]);
      g.bevel(F.slate,[s*4.527,4.414,1.634],2.64,3.373,.071,.023);
      screenDoors(g,[s*4.527,2.825,1.691],0,2.507,3.152,3);
      g.cube(F.brass,[s*4.516,2.743,1.704],[2.662,.045,.072]);
      g.panel(F.blueDragon,[s*4.556,2.484,1.685],2.624,.398);
    }
    // The radial joints lie on ellipses with a common spring line.
    const arch=(a:number,l:number,z:number,light=1):[number,number,number,number]=>
      [Math.sin(a)*(radius+l),spring+Math.cos(a)*(rise+l),z,light];
    g.patch(42,5,"#738382",F.slate,(u,v)=>arch((u-.5)*pi,0,mix(-2.327,1.891,v),.075+.658*v**4));
    const n=23;
    for(let i=0;i<n;i++){
      const angle=(u:number)=>pi*((i+u)/n-.5);
      g.patch(2,1,"#92a398",F.slate,(u,v)=>{
        const [x,y]=arch(angle(u),0,0);
        return [x,mix(y,2.017,v),1.865,.78];
      });
      const boss=i===(n-1)/2,z=boss?2.059:1.964,cap=boss?.427:.343;
      const a=(u:number)=>angle(.011+.978*u);
      g.patch(2,1,weather[i%5],F.marble,(u,v)=>arch(a(u),cap*v,z,.789+.169*v));
      g.patch(2,1,"#b9b7a9",F.marble,(u,v)=>arch(a(u),0,mix(1.883,z,v),.669+.107*v));
      g.patch(2,1,"#b9b7a9",F.marble,(u,v)=>arch(a(u),cap,mix(z,1.844,v)));
    }
    for(let j=-9;j<=9;j++){
      const x=.252*j,y=spring+rise*Math.sqrt(1-(x/radius)**2);
      g.cube(F.verdigris,[x,.5*y-.269,.561],[.097,y+.599,.151],"#6c8279");
    }
    g.bevel(F.verdigris,[0,.411,.65],5.13,.141,.093,.015);
    g.bevel(F.marble,[0,2.207,0],12.665,.213,4.168,.044);
    g.bevel(F.slate,[0,2.063,0],12.537,.118,3.93,.022);
    // In the upper storey the ornamental screen slips behind a gallery, so
    // the gallery still reads in raking light and from the water level.
    screenDoors(g,[0,2.301,-1.084],0,5.77,4.188,6,true);
    for(const s of pair){
      column(g,[s*2.766,2.297,1.587],4.419,.192);
      column(g,[s*.976,2.297,1.462],4.419,.147);
      for(const x of [.976,2.766])spandrel(g,[s*x,6.069,x>2?1.591:1.467],0,.791);
    }
    railing(g,[0,2.311,1.728],0,5.641,6,1.146);
    tieBeam(g,[0,6.389,1.468],12.472,.474,.734);
    g.bevel(F.lacquer,[0,6.963,1.371],12.423,.255,.792,.033);
    for(const s of pair)for(let i=0;i<10;i++){
      g.cube(F.painted,[s*(.33+i*.631),6.784,1.56],[.244,.268,1.133],"#255849");
      g.cube(F.brass,[s*(.33+i*.631),6.792,2.135],[.182,.146,.032]);
    }
  });
  const lights:[number,number,number,number][]=[];
  for(const s of pair){
    studio.copy("River sluice / stone vault and upper gallery",stone,[46.55*s,0,17],-pi*s/2);
    for(const j of pair)lights.push([44.451*s,6.716,17+j*3.669,.901]);
    studio.floor.mark(s*46.4,17,4.476,13.051,2.952,.611,.81);
  }
  hanging(studio,"red",lights,63);
}
