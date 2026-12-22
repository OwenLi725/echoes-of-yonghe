import {embeddedArt} from "../embeddedArt";
import * as T from "three";
import images from "../../assets/palace/lokapala.webp?inline";
import {makeFlames} from "../threeAges";
import {GATE as h,HANGINGS} from "../../world/gatePlan";
import {Model,Studio,pair,blue,gold,white,jade,rose} from "./studio";
import {finish as F} from "./patina";
import {lamp,palaceBase,tapestry} from "./treasury";
import {spray} from "./flower";
import {porcelainVase} from "./tea";
import {tau,mix,type P} from "./carver";

const pi=Math.PI,umber="#522119",red="#ab2930",lapis="#273045";
const cz=-.688;

// The pierced back of the gilt seat. The right and left halves carry
// matching scrolls, beads, chased bosses and small turquoise settings.
function back(g:Model){
  g.place([0,0,cz],0,()=>{
    g.bevel(F.walnut,[0,2.134,0],2.347,1.78,.217,.093);
    g.bevel(F.gilded,[0,2.173,.099],2.288,1.701,.125,.047,gold);
    g.panel(F.red,[0,2.216,.166],2.099,1.514);
    for(const s of pair){
      g.place([0,0,0],0,()=>{
        const arc:P[]=[[1.113,1.398,.231],[1.132,1.869,.178],[1.176,2.216,.168],
          [1.267,2.497,.163],[1.234,2.721,.171],[1.163,2.773,.174],[.946,2.844,.163],
          [.688,3.063,.158],[.597,3.226,.167],[.641,3.419,.161],[.691,3.541,.16],
          [.674,3.697,.171],[.59,3.799,.178],[.379,3.863,.181],[.126,3.973,.181],[0,4.096,.179]];
        g.line(umber,arc,.088,F.walnut,9,3);
        g.line(gold,arc.map(([x,y,z])=>[x,y,z+.047]),.077,F.gilded,10,3);
        g.line(gold,arc.map(([x,y,z])=>[x-.089,y-.043,z+.049]),.033,F.brass,8,3);
        for(let j=1;j<arc.length;j++){
          const [x,y,z]=arc[j];
          const col=j%2===0?"#149884":"#b72b24";
          g.dome(gold,[x,y,z+.115],[.049,.049,.034],F.gilded,9,6);
          g.dome(col,[x,y,z+.139],[.03,.032,.019],F.glaze,8,6);
          if(!(j%2)&&j!==14){
            g.place([x+.011,y,z-.006],(j%3-.94)*.14,()=>{
              for(const k of pair){
                const path:P[]=[];
                for(let t=0;t<16;t++){
                  const a=t*.452,r=.143-t*.00809;
                  path.push([.099-r*Math.cos(a),.128*k+r*Math.sin(a)*k,.024+.009*t]);
                }
                g.line(gold,path,path.map((_,i)=>.035-i*.00163),F.gilded,7);
              }
              for(let t=0;t<3;t++)g.dome(gold,[.142,.092*(t-1),.077],[.078,.029,.041],F.brass,9,6,.123*t);
            },j>7?.856:1,0,j>6?.736:.134);
          }
        }
        // Diamond-lattice binding along the side of the dais.
        g.bevel(F.lacquer,[1.106,1.759,.568],.17,.185,1.251,.045);
        g.bevel(F.gilded,[1.106,1.864,.573],.207,.054,1.249,.019,gold);
        for(const p of [.13,.558,1.022]){
          g.turned(F.brass,[1.106,1.353,p],[[0,.083],[.046,.084],[.085,.041],[.108,.055],[.166,.087],
            [.243,.054],[.282,.044],[.318,.077],[.344,.077]],gold,13);
        }
        g.dome(gold,[1.106,1.936,1.113],[.088,.109,.087],F.gilded,11,8);
      },1,0,0,s<0);
    }
    g.dome(gold,[0,4.028,.267],[.094,.127,.066],F.gilded,14,9);
    g.dome("#b52609",[0,4.033,.303],[.063,.073,.049],F.glaze,14,9);
  });
}

function fruit(g:Model,p:P,k:number){
  g.place(p,.173*k,()=>{
    g.turned(F.gilded,[0,0,0],[[0,.068],[.018,.084],[.044,.057],[.068,.122],[.088,.179],[.092,.188],[.094,.018]],gold,23);
    g.turned(F.china,[0,.077,0],[[0,.043],[.041,.157],[.073,.208],[.085,.21],[.092,.198],[.044,.126],[.044,.01]],white,24);
    g.torus(F.gilded,[0,.163,0],.21,.006,gold,false,19);
    for(let i=-1;i<6;i++){
      const x=i<0?0:.121*Math.sin(i*tau/6),y=i<0?.303:.199,z=i<0?0:.121*Math.cos(i*tau/6);
      const tone=k<0?(i%2?"#f27740":"#f79245"):k===0?(i%2?"#d6442d":"#f5534b"):(i%2?"#fff2b1":"#ffd384");
      g.dome(tone,[x,y,z],[.07,.067,.071],F.petal,9,7);
      if(k===1)g.dome("#f47768",[x,y+.047,z],[.041,.031,.039],F.petal,8,5);
      if(i===-1||i%2)g.dome("#7d8d32",[x+.022,y+.061,z],[.019,.012,.052],F.leaf,8,5,.75*i);
    }
  });
}

