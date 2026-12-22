import * as T from "three";
import {finish as F} from "./patina";
import {type P,tau} from "./carver";
import {Model,Studio,pair,white} from "./studio";
import {press,leaves} from "../../world/pressPlan";
import {plants,inks,plates,restoreBook,type PrintBook} from "../../rituals/gardenPress";
import {gardenLetter,signature} from "../../rituals/gardenCarving";
import {KAI} from "../../rituals/inscription";

const gold="#ffe2a7",scarlet="#bf281b",jade="#389989",night="#223550",bone="#ffefcd";
const lac=F.rosewood,metal=F.gilded,colour=F.painted;
const pi=Math.PI;
function screen(g:Model){
  for(const [i,leaf] of leaves.entries()){
    const {x,y,z,angle}=leaf;
    g.place([x,y,z],angle,()=>{
      g.bevel(lac,[0,0,0],.238,.45,.014,.0035);
      g.panel(F.brocade,[0,0,.0073],.213,.42,0,bone);
      g.bevel(F.brass,[0,0,.008],.195,.354,.004,.001);
      for(const s of pair){
        g.cube(metal,[s*.112,0,.008],[.0024,.437,.002],gold);
        g.cube(metal,[0,s*.218,.008],[.224,.0026,.002],gold);
        g.bevel(lac,[s*.095,-.243,0],.028,.041,.02,.0035);
        g.bevel(metal,[s*.095,-.26,0],.029,.005,.022,.002);
        g.panel(F.lotusWood,[0,.192*s,.009],.174,.023);
        for(const t of pair){
          g.cube(metal,[s*.108,t*.212,.010],[.016,.004,.003]);
          g.cube(metal,[s*.11,t*.208,.010],[.004,.015,.003]);
          if(!g.simple)g.dome(gold,[s*.109,t*.207,.012],[.0025,.0025,.0018],metal,7,4);
        }
      }
    });
    if(i<3){
      const a=x-.1155,b=z+(i%2?-.032:.032);
      for(const s of pair){
        g.drum(metal,[a,y+s*.126,b],.0057,.058,gold,8);
        for(const t of pair)g.drum(F.brass,[a,y+s*.126+t*.021,b],.0062,.007,bone,8);
      }
    }
  }
}
function blueCup(g:Model){
  const cobalt="#193873";
  g.turned(F.china,[0,0,0],[[0,.033],[.005,.034],[.01,.03],[.019,.045],[.043,.051],
    [.06,.05],[.092,.039],[.109,.042],[.111,.045],[.113,.044],[.113,.04],[.097,.035],[.041,.041]],white,31);
  g.drum(colour,[0,.042,0],.041,.006,night);
  for(const [y,r] of [[.016,.042],[.025,.049],[.084,.042],[.092,.04],[.111,.045]]){
    g.torus(colour,[0,y,0],r,.00145,cobalt,false,25);
  }
  if(g.simple)return;
  for(let j=0;j<7;j++)g.place([0,0,0],tau*j/7,()=>{
    g.line(cobalt,[[-.012,.033,.05],[0,.045,.051],[.018,.066,.044]],.00157,colour,5);
    for(const s of pair)g.line(cobalt,[[.008,.054,.05],[.002,.066,.05],[s*.013,.078,.043]],
      [.0004,.0036,.0004],colour,6,3);
  });
  for(let i=0;i<6;i++){
    g.place([0,.046,0],i*2.34,()=>{
      const l=.205+.023*Math.sin(i*4),d=-.09-.051*i;
      g.place([.008,0,0],0,()=>{
        g.drum(i%2?lac:F.walnut,[0,l/2,0],.0052,l,gold,10);
        for(const s of pair)g.drum(metal,[0,l-.008+.003*s,0],.00594,.0024,gold,10);
        g.turned(colour,[0,l,0],[[0,.006],[.01,.007],[.021,.005],[.04,.00035]],i%3===0?bone:"#403326",10);
      },1,0,d);
    });
  }
}

