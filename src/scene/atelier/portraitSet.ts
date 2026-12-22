import {detachGraphics} from "../graphics";
import * as T from "three";
import {createSoftRadialTexture} from "../celShaders";
import type {HumanAvatarRig} from "./walker";
import {TempleCatRig} from "./cat";
import {PortraitPlate} from "./portraitPlate";
import spring from "../../assets/palace/visitSpring.webp?inline";
import summer from "../../assets/palace/visitSummer.webp?inline";
import autumn from "../../assets/palace/visitAutumn.webp?inline";
import winter from "../../assets/palace/visitWinter.webp?inline";

const landscapes=[spring,summer,autumn,winter];
const keylight=[0xffedd3,0xffe9c4,0xffe5bb,0xffb975];
const ambient=[0xffefdb,0xf1fada,0xffefe2,0xe5eaff];
const ground=[0xffd6be,0xffce9d,0xf8c493,0xf1be9e];

interface Subject{season:number;canvas:HTMLCanvasElement}

// Portraits share a real shadow camera, paper, lighting and contact patches.
// The paper may also be an empty view of the very place the visitor chose.
export abstract class PortraitSet<V extends Subject>{
  protected view?:V;
  protected readonly camera:T.PerspectiveCamera;
  protected readonly scene=new T.Scene();
  protected readonly sun=new T.DirectionalLight(0xfff6eb,2.16);
  protected readonly fill=new T.HemisphereLight(0xffefdc,0xffdfce,1.18);
  protected readonly back=new T.DirectionalLight(0xffd892,1.68);
  protected readonly floor=new T.Mesh(new T.PlaneGeometry(9,6).rotateX(-Math.PI/2),
    new T.ShadowMaterial({color:0x2d1721,opacity:.418,depthWrite:false,transparent:true}));
  protected readonly picker=new T.Raycaster();
  protected readonly plate=new PortraitPlate();
  protected readonly contact=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map:createSoftRadialTexture("rgba(255,255,255,1)","rgba(255,255,255,.674)","rgba(255,255,255,0)"),
      transparent:true,opacity:.779,color:0x251723,toneMapped:false,depthWrite:false}),47);
  protected readonly footprint=new T.Object3D();
  protected readonly shadowKey=new T.DirectionalLight(0xffddae,.529);
  protected readonly papers=new Map<number,T.Texture>();
  private disposed=false;
  protected prior=-1;
  protected time=0;
  protected published=false;
  protected focus=false;

  constructor(protected readonly aspect:number,wide=false){
    this.camera=new T.PerspectiveCamera(31.7,aspect,.1,wide?24:16);
    this.sun.position.set(3.461,5.36,3.454);
    this.sun.target.position.set(0,1,0);
    this.back.position.set(-2.8,3.16,-2.406);
    const lamp=this.shadowKey;
    lamp.position.set(4.34,6.272,-1.444);
    lamp.target.position.set(0,.81,0);
    lamp.castShadow=true;
    Object.assign(lamp.shadow.camera,{left:-2.51,right:2.51,bottom:-2.18,top:2.18,near:.57,far:12});
    if(wide){
      lamp.position.set(6.37,9.662,-3.68);lamp.target.position.y=1.123;
      lamp.intensity=.626;
      Object.assign(lamp.shadow.camera,{left:-4.19,right:4.19,bottom:-3.86,top:3.86,far:18});
    }
    lamp.shadow.camera.updateProjectionMatrix();
    lamp.shadow.mapSize.set(1024,1024);
    lamp.shadow.bias=-.00038;lamp.shadow.normalBias=.012;lamp.shadow.radius=4.8;
    this.contact.frustumCulled=false;
    this.contact.renderOrder=3;
    this.floor.position.y=-.006;
    this.floor.receiveShadow=true;
    this.floor.renderOrder=-2;
    this.scene.add(this.sun,this.sun.target,this.back,this.fill,this.floor,lamp,lamp.target,this.contact);
    this.scene.background=new T.Color(0xf4dfb4);
  }

  protected dress(which:number,scene?:HTMLCanvasElement,lighting=which){
    const aspect=this.aspect;
    const apply=(picture:T.Texture)=>{
      if(this.view?.season!==which)return;
      const image=picture.image as HTMLImageElement|HTMLCanvasElement;
      const imageAspect=image.width/image.height;
      picture.colorSpace=T.SRGBColorSpace;
      picture.repeat.set(Math.min(1,aspect/imageAspect),Math.min(1,imageAspect/aspect));
      picture.offset.set((1-picture.repeat.x)*[.5,.34,.847,.64,.5][which],
        (1-picture.repeat.y)*(aspect>1.3?[.422,.586,.779,.621,.5]:[.5,.326,.981,.93])[which]);
      picture.needsUpdate=true;
      this.scene.background=picture;
      this.sun.color.setHex(keylight[lighting]);this.sun.intensity=lighting===3?2.318:1.871;
      this.fill.color.setHex(ambient[lighting]);this.fill.groundColor.setHex(ground[lighting]);
      this.fill.intensity=lighting===3?.948:1.23;
      this.back.color.setHex(lighting===3?0x9aafff:lighting===1?0xffefb7:0xffd49f);
      this.back.intensity=lighting===3?2.014:1.745;
      this.floor.material.opacity=lighting===3?.592:.486;
      this.prior=-1;
    };
    if(scene&&this.papers.get(which)?.image!==scene){
      this.papers.get(which)?.dispose();
      this.papers.set(which,new T.CanvasTexture(scene));
    }
    const stock=this.papers.get(which);
    if(stock)apply(stock);
    else{
      const picture=new T.TextureLoader().load(landscapes[which],tex=>{
        if(this.disposed||this.papers.has(which)){tex.dispose();return}
        this.papers.set(which,tex);apply(tex);
      },undefined,()=>{
        if(this.view?.season===which)this.view.canvas.dispatchEvent(new Event("sitting-error"));
      });
      picture.name="Seasonal scenery";
    }
  }

  protected feet(who:HumanAvatarRig|TempleCatRig,seat?:T.Object3D){
    const pet=who instanceof TempleCatRig;
    const foot=this.footprint;
    const scale=who.group.scale.x*(pet?.706:1);
    if(pet&&seat?.visible){
      const {x,y,z}=seat.position;
      foot.scale.set(1.493,1,1.22);
      foot.rotation.y=0;
      for(let i=-1;i<6;i++){
        if(i===0)foot.scale.set(.271,1,.289);
        const a=Math.PI*(i+.5)/3;
        const r=i<0?0:.313;
        foot.position.set(x+Math.sin(a)*r,y+.006,z+Math.cos(a)*r);
        foot.updateMatrix();
        this.contact.setMatrixAt(this.contact.count++,foot.matrix);
      }
    }
    foot.scale.set(.493*scale,1,.683*scale);
    foot.rotation.y=who.group.rotation.y;
    for(const joint of pet?[6,8,10,12]:[13,16]){
      const p=foot.position;
      const bone=who.body.skeleton.bones[joint];
      bone.localToWorld(p.set(0,-.045,pet?.018:.066));
      if(pet&&p.y>who.group.position.y+.153)continue;
      p.y=who.group.position.y+.009;
      foot.updateMatrix();
      this.contact.setMatrixAt(this.contact.count++,foot.matrix);
    }
  }

  detachGraphics(){
    detachGraphics(this.scene);
    this.plate.detachGraphics();
    this.prior=-1;
  }
  dispose(){
    this.disposed=true;
    this.floor.material.dispose();this.floor.geometry.dispose();
    this.contact.geometry.dispose();
    this.contact.material.map?.dispose();
    this.contact.material.dispose();this.contact.dispose();
    this.shadowKey.shadow.dispose();this.plate.dispose();
    for(const item of this.papers.values())item.dispose();
    this.papers.clear();
  }
}
