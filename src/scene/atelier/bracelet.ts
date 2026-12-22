import * as T from "three";
import {BESPOKE_MATERIALS,BESPOKE_SPACERS,KEEPSAKE_ITEMS} from "../../rituals/keepsakeCatalog";
import {Carver,gradient,tau,type P} from "./carver";
import {jewels,stone,type Mineral,type Specimen} from "./gem";
import {bronze,cord,gold,halo,light,red} from "./ornament";
import {GOLD,JEWEL,THREAD} from "./wardrobe";

const stock=KEEPSAKE_ITEMS.filter(x=>x.slot==="bracelet");
const gilt="#ebb049",pearl="#fbedd3",pine="#198768",rush="#53b29a",lake="#7cdbe6",cobalt="#236ba5";
const ruby="#bc1c1c",resin="#ec9419",ebony="#302732";
export const around=18,rad=1.134;
const pieces=stock.map(i=>i.primaryHex.toLowerCase());
const work=BESPOKE_MATERIALS.map(i=>i.hex.toLowerCase());
const mats=[stone.china,stone.sandal,stone.aqua,stone.jasper,stone.amber,stone.vermeil,stone.obsidian];
const paints=[pearl,pine,lake,ruby,resin,gilt,ebony];
export function jewelTone(hex:string,accent?:string){
  const standard=pieces.indexOf(hex.toLowerCase());
  const ix=work.indexOf(hex.toLowerCase());
  const tone=standard!==-1?standard:ix===5?6:Math.max(0,ix);
  const pattern=accent?BESPOKE_SPACERS.findIndex(x=>x.hex.toLowerCase()===accent.toLowerCase()):-1;
  const spacer=pattern!==-1?pattern:[0,2,0,1,0,1,3][tone];
  return {tone,spacer,thread:[cord,"#114436","#165983",cord,"#c44618",red,"#1a1119"][tone]};
}

// Map the visual order of the boudoir strand onto the same sequence of
// stones on the left wrist. Every fourth interval has a pair of gold caps.
export function sequence(tone:number,j:number):Specimen {
  const pos=Math.min(j,around-j),rainbow=tone===5;
  const ix=rainbow?[0,1,1,2,2,2,0,3,3,4][pos]:tone;
  const main=paints[ix];
  let tint=main,cut:Mineral=mats[ix];
  if(ix===0){
    if(pos===1||pos===7){tint=pos===7?pine:rush;cut=stone.jade}
  }else if(ix===1){
    if(pos%3===1){tint=pos===4?rush:pine;cut=stone.jade}
    else tint=pos===2?"#713122":"#492127";
  }else if(ix===2){
    if(pos===5||pos===1){tint=pearl;cut=stone.china}
    else if(pos%3===0){tint=cobalt;cut=stone.aqua}
  }else if(ix===3){
    if(pos===1||pos===6){tint="#68111a";cut=stone.jasper}
    else tint=pos===2||pos===8?"#f1532f":ruby;
  }else if(ix===4){
    tint=pos===1||pos===5?"#99440f":pos%2?"#f5cf70":resin;
  }else if(ix===6){
    if(pos===2||pos===7){tint=red;cut=stone.jasper}
    else tint="#312932";
  }
  const seed=(.177+j*.618)%1;
  const shift=seed*.112;
  return {tint:gradient(tint,"#080405",shift),cut,seed,rim:pos===1||pos===6||pos===9?1:pos===5?.69:0};
}

export function wrist(g:Carver,hex:string,wide:boolean){
  const {tone,thread}=jewelTone(hex);
  const y=wide?.798:.815;
  const point=(j:number):P=>[.283+.062*Math.sin(tau*j/around),y-.005*Math.cos(tau*j/around),
    .082+.075*Math.cos(tau*j/around)];
  g.line(thread,Array.from({length:around+1},(_,j)=>point(j)),.0057,THREAD,6);
  for(let j=0;j<around;j++){
    const p=point(j);
    if(j===0){
      g.dome(gilt,p,[.024,.022,.015],GOLD,12,8);
      g.dome(paints[tone],[p[0],y-.005,p[2]+.012],[.016,.014,.007],JEWEL,10,6);
      continue;
    }
    const {tint,rim}=sequence(tone,j),r=j===1||j===around-1?.009:.0122;
    g.dome(tint,p,[r,r,r],JEWEL,10,7);
    if(rim===1)g.dome(gold,point(j+.46),[.006,.007,.006],GOLD,7,5);
  }
}

export function trigrams(g:Carver,r:number,z:number,color:string){
  // The eight sets are read from the inside of the ring outwards.
  [7,3,5,1,0,4,2,6].forEach((lines,i)=>{
    const a=tau*i/8,c=Math.cos(a),s=Math.sin(a);
    for(let j=0;j<3;j++){
      const radius=(.894+.106*j)*r;
      const broken=(lines&(1<<j))===0;
      for(const dx of broken?[-.155,.155]:[0]){
        g.block(color,[c*dx*r+s*radius,c*radius-s*dx*r,z],
          [r*(broken?.231:.54),.049*r,.032*r],GOLD,0,0,-a);
      }
    }
  });
}

