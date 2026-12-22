import {Matrix4,Vector3} from "three";
import {Carver,tau,type P} from "./carver";
import {woodSkin} from "./yulanTimber";

export type Tuft={foot:P,yaw:number,tilt:number,length:number,seed:number,lift:number};
export const forward=([x,y,z]:P,yaw:number,d:number,h:number,side=0):P=>
  [x+Math.sin(yaw)*d+Math.cos(yaw)*side,y+h,z+Math.cos(yaw)*d-Math.sin(yaw)*side];
export function stream(seed:number){
  return ()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
}

const {sin,cos}=Math;
const bole=0,limb=1,shoot=2,cone=3;
const stems=["#704632","#805237","#845033","#7f553b"];
const scales=["#92603f","#79513b","#865740","#9f734c","#805532"];

const width=(t:number)=>.048+.205*Math.pow(Math.max(.0,sin(Math.PI*t)),.708)*(1.267-.561*t);
export type PineSocket={green:boolean,frame:Matrix4};
function pineCone(g:Carver,tip:P,yaw:number,green:boolean,rnd:()=>number,frames:PineSocket[]){
  const k=.061+rnd()*.029;
  const foot=forward(tip,yaw,.009,-.014);
  const a=.14+.46*rnd(),tilt=cos(a),slant=sin(a);
  const at=(t:number,d:number,across=0):P=>
    forward(foot,yaw,k*(t*slant+d*tilt),k*(d*slant-t*tilt),across*k);
  woodSkin(g,"#745337",[tip,forward(tip,yaw,.006,-.003),foot,at(.118,0),at(.211,0)],
    [.0067,.0053,.0049,.007,.004],shoot,0,1);
  g.patch(13,11,green?"#747332":"#78492d",2.5,(u,v)=>{
    const axis=v*1.085;
    const r=axis>1?.048-.037*(axis-1)/.085:width(axis);
    return [...at(axis,r*cos(tau*u),r*sin(tau*u)),.587];
  },true,true,[0,0]);

  // A local right-handed frame places both the mantle and its axis in
  // the same gust and the same light field, even on an inclined tree.
  const roll=rnd()*tau;
  const u=new Vector3(...forward([0,0,0],yaw,tilt,slant));
  const v=new Vector3(...forward([0,0,0],yaw,slant,-tilt));
  const w=new Vector3(...forward([0,0,0],yaw,0,0,1));
  const radial=u.clone().multiplyScalar(cos(roll)).addScaledVector(w,sin(roll));
  const across=w.multiplyScalar(cos(roll)).addScaledVector(u,-sin(roll));
  const frame=new Matrix4().makeBasis(radial,v,across).scale(new Vector3(k,k,k)).setPosition(...foot);
  frames.push({green,frame});
  // Keep the original scattering sequence of the next flush.
  for(let i=0;i<57;i++)rnd();
}

// A shield has a dark buried base, a swollen diamond at the rim and
// a small recurved umbo. Fold the last row back under the rim instead
// of ending a plate at the silhouette.
export function pineScales(green:boolean){
  const g=new Carver(),rnd=stream(green?340233:735691);
  const at=(z:number,r:number,d:number):P=>[r,z,d];
  for(let i=0;i<65;i++){
    const t=i<57?.026+.928*(i+.22*rnd())/57:.954+.012*(i-57),b=i*2.39996;
    const r=width(t);
    const color=green?i%2?"#79752e":"#6c7d39":scales[i%scales.length];
    const terminal=Math.min(1,Math.max(0,(t-.744)/.29));
    const spread=(green?.052:.153)*(.977+.12*sin(12.37*i))*(1-.846*terminal**2);
    const flare=[.02,.16,.41,.725,.887,1,.933,.281];
    const rise=[-.096,-.058,-.024,.016,.047,.076,.128,.09];
    const edge=[.322,.588,.791,.891,1,1.08,.81,.648];
    const light=[.266,.359,.41,.564,.866,1.252,.923,.367];
    g.patch(6,7,color,cone,(u,v,h,j)=>{
      const x=u*2-1,mid=1-Math.abs(x);
      const point=j===5&&h===3;
      const ridge=point?.043:j===5?.012*mid:0;
      const z=t+(rise[j]+(j>=5?.041:.009)*mid+(point?-.019:0)+.012*x*cos(2*b))*(1-.452*terminal**3);
      if(!j)return [...at(Math.max(.004,z),r*.24*cos(b)-.025*x*sin(b),r*.24*sin(b)+.025*x*cos(b)),.187];
      const w=r*(.682+.414*sin(v*1.82))*(1-.98*terminal**5*v)+spread*flare[j]*(.811+.247*mid)+ridge*(1-.729*terminal);
      const d=x*Math.min(.134,.645*r)*edge[j];
      const l=light[j]*(.817+.248*mid)*(point?.671:1);
      return [...at(z,w*cos(b)-d*sin(b),w*sin(b)+d*cos(b)),l];
    },false,true,[0,0]);
  }
  return g;
}

