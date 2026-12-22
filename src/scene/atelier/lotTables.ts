import * as T from "three";
import {Model,Studio,pair,white} from "./studio";
import {tau,type P} from "./carver";
import {finish as F,type Finish} from "./patina";
import {LOT_TABLES} from "../../world/worldLayout";
import {HALL_VERSES} from "../../data/fortuneLots";
import {LIP,LOT_COUNT,LOT_LENGTH,TABLE_TOP,WIDTH,stickPose,type LotCasting} from "../../rituals/lotMotion";
import type {HallKey} from "../../types/sanctuary";
import bands from "../../assets/palace/lotBands.webp?inline";

const pi=Math.PI,brass=F.brass,lac=F.rosewood,gilt=F.gilded;
const honey="#ffdfa4",ivory="#ffd99c",vermilion="#c02d1e";
const halls:HallKey[]=["love","career","luck"];
const plans={
  love:  {stripe:[9,333],text:"姻缘",base:"#952122",enamel:"#ec5442",silk:F.red},
  career:{stripe:[351,673],text:"事业",base:"#0d5359",enamel:"#28b9b0",silk:F.satin},
  luck:  {stripe:[694,1014],text:"福运",base:"#1a3558",enamel:"#457ad0",silk:F.blue}
} as const;

function tasseledKnot(g:Model,x:number,z:number,top:number,c:string){
  const cord=(d:number)=>[x,top-d,z] as P;
  g.shaft(F.painted,cord(0),cord(.13),.006,vermilion,6);
  if(!g.simple){
    for(const a of [-.81,.81])g.place(cord(.054),0,()=>{
      const path:P[]=[];
      for(let i=0;i<=18;i++)path.push([Math.sin(i*pi/9)*.016,Math.cos(i*pi/9)*.049,Math.sin(i*pi/3)*.003]);
      g.line(vermilion,path,.005,F.glaze,6);
    },1,0,a);
    g.dome(honey,cord(.115),[.015,.016,.015],gilt,12,7);
    g.dome(c,cord(.14),[.022,.023,.022],F.glaze,14,8);
    g.drum(brass,cord(.168),.024,.027);
  }
  g.turned(F.painted,cord(.18),[[-.165,.019],[-.154,.028],[-.121,.024],[.002,.014]],vermilion,11);
  if(!g.simple)for(let i=0;i<12;i++){
    const dx=Math.sin(tau*i/12),dz=Math.cos(tau*i/12);
    g.line(i%4?"#ce3124":"#f08d41",[
      [x+dx*.017,top-.187,z+dz*.017],
      [x+dx*.022,top-.293,z+dz*.022],
      [x+dx*.03,top-.341-.007*Math.cos(i*6.93),z+dz*.029]
    ],.0037,F.painted,4);
  }
}

// Recessed silk over the top, then three progressively tighter radii as the
// runner turns down. Vertices at the two bends keep the pattern continuous.
function runner(g:Model,kind:Finish){
  const row=[
    [.307,.471,0],[.487,.477,.115],[.774,.481,.281],[.873,.47,.341],
    [.922,.454,.37],[.933,.413,.397],[.933,0,.661],[.933,-.431,.916],
    [.911,-.466,.939],[.734,-.47,1]
  ];
  g.patch(g.simple?4:36,row.length-1,white,kind,(u,_v,_i,j)=>{
    const [y,z,t]=row[j],s=Math.pow(Math.cos(Math.PI*u*6),2);
    const drop=j<4?Math.min(1,(.891-y)*3):0;
    const fold=Math.cos((u-.5)*15*pi)*.011;
    const edge=Math.min(u,1-u);
    const shade=(.96-.21*drop*s)*(.85+.15*Math.min(1,edge/.068));
    return [(u-.5)*.724,y+drop*fold*.42,z+drop*fold,shade,u,t*2.21];
  });
  if(!g.simple)for(const s of pair)for(const w of [.336,.361]){
    g.line(w<.34?honey:ivory,row.map(([y,z],i)=>[s*w,y+(i>=4?.002:0),z+(i<5?.013:-.007)]),.0055,gilt,5);
  }
  g.bevel(brass,[0,.309,.49],.731,.026,.027,.003);
  if(!g.simple)for(let i=0;i<39;i++){
    const x=.0179*(i-19);
    g.shaft(F.painted,[x,.307,.487],[x,.253+.008*Math.cos(i),.483],.006,i%3?ivory:vermilion,4);
  }
}

