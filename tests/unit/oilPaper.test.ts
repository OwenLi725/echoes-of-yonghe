import {it,expect} from "vitest";
import {rainVisits} from "../../src/data/promenades";
import {Vector3,Vector4,Matrix4,PerspectiveCamera} from "three";
import {createDefaultPublicLook} from "../../src/state/avatarStudio";
import {createSharedAtmosphereUniforms} from "../../src/scene/celShaders";
import {residents} from "../../src/world/residents";
import {HumanAvatarRig,outfitOf} from "../../src/scene/avatarRig";
import {offersPaper,stroke,umbrellaSpace,raise} from "../../src/scene/atelier/rainWalk";
import {UmbrellaStand,paperCanopy,ribArc} from "../../src/scene/atelier/oilPaper";
import type {AvatarBodyType,AvatarHairStyle} from "../../src/types/sanctuary";

const hair:AvatarHairStyle[]=["bun","ponytail","longFlow","twinBuns","shortModern","zenCrown",
  "braids","wave","lowCoil","workScarf","bob","halfKnot"];
const builds:AvatarBodyType[]=["balanced","petite","tall","slim"];
const guests=[
  ...residents.filter(r=>offersPaper(r.id)).map(r=>({name:r.id,...outfitOf(r)})),
  ...hair.map((hairStyle,i)=>({name:hairStyle,role:undefined,
    look:{...createDefaultPublicLook(),hairStyle,body:builds[i%builds.length]}}))
];

it("makes a single umbrella batch with no holes between the paper seams",()=>{
  const mesh=paperCanopy();
  const {position,normal,surface}=mesh.attributes;
  const ring=new Map<number,number[]>();
  let finite=true;
  const p=new Vector3();
  for(let i=0;i<position.count;i++){
    p.fromBufferAttribute(position,i);
    if(!Number.isFinite(p.length())||!Number.isFinite(normal.getX(i)))finite=false;
    if(surface.getZ(i)!==1)continue;
    const radius=Math.hypot(p.x,p.z);
    if(radius>1.26){
      const a=Math.round(Math.atan2(p.x,p.z)*24/(2*Math.PI));
      if(!ring.has(a))ring.set(a,[]);
      ring.get(a)!.push(i);
    }
  }
  expect(finite).toBe(true);
  expect(ring.size).toBeGreaterThanOrEqual(24);
  expect(mesh.index!.count/3).toBeLessThan(11000);
  mesh.dispose();
});

it("keeps every falling raindrop intact at all 24 bamboo tips",()=>{
  const mesh=paperCanopy(),{surface,position}=mesh.attributes;
  const counts=Array<number>(24).fill(0);
  let split=0;
  for(let i=0;i<position.count;i++){
    if(surface.getZ(i)!==4)continue;
    const theta=Math.atan2(position.getX(i),position.getZ(i));
    const tip=(24+Math.round(24*theta/(2*Math.PI)))%24;
    if(surface.getX(i)!==tip)split++;
    counts[tip]++;
  }
  expect(split).toBe(0);
  expect(Math.min(...counts)).toBeGreaterThan(16);
  expect(new Set(counts).size).toBe(1);
  const index=mesh.index!;
  for(let i=0;i<index.count;i+=3){
    const tag=surface.getX(index.getX(i));
    if(surface.getZ(index.getX(i))!==4)continue;
    for(const k of [1,2])if(surface.getX(index.getX(i+k))!==tag)split++;
  }
  expect(split).toBe(0);
  mesh.dispose();
});