// A spreading, wind-shaped Pinus tabuliformis. Old boughs droop at the
// elbow, then lift. The young needles begin exactly on the last forks.
export function pineTree(){
  const far:number[]=[],tree=new Carver(false,false,far),rnd=stream(483815);
  const tufts:Tuft[]=[],cones:P[]=[],feet:P[]=[],frames:PineSocket[]=[];
  const leader:P[]=[[0,-.196,0],[.107,.194,.04],[.289,.814,.095],[.423,1.63,.244],
    [.332,2.52,.371],[.097,3.126,.429],[-.424,3.849,.403],[-.813,4.629,.164],
    [-.948,5.331,.026],[-.838,6.072,-.194],[-.246,6.674,-.411],
    [.118,7.364,-.539],[.16,7.987,-.48],[-.035,8.781,-.561],[-.126,9.212,-.47]];
  woodSkin(tree,"#845038",leader,[.657,.499,.432,.361,.327,.278,.244,.203,.182,.169,.14,.123,.092,.057,.024],bole,11,2);
  for(let i=0;i<9;i++){
    const a=2.39996*i+.17*rnd();
    const root=forward(leader[0],a,.964+.231*rnd(),-.274);
    feet.push(root);
    woodSkin(tree,i%2?"#735036":"#755039",[leader[2],forward(leader[1],a,.31,.173),
      forward(leader[0],a,.536,.296),forward(leader[0],a,.787,.211,.098),root],
      [.117,.179,.125,.076,.026],bole,5,1);
  }
  const loose=stream(9826);
  function shortFork(base:P,yaw:number,size:number){
    const c=forward(base,yaw,size*(.087+.13*rnd()),.137+.082*rnd());
    for(let i=0;i<7;i++){
      const outward=i===0,y=outward?yaw:yaw+i*2.39996+rnd()*.22;
      const lift=outward?.098:.365*rnd()-.182;
      const d=outward?.422:.283+.149*rnd();
      const tip=forward(c,y,d*size,lift*size);
      const joint=i===0?c:forward(c,y,.119*size,lift*size*.43-.021);
      const line=i===0?[base,c,tip]:[c,joint,tip];
      const radii=i===0?[.023,.017,.0078]:[.0118,.0091,.0051];
      woodSkin(tree,stems[i%4],line,radii,shoot,outward?3:0,1);
      const count=3+(i%2);
      for(let j=0;j<count;j++){
        const axis=j===0?y:y+(j===2?1:-1)*(.727+(j===3?.986:0)+rnd()*.724);
        const angle=j===0?.663+rnd()*.702:.057+.834*rnd();
        tufts.push({foot:j===3?joint:tip,yaw:axis,tilt:angle,
          length:(.337+.239*rnd())*size,seed:rnd(),lift:.142+.18*rnd()});
      }
      if(i%2===0||loose()<.579){
        tufts.push({foot:joint,yaw:y+1.5+loose()*.887,tilt:.35+loose()*.897,
          length:(.314+.19*loose())*size,seed:loose(),lift:.237});
      }
    }
  }

  const scaffold=[4,5,5,6,7,8,9,9,10,11,12,13];
  scaffold.forEach((k,i)=>{
    const t=i/scaffold.length,base=leader[k];
    const yaw=.224+i*2.39996+.294*rnd();
    const length=(2.676+.641*rnd())*(1-.69*t*t);
    const lift=.516+.368*rnd();
    const scale=1-.612*t;
    const along=(fraction:number,h:number,side=0)=>forward(base,yaw,length*fraction,h,side*scale);
    const sag=-.227+.273*rnd();
    const middle=along(.487,sag,.196);
    const elbow=along(.714,sag+.261,-.055);
    const tip=along(1,lift,.179);
    const line=[base,along(.212,.153,-.031),middle,elbow,along(.897,lift-.069,.229),tip];
    const bark=stems[i%4];
    woodSkin(tree,bark,line,[.189*scale,.147*scale,.116*scale,.081*scale,.046*scale,.021],limb,6,1);
    shortFork(tip,yaw,.951+.269*rnd());
    for(let j=0;j<6;j++){
      const sign=j%2?1:-1;
      const base=j<2?line[2]:j<4?elbow:line[4];
      const angle=yaw+sign*(.39+rnd()*.145+(j<2?1.12:j<4?.649:.093));
      const reach=(.611+.383*rnd())*(1+.124*scale);
      const rise=(.198+rnd()*.489)*(j<4?1:.729);
      const fork=forward(base,angle,reach*.456,rise*.14,sign*.096);
      const bud=forward(base,angle,reach,rise);
      woodSkin(tree,bark,[base,fork,bud],[.058*scale,.034*scale,.014],limb,4,1);
      shortFork(bud,angle,.831+.34*rnd());
      if((j+2*i)%5===0){
        const knob=forward(fork,angle,.098,-.017);
        const curl=forward(fork,angle,.053,-.001,.008*sin(i));
        woodSkin(tree,"#69422d",[fork,curl,forward(fork,angle,.091,-.008),knob],
          [.012,.008,.0063,.0065],shoot,0,1);
        pineCone(tree,knob,angle,(j+2*i)%3===1,rnd,frames);
        cones.push(knob);
      }
    }
    const back=along(.356,.436+lift*.491,.457);
    woodSkin(tree,bark,[middle,along(.501,.341,.343),back],[.066*scale,.039,.018],limb,4,1);
    shortFork(back,yaw+1.655,.864+rnd()*.27);
  });
  shortFork(leader[14],.51,1.083);
  for(let i=0;i<6;i++){
    const a=i*2.39996,bud=forward(leader[13],a,.66*rnd()+.355,.362);
    woodSkin(tree,stems[i%4],[leader[13],bud],[.032,.013],limb,4,1);
    shortFork(bud,a,.947);
  }
  return {tree,far,tufts,cones,feet,frames};
}
