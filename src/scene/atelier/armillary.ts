import {embeddedArt} from "../embeddedArt";
import * as T from "three";
import {Model,Studio,white,gold,pair} from "./studio";
import {tau,smooth,type P} from "./carver";
import {finish as F} from "./patina";
import {jewels,stone} from "./gem";
import enamel from "../../assets/palace/heavenWheel.webp?inline";
import {DIAL,dipper,threads,bands,edges,arc,tooth,type Band,type StarDial} from "../../rituals/sevenStars";

const brass="#ffdfa0",bright="#fffbd6";
const colors=["#50f1d3","#ff7763","#ffd774"];
const metal=F.brass;
const rim=1.017;
const floor=DIAL.y;
const globe=.483;

// Each leaf of the instrument has its own texture coordinates and pivot.
// The tortoise, dragon, bird and tiger belong to the fixed outer bezel.
function enamelled(s:Studio,group:T.Group){
  const paint=s.track(embeddedArt(enamel,true));
  paint.colorSpace=T.SRGBColorSpace;
  paint.anisotropy=4;
  const surface=(inner:number,outer:number,i:number)=>{
    const band=outer<rim;
    const piece=s.track(new T.RingGeometry(inner,outer,148,1));
    piece.rotateX(-Math.PI/2);
    const p=piece.getAttribute("position"),uv=piece.getAttribute("uv");
    for(let j=0;j<p.count;j++){
      const x=p.getX(j),z=p.getZ(j),r=Math.hypot(x,z);
      const distance=band?.707*r/edges[3]:.718+.277*(r-inner)/(outer-inner);
      uv.setXY(j,.5+.5*x/r*distance,.5-.5*z/r*distance);
    }
    const mat=s.track(new T.MeshStandardMaterial({map:paint,roughness:.774,metalness:.08,
      emissiveMap:paint,emissive:0xffffff,emissiveIntensity:band?.48:.63}));
    const leaf=new T.Mesh(piece,mat);leaf.name=band?"Revolving sky "+i:"Four guardians";
    group.add(leaf);
    return leaf;
  };
  surface(edges[3],rim,3);
  return bands.map(i=>surface(edges[i]-.001,edges[i+1],i));
}

function surround(g:Model){
  g.turned(F.bronze,[0,0,0],[[-.078,.912],[-.06,.985],[-.031,1.027],[-.008,1.034],
    [.003,1.029],[.003,1.016],[-.003,1.016],[-.003,.981]],white,88);
  g.turned(F.arabesque,[0,0,0],[[-.059,.994],[-.033,1.026],[-.017,1.033]],gold,80);
  g.torus(metal,[0,-.048,0],1.021,.008,gold,false,88);
  g.torus(F.gilded,[0,.003,0],1.02,.012,gold,false,96);
  g.torus(metal,[0,.003,0],.779,.009,gold,false,96);
  g.torus(F.gilded,[0,.002,0],.767,.004,gold,false,84);
  g.turned(metal,[0,0,0],[[-.006,.098],[.021,.079],[.03,.066],[.03,.001]],brass,28);
  g.dome("#298a8d",[0,.028,0],[.058,.037,.058],F.glaze,22,12);
  g.torus(F.brass,[0,.03,0],.055,.008,gold,false,24);
  for(let j=0;j<12;j++){
    const a=tau*j/12;
    g.place([0,0,0],a,()=>{
      const strong=j%3===0;
      g.dome(brass,[0,.013,1.013],[strong?.026:.015,.015,strong?.022:.015],metal,8,6);
      if(strong)g.dome("#db4316",[0,.026,1.012],[.012,.009,.012],F.glaze,8,5);
      for(let k=0;k<5;k++){
        const b=tau*k/60,d=k===0?.057:.026;
        g.place([0,-.025,0],b,()=>{
          g.shaft(metal,[0,.002,1.028],[0,-d*.74,1.014],k===0?.008:.004,gold,6);
        });
      }
    });
  }
}

