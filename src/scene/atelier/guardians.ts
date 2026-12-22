import {Model,pair,white,type Studio} from "./studio";
import {finish as F} from "./patina";
import {mix,tau,type P} from "./carver";

const pale="#ece8dc",body="#dbd8cf",shade="#b8b4aa",fold="#908c81",dark="#625d54",cave="#382e25";
const M=F.marble;

// The two lions are differently posed, with one paw on a woven ball or
// beside a rolling cub. The front of the carving is +Z.
export function lionHead(g:Model,cub=false,M:number=F.marble) {
  const n=cub?8:16,m=cub?5:10;
  const swell=(col:string,p:P,r:P,t=0)=>g.dome(col,p,r,M,n,m,t,.51);
  const incise=(path:P[],r:number|number[],col=body)=>g.line(col,path,r,M,cub?4:7,cub?1:2);
  swell(shade,[0,.00,-.014],[.402,.411,.38]);
  swell(body,[0,.034,.103],[.378,.363,.345]);
  // Bands of drilled spiral curls across the crown and back of the neck.
  for(let row=0;row<(cub?2:4);row++){
    const count=(cub?8:13)-row*2;
    const tilt=(row-1)*.395;
    for(let j=0;j<count;j++){
      const a=(j/(count-1)-.5)*(cub?4.42:4.82),r=.098-row*.004;
      const x=.385*Math.sin(a)*Math.cos(tilt),y=.404*Math.cos(a)*Math.cos(tilt),z=.041-.365*Math.sin(tilt);
      const col=(row+j)%3===0?body:shade;
      swell(col,[x,y,z],[r,r,r*1.12]);
      if(cub)continue;
      g.place([x,y,z],0,()=>{
        const path:P[]=[];
        for(let k=0;k<12;k++){
          const angle=k*.77,rad=r*(.89-.069*k);
          path.push([Math.sin(angle)*rad,r*(.53+.051*k),Math.cos(angle)*rad])
        }
        g.line(body,path,.022,M,5);
      },1,-tilt,-a);
    }
  }
  swell(fold,[0,-.172,.34],[.302,.157,.151]);
  swell(body,[0,-.244,.30],[.284,.102,.21]);
  swell(cave,[0,-.142,.427],[.249,.117,.075]);
  swell(shade,[0,-.198,.47],[.126,.046,.046]);
  for(const s of pair){
    // Ears, furled and undercut with a separate inner recess.
    swell(body,[s*.365,.152,.184],[.134,.168,.078],-s*.64);
    swell(fold,[s*.388,.154,.233],[.085,.128,.043],-s*.71);
    incise([[s*.327,.1,.286],[s*.447,.195,.288],[s*.476,.238,.23],[s*.385,.224,.245]],
      [.045,.032,.028,.008],pale);
    swell(body,[s*.248,-.034,.24],[.158,.201,.161],-s*.27);
    incise([[s*.087,.024,.397],[s*.184,-.022,.413],[s*.271,.009,.35],[s*.336,.077,.298]],
      [.058,.051,.039,.022],shade);
    // A full iris has a deep pupil and a ring of pale stone left standing.
    swell(dark,[s*.168,.102,.375],[.142,.115,.067],s*.16);
    swell(pale,[s*.161,.099,.403],[.112,.099,.082]);
    swell(fold,[s*.155,.093,.477],[.057,.058,.018]);
    swell(cave,[s*.150,.092,.490],[.034,.036,.012]);
    swell(pale,[s*.140,.112,.499],[.011,.010,.007]);
    incise([[s*.046,.077,.485],[s*.120,.181,.473],[s*.220,.211,.441],[s*.318,.18,.349],[s*.312,.267,.31]],
      [.049,.072,.067,.05,.015],body);
    incise([[s*.04,.155,.458],[s*.148,.214,.441],[s*.248,.242,.376],[s*.276,.283,.297]],
      [.025,.037,.034,.012],pale);
    // Whisker lobes, flared upper lip and teeth.
    swell(pale,[s*.12,-.046,.449],[.145,.078,.1],s*.12);
    incise([[s*.16,-.072,.506],[s*.243,-.046,.47],[s*.298,.00,.393],[s*.33,.022,.344]],
      [.043,.036,.024,.009],body);
    incise([[s*.147,-.081,.508],[s*.157,-.15,.514],[s*.135,-.207,.52]],[.037,.030,.006],white);
    for(let j=0;j<2;j++)swell(pale,[s*(.028+.049*j),-.11,.505],[.026,.032,.018]);
    incise([[s*.188,-.217,.467],[s*.222,-.145,.455],[s*.209,-.131,.459]],[.031,.01,.002],pale);
    // Flame-shaped locks on the jowls.
    for(let k=0;k<3;k++){
      const u=.205+k*.065,z=.365-k*.052;
      incise([[s*u,-.123,z],[s*(u+.061),-.239,z-.035],[s*(u+.028),-.335+k*.019,z-.04],
        [s*(u+.05),-.382+k*.026,z-.015]],[.062,.054,.039,.001],k===1?pale:body);
    }
    swell(body,[s*.07,.034,.457],[.079,.067,.073]);
    swell(dark,[s*.067,.021,.518],[.034,.023,.014],s*.44);
  }
  swell(shade,[0,.047,.492],[.103,.062,.067]);
  swell(body,[0,.079,.488],[.091,.045,.065]);
  incise([[0,.007,.536],[0,-.051,.544],[0,-.082,.517]],.012,fold);
  if(!cub)for(let i=-3;i<=3;i++){
    const x=i*.049,y=-.256-.012*(3-Math.abs(i)),z=.447-Math.abs(i)*.011;
    incise([[x,y,z],[x*1.27,y-.072,z-.018],[x*1.33,y-.161+Math.abs(x)*.27,z-.123]],
      [.047,.038,.002],i%2?pale:body)
  }
}