function apron(g:Model,width:number){
  g.bevel(lac,[0,.724,0],width,.117,.086,.016);
  g.bevel(gilt,[0,.693,.041],width,.009,.012,.003);
  if(g.simple)return;
  const m=width/2-.034;
  g.panel(F.lotusWood,[0,.744,.046],2*m,.061,0,"#f1c092");
  for(const s of pair){
    const path:P[]=[
      [s*m,.468,0],[s*(m-.051),.472,0],[s*(m-.088),.519,0],
      [s*(m-.129),.578,0],[s*(m-.197),.612,0],[s*(m-.253),.678,0]
    ];
    g.line(white,path,.035,lac,8,2);
    g.line(honey,path.map(([x,y,z])=>[x,y,z+.033]),.006,gilt,5,2);
    g.torus(brass,[s*(m-.135),.639,.009],.037,.012,ivory,true,14);
  }
}

function scroll(g:Model,hue:string){
  // Silk-bound paper roll with a turned ebony handle at each end.
  g.place([.518,.978,.038],.102,()=>{
    g.place([0,0,0],0,()=>{
      g.drum(F.painted,[0,0,0],.049,.414,"#ffdaa0",24);
      g.drum(F.satin,[0,0,0],.051,.368,"#ffeccd",24);
      for(const s of pair){
        g.turned(lac,[0,s*.208,0],[[-.027,.016],[.023,.015],[.027,.024],[.04,.024],[.047,.014]],white,16);
        g.drum(gilt,[0,s*.171,0],.053,.009);
        g.drum(gilt,[0,s*.229,0],.023,.01);
      }
      g.drum(F.glaze,[0,0,0],.055,.034,hue,20);
      g.torus(gilt,[0,.013,0],.055,.004);
    },1,pi/2);
    g.line(vermilion,[[0,.045,.009],[.059,.017,.094],[.08,-.052,.171],[.035,-.053,.248]],.006,F.painted,5,3);
  });
  g.place([-.515,.931,.055],-.1,()=>{
    g.bevel(brass,[0,.004,0],.224,.022,.45,.005);
    g.bevel(F.glaze,[0,.021,0],.205,.029,.436,.008,"#123b44");
    for(let i=0;i<3;i++){
      g.place([i*.005,.046+.012*i,-i*.012],i*.043,()=>{
        g.bevel(F.painted,[0,0,0],.17,.013,.369,.003,"#fae4bd");
        g.bevel(i===2?F.blue:F.red,[0,.007,0],.168,.004,.367,.001);
        g.cube(F.painted,[.067,.011,0],[.017,.005,.369],ivory);
        if(i===2){
          g.cube(F.painted,[-.044,.01,-.084],[.046,.005,.156],"#fff5d2");
          for(let j=0;j<6;j++)g.cube(F.painted,[-.044,.014,-.139+j*.021],[.021,.002,.012],"#7c391e");
        }
      });
    }
  });
}

export function rosewoodStand(g:Model){
  for(const sx of pair)for(const sz of pair)g.place([sx*.538,0,sz*.312],0,()=>{
    g.bevel(lac,[0,.426,0],.119,.74,.123,.014);
    g.bevel(lac,[0,.063,0],.157,.122,.157,.021);
    g.bevel(gilt,[0,.025,0],.156,.026,.157,.006);
    g.bevel(brass,[0,.136,0],.135,.027,.139,.006);
    if(!g.simple){
      g.bevel(brass,[0,.691,0],.143,.023,.145,.004);
      for(const a of [-1,1]){
        g.shaft(gilt,[.037*a,.155,sz*.062],[.037*a,.673,sz*.062],.0035,honey,5);
        g.shaft(gilt,[sx*.061,.155,.037*a],[sx*.061,.673,.037*a],.0035,honey,5);
      }
    }
  });
  for(const s of pair){
    g.place([0,0,s*.312],s<0?pi:0,()=>apron(g,1.02));
    g.place([s*.538,0,0],s*pi/2,()=>apron(g,.567));
    g.bevel(lac,[s*.538,.208,0],.071,.071,.593,.009);
    g.bevel(gilt,[s*.54,.218,0],.073,.008,.599,.002);
  }
  g.bevel(lac,[0,.798,0],1.249,.065,.771,.014);
  g.bevel(brass,[0,.811,0],1.257,.019,.781,.004);
  g.bevel(lac,[0,.867,0],1.39,.091,.912,.021);
  g.bevel(brass,[0,.871,0],1.402,.013,.922,.003);
  g.bevel(F.lacquer,[0,.91,0],1.377,.024,.898,.007);
  g.bevel(F.lotusWood,[0,.923,0],1.35,.01,.876,.002);
}