function carriage(g:Model,band:Band){
  const color=colors[band],lo=edges[band],hi=edges[band+1];
  for(const r of [lo+.008,hi-.009]){
    g.torus(metal,[0,.005,0],r,.0039,white,false,84);
  }
  for(let j=0;j<48;j++){
    const a=tau*j/48;
    const notch=j%4===0;
    const r=hi-.014;
    g.place([0,0,0],a,()=>{
      if(notch){
        g.line(brass,[[-.011,.006,r],[0,.009,r-.021],[.011,.006,r]],.0029,metal,4);
        g.dome(color,[0,.008,r-.008],[.0044,.003,.0063],F.glaze,6,4);
      }else{
        g.cube(metal,[0,.003,r-.004],[.0036,.004,.011],brass);
      }
    });
  }
  for(const p of dipper)if(band===p.band){
    g.place([p.x,.004,p.z],0,()=>{
      g.turned(F.bronze,[0,0,0],[[.001,.057],[.009,.049],[.019,.043]],white,27);
      g.torus(metal,[0,.013,0],.047,.006,brass,false,28);
      for(let j=0;j<8;j++){
        const a=tau*j/8;
        const x=.038*Math.sin(a),z=.038*Math.cos(a);
        g.line(bright,[[x,.013,z],[x*1.023,.027,z*1.023],[x*.917,.041,z*.917]],
          [.006,.004,.002],metal,5);
      }
    },band===0?.865:1);
  }
}

const octet=(g:Model)=>{
  for(let j=0;j<8;j++){
    g.place([0,0,0],j*tau/8,()=>{
      const tip=j%2===0?.079:.067;
      g.patch(2,2,bright,F.amber,(u,v)=>{
        const w=v<.1?.008:v>.9?.0006:.004;
        return [(u*2-1)*w,.014,.052+(tip-.052)*v,1.26];
      },false,true);
    });
  }
};
function sockets(g:Model,i:Band){
  for(const p of dipper)if(p.band===i){
    g.place([p.x,.002,p.z],Math.atan2(p.x,p.z),()=>{
      g.torus(F.amber,[0,.009,0],.055,.0043,gold,false,36);
      g.torus(F.gilded,[0,.007,0],.043,.0024,gold,false,30);
      octet(g);
    },i===0?.887:1);
  }
}