function rubbers(g:Model){
  const indigo="#162843";
  // A Duan-style pool. The shallow reservoir dips into a low oval rim.
  g.loft("#514347",[[0,.091,.077],[.009,.095,.084],[.033,.094,.083],
    [.041,.089,.078],[.041,.073,.065],[.025,.071,.063],[.025,.001,.001]],F.slate,38);
  g.loft("#161419",[[.027,.072,.063],[.029,.07,.063],[.03,.0004,.0004]],colour,36);
  if(g.simple)return;
  for(let i=0;i<3;i++){
    const rim:P[]=[];
    for(let j=0;j<=16;j++){
      const t=j/16*pi-.76+i*1.94;
      rim.push([.082*Math.sin(t),.0418,.072*Math.cos(t)]);
    }
    g.line(gold,rim,.0013,F.brass,6);
  }
  // Unbleached cotton, pleats running up to the bound grip.
  g.place([.003,.004,-.156],-.04,()=>{
    g.drum(F.jade,[0,.005,0],.063,.012,white);
    g.torus(metal,[0,.012,0],.0604,.0023,gold);
    g.loft(bone,[[.011,.048,.048],[.017,.053,.053],[.034,.055,.055],
      [.048,.048,.048],[.061,.027,.027],[.067,.013,.013],[.098,.0135,.0135],[.12,.018,.018]],
      colour,44,.013);
    for(let i=0;i<17;i++){
      const a=tau*i/17;
      const at=(y:number,r:number):P=>[r*Math.cos(a),y,r*Math.sin(a)];
      g.line("#e2c69a",[at(.036,.054),at(.049,.046),at(.061,.026),at(.067,.012)],
        [.00035,.0019,.0015,.0002],colour,5,2);
    }
    g.drum(colour,[0,.084,0],.0148,.031,indigo);
    for(let j=0;j<5;j++)g.torus(colour,[0,.069+j*.006,0],.014,.0024,j===0||j===4?gold:"#7e5743",false,15);
    g.drum(metal,[0,.114,0],.019,.024,gold);
    g.dome(jade,[0,.127,0],[.016,.009,.016],F.jade,15,7);
    g.line(scarlet,[[0,.091,0],[.017,.046,.056],[.041,.004,.068],[.054,0,.072]],.00184,colour,6,4);
    g.dome(gold,[.052,.004,.072],[.006,.006,.006],metal,9,5);
  });
}
function stamp(g:Model){
  g.drum(F.china,[0,.017,0],.055,.03);
  g.torus(F.brass,[0,.032,0],.054,.0027,gold);
  g.dome(scarlet,[0,.032,0],[.05,.008,.05],colour);
  g.place([.103,0,.023],-.33,()=>{
    g.bevel(F.amber,[0,.028,0],.073,.056,.073,.007,gold);
    g.bevel(metal,[0,.059,0],.071,.008,.071,.003);
    g.dome("#339688",[0,.075,0],[.031,.023,.031],F.jade);
    if(!g.simple){
      g.torus(metal,[0,.098,0],.016,.0032,gold,true,18);
      for(let i=0;i<3;i++){
        const path:P[]=[[0,.105,0],[.025,.101,.008],[.044,.052,.041],
          [.061,.003,.058],[.105,.002,.03+i*.002],[.138,.002,.048]];
        g.line(i===1?gold:scarlet,path,.00158,colour,7,4);
      }
      g.dome(gold,[.137,.006,.048],[.009,.009,.009],metal,9,6);
      for(let j=-5;j<=5;j++){
        g.line(scarlet,[[.137,.006,.048],[.149,.002,.059+j*.001],[.171,.001,.084+j*.002]],
          [.003,.0016,.0011],colour,5,3);
      }
    }
  });
}

