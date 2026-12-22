import * as T from "three";
import {KAI} from "../../rituals/inscription";
import {type P} from "./carver";
import {finish as F} from "./patina";
import {Model,Studio,pair,white} from "./studio";

const editions=[
  [F.satin,"#ffbb4c","#8c291d","#e9b451","#2b4970"],
  [F.red,"#ffdfb5","#6e2414","#dda443","#194449"],
  [F.brocade,"#f3e5ba","#813016","#db8241","#82281b"],
  [F.satin,"#ffcd64","#4c221b","#ab4734","#214947"],
  [F.blue,"#ffedad","#611d19","#ebb352","#a53417"],
] as const;
const signatures="天地玄黃宇宙洪荒日月盈昃";
const brass="#edc37a";
const verges="#220f08";
const letters="〇一二三四五六七八九十";

export function shelfMark(caseIndex:number,volume:number){
  const tens=Math.floor(volume/10),unit=volume%10;
  const number=(tens>0?(tens>1?letters[tens]:"")+"十":"")+(unit?letters[unit]:"");
  return signatures[caseIndex]+number;
}

// Loose leaves between wooden boards with a gathered silk cover. The narrow
// bands pass around the boards and return through a knot in front.
function wrap(g:Model,id:number){
  const [fabric,tint,lac,hem,ribbon]=editions[id];
  g.bevel(fabric,[0,.169,0],.832,.239,.372,.023,tint);
  const drape=(u:number,v:number)=>{
    const e=Math.sin(v*Math.PI);
    return .195+e*(.009+.0027*Math.sin(u*39+v*5+id))+.0034*Math.sin(v*13.7+.156+id);
  };
  g.patch(22,7,tint,fabric,(u,v)=>{
    const q=Math.sin(Math.PI*v),fold=Math.sin(39*u+5*v+id);
    const crease=Math.exp(-(((u+.047*v-.569)*24)**2));
    return [.822*(u-.5),.049+v*.242,drape(u,v),(.73+.29*q+.086*fold)*(1-.36*crease),u*2.63,v*.803];
  });
  for(const s of pair){
    g.bevel(F.painted,[0,.17+s*.139,0],.865,.055,.423,.009,lac);
    g.panel(F.lotusBand,[0,.17+.139*s,.212],.86,.036,0,"#d7ab68");
    g.cube(F.painted,[0,.17+.159*s,.214],[.843,.005,.01],hem);
    g.cube(F.painted,[0,.17+.111*s,.213],[.849,.006,.011],verges);
    // Each ribbon widens where it folds over the lip of the binding.
    const x=s*.276;
    const pleat=[[.165,-.003],[.21,-.002],[.218,.011],[.219,.041],[.211,.13],
      [.212,.257],[.218,.301],[.22,.328],[.211,.342],[.189,.345],[-.205,.345]];
    const bounds=g.count;
    g.patch(8,pleat.length-1,white,F.painted,(u,_v,_i,j)=>{
      const [z,y]=pleat[j];
      const fold=.0015*Math.cos(6.283*u);
      return [x+(u-.5)*.067+.011*Math.sin(5.31*y+id),y,z+fold,1,u,y];
    });

    const ink=[hem,hem,ribbon,ribbon,"#f9e2ac",ribbon,ribbon,hem,hem];
    const pigment=ink.map(value=>new T.Color(value));
    for(let j=bounds;j<g.count;j++)pigment[(j-bounds)%pigment.length].toArray(g.tint,3*j);
    if(s<0)continue;
    const y=.215;
    for(const turn of pair){
      g.line(hem,[[x,y,.218],[x+.061*turn,y+.026,.23],[x+.079*turn,y+.064,.23],
        [x+turn*.038,y+.062,.237],[x,y,.229]],.0069,F.painted,5,2);
      g.line(ribbon,[[x,y,.224],[x+.024*turn,y-.032,.229],
        [x+turn*.057,y-.059,.233],[x+.036*turn,y-.117+(turn<0?.04:0),.237]],.009,F.painted,5,2);
    }
    g.dome(hem,[x,y,.233],[.031,.026,.021],F.painted,9,6);
    g.dome(brass,[x,y,.25],[.015,.016,.009],F.brass,8,5);
  }
  // A separate cloth tag hangs slightly forward of the upper board.
  g.bevel(F.painted,[-.055,.204,.221],.121,.261,.022,.006,ribbon);
  g.panel(F.painted,[-.055,.204,.233],.108,.248,0,hem);
}