function skyFrame(g:Model){
  // The equator, engraved celestial meridian and two pivoted altitude arcs.
  for(let j=0;j<12;j++){
    const a=j*tau/12;
    g.place([0,0,0],a,()=>{
      g.dome(gold,[0,0,.797],[.022,.023,.021],metal,11,7);
      for(let k=-3;k<=3;k++)g.place([0,0,0],tau*k/84,()=>{
        g.cube(F.gilded,[0,.022,.754],[k?.004:.009,.003,k?.027:.044],gold);
      });
    });
  }
  g.turned(F.verdigris,[0,0,0],[[-.023,.743],[-.023,.788],[.022,.788],
    [.022,.737],[-.023,.737],[-.023,.744]],brass,84);
  g.turned(F.lotusBand,[0,0,0],[[-.019,.792],[.019,.792]],white,87);
  for(const sign of pair){
    g.torus(metal,[0,sign*.021,0],.788,.006,gold,false,81);
    g.torus(metal,[0,sign*.021,0],.739,.004,gold,false,81);
    g.turned(metal,[0,sign*.706,0],[[-.031,.021],[.021,.047],[.042,.013]],brass,15);
  }
  g.torus(F.brass,[0,0,0],.711,.016,gold,true,110);
  g.torus(F.gilded,[0,0,0],.685,.007,brass,true,101);
  for(let j=0;j<90;j++){
    const a=tau*j/90;
    g.shaft(metal,[.684*Math.sin(a),.684*Math.cos(a),0],
      [.704*Math.sin(a),.704*Math.cos(a),0],j%5===0?.004:.002,gold,4);
  }
  for(const sign of pair){
    g.dome(gold,[sign*.714,0,0],[.054,.053,.051],metal,14,10);
    g.dome("#02cdce",[sign*.755,0,0],[.064,.033,.034],F.glaze,12,7);
  }
}
function ecliptic(g:Model){
  g.turned(F.bronze,[0,0,0],[[-.037,.574],[-.037,.613],[.036,.613],[.036,.574],[-.037,.574]],white,70);
  for(const y of [-.036,.036])g.torus(metal,[0,y,0],.615,.008,brass,false,81);
  for(let j=0;j<60;j++){
    const a=tau*j/60;
    g.place([0,0,0],a,()=>{
      g.dome(j%5===0?bright:brass,[0,0,.615],
        [.007,j%5===0?.024:.012,.006],j%5===0?F.amber:metal,6,4);
    });
  }
}
const spherePoint=(x:number,z:number,r=globe):P=>{
  const k=.959;
  z-=.066;
  const h=Math.sqrt(1-(x*x+z*z)*k*k);
  return [x*k*r,-z*k*r,h*r];
};
function heavens(g:Model){
  g.dome("#174670",[0,0,0],[globe,globe,globe],F.glaze,64,36);
  const c="#f5da8e";
  for(let j=0;j<12;j++){
    const a=tau*j/24;
    g.place([0,0,0],a,()=>g.torus(F.brass,[0,0,0],globe-.0008,.00172,c,true,72,4));
  }
  for(let j=-5;j<=5;j++){
    const a=tau*j/24;
    g.torus(metal,[0,globe*Math.sin(a),0],globe*Math.cos(a),.0017,c,false,72,4);
  }
  // Small anonymous marks, distinct from the seven astronomical markers.
  for(let i=0;i<267;i++){
    const a=i*2.3999632,y=2*i/267-1,q=Math.sqrt(1-y*y);
    const d=.0027+.004*(1+Math.sin(2.77*i))*.5;
    const x=Math.cos(a)*q,z=Math.sin(a)*q;
    if(z>.65&&Math.abs(y)<.563)continue;
    g.dome(white,[x*globe,y*globe,z*globe],[d,d,d],F.riceLight,5,3);
  }
  for(const [i,j] of threads){
    const a=dipper[i],b=dipper[j];
    const path=Array.from({length:15},(_,k)=>spherePoint(a.x+(b.x-a.x)*k/14,a.z+(b.z-a.z)*k/14,globe+.005));
    g.line(brass,path,.0057,F.gilded,6);
  }
  for(const p of dipper){
    const q=spherePoint(p.x,p.z,globe+.011);
    const d=.036-.0044*p.mag;
    g.dome(gold,q,[d,d,d],F.gilded,13,8);
    g.dome(bright,spherePoint(p.x,p.z,globe+.023),[d*.9,d*.9,d*.9],F.riceLight,16,8);
  }
}

