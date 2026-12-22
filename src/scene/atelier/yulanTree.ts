import {Carver,type P} from "./carver";
import {woodSkin} from "./yulanTimber";
import type {YulanTip as Tip} from "./yulanFlowers";

const bark=0,limb=1;
const extend=([x,y,z]:P,a:number,r:number,h:number):P=>[x+Math.sin(a)*r,y+h,z+Math.cos(a)*r];
function random(seed:number){return ()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296}

// The oldest branch bends out of the shade, with a second leader rising
// from the same root. Terminals, including the closed buds, are shared by
// every season. These knots remain on the tree in winter.
export function magnoliaTree(){
  const far:number[]=[],tree=new Carver(false,false,far),tips:Tip[]=[],rnd=random(4521);
  const core:P[]=[[0,-.12,0],[.025,.17,.018],[-.077,.837,.09],[.124,1.77,.031],
    [.305,2.185,-.12],[.498,2.55,-.194],[.297,3.12,-.54],[.322,3.61,-.628],[.071,4.18,-.86]];
  woodSkin(tree,"#876047",core,[.391,.228,.165,.142,.119,.097,.072,.053,.023],bark,15,3);
  for(let k=0;k<7;k++){
    const a=k*2.39996;
    woodSkin(tree,k%2?"#6b4c37":"#805943",[[.017,.32+rnd()*.27,.014],
      extend(core[0],a,.214,.243),extend(core[0],a,.497,.155),extend(core[0],a,.631,-.109)],
      [.072,.098,.054,.013],bark,6,2);
  }
  const trunk:P[]=[core[2],[-.387,1.962,.311],[-.641,2.333,.287],[-.696,2.675,.528],
    [-.901,3.286,.34],[-1.235,3.57,.597]];
  woodSkin(tree,"#98694e",trunk,[.121,.109,.078,.051,.032,.014],bark,11,3);
  const sides:{base:P,axis:number}[]=[];
  const add=(point:P,angle:number,size:number,open:number)=>{
    tips.push({point,angle,size,open,sun:.436+.129*point[1]+.083*(point[0]+point[2])});
  };
  add(core[8],.921,1.241,.947);add(trunk[5],3.8,.973,.843);
  for(let j=0;j<18;j++){
    const lower=j<7;
    const knot=lower?trunk[1+Math.floor(j*4/7)]:core[3+Math.floor((j-7)*.45)];
    const angle=(lower?3.423:1.897)+j*2.39996+rnd()*.432;
    const distance=2.14-.37*(knot[1]-1.53)+.581*rnd();
    const h=(1.131+rnd()*.772)*(1-.083*(knot[1]-1.53));
    const base=extend(knot,angle-.29,.302*distance,h*.383);
    const bend=extend(knot,angle+.102,.7*distance,h*.512);
    const shoulder=extend(knot,angle+.137,.786*distance,h*.724);
    const crest=extend(knot,angle,.944*distance,h);
    const tint=j%3?"#95664b":"#77513b";
    woodSkin(tree,tint,[knot,base,bend,shoulder,crest],[.065,.051,.034,.021,.011],bark,7,2);
    add(crest,angle,.916+.31*rnd(),.66+.32*rnd());
    for(let i=0;i<4;i++){
      const foot=[base,bend,shoulder,crest][i];
      const side=i%2?-1:1,dir=angle+side*(.651+rnd()*.884);
      const elbow=extend(foot,dir,.198+.397*rnd(),.112+.264*rnd());
      const tip=extend(elbow,dir-.382*side,.208+rnd()*.182,.273+rnd()*.364);
      const colour=rnd()>.63?"#a67751":"#875f48";
      woodSkin(tree,colour,[foot,elbow,tip],[.023,.017,.009],limb,4,2);
      add(tip,dir,.781+.441*rnd(),.457+.542*rnd());
      for(let k=0;k<2;k++){
        const pick=dir+(k?1:-1)*(.84+.94*rnd());
        const next=k?elbow:tip;
        const bud=extend(next,pick,.241+.221*rnd(),.114+.186*rnd());
        const sprig=extend(bud,pick-.153,.029+.06*rnd(),.118+rnd()*.105);
        woodSkin(tree,"#84563f",[next,bud,sprig],[.012,.009,.005],limb,4,2);
        sides.push({base:bud,axis:pick+(k?1:-1)*1.641});
        add(sprig,pick,.597+.49*rnd(),rnd()**1.37);
      }
    }
  }
  // Flowering spurs grow laterally off last year's extension. Only
  // accept a secondary bud if it has room to open beside the first.
  for(const {base,axis} of sides){
    if(rnd()<.196)continue;
    const angle=axis+.957*(rnd()-.5);
    const bend=extend(base,angle,.097+.056*rnd(),.065+.102*rnd());
    const point=extend(bend,angle-.191,.121*rnd(),.107+.144*rnd());
    if(tips.some(({point:p})=>Math.hypot(p[0]-point[0],p[1]-point[1],p[2]-point[2])<.214))continue;
    woodSkin(tree,"#83614c",[base,bend,point],[.0074,.006,.0038],limb,4);
    tips.push({point,angle,size:.661+.325*rnd(),open:.26+.73*rnd(),spur:true,
      sun:.399+.129*point[1]+.083*(point[0]+point[2])});
  }
  return {tree,far,tips};
}