function desk(g:Model){
  const y=press.height;
  g.bevel(lac,[0,.781,0],1.354,.114,.622,.019,gold);
  g.bevel(F.brass,[0,.759,0],1.359,.019,.625,.006,bone);
  g.bevel(lac,[0,.714,0],1.285,.064,.554,.009);
  for(const s of pair){
    g.panel(F.lotusWood,[0,.645,.204*s],.981,.115,s>0?0:pi);
    g.bevel(lac,[0,.571,.184*s],.983,.032,.048,.008);
    g.bevel(lac,[.522*s,.391,0],.123,.664,.434,.021);
    g.bevel(lac,[.522*s,.071,0],.201,.137,.553,.021);
    g.bevel(F.brass,[.522*s,.021,0],.209,.024,.558,.008);
    g.cube(metal,[0,.839,.284*s],[1.292,.002,.003],gold);
    g.cube(metal,[.646*s,.839,0],[.003,.002,.568],gold);
    for(const e of pair){
      g.dome(gold,[.626*s,.84,e*.262],[.009,.003,.009],metal,10,4);
      g.line(gold,[[.571*s,.84,e*.274],[.603*s,.84,e*.274],[.603*s,.84,e*.241],
        [.637*s,.84,e*.241],[.637*s,.84,e*.199]],.0019,metal,5);
    }
  }
  // Brass-edged silk mat and a replaceable carved block.
  g.bevel(F.brass,[0,.841,.037],.417,.006,.465,.002);
  g.bevel(F.brocade,[0,.847,.037],.406,.007,.454,.002,night);
  g.bevel(lac,[0,.859,.043],.307,.019,.417,.003);
  g.bevel(F.walnut,[0,.872,.043],.291,.009,.4,.002,gold);
  g.bevel(colour,[0,.879,.043],.288,.006,.394,.002,bone);
  for(const s of pair){
    g.bevel(F.jade,[.18*s,.86,.047],.028,.019,.321,.005,jade);
    g.bevel(metal,[.18*s,.868,.047],.019,.005,.322,.002);
    for(const f of pair){
      g.bevel(F.brass,[.18*s,.864,.047+f*.147],.034,.027,.012,.003,gold);
      g.dome(scarlet,[.18*s,.877,.047+f*.147],[.005,.004,.005],colour,8,4);
    }
  }
  // Rolled papers and bamboo spindles.
  for(let j=0;j<2;j++){
    const x=-.284-j*.093;
    g.place([x,y+.043,.044],j?.011:-.101,()=>{
      g.shaft(lac,[0,0,-.211],[0,0,.211],.021,gold);
      g.shaft(F.satin,[0,0,-.171],[0,0,.171],.043,j?bone:white,28);
      for(const s of pair){
        g.shaft(F.brass,[0,0,s*.207],[0,0,s*.218],.024,gold);
        g.shaft(colour,[0,0,s*.216],[0,0,s*.217],.021,bone);
        g.shaft(F.brocade,[0,0,s*.171],[0,0,s*.146],.044,j?bone:white);
        g.shaft(colour,[0,0,s*.032],[0,0,s*.02],.0441,j?scarlet:"#175d75");
        if(!g.simple){
          g.torus(metal,[0,0,s*.146],.0436,.0017,gold,true);
          g.torus(colour,[0,0,s*.172],.036,.0074,bone,true);
          g.line(j?scarlet:night,[[0,.044,0],[s*.026,.059,.038],[s*.011,.06,.047],
            [0,.044,0],[s*.003,.044,-.053],[s*.017,.042,-.084]],.002,colour,6,4);
        }
      }
    });
  }
  g.place([.306,y,.107],-.124,()=>rubbers(g));
  g.place([-.548,y,.014],.234,()=>blueCup(g));
  g.place([.456,y,-.06],-.052,()=>stamp(g));
  for(let j=0;j<2;j++){
    const s=j?1:-1;
    g.bevel(F.brocade,[.497*s,y+.009,.179],.111,.017,.129,.003,bone);
    g.drum(F.china,[.497*s,y+.028,.179],.059,.032);
    g.dome(j?jade:night,[.497*s,y+.044,.179],[.05,.004,.05],colour,20,6);
    g.torus(metal,[.497*s,y+.044,.179],.054,.003,gold);
  }
  screen(g);
}

// A dragon in the round. Pearl, muzzle, horns, and curling whiskers
// catch different light when one moves around a corner of the tablet.
export function carvedLintel(g:Model){
  for(const s of pair){
    const rim=.75*s;
    for(let i=0;i<5;i++){
      const y=1.76+i*.476;
      g.panel(F.lotusBand,[rim,y,.935],.136,.365,0,bone,.012);
      g.dome(gold,[rim,y+.218,.938],[.034,.037,.025],F.brass,10,5);
    }
    if(g.simple)continue;
    g.line(gold,[[rim,1.482,.936],[rim,1.61,.962],[rim,1.739,.955]],.007,F.brass,7);
    g.dome("#aed1bc",[rim,1.57,.962],[.021,.063,.025],F.jade,12,7);
    for(const j of pair){
      g.line(bone,[[rim,4.428,.931],[rim+s*j*.046,4.338,.968],[rim+s*j*.039,4.221,.963]],
        [.019,.039,.001],F.marble,6,5);
    }
    g.place([0,4.334,.972],0,()=>{
      g.dome(bone,[s*.077,.023,.038],[.084,.089,.078],F.marble,12,9);
      g.dome(night,[s*.085,.027,.117],[.022,.019,.012],F.slate,12,7);
      g.dome(gold,[s*.08,.032,.13],[.005,.004,.003],metal,8,4);
      g.line(bone,[[s*.062,.056,.077],[s*.129,.091,.068],[s*.196,.162,.046],[s*.278,.183,.032]],
        [.026,.033,.014,.002],F.marble,7,3);
      g.line(bone,[[s*.166,.134,.058],[s*.158,.193,.075],[s*.196,.203,.086]],
        [.017,.012,.001],F.marble,7,4);
      g.line(bone,[[s*.031,.036,.119],[s*.122,.076,.111],[s*.194,.083,.081],[s*.26,.136,.033]],
        [.013,.023,.016,.002],F.marble,6,3);
      g.line(gold,[[s*.067,-.048,.138],[s*.163,-.079,.17],[s*.269,-.041,.12],
        [s*.382,-.062,.083],[s*.417,-.024,.091],[s*.38,-.003,.109]],
        [.013,.01,.009,.008,.006,.001],F.brass,7,4);
      for(let j=0;j<3;j++){
        g.line(bone,[[s*.093,.051-.045*j,.067],[s*.192,.015-.057*j,.041],[s*.26,.046-.084*j,.005]],
          [.012,.041,.002],F.marble,7,4);
      }
    });
  }
  if(g.simple)return;
  g.dome(bone,[0,4.29,1.068],[.102,.071,.101],F.marble,14,8);
  g.dome(gold,[0,4.198,1.073],[.057,.057,.054],metal,14,8);
  for(const s of pair)g.dome("#825241",[s*.041,4.294,1.16],[.014,.008,.009],F.brass,9,5);
}