export function makeGuardian(g:Model,withCub:boolean) {
  // Paired square Xumi plinths with a concave waist and carved corner returns.
  g.bevel(F.slate,[0,.074,0],1.45,.148,1.66,.025)
    .bevel(M,[0,.20,0],1.347,.115,1.558,.027,shade)
    .bevel(M,[0,.29,0],1.208,.124,1.473,.04,pale)
    .bevel(M,[0,.498,0],1.16,.32,1.40,.036,body)
    .bevel(M,[0,.696,0],1.268,.142,1.501,.027,pale)
    .bevel(M,[0,.794,0],1.402,.105,1.608,.024,body);
  for(let j=0;j<4;j++)g.place([0,0,0],j*Math.PI/2,()=>{
    const reach=j%2?.58:.70,width=j%2?1.4:1.16;
    for(let i=-1;i<=1;i++){
      g.panel(F.lotus,[i*width*.302,.487,reach+.006],width*.295,.241,0,"#d2cfc4",.012);
    }
    for(let i=0;i<8;i++){
      const x=width*(i-3.5)/8;
      g.dome(i%2?shade:body,[x,.675,reach+.04],[.062,.067,.064],M,8,5);
    }
  });
  const orig=g.count;
  g.place([0,.843,-.021],0,()=>{
    g.dome(shade,[0,.126,-.151],[.533,.163,.586],M,20,8);
    g.loft(body,[
      [.053,.358,.382,0,-.17],[.128,.475,.497,0,-.14],[.371,.48,.46,0,-.102],
      [.601,.39,.426,0,-.052],[.741,.374,.38,0,.018],[.976,.451,.42,0,.038],
      [1.138,.397,.395,0,.046],[1.27,.267,.25,0,.067]],M,28,.015);
    for(const s of pair){
      g.dome(body,[.319*s,.387,-.238],[.221,.38,.383],M,16,9,s*.22);
      g.dome(shade,[.342*s,.105,-.32],[.187,.117,.245],M,12,7);
      for(let i=0;i<3;i++)g.dome(body,[(.24+i*.089)*s,.104,-.133],[.067,.089,.11],M,8,5);
      const lifted=s===1,h=lifted?(withCub?.313:.361):.016;
      // Tapering sinews curve down to a broad paw.
      g.line(body,[[.299*s,.989,.138],[.32*s,.78,.212],[.302*s,.563+h*.43,.256],
        [.327*s,.238+h,.338],[.332*s,.138+h,.406]],[.208,.171,.143,.126,.108],M,16,3);
      g.dome(body,[.329*s,.104+h,.431],[.169,.122,.221],M,16,8);
      for(let i=-1;i<=1;i++){
        g.dome(pale,[(.329+i*.093)*s,.084+h,.581],[.069,.089,.109],M,10,6);
        g.dome(shade,[(.329+i*.093)*s,.059+h,.651],[.035,.046,.064],M,8,5);
      }
      // Locks falling over shoulder and knee.
      for(let i=0;i<4;i++){
        const x=(.437+.012*i)*s,z=.21-.101*i;
        g.line(i%2?shade:pale,[[x,1.125,z],[x*1.09,.965,z-.084],
          [x*1.08,.836,z-.036],[x*.991,.761+.043*i,z-.076]],[.058,.075,.051,.005],M,7,3);
      }
      g.dome(shade,[s*.308,.357+h*.88,.361],[.112,.071,.039],M,10,6);
    }
    // The embroidered ball carries intersecting ribs and a central rosette.
    if(!withCub){
      g.dome(shade,[.324,.189,.461],[.213,.211,.217],M,22,11);
      for(let i=0;i<5;i++)g.place([.324,.189,.461],i*Math.PI/5,()=>{
        g.torus(M,[0,0,0],.207,.013,pale,true,20,5);
      },1,.68);
      g.torus(M,[.324,.185,.67],.079,.015,pale,true);
      g.dome(body,[.324,.185,.674],[.057,.057,.019],M,10,5);
    }else{
      g.dome(body,[.279,.142,.443],[.195,.162,.22],M,12,7);
      g.place([.187,.211,.598],-.42,()=>lionHead(g,true),.397,-.34,-.45);
      for(let i=0;i<2;i++){
        g.dome(pale,[.45,.12+i*.094,.49],[.096,.054,.071],M,9,6,-.13);
      }
    }
    // A coiled tail is visible to a visitor returning through the gate.
    g.line(body,[[.078,.234,-.51],[.381,.35,-.562],[.392,.62,-.476],[.116,.84,-.426],
      [-.231,.816,-.389],[-.271,.633,-.49],[-.106,.597,-.532],[-.109,.702,-.471]],
      [.122,.094,.083,.096,.124,.133,.093,.017],M,12,3);
    g.torus(M,[0,1.004,.035],.445,.047,shade,false,28,7);
    for(let k=0;k<16;k++){
      const a=k*tau/16;
      g.dome(body,[Math.sin(a)*.471,1.01,.027+Math.cos(a)*.473],[.048,.053,.042],M,8,5)
    }
    g.torus(M,[0,.911,.505],.063,.019,pale,true,14);
    g.turned(M,[0,.702,.53],[[.00,.065],[.019,.102],[.044,.087],[.117,.088],[.15,.059],[.161,.03]],shade);
    g.dome(dark,[0,.746,.613],[.021,.02,.013],M,8,5);
    g.place([0,1.445,.084],-.215,()=>lionHead(g),1.058,-.024,.032)
  },1,0,0,withCub);
  for(let i=orig*3;i<g.positions.length;i+=3){
    const y=g.positions[i+1],z=g.positions[i+2],x=g.positions[i];
    const occlusion=.83+.17*Math.tanh(3.1*(y-.88))-.19*Math.exp(-((y-1.95)**2)/.025)-
      .11*Math.exp(-x*x*12)*Math.exp(-((z-.34)**2)/.08);
    for(let k=0;k<3;k++)g.tint[i+k]*=occlusion;
  }
}

export function gateGuardians(studio:Studio){
  for(const s of pair){
    const name=s<0?'Guardian with cub':'Guardian with ball';
    const shape=studio.shape(name,g=>makeGuardian(g,s<0));
    const x=s*4.41,z=40.08;
    studio.outline(studio.limit(studio.copy(name,shape,[x,0,z],-.123*s,1.13),x,z,52),x,z,21,g=>makeGuardian(g,s<0));
    studio.floor.pier(x,z,.862).mark(x,z,1.275,1.63,.285,.49);
  }
}
