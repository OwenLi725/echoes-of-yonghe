import * as T from "three";
import type {CabinetPiece} from "../../types/sanctuary";
import {Carver,tau} from "./carver";
import {strand,roundel,rad,trigrams} from "./bracelet";
import {mountMaterial} from "./vitreous";
import {sachet,pouchPanel,platePanel,tablet,gold,light,halo} from "./ornament";
import {aureole} from "./aureole";
import {GOLD,workshopPaint} from "./wardrobe";

function velvet(){
  const c=document.createElement("canvas");
  c.width=c.height=1024;
  const g=c.getContext("2d")!;
  const rug=g.createRadialGradient(371,240,25,430,345,803);
  rug.addColorStop(0,"#497062");rug.addColorStop(.42,"#224941");
  rug.addColorStop(.72,"#112f30");rug.addColorStop(1,"#08191f");
  g.fillStyle=rug;g.fillRect(0,0,1024,1024);
  const pixels=g.getImageData(0,0,1024,1024);
  let seed=24;
  for(let y=0;y<1024;y++){
    for(let x=0;x<1024;x++){
      seed=seed*16807%2147483647;
      const k=(seed%19-9)*.414+(x%2?2:-2)+(y%3===1?-1:2);
      const i=(1024*y+x)*4;
      for(let j=i;j<i+3;j++)pixels.data[j]+=k;
    }
  }
  g.putImageData(pixels,0,0);
  g.strokeStyle="#dab56a15";g.lineWidth=1.1;
  g.beginPath();
  for(let i=-1024;i<1024;i+=36){
    g.moveTo(i,0);g.lineTo(i+1024,1024);
    g.moveTo(i,1024);g.lineTo(i+1024,0);
  }
  g.stroke();
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}
function inscription(letters:string){
  const c=document.createElement("canvas");
  c.width=c.height=384;
  const g=c.getContext("2d")!;
  const mark=g.createLinearGradient(0,80,368,291);
  mark.addColorStop(0,"#ffe6a6");mark.addColorStop(.41,"#ffeead");
  mark.addColorStop(.737,"#d88b37");mark.addColorStop(1,"#fae799");
  g.fillStyle=mark;g.textAlign="center";g.textBaseline="middle";
  const text=Array.from(letters).slice(0,4),n=text.length;
  const size=n>2?115:n===1?217:145;
  const singleLine=/^[a-z\d]+$/i.test(letters)&&n>1;
  g.font=`bold ${size}px 'Kaiti SC', STKaiti, 'Songti SC', serif`;
  g.shadowColor="#481807";g.shadowOffsetY=5;g.shadowBlur=4;
  if(singleLine)g.fillText(text.join(""),192,202,308);
  else text.forEach((t,i)=>{
    if(n>2)g.fillText(t,i<2?260:124,i%2===0?135:264,131);
    else g.fillText(t,192,n===1?204:127+151*i,185);
  });
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}