function desk(g:Model,hall:HallKey){
  const design=plans[hall];
  rosewoodStand(g);
  runner(g,design.silk);
  if(!g.simple){
    scroll(g,design.enamel);
    for(const s of pair)tasseledKnot(g,s*.488,.451,.846,design.enamel);
  }
  g.bevel(gilt,[0,.589,.499],.409,.172,.027,.011,honey);
  g.bevel(F.glaze,[0,.589,.517],.392,.157,.023,.009,design.base);
  g.bevel(brass,[0,.589,.529],.359,.132,.003,.001);
  g.bevel(F.glaze,[0,.589,.535],.353,.126,.009,.004,"#122d33");
  // A shadowed velvet rest for the movable cylinder.
  g.drum(F.glaze,[0,.935,0],.291,.008,design.base,48);
  g.torus(gilt,[0,.941,0],.277,.004,honey,false,48);
  g.drum(F.painted,[0,.939,0],.255,.001,"#381611",48);
}

function vessel(g:Model,key:HallKey){
  const {base,enamel}=plans[key],n=g.simple?16:64;
  g.turned(brass,[0,0,0],[
    [0,.005],[0,.216],[.007,.23],[.029,.23],[.041,.197],
    [.065,.2],[.074,.222],[.092,.223],[.107,.212]
  ],white,n);
  g.turned(F.glaze,[0,0,0],[[.025,.223],[.044,.225],[.064,.212],[.084,.216]],base,n);
  g.turned(F.painted,[0,0,0],[
    [.083,.221],[.109,.221],[.426,.222],[.469,.222],
    [.541,.217],[LIP,.209],[LIP,.204],[.512,.204],[.41,.197],
    [.321,.185],[.023,.166],[.022,.001]
  ],"#58361f",n);
  g.turned(brass,[0,0,0],[
    [.422,.225],[.431,.234],[.447,.235],[.462,.22],[.49,.229],
    [.511,.222],[.531,.226],[.541,.241],[.559,.241],[LIP,.231],[LIP,.204],[.525,.204]
  ],white,n);
  g.turned(F.glaze,[0,0,0],[[.461,.226],[.506,.231],[.53,.229]],base,n);
  for(const [y,r] of [[.021,.228],[.069,.221],[.104,.225],[.426,.226],[.453,.231],[.531,.233],[.557,.232]])
    g.torus(gilt,[0,y,0],r,.0066,honey,false,n,6);
  if(g.simple)return;
  for(const [y,r,size] of [[.091,.223,.01],[.44,.235,.009]]){
    for(let i=0;i<48;i++){
      const a=tau*i/48;
      g.dome(i%2?honey:ivory,[r*Math.sin(a),y,r*Math.cos(a)],[size,size,size],gilt,7,4);
    }
  }
  for(let i=0;i<12;i++)g.place([0,.494,0],tau*i/12,()=>{
    const r=.23;
    g.torus(gilt,[0,0,r],.017,.004,honey,true,15,5);
    g.dome(i%2?enamel:ivory,[0,0,r],[.014,.014,.009],F.glaze,11,6);
    for(const s of pair){
      g.line(honey,[[s*.022,0,.23],[s*.032,.011,.229],[s*.043,.011,.226],[s*.058,-.003,.223]],.003,gilt,5,2);
    }
  });
  for(const s of pair){
    g.place([s*.239,.481,0],s*pi/2,()=>{
      g.dome(white,[0,0,0],[.035,.036,.018],brass,13,8);
      g.dome(honey,[0,0,.021],[.018,.018,.024],gilt,12,7);
      g.torus(brass,[0,-.054,.026],.066,.009,honey,true,32,7);
    });
  }
}

function band(studio:Studio,hall:HallKey,material:T.MeshStandardMaterial){
  const [top,bottom]=plans[hall].stripe;
  const geometry=studio.track(new T.CylinderGeometry(.226,.225,.322,72,1,true).rotateY(pi));
  const uv=geometry.getAttribute("uv");
  // CylinderGeometry runs from +Z through +X. There is one seam, at
  // the back, leaving the central flowers and faces on a single chart.
  for(let i=0;i<uv.count;i++)uv.setY(i,(bottom-(bottom-top)*uv.getY(i))/1024);
  const enamel=new T.Mesh(geometry,material);
  enamel.name="Fired wires / "+hall;
  enamel.position.y=.265;
  enamel.rotation.y=.157;
  enamel.receiveShadow=true;
  return enamel;
}