it("keeps the pole outside the head and the crown below the paper during a lift and a stride",()=>{
  const stand=new UmbrellaStand(createSharedAtmosphereUniforms());
  const sample=new Vector3(),fromSkin=new Matrix4();
  const errors:string[]=[];
  const roof=new Vector4();
  let examined=0;
  for(const {name,look,role} of guests){
    const rig=new HumanAvatarRig(look,undefined,false,role,true);
    const body=rig.body;
    const item=stand.borrow("vermilion");
    const dry=body.geometry;
    const {position,skinIndex}=dry.attributes;
    const head:number[]=[];
    for(let i=0;i<position.count;i++){
      const k=skinIndex.getX(i);
      if([3,4,18,21,22].includes(k)&&i%9===0)head.push(i);
    }
    expect(head.length).toBeGreaterThan(450);
    let nearest=9,above=9,excess=0,brim=9,when=0;
    for(let i=0;i<91;i++){
      const t=i/24;
      rig.glance(.749*Math.sin(3.119*t));
      rig.stepSideways(.849*Math.sin(2.713*t));
      rig.animate(i<22?"still":"walking",8.26*t,t,false,1/24,4.1);
      const stretch=rig.carry(item,i<76,1/24,false)!;
      if(!item.raised)continue;
      rig.group.updateMatrixWorld(true);
      item.shade(roof,1);
      if(item.spread>.99)expect(roof.w).toBeGreaterThan(.9);
      excess=Math.max(excess,stretch);
      fromSkin.copy(item.mesh.matrixWorld).invert().multiply(body.matrixWorld);
      const arc=Array.from({length:17},(_,i)=>ribArc(i/16,item.spread));
      for(const j of head){
        const p=body.getVertexPosition(j,sample).applyMatrix4(fromSkin);
        const r=Math.hypot(p.x,p.z);
        if(p.y<1.96&&p.y>-.233)nearest=Math.min(nearest,r-.022);
        if(item.spread<.999&&p.y>.454){
          for(const q of arc){
            const d=(q.r-r)**2+(q.y-p.y)**2;
            if(d<brim){brim=d;when=i}
          }
        }
        if(r<1.269&&item.spread>.995){
          const u=r/1.269;
          above=Math.min(above,1.954-.154*u-.242*u*u-.022-p.y);
        }
        examined++;
      }
    }
    const clearance=Math.sqrt(brim);
    if(nearest<.025||above<.035||excess>.018||clearance<.055)
      errors.push([name,nearest,above,excess,clearance,when].map(v=>typeof v==="number"?+v.toFixed(4):v).join(" "));
    rig.carry(item,false,0,true);
    expect(body.geometry).toBe(dry);
    expect(item.mesh.visible).toBe(false);
    rig.dispose();
  }
  stand.dispose();
  expect(examined).toBeGreaterThan(1000000);
  expect(errors).toEqual([]);
},30000);

it("allows the whole sweep in an open court and folds beside a pier",()=>{
  const stand=new UmbrellaStand(createSharedAtmosphereUniforms());
  expect(umbrellaSpace(-22.225,.24,9.009,Math.PI)).toBe(0);
  for(const [x,z] of [[0,47.5],[0,-19],[0,18],[0,-62]])for(let i=0;i<24;i++){
    expect(umbrellaSpace(x,z===18?1.52:0,z,i*Math.PI/12),[x,z,i].join(" ")).toBeGreaterThan(raise);
  }
  const p=new Vector3(),angles=Array.from({length:32},(_,i)=>i*Math.PI/16);
  let radius=0,apex=0;
  for(const {look,role} of guests){
    const rig=new HumanAvatarRig(look,undefined,false,role,true);
    const item=stand.borrow("vermilion");
    for(let i=0;i<85;i++){
      const t=i/31;
      rig.stepSideways(Math.sin(t*5.19));
      rig.animate("walking",9.52*t,t,false,1/31,5.8);
      rig.carry(item,i<59,1/31,false);
      if(!item.raised)continue;
      rig.group.updateMatrixWorld(true);
      for(const r of [0,.5,.8,1.021]){
        const q=ribArc(r,item.spread);
        for(const a of angles){
          p.set(q.r*Math.cos(a),q.y+(r===0?.133:0),q.r*Math.sin(a)).applyMatrix4(item.mesh.matrixWorld);
          radius=Math.max(radius,Math.hypot(p.x-stroke.x,p.z-stroke.z));
          apex=Math.max(apex,p.y);
        }
      }
    }
    rig.carry(item,true,.02,true);
    expect(item.raised).toBe(true);
    rig.carry(item,false,.02,false,0);
    expect(item.raised).toBe(false);
    rig.dispose();
  }
  expect(radius).toBeLessThan(stroke.r);
  expect(apex).toBeLessThan(2.89);
  stand.dispose();
},30000);

it("remembers a choice on reload and accepts older settings without a paper field",async()=>{
  const {sanitizeWorldState,createDefaultSettings}=await import("../../src/state/sanctuaryStore");
  const settings=createDefaultSettings();
  const read=(values:Record<string,unknown>)=>sanitizeWorldState({settings:{...settings,...values}}).settings;
  expect(read({paper:undefined,umbrella:undefined})).toMatchObject({paper:"vermilion",umbrella:true});
  expect(read({paper:"pine",umbrella:false})).toMatchObject({paper:"pine",umbrella:false});
  expect(read({paper:"honey",umbrella:true})).toMatchObject({paper:"honey",umbrella:true});
  expect(read({paper:{color:"pine"},umbrella:1})).toMatchObject({paper:"vermilion",umbrella:true});
});