export function printShop(studio:Studio){
  const {x,yaw,z}=press;
  const deskShape=studio.shape("Ink and paper",desk);
  const shop=studio.limit(new T.Group(),x,z,34);
  studio.root.add(shop);shop.position.set(x,0,z);shop.rotation.y=yaw;
  const table=studio.copy("Ink and paper",deskShape,[0,0,0],0,1,true,shop);
  studio.outline(table,x,z,13,desk);
  studio.floor.mark(x,z,1.389,.67,.677,.71);
  // Four sheets and a loose proof share one material and upload.
  const empty=restoreBook();
  if(typeof document==="undefined")return {hang(_?:PrintBook){}};
  const w=320,h=588;
  const cloth=document.createElement("canvas");
  cloth.width=w*5;cloth.height=h;
  const t=studio.track(new T.CanvasTexture(cloth));
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  const surface=studio.track(new T.MeshStandardMaterial({
    map:t,roughness:.85,emissiveMap:t,emissive:0xfff4e3,emissiveIntensity:.303
  }));
  const at=studio.track(new T.PlaneGeometry(1,1));
  for(let i=0;i<5;i++){
    const face=studio.track(at.clone());
    const uv=face.getAttribute("uv");
    for(let j=0;j<uv.count;j++)uv.setX(j,(uv.getX(j)*.984+.008+i)/5);
    const backing=new T.Mesh(face,surface);
    if(i===4){
      backing.position.set(0,.883,.043);backing.rotation.x=-pi/2;
      backing.scale.set(.208,.378,1);
    }else{
      const {x,y,z,angle}=leaves[i];
      backing.position.set(x+.011*Math.sin(angle),y,z+.011*Math.cos(angle));
      backing.rotation.y=angle;
      backing.scale.set(.188,.346,1);
    }
    shop.add(backing);
  }
  const c=cloth.getContext("2d")!;
  c.fillStyle="#e8ce99";c.fillRect(0,0,cloth.width,h);
  let book=empty;
  const cards:string[]=[];

  function hang(next?:PrintBook){
    book=next??empty;
    for(let i=0;i<5;i++){
      const k=i===4?book.open:plants[i];
      const sheet=book.sheets[k],done=sheet.progress===1;
      const code=k+(done?sheet.ink+sheet.stamp:"cut");
      if(cards[i]===code)continue;
      cards[i]=code;
      c.save();c.translate(i*w,0);
      const paper=c.createLinearGradient(0,0,w,h);
      paper.addColorStop(0,"#eaca97");paper.addColorStop(.5,"#fff7d9");paper.addColorStop(1,"#efcc8a");
      c.fillStyle=paper;c.fillRect(0,0,w,h);
      if(done){
        const {edge,dark,dye}=inks[sheet.ink];
        const grad=c.createLinearGradient(0,0,w,h);
        grad.addColorStop(0,edge);grad.addColorStop(.33,dark);grad.addColorStop(1,dye);
        c.fillStyle=grad;c.fillRect(16,22,w-32,h-44);
        gardenLetter(c,k,19,25,w-38,h-50,"#fff1d3");
        signature(c,k,sheet.stamp,w-48,288,44);
      }else{
        gardenLetter(c,k,15,25,w-30,h-50,i===4?"#86614e":"#94694056");
        if(i!==4){
          c.font="600 53px "+KAI;c.fillStyle="#886446";c.textAlign="center";c.textBaseline="middle";
          c.fillText(plates[k].plant,w*.73,h*.695,60);
        }
      }
      c.restore();t.needsUpdate=true;
    }
  }
  hang(book);
  return {hang};
}