function slip(g:Model){
  const w=WIDTH,l=LOT_LENGTH;
  g.bevel(F.glaze,[0,(l-.081)*.5,0],w,l-.081,.014,.003,"#f6bd70");
  g.bevel(F.glaze,[0,l-.043,0],w+.001,.088,.015,.003,"#cf3521");
  g.bevel(gilt,[0,l-.075,0],w+.002,.008,.016,.002,honey);
  if(g.simple)return;
  for(const s of pair){
    g.cube(F.painted,[s*.0213,.45,0],[.0019,.481,.0146],"#9f5924");
    g.cube(F.painted,[s*.0163,.45,0],[.0009,.481,.0145],"#da9040");
  }
  g.bevel(gilt,[0,l-.012,0],w+.002,.004,.016,.001,ivory);
  g.dome(honey,[0,l-.042,0],[.012,.012,.011],gilt,10,6);
}

function lettering(studio:Studio,hall:HallKey){
  const page=document.createElement("canvas");
  page.width=1152;page.height=896;
  const pen=page.getContext("2d")!;
  pen.textAlign="center";pen.textBaseline="middle";
  const poems=HALL_VERSES[hall];
  pen.fillStyle="#122725";pen.fillRect(0,0,page.width,352);
  pen.font='bold 266px "STKaiti","Kaiti SC","Songti SC","Noto Serif CJK SC",serif';
  const text=plans[hall].text+"签";
  pen.shadowColor="#70380c";pen.shadowOffsetY=5;pen.shadowBlur=4;
  pen.fillStyle="#ffe1a4";
  for(let i=0;i<text.length;i++)pen.fillText(text[i],576+(i-1)*317,199);
  pen.shadowColor="transparent";pen.shadowOffsetY=pen.shadowBlur=0;
  for(const [i,v] of poems.entries()){
    const x=48+96*i;
    const wood=pen.createLinearGradient(x-48,0,x+48,0);
    wood.addColorStop(0,"#b5682a");wood.addColorStop(.27,"#f2bc71");wood.addColorStop(.74,"#ffdd92");wood.addColorStop(1,"#cf8737");
    pen.fillStyle=wood;pen.fillRect(x-48,352,96,544);
    pen.fillStyle="#8b2319";pen.fillRect(x-37,814,74,70);
    pen.fillStyle="#fff0c6";pen.font='bold 57px "Songti SC","Noto Serif CJK SC",serif';
    pen.fillText("和",x,856);
    pen.fillStyle="#502416";
    pen.font='bold 75px "Kaiti SC","Songti SC","Noto Serif CJK SC",serif';
    const letters=[...v.number];
    for(const [n,c] of letters.entries())pen.fillText(c,x,582+(n-(letters.length-1)/2)*78);
  }
  const texture=studio.track(new T.CanvasTexture(page));
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;texture.flipY=false;
  const material=studio.track(new T.MeshBasicMaterial({map:texture}));
  const plate=studio.track(new T.PlaneGeometry(.339,.115));
  const uv=plate.getAttribute("uv");
  for(let i=0;i<uv.count;i++)uv.setY(i,(344-338*uv.getY(i))/896);
  const sign=new T.Mesh(plate,material);
  sign.position.set(0,.589,.54);
  sign.name="Desk tablet / "+hall;
  const width=WIDTH-.005,height=.251;
  const label=studio.track(new T.PlaneGeometry(width,height));
  const ticket=new T.Mesh(label,material);
  ticket.name="Inscription on the raised slip / "+hall;
  ticket.visible=false;
  const place=new T.Matrix4().makeTranslation(0,LOT_LENGTH-.091-height*.5,.0078);
  ticket.matrixAutoUpdate=false;
  let index=-1;
  return {sign,ticket,show(i:number,matrix:T.Matrix4){
    if(index!==i){
      index=i;
      const u=label.getAttribute("uv");
      for(let k=0;k<4;k++)u.setXY(k,(i*96+(k%2?94:2))/1152,(k<2?356:893)/896);
      u.needsUpdate=true;
    }
    ticket.matrix.multiplyMatrices(matrix,place);ticket.matrixWorldNeedsUpdate=true;
    ticket.visible=true;
  }};
}