it("keeps the occupied hand on the umbrella in prints, shared shadows and after a change of clothes",()=>{
  const stand=new UmbrellaStand(createSharedAtmosphereUniforms());
  const errors:string[]=[];
  for(const {name,look,role} of guests){
    const rig=new HumanAvatarRig(look,undefined,false,role,true);
    const item=stand.borrow("pine");
    const {body}=rig;
    const test=(label:string,open:boolean)=>{
      const live=body.geometry;
      const check=(label:string,g:typeof live)=>{
        if((g.drawRange.start>0)!==open)errors.push(name+" "+label);
      };
      check(label+" body",live);
      const release=rig.openForPhoto(),full=body.geometry;
      check(label+" print",full);
      release();
      expect(body.geometry).toBe(live);
      if(body.castShadow)return;
      const proxy=body.children.find(o=>o.name==="Robe in the sun") as typeof body;
      const shadow=proxy.geometry;
      expect(shadow.attributes.position).toBe(full.attributes.position);
      const allowed=new Uint8Array(full.attributes.position.count);
      const end=Math.min(full.index!.count,full.drawRange.start+full.drawRange.count);
      for(let i=full.drawRange.start;i<end;i++)allowed[full.index!.getX(i)]=1;
      let off=0;
      for(const j of shadow.index!.array)if(!allowed[j])off++;
      if(off)errors.push(name+" "+label+" shadow "+off);
    };
    rig.sunlight(512);
    test("dry",false);
    rig.carry(item,true,.1,true);
    test("raised",true);
    rig.frameHeight(71);
    test("far",true);
    rig.applyLook({...look,body:look.body==="tall"?"petite":"tall"});
    test("changed",true);
    rig.sunlight(2048);
    test("full",true);
    rig.sunlight(1024);
    test("return",true);
    rig.carry(item,false,.02,true);
    test("folded",false);
    rig.dispose();
  }
  stand.dispose();
  expect(errors.slice(0,12)).toEqual([]);
},30000);

it("holds a closed umbrella above the paving during the wheel-side conversation",()=>{
  const stand=new UmbrellaStand(createSharedAtmosphereUniforms());
  const {look,role}=guests.find(v=>v.name==="pilgrim_zhou_court")!;
  const rig=new HumanAvatarRig(look,undefined,false,role,true);
  const item=stand.borrow("pine"),roof=new Vector4(),tip=new Vector3();
  const dry=rig.body.geometry;
  const {observer:[x,z],couple:[zhou,lu]}=rainVisits.home;
  const view=new PerspectiveCamera(52,1,.06,100),start=new Vector3(),end=new Vector3(),focus=new Vector3();
  view.position.set(x,1.239,z);
  view.lookAt((zhou[0]+lu[0])/2,1.058,(zhou[1]+lu[1])/2);
  view.updateMatrixWorld(true);
  rig.group.position.set(zhou[0],0,zhou[1]);rig.group.rotation.y=zhou[2];
  let min=Infinity,max=0,reach=0,margin=Infinity;
  for(const hz of [15,24,30,60]){
    for(let i=0;i<=12*hz;i++){
      const t=i/hz;
      rig.address(true,t<2?"Umbrella?":"");
      rig.exchange("home",t,false);
      rig.glance(.277);
      rig.animate("still",0,t,false,1/hz,0);
      reach=Math.max(reach,rig.carry(item,false,1/hz,false)!);
      rig.group.updateMatrixWorld(true);
      item.shade(roof,1);
      const h=item.mesh.localToWorld(tip.set(0,2.084,0)).y;
      min=Math.min(h,min);max=Math.max(h,max);
      // Distance from the near iris and nose in the actual listening
      // view, including the foreshortening of her right hand.
      start.set(0,-.233,0).applyMatrix4(item.mesh.matrixWorld).project(view);
      end.copy(tip).project(view);
      const dx=end.x-start.x,dy=end.y-start.y;
      for(const [x,y,z] of [[-.159,.317,.341],[0,.231,.395],[0,.139,.36]]){
        focus.set(x,y,z).applyMatrix4(rig.body.skeleton.bones[3].matrixWorld).project(view);
        const u=Math.min(1,Math.max(0,((focus.x-start.x)*dx+(focus.y-start.y)*dy)/(dx*dx+dy*dy)));
        const dist=Math.hypot(start.x+u*dx-focus.x,start.y+u*dy-focus.y);
        margin=Math.min(margin,dist);
      }
      if(roof.w!==0||item.spread!==0||!item.mesh.visible||rig.body.geometry===dry)throw Error("Fold was lost");
    }
    rig.exchange();
    rig.carry(item,false,1/hz,false);
    expect(item.mesh.visible).toBe(false);
    expect(item.mesh.material.uniforms.bundle.value).toBe(0);
    expect(item.mesh.position.y).toBe(0);
    expect(item.mesh.quaternion.w).toBe(1);
    expect(rig.body.geometry).toBe(dry);
  }
  expect(margin).toBeGreaterThan(.087);
  expect(min).toBeGreaterThan(.03);
  expect(max).toBeLessThan(.208);
  expect(reach).toBeLessThan(.02);
  rig.dispose();stand.dispose();
});