export class Cabinet {
  readonly scene=new T.Scene();
  readonly camera=new T.PerspectiveCamera(27,1,.05,28);
  private readonly mat=mountMaterial();
  private readonly surround=velvet();
  private readonly root=new T.Group();
  private readonly spin=new T.Group();
  private readonly disc=new T.Group();
  private readonly releaseList:{dispose():void}[]=[];
  private readonly track=<A extends {dispose():void}>(o:A):A=>{
    this.releaseList.push(o);return o;
  };
  private signature="";
  private start=0;
  private yaw=0;
  private tilt=0;
  private detail=0;
  private last=0;
  constructor(){
    this.scene.background=this.surround;
    this.scene.add(this.root);
  }
  private mesh(g:Carver,at=this.root){
    at.add(new T.Mesh(this.track(g.geometry()),this.mat));
  }
  private stamp(text:string,parent:T.Group,depth:number,r:number,front=false){
    const geometry=this.track(new T.PlaneGeometry(2*r,2*r));
    const label=this.track(inscription(text));
    const mesh=new T.Mesh(geometry,this.track(new T.MeshBasicMaterial({
      map:label,transparent:true,depthWrite:false,alphaTest:.01,toneMapped:false
    })));
    mesh.rotation.y=front?0:Math.PI;
    mesh.position.z=depth;
    parent.add(mesh);
  }
  private compass(){
    const field=new Carver();
    for(const r of [1.24,1.013,.732,.63])halo(field,0,0,0,r,.012,gold);
    trigrams(field,.861,.009,light);
    for(let j=0;j<64;j++){
      const a=tau*j/64;
      field.block(j%8===0?"#fd4b25":light,[1.114*Math.sin(a),1.114*Math.cos(a),0],
        [.021,j%8===0?.171:j%2===0?.117:.067,.021],GOLD,0,0,-a);
    }
    this.mesh(field,this.spin);
    const map=aureole("xiexiu-crimson");
    const carpet=new T.Mesh(this.track(new T.PlaneGeometry(3.24,3.24)),
      this.track(new T.MeshBasicMaterial({map,transparent:true,opacity:.65,toneMapped:false,side:T.DoubleSide})));
    carpet.position.z=-.041;
    carpet.rotation.z=Math.PI/8;
    this.spin.add(carpet);
    const heart=new Carver();
    roundel(heart,1);this.mesh(heart,this.disc);
    this.disc.scale.setScalar(2.45);
    this.root.add(this.spin,this.disc);
  }
  private reset(piece:CabinetPiece){
    this.clear();
    const g=new Carver(),slot=piece.slot;
    if(slot==="bracelet"){
      const inset=strand(this.spin,g,piece.color,piece.accent,this.track);
      this.mesh(g,this.spin);
      const setting=new Carver();
      roundel(setting,inset,piece.engraved);
      this.mesh(setting,this.disc);
      this.stamp(piece.legend,this.disc,-.061,.188);
      if(piece.engraved)this.stamp(piece.legend,this.disc,.122,.119,true);
      this.root.add(this.spin,this.disc);
    }else if(slot==="pouch"){
      sachet(g,pouchPanel(piece.color));
      this.mesh(g);
    }else if(slot==="talisman"){
      tablet(g,platePanel(piece.color));
      this.stamp(piece.legend,this.root,-.126,.252);
      this.mesh(g);
    }else this.compass();
  }

  arrange(piece:CabinetPiece,twist:number,pitch:number,close:boolean,t:number,still:boolean,aspect:number){
    const sign=JSON.stringify(piece);
    const fresh=this.signature!==sign;
    if(fresh){
      this.reset(piece);this.signature=sign;
      this.yaw=twist;
      this.tilt=pitch;
      this.detail=+close;
      this.start=t;
    }
    const delta=Math.max(0,t-this.last);
    const ease=still?1:-Math.expm1(-19*delta);
    this.last=t;
    const shift=twist-this.yaw;
    this.yaw+=Math.atan2(Math.sin(shift),Math.cos(shift))*ease;
    this.tilt+=(pitch-this.tilt)*ease;
    this.detail+=(+close-this.detail)*ease;
    const local=t-this.start,clock=still?0:local;
    const quiet=still||Math.abs(twist)>.14||Math.abs(pitch)>.05||close;
    const sweep=quiet?0:.137*Math.sin(clock*.746);
    const slot=piece.slot,bangle=slot==="bracelet",wheel=slot==="aura";
    const angle=this.yaw+sweep;
    const tilt=this.tilt;
    this.root.rotation.set(tilt,angle,0,"YXZ");
    if(bangle){
      const phi=-.798+.191*this.detail;
      this.spin.rotation.x=phi;
      this.disc.position.set(0,-rad*Math.cos(phi),-rad*Math.sin(phi));
      this.disc.rotation.x=-.188;
      this.root.position.y=.12;
    }else if(wheel){
      this.spin.rotation.z=clock*.223;
    }
    const {camera}=this;
    camera.aspect=aspect;
    const room=bangle?Math.min(1.145,aspect):Math.min(1,aspect*(wheel?1.051:1.46));
    const focus=this.detail;
    const distance=(bangle?7.27:wheel?7.52:8.08)/room;
    const tight=bangle?3.99/Math.min(1,aspect):wheel?6.25:slot==="pouch"?5.16:5.43;
    const y=bangle?-.37*focus:.024;
    camera.position.set(0,y+.198,distance+(tight-distance)*focus);
    camera.lookAt(0,y,0);
    camera.updateProjectionMatrix();
    const {cloth,tablets}=workshopPaint();
    return Boolean(slot==="pouch"?cloth.image:slot==="talisman"?tablets.image:true);
  }
  clear(){
    this.signature="";
    for(const group of [this.root,this.disc,this.spin]){
      group.clear();group.rotation.set(0,0,0);group.position.set(0,0,0);group.scale.setScalar(1);
    }
    for(const res of this.releaseList)res.dispose();
    this.releaseList.length=0;
  }
  dispose(){
    this.clear();
    this.mat.dispose();
    this.surround.dispose();
  }
}