export function lotTables(studio:Studio){
  const texture=studio.painting(bands);
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=6;texture.flipY=false;
  const fired=studio.track(new T.MeshStandardMaterial({
    map:texture,emissiveMap:texture,emissive:0xffffff,emissiveIntensity:.327,
    metalness:.154,roughness:.313,bumpMap:texture,bumpScale:.00124
  }));
  const wood=studio.shape("Honey bamboo",slip);
  const distant=studio.shape("Honey bamboo / far",slip,true);
  const form=new T.Object3D(),target=new T.Vector3();
  const tables=halls.map(hall=>{
    const {x,y,z}=LOT_TABLES[hall];
    const entry=studio.limit(new T.Group(),x,z,39);
    entry.position.set(x,y,z);
    entry.name="Inscribed bamboo / "+hall;
    studio.root.add(entry);
    const showpiece=(name:string,f:(g:Model)=>void,parent:T.Group)=>{
      const body=studio.copy(name,studio.shape(name,f),[0,0,0],0,1,true,parent);
      studio.outline(body,x,z,11.9,f);
    };
    showpiece("Cabinet / "+hall,g=>desk(g,hall),entry);
    const holder=new T.Group();
    holder.position.y=TABLE_TOP;
    entry.add(holder);
    showpiece("Gilded vessel / "+hall,g=>vessel(g,hall),holder);
    holder.add(band(studio,hall,fired));
    const sticks=studio.track(new T.InstancedMesh(wood,studio.workshop.material(),LOT_COUNT));
    sticks.name="Twelve bamboo slips / "+hall;
    sticks.castShadow=true;
    sticks.receiveShadow=true;
    sticks.instanceMatrix.setUsage(T.DynamicDrawUsage);
    sticks.boundingSphere=new T.Sphere(new T.Vector3(.09,.877,.117),1.163);
    holder.add(sticks);
    const letters=lettering(studio,hall);
    entry.add(letters.sign);holder.add(letters.ticket);
    const pose=(casting?:LotCasting)=>{
      const tilt=casting?.sway??0;
      holder.rotation.z=tilt;
      holder.position.y=TABLE_TOP+Math.max(.235*Math.abs(Math.sin(tilt)),casting?.bounce??0);
      letters.ticket.visible=false;
      for(let i=0;i<LOT_COUNT;i++){
        const amount=casting?.selected===i?casting.pick:0;
        const p=stickPose(i,casting?.rustle??0,casting?.time??0,amount);
        form.position.set(p.x,p.y,p.z);
        form.rotation.set(p.lean,p.angle,0,"YXZ");
        form.updateMatrix();
        sticks.setMatrixAt(i,form.matrix);
        if(amount>.05)letters.show(i,form.matrix);
      }
      sticks.instanceMatrix.needsUpdate=true;
    };
    pose();
    studio.onMove((_t,_a,px,pz)=>{
      if(!entry.visible)return;
      const d=(px-x)**2+(pz-z)**2;
      if(d>225)sticks.geometry=distant;
      if(d<169)sticks.geometry=wood;
      letters.sign.visible=d<20**2;
    });
    studio.floor.mark(x,z,1.16,.784,.678,.667);
    for(const sx of pair)for(const sz of pair)
      studio.floor.mark(x+sx*.538,z+sz*.312,.146,.144,.216,.723);
    const box=(r:number,h:number,d:number,b:number)=>new T.Box3(
      new T.Vector3(x-r,y+b,z-d),new T.Vector3(x+r,y+h,z+d));
    const boxes=[box(.289,1.849,.303,.922),box(.704,.954,.481,.278)];
    return {hall,pose,hit(ray:T.Ray){
      if(!entry.visible)return Infinity;
      let near=Infinity;
      for(const b of boxes)if(ray.intersectBox(b,target))near=Math.min(near,target.distanceTo(ray.origin));
      return near;
    }};
  });
  return {
    pose(hall:HallKey,cast?:LotCasting){
      tables.find(t=>t.hall===hall)!.pose(cast);
    },
    hit(ray:T.Ray){
      let id:HallKey|null=null,first=Infinity;
      for(const t of tables){
        const dist=t.hit(ray);
        if(dist<first){first=dist;id=t.hall}
      }
      return id?{hall:id,distance:first}:null;
    }
  };
}