const spacerColors=["#175e67","#211c28","#226392","#8b1717"];
const gems=["#ece3ce","#c82e21","#3ed2b7","#3c1d26"];
export const enamel=(pattern:number)=>spacerColors[pattern];
export function roundel(g:Carver,pattern:number,inscribed=false){
  const bg=enamel(pattern);
  const layer=(r:number,z:number,d:number,hue:string,metal=true)=>{
    g.patch(48,1,hue,metal?GOLD:0,(u,v)=>{
      const a=tau*u;return [r*Math.sin(a),r*Math.cos(a),z+d*(v-.5)];
    },true,true);
    for(const dir of [-1,1]){
      g.patch(48,1,hue,metal?GOLD:0,(u,v)=>{
        const a=tau*u*dir;return [v*r*Math.sin(a),v*r*Math.cos(a),z+dir*d*.5];
      },true);
    }
  };
  layer(.238,0,.108,bronze);
  layer(.245,0,.069,gold);
  layer(.225,.006,.118,bg,false);
  for(const dir of [-1,1]){
    halo(g,0,0,.061*dir,.226,.011,gold);
    halo(g,0,0,.067*dir,.194,.0061,light);
  }
  for(let i=0;i<32;i++){
    const a=tau*i/32,x=Math.sin(a),y=Math.cos(a);
    g.dome(gold,[.212*x,.212*y,.066],[.011,.011,.012],GOLD,8,5);
    g.dome(bronze,[.244*x,.244*y,0],[.007,.007,.032],GOLD,6,5);
  }
  if(pattern===1){
    trigrams(g,.146,.073,light);
    halo(g,0,0,.071,.094,.007,gold);
  }else{
    const n=[9,8,5,6][pattern];
    for(let j=0;j<n;j++){
      const phi=tau*j/n,c=Math.cos(phi),s=Math.sin(phi);
      const petal=pattern===0;
      const x=.121*s,y=.121*c;
      if(pattern===3)g.block(gold,[x,y,.072],[.058,.058,.014],GOLD,0,0,.785-phi);
      if(pattern===2){
        g.dome("#39a49e",[x,y,.078],[.052,.045,.014],JEWEL,14,7,-phi);
        g.dome("#357ca6",[x+.039*c,y-.039*s,.076],[.023,.028,.014],JEWEL,12,6,-phi);
      }
      g.line(light,Array.from({length:25},(_,i):P=>{
        const a=tau*i/24,r=.12+.058*Math.cos(a);
        const q=phi+(.213+(petal?.012:.143))*Math.sin(a)+(pattern===2?.245*Math.cos(a):0);
        return [r*Math.sin(q),r*Math.cos(q),.088+.009*Math.sin(a)];
      }),.008,GOLD,6);
      if(petal)g.dome(gems[pattern],[x,y,.072],[.017,.039,.015],JEWEL,10,7,-phi);
    }
  }
  if(!inscribed){
    halo(g,0,0,.094,.063,.011,gold);
    g.dome(gems[pattern],[0,0,.089],[.061,.061,.036],JEWEL,22,15);
  }else{
    layer(.13,.096,.044,bg,false);
    halo(g,0,0,.115,.134,.007,light);
  }
}

export function strand(
  root:T.Group,frame:Carver,hex:string,accent:string|undefined,
  track:<A extends {dispose:()=>void}>(value:A)=>A,
){
  const {tone,spacer,thread}=jewelTone(hex,accent);
  const set=jewels({track},root,around-1,"Polished temple beads",56);
  const jig=new T.Object3D();
  const coord=(j:number):P=>[rad*Math.sin(tau*j/around),-rad*Math.cos(tau*j/around),0];
  frame.line(thread,Array.from({length:around*5+1},(_,i)=>coord(i/5)),.035,0,9);
  for(let j=1;j<around;j++){
    const pos=Math.min(j,around-j),end=pos===1,angle=tau*j/around;
    const [x,y,z]=coord(j),spec=sequence(tone,j);
    const r=end?.133:pos===6||pos===5?.183:.192;
    jig.position.set(x,y,z);
    jig.rotation.set(0,j*1.643,angle-Math.PI*.5,"ZXY");
    jig.scale.setScalar(r);
    jig.updateMatrix();set.mesh.setMatrixAt(j-1,jig.matrix);
    set.set(j-1,spec);
    if(end||pos===5||pos===9){
      for(const dir of [-1,1]){
        // A collar perpendicular to the cord, with a rolled wire edge.
        const k=angle-Math.PI*.5;
        const tube=(offset:number,radius:number,width:number,color:string)=>{
          frame.line(color,Array.from({length:27},(_,i):P=>{
            const a=tau*i/26,q=radius*Math.sin(a),d=dir*r*offset;
            return [x+q*Math.cos(k)-d*Math.sin(k),y+q*Math.sin(k)+d*Math.cos(k),radius*Math.cos(a)];
          }),width,GOLD,8);
        };
        tube(.835,.551*r,.012,gold);
        tube(.91,.451*r,.016,bronze);
        tube(.941,.365*r,.011,light);
      }
    }
  }
  set.update(true);
  for(const sign of [-1,1])frame.dome(gold,coord(.598*sign),[.048,.06,.066],GOLD,18,9);
  return spacer;
}