// The miniature is always part of the courtyard. In play its spindle
// retracts into the well. When the stars meet it rises and unfolds again.
export function instrument(studio:Studio){
  const root=new T.Group();
  root.name="Tianji / Dipper";
  root.position.set(DIAL.x,floor,DIAL.z);studio.root.add(root);
  studio.limit(root,DIAL.x,DIAL.z,37);
  const leaves=enamelled(studio,root);
  const make=(name:string,sketch:(g:Model)=>void,holder:T.Object3D=root,lit=false)=>{
    const g=new Model();sketch(g);
    const mat=studio.workshop.material();
    const item=studio.mesh(name,g,false,holder,lit?studio.workshop.clone(mat):mat);
    item.receiveShadow=false;
    return item;
  };
  make("Chased border",surround);
  const pads=bands.map(i=>{
    const t=new T.Group();root.add(t);
    const stone=make("Bezel "+i,g=>carriage(g,i),t,true);
    const socket=make("Target "+i,g=>sockets(g,i),root,true);
    return {t,stone,socket,at:-12,locked:false,angle:0};
  });
  const jewelsSet=jewels(studio,root,dipper.length,"Seven cabochons",26);
  jewelsSet.mesh.frustumCulled=false;
  const body=new T.Object3D();
  for(const [k,p] of dipper.entries()){
    jewelsSet.set(k,{cut:[stone.turquoise,stone.jasper,stone.amber][p.band],
      tint:colors[p.band],rim:1,seed:12*k+103});
  }
  jewelsSet.update(true);
  const cords=threads.map(([i,j])=>{
    const a=dipper[i],b=dipper[j];
    const d=Math.hypot(b.x-a.x,b.z-a.z);
    const thread=(g:Model,lit:boolean)=>{
      const n=lit?1:Math.ceil(d/.021),left=.074/d,right=1-left;
      const point=(t:number):P=>[a.x+(b.x-a.x)*t,.0132,a.z+(b.z-a.z)*t];
      for(let k=0;k<n;k++){
        const u=left+(right-left)*k/n,v=u+(right-left)*(lit?1:.55)/n;
        g.shaft(lit?F.riceLight:F.brass,point(u),point(v),lit?.004:.00245,lit?bright:brass,5);
      }
    };
    const guide=make("Dipper / guide",g=>thread(g,false));
    const joined=make("Dipper / matched",g=>thread(g,true));
    return {a,b,guide,joined};
  });
  const hub=new T.Group();root.add(hub);
  const spindle=make("North pivot",g=>{
    g.turned(metal,[0,0,0],[[0,.071],[.079,.066],[.117,.046],[.312,.046],[.356,.031],
      [.614,.031],[.635,.021],[.99,.021]],gold,22);
    for(const y of [.128,.308,.336,.61,.616])g.torus(F.gilded,[0,y,0],y<.4?.046:.031,.006,gold);
  });
  const assembly=make("Equator and meridian",skyFrame,hub);
  const oblique=make("Ecliptic ring",ecliptic,hub);
  const globe=make("Star globe",heavens,hub);
  const satellite=make("Sun and moon",g=>{
    g.torus(F.gilded,[0,0,0],.548,.008,gold,true,90);
    g.dome("#ffc062",[0,.548,0],[.048,.048,.048],F.amber,13,8);
    g.dome("#a4deeb",[0,-.548,0],[.033,.033,.033],F.glaze,13,8);
  },hub);
  let selected=-1;
  const sight=make("Star / pointer",g=>{
    g.torus(F.amber,[0,0,0],.051,.0037,bright,true,26);
    g.torus(F.gilded,[0,0,0],.059,.002,bright,true,26);
    for(let j=0;j<4;j++){
      const a=j*tau/4;
      g.line(bright,[[.058*Math.sin(a),.058*Math.cos(a),0],[.083*Math.sin(a),.083*Math.cos(a),0]],
        [.004,.0011],F.amber,5);
    }
  },globe);
  const balls=new T.Sphere(new T.Vector3(DIAL.x,floor-.141,DIAL.z),1.007);
  const point=new T.Vector3(),centre=new T.Vector3(),dir=new T.Vector3(),radial=new T.Vector3();
  // The course of the sight line, in the instrument's local coordinate
  // system. Suppress labels for pins behind the ball or the moving bands.
  function hidden(from:T.Vector3,at:T.Vector3){
    hub.getWorldPosition(centre);
    const r=hub.scale.x;
    if(!hub.visible||r<.76)return true;
    radial.subVectors(at,centre).divideScalar(r);
    dir.subVectors(from,at).normalize();
    const d=radial.dot(dir),d2=radial.lengthSq();
    if(d<=.027)return true;
    function meets(plane:T.Object3D,radius:number,span:number,y=false){
      const step=Math.sqrt(d*d+radius*radius-d2)-d;
      point.set(0,y?1:0,y?0:1).applyQuaternion(plane.quaternion);
      return Math.abs(radial.dot(point)+step*dir.dot(point))<span;
    }
    return meets(assembly,.764,.041,true)||meets(assembly,.708,.021)||
      meets(oblique,.594,.045,true)||meets(satellite,.548,.011);
  }
  let dial:StarDial|null=null,raised=false,last=-1,phase=.345;
  function setState(d:StarDial|null,show=false){
    if(!dial&&d)phase=show?1:0;
    dial=d;raised=show;
    if(!d)phase=.345;
    if(d)for(const i of bands){
      const p=pads[i];p.angle=d.angle(i);p.locked=d.locked(i);
    }
  }
  studio.onMove((time,air,px,pz)=>{
    const dt=last<0?.04:Math.min(.086,Math.max(0,time-last));
    last=time;
    if(!root.visible)return;
    const far=!dial&&Math.hypot(px-DIAL.x,pz-DIAL.z)>11.21;
    const aim=dial?raised?1:0:.345;
    phase=air?phase+(aim-phase)*(-Math.expm1(-4.166*dt)):aim;
    const scale=smooth(.052,1,phase);
    const radius=.006+.994*scale;
    hub.visible=spindle.visible=phase>.058;
    hub.position.y=.057+.893*phase;
    hub.scale.setScalar(radius);
    spindle.scale.y=hub.position.y*.99;
    assembly.rotation.y=air*(dial?.172:time*.211);
    oblique.rotation.set(-1.038,0,.11);
    // The two moving beads orbit the meridian in a parallel plane.
    // They stay clear of all seven notes throughout the guided reading.
    satellite.rotation.set(-.234,dial?.097:time*.131*air,.69+time*.139*air);
    globe.rotation.y=dial?.113+.083*air*Math.sin(time*.357):time*.147*air;
    globe.rotation.x=-.492;
    sight.visible=raised&&selected>=0;
    if(far){
      globe.visible=false;
      satellite.visible=false;
    }else globe.visible=satellite.visible=true;
    for(const i of bands){
      const band=pads[i],leaf=leaves[i];
      const locked=dial?.locked(i)??false;
      const active=dial?.selected===i&&!locked;
      if(locked&&!band.locked)band.at=time;
      band.locked=locked;
      const glow=Math.exp(-4*Math.max(0,time-band.at));
      const wanted=dial?dial.angle(i):[2,-3,4][i];
      const follow=!air||dial?.preview!==undefined?1:-Math.expm1(-21.84*dt);
      band.angle+=arc(wanted-band.angle)*follow;
      const turn=-band.angle*tooth;
      leaf.rotation.y=band.t.rotation.y=turn;
      band.t.visible=!far;
      band.socket.visible=!!dial&&!raised;
      leaf.material.emissiveIntensity=active?.969:locked?.771:.469;
      leaf.material.color.setScalar(active?1.45:locked?.987:.567);
      const light=active?.71+.22*Math.sin(time*4.135)*air:.09;
      band.stone.material.emissive.setRGB(.045*light+glow*.36,.033*light+glow*.244,.016*light+glow*.089);
      band.socket.material.color.setScalar(locked?1.245:active?.856:.462);
    }
    for(const {a,b,guide,joined} of cords){
      const ok=pads[a.band].locked&&pads[b.band].locked;
      guide.visible=!!dial&&!ok;
      joined.visible=!!dial&&ok;
    }
    jewelsSet.mesh.visible=!far;
    if(far)return;
    for(const [k,p] of dipper.entries()){
      const pad=pads[p.band];
      const a=pad.angle*tooth,c=Math.cos(a),s=Math.sin(a);
      body.position.set(p.x*c-p.z*s,.021,p.x*s+p.z*c);
      const size=p.band===0?.0337:.04;
      body.scale.set(size,size*.807,size);
      body.updateMatrix();
      jewelsSet.mesh.setMatrixAt(k,body.matrix);
    }
    jewelsSet.update();
  });
  return {
    setState,hidden,
    light(i:number){
      selected=i;
      if(i<0)return;
      const p=dipper[i];
      sight.position.set(...spherePoint(p.x,p.z,.526));
      sight.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),sight.position.clone().normalize());
    },
    hit:(ray:T.Ray)=>ray.intersectsSphere(balls),
    over(ray:T.Ray){
      if(Math.abs(ray.direction.y)<.0001)return;
      const t=(floor+.018-ray.origin.y)/ray.direction.y;
      if(t<=0)return;
      ray.at(t,point);
      return {x:point.x-DIAL.x,z:point.z-DIAL.z};
    },
    pin(i:number,out:T.Vector3){
      const p=dipper[i];
      return globe.localToWorld(out.set(...spherePoint(p.x,p.z,.523)));
    }
  };
}