const cellW=74,cellH=176,cols=12,rows=21;
export function bookLabels(studio:Studio){
  const map=()=>{
    if(typeof document==="undefined")return new T.Texture();
    const paper=document.createElement("canvas");
    const scale=.625;
    paper.width=cols*cellW*scale;paper.height=rows*cellH*scale;
    const c=paper.getContext("2d")!;
    c.scale(scale,scale);
    c.textBaseline="middle";c.textAlign="center";
    for(let i=0;i<cols;i++){
      for(let j=0;j<rows;j++){
        c.save();
        c.translate(i*cellW,j*cellH);
        const stamp=shelfMark(i,j+1);
        const gradient=c.createLinearGradient(0,0,cellW,cellH);
        gradient.addColorStop(0,"#cda267");gradient.addColorStop(.175,"#f7e2ae");
        gradient.addColorStop(.62,"#ffeac5");gradient.addColorStop(1,"#d6b675");
        c.fillStyle=gradient;c.fillRect(0,0,cellW,cellH);
        c.lineWidth=1.4;c.strokeStyle="#91502b";
        c.strokeRect(6,6,cellW-12,cellH-12);
        const line=Math.min(56,136/stamp.length);
        c.font="600 "+Math.floor(line*.986)+"px "+KAI;
        for(let k=0;k<stamp.length;k++){
          c.fillStyle=k?"#361d11":"#8a2915";
          c.fillText(stamp[k],cellW/2,cellH*.452+(k-(stamp.length-1)*.5)*line,59);
        }
        c.strokeStyle="#a62b19";c.lineWidth=2.55;
        c.strokeRect(cellW/2-7,146,14,14);
        c.strokeRect(cellW/2-2.55,150.5,5,5);
        c.restore();
      }
    }
    const t=new T.CanvasTexture(paper);
    t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.anisotropy=4;
    return t;
  };
  const m=studio.track(new T.MeshBasicMaterial({map:studio.track(map()),vertexColors:true}));
  studio.onMove(()=>m.color.setRGB(.716,.614,.464).multiplyScalar(1-studio.workshop.afterglow*.478));
  return m;
}

export type Cases=ReturnType<typeof bookCases>;
export function bookCases(studio:Studio,parent:T.Group,labels:T.Material){
  const positions=editions.map(()=>[] as T.Matrix4[]);
  const tags=new Model();
  function place(g:Model,at:P,turn:number,n:number,caseIndex:number){
    const w=3.112,h=n*.519;
    const frame=new T.Matrix4().makeRotationY(turn).setPosition(...at);
    g.place(at,turn,()=>{
      g.cube(F.walnut,[0,h*.5,-.282],[w,h,.092],"#702d1e");
      for(let j=0;j<=n;j++){
        const y=j*.519;
        g.cube(F.lacquer,[0,y,0],[w,.093,.617]);
        g.cube(F.painted,[0,y-.011,.315],[w,.052,.023],"#842c1a");
        g.cube(F.brass,[0,y-.028,.327],[w,.0077,.012],brass);
        if(j===n)continue;
        for(let i=-1;i<=1;i++){
          const row=n-1-j,col=1-i,idx=3*row+col;
          const seed=caseIndex*217+idx*53,phi=seed*1.7;
          const x=i*.954+.021*Math.sin(seed);
          const z=.067+.036*Math.cos(phi);
          const tall=.932+.157*Math.sin(phi+seed);
          const depth=1+.094*Math.cos(phi-seed);
          const yaw=.048*Math.sin(phi*.716);
          const variation=(caseIndex*3+row+Number(idx%5===1)+2*Number(idx%9===2))%editions.length;
          const dy=y+.0465+.003*tall;
          const placement=new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(1,tall,depth));
          placement.setPosition(x,dy,z);
          const m=placement.premultiply(frame);
          positions[variation].push(m);
          // Page markers must follow the small angle and setback of their own bundle.
          const pt=new T.Vector3();
          tags.patch(1,2,white,F.plain,(u,v)=>{
            pt.set(-.055+.097*(u-.5),.204+.233*(v-.5),.236+.005*Math.sin(v*Math.PI)).applyMatrix4(m);
            return [pt.x,pt.y,pt.z,.83+.114*v,(caseIndex+.024+u*.952)/cols,(idx+.011+(1-v)*.978)/rows];
          });
        }
      }
      for(const s of pair){
        g.bevel(F.lacquer,[s*w*.5,h*.5,0],.119,h+.205,.711,.019);
        g.panel(F.lotusBand,[s*w*.5,h*.5,.357],.077,h+.18,0,"#dec091");
        for(const k of pair)g.cube(F.brass,[s*(w*.5+.046*k),h*.5,.359],[.009,h+.177,.015],brass);
      }
      g.bevel(F.rosewood,[0,h+.091,.023],w+.244,.099,.762,.021);
      g.panel(F.phoenixBand,[0,h+.088,.406],w+.211,.074,0,"#e2c286");
    });
  }
  function install(){
    positions.forEach((list,i)=>{
      if(!list.length)return;
      const geo=studio.shape("Silk cover "+i,g=>wrap(g,i));
      const mesh=studio.track(new T.InstancedMesh(geo,studio.workshop.material(),list.length));
      mesh.name="Wrapped leaves "+i;
      list.forEach((at,j)=>mesh.setMatrixAt(j,at));
      parent.add(mesh);
    });
    const strips=studio.track(tags.geometry());
    const uv=new Float32Array(tags.count*2);
    for(let i=0;i<tags.count;i++){
      uv[2*i]=tags.surface[3*i];uv[2*i+1]=tags.surface[3*i+1];
    }
    strips.setAttribute("uv",new T.BufferAttribute(uv,2));strips.deleteAttribute("surface");
    const item=new T.Mesh(strips,labels);item.name="Shelf marks";parent.add(item);
  }
  return {place,install};
}