function shrine(g:Model,fire:T.Vector3[]){
  palaceBase(g,[0,h.floor,-.166],2.667,1.444,.936,5);
  palaceBase(g,[0,h.floor,1.083],3.283,.417,.764,6);
  g.bevel(F.lacquer,[0,3.059,-1.04],3.573,5.108,.169,.04);
  tapestry(g,[0,1.362,-.891],3.522,4.264,F.red);
  g.bevel(F.walnut,[0,5.237,-.129],3.739,.217,2.47,.068);
  for(let i=-1;i<=1;i++){
    const x=i*1.056;
    g.bevel(F.gilded,[x,4.506,-.754],.88,1.236,.061,.023);
    g.panel(i?F.blue:F.red,[x,4.49,-.707],.812,1.151);
    g.panel(i?F.phoenixBand:F.dragon,[x,4.518,-.694],.716,.86);
    g.shaft(F.gilded,[x-.473,3.902,-.677],[x+.473,3.902,-.677],.041,gold,9);
    fruit(g,[i*.539,1.205,1.053],i);
  }
  back(g);
  for(const s of pair){
    for(const depth of [-.928,.841]){
      g.turned(F.lacquer,[s*1.638,1.164,depth],[[0,.138],[.216,.113],[3.641,.085],[3.978,.137]]);
      for(const y of [1.326,4.732,4.91])g.drum(F.gilded,[s*1.638,y,depth],.128,.068,gold,12);
    }
    g.place([s*1.647,0,-.049],s*pi*.5,()=>{
      g.bevel(F.lacquer,[0,1.014,-.087],1.624,1.096,.21,.036);
      g.panel(F.lotusWood,[0,1.002,.055],1.483,.877);
      g.panel(F.lattice,[.021,3.214,.009],1.704,3.42);
      g.bevel(F.gilded,[0,1.586,.012],1.816,.084,.127,.017);
    });
    lamp(g,fire,s*.996,1.218,1.228,1.276);
    porcelainVase(g,[s*1.423,1.204,1.064],1.306);
    g.torus(F.gilded,[s*1.423,1.949,1.064],.124,.012,gold);
  }
  // A crimson scalloped valance frames the image without shading its face.
  for(let j=-2;j<=2;j++){
    const cx=j*.674;
    for(const [base,k,shade] of [[0,F.red,white],[.853,F.blue,white],[.959,F.gilded,gold]] as const){
      g.patch(29,6,shade,k,(u,v)=>{
        const t=(1-v)*(1-base)+base;
        const length=.149+.189*Math.sin(u*pi)+.068*Math.abs(j);
        const rip=Math.sin(u*tau*6-.686*t);
        return [cx+(u-.5)*.677,5.166-length*t,.985+.021*rip+base*.015,.786+.155*rip,u,1-t];
      });
    }
    g.dome(gold,[cx,4.85-.068*Math.abs(j),1.028],[.039,.051,.037],F.gilded,8,6);
  }
  // North face, featuring the wheel's eight spokes in
  // low relief. The back remains visible from both passageways.
  g.place([0,0,-1.186],pi,()=>{
    g.bevel(F.lacquer,[0,.916,0],3.507,.973,.237,.029);
    g.bevel(F.gilded,[0,1.423,0],3.557,.048,.31,.014);
    g.panel(F.lotusWood,[0,.924,.161],3.379,.747);
    g.panel(F.blue,[0,3.296,-.002],3.34,3.538);
    g.panel(F.dragon,[0,2.973,.054],2.47,2.465,0,"#d6b680");
    for(const r of [.195,.737,.852])g.torus(F.gilded,[0,3.033,.124],r,.033,gold,true,37);
    for(let j=0;j<8;j++){
      g.place([0,3.033,.135],0,()=>{
        g.turned(F.gilded,[0,.148,0],[[0,.069],[.078,.061],[.119,.074],[.279,.036],[.524,.073],[.571,.057],[.609,.081]],gold,12);
        g.dome(gold,[0,.961,.001],[.057,.124,.072],F.gilded,8,6);
      },1,0,j*tau/8);
    }
    g.dome("#239787",[0,3.033,.161],[.142,.14,.068],F.glaze,14,8);
    for(const s of pair)g.panel(F.lotusBand,[s*1.417,3.241,.019],.313,3.39);
  });
}

function paintings(g:Model,art:Model,fire:T.Vector3[]){
  for(const side of pair){
    const turn=-side*pi/2;
    g.place([side*8.238,0,0],turn,()=>{
      g.bevel(F.lacquer,[0,3.031,0],5.517,5.093,.201,.036);
      tapestry(g,[0,1.114,.153],5.503,4.326,F.blue);
      palaceBase(g,[0,h.floor,.956],4.948,1.434,.77,7);
      const local:T.Vector3[]=[];
      for(let j=-3;j<=3;j++)if(side>0||j!==0)lamp(g,local,.657*j,1.232,1.536,j%2?.745:.934);
      for(const p of local)fire.push(new T.Vector3(side*(8.238-p.z),p.y,side*p.x));
      for(const s of pair){
        g.turned(F.lacquer,[s*2.528,1.262,1.621],[[0,.11],[.193,.123],[.299,.082],[3.553,.071],[3.612,.107],[4.155,.105]],white,14);
        for(const y of [1.413,4.838,5.167])g.drum(F.gilded,[s*2.528,y,1.621],.124,.053,gold);
      }
      g.cube(F.gilded,[0,5.019,1.59],[5.267,.039,.229],gold);
      g.panel(F.lotusBand,[0,5.197,1.724],5.322,.309);
    });
  }
  for(const {x,z,image} of HANGINGS){
    const turn=-Math.sign(x)*pi/2,where:P=[x,3.115,z-h.z];
    const w=2.157,u=w*.5,height=w*1.502,v=height*.5;
    g.place(where,turn,()=>{
      g.bevel(F.walnut,[0,0,-.043],w+.281,height+.33,.107,.038,umber);
      g.panel(F.red,[0,0,.024],w+.254,height+.275);
      for(const s of pair){
        g.cube(F.gilded,[s*(u+.027),0,.065],[.054,height+.104,.053],gold);
        g.cube(F.gilded,[0,s*(v+.031),.067],[w+.071,.063,.052],gold);
        g.shaft(F.walnut,[-u-.131,s*(v+.163),.078],[u+.131,s*(v+.163),.078],.053);
        for(const k of pair){
          g.dome(gold,[k*(u+.121),s*(v+.163),.078],[.043,.069,.069],F.gilded,8,6);
          g.line(gold,[[k*u,s*(v-.141),.083],[k*(u-.11),s*(v-.141),.082],
            [k*(u-.11),s*v,.081]],.015,F.gilded,6);
        }
      }
    });
    art.place(where,turn,()=>art.patch(28,26,white,F.plain,(a,b)=>{
      const fold=.024*Math.cos(tau*a*2-.67*b)*Math.sin(a*pi)*Math.sin(b*pi);
      return [mix(-u,u,a),mix(-v,v,b),.057+fold,.938+2.3*fold,
        .005+.49*a+(image%2)*.5,.004+.492*(1-b)+(image>=2?.5:0)];
    }));
  }
}

export function gateShrine(studio:Studio){
  const root=new T.Group(),g=new Model(),silk=new Model(),fire:T.Vector3[]=[];
  root.name="Yonghemen / chapel";
  studio.root.add(root);
  root.position.set(0,0,h.z);
  studio.limit(root,0,h.z,58);
  shrine(g,fire);
  paintings(g,silk,fire);
  const furnishings=studio.mesh("Gold seat, brocade and offerings",g,false,root);
  furnishings.receiveShadow=false;
  studio.outline(furnishings,0,h.z,17,m=>{
    const flames:T.Vector3[]=[];
    shrine(m,flames);paintings(m,new Model(false,true),flames);
  });
  const texture=studio.track(embeddedArt(images));
  texture.colorSpace=T.SRGBColorSpace;
  texture.flipY=false;texture.anisotropy=4;
  const field=studio.track(silk.geometry()),data=field.getAttribute("surface");
  const uv=new Float32Array(2*data.count);
  for(let i=0;i<data.count;i++){uv[i*2]=data.getX(i);uv[i*2+1]=data.getY(i)}
  field.setAttribute("uv",new T.BufferAttribute(uv,2));field.deleteAttribute("surface");
  const paints=studio.track(new T.MeshBasicMaterial({map:texture,vertexColors:true,color:0xeed8c6,side:T.DoubleSide}));
  const panels=new T.Mesh(field,paints);
  panels.name="Four silk paintings";
  root.add(panels);
  // Repeat the floral stems rather than regenerating each flower.
  const stems=studio.shape("Offering / lotus and peony",m=>{
    spray(m,"lotus",0);
    spray(m,"peony",3);
    m.place([0,.006,0],.326,()=>spray(m,"lotus",1),.776);
    m.place([0,0,0],-.594,()=>spray(m,"peony",2),.894);
    m.place([0,.03,0],-.693,()=>spray(m,"magnolia",4),1.334);
  });
  const flowers=pair.map(s=>{
    const p=studio.copy("Blossoms in cobalt",stems,[s*1.423,1.966,1.064],s<0?.349:-.194,1.055,false,root);
    p.receiveShadow=false;
    studio.limit(p,0,h.z,16.5);
    return p;
  });
  const {flames,glow}=makeFlames(studio.track,fire);
  root.add(flames);
  studio.onMove((t,air)=>{
    const l=studio.workshop.afterglow;
    paints.color.setRGB(.893-.22*l,.748-.257*l,.596-.221*l);
    glow.uniforms.time.value=t*air;
    for(let j=0;j<flowers.length;j++){
      flowers[j].rotation.z=air*.0182*Math.cos(.953*t+1.827*j);
    }
  });
}
