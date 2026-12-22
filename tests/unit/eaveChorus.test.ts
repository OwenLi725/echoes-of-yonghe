import {it,expect} from "vitest";
import {EaveChorus,steps,companions} from "../../src/rituals/eaveChorus";
import {EaveLens,eaveFigures,vistas,skies} from "../../src/scene/atelier/eaveLens";
import {Matrix4,Vector3,PerspectiveCamera,Mesh,MeshBasicMaterial,DoubleSide,type BufferGeometry} from "three";
import {createCurvedRoofGeometry} from "../../src/scene/palaceRoof";
import {mainRoof as m} from "../../src/scene/roofProfile";
import {MAIN_HALL_TERRACE as mt} from "../../src/world/worldLayout";
import {setRoof,type RidgeMark} from "../../src/scene/atelier/ridgeMarks";
import {Model} from "../../src/scene/atelier/studio";
import {carveBeast} from "../../src/scene/atelier/roofBeasts";

function assembly(){
  const trim:BufferGeometry[]=[],gold:BufferGeometry[]=[],marks:RidgeMark[]=[];
  const shape=createCurvedRoofGeometry(m.w*2,m.d*2,m.rise,m.kick,m.across,m.steps,m.crown,
    trim,gold,true,m.aperture,marks,m.shoulder);
  setRoof(marks,0,new Matrix4(),0,m.eave,m.z);
  const surfaces=new Map<string,Mesh>(),enamel=new MeshBasicMaterial({side:DoubleSide});
  const specimen=companions.map(({id})=>{
    const f=marks.find(a=>a.piece===id&&a.frame.elements[12]>0&&a.frame.elements[14]>m.z)!.frame;
    const g=new Model();carveBeast(g,id);
    surfaces.set(id,new Mesh(g.geometry(true),enamel));
    const points=[];
    for(let i=0;i<g.count;i++){
      const p=new Vector3().fromArray(g.positions,3*i);
      if(p.y<.024)continue;
      p.applyMatrix4(f);p.y+=mt.elevation;
      points.push(p);
    }
    return points;
  });
  const row=eaveFigures(marks,surfaces);
  for(const a of [shape,...trim,...gold])a.dispose();
  return {row,specimen,release:()=>{for(const t of surfaces.values())t.geometry.dispose();enamel.dispose()}};
}
const sizes=[[320,568],[391,844],[480,800],[768,1024],[390,300],[568,320],[604,342],[632,342],[738,392],[844,390],[900,300],[630,491],[740,521],[800,570],[860,500],[1024,768],[1084,714],[1268,656],[1412,880],[1620,808],[2150,900]];


it("hears the seven guardians once, with a guide at the corner",()=>{
  const hunt=new EaveChorus();
  expect(hunt.tap(7)).toBe("guide");
  for(const [i,index] of steps.entries()){
    expect(hunt.target).toBe(index);
    hunt.hint();
    for(let k=0;k<7;k++)if(k!==index)expect(hunt.tap(k)).toBe("other");
    expect(hunt.text).toBe(companions[index].clue);
    expect(hunt.count).toBe(i);
    expect(hunt.tap(index)).toBe(i===6?"finish":"found");
    expect(hunt.found(index)).toBe(true);
    if(i===6)break;
    expect(hunt.tap(index)).toBe("play");
    expect(hunt.tap(steps[i+1])).toBe("none");
    expect(hunt.next()).toBe(true);
    expect(hunt.next()).toBe(false);
  }
  expect(hunt.complete).toBe(true);
  expect(hunt.tap(7)).toBe("chorus");
  for(let i=0;i<7;i++)expect(hunt.tap(i)).toBe("play");
  expect(hunt.count).toBe(7);
  hunt.reset();expect(hunt.complete).toBe(false);
  for(const n of [NaN,-1,8,.35])expect(hunt.tap(n)).toBe("none");
});


it("keeps the baked silhouettes above the controls, including split screens and extreme orbits",()=>{
  const {row,specimen,release}=assembly();
  const q=new Vector3();
  try{
    for(const [w,h] of sizes){
      const lens=new EaveLens(row,new EaveChorus(),true,"autumn");
      const camera=new PerspectiveCamera(38,w/h,.05,386);
      lens.apply(camera,h);
      const short=h<=490&&w>h;
      const topRail=short?65:w<850?125:88,lower=h-(short?97:147);
      for(let j=0;j<4;j++){
        let total=0,inRect=0,margin=Infinity;
        for(let i=0;i<8;i++){
          if(!j&&w/h<1.27&&Math.abs(i-3.5)>1)continue;
          lens.mark(!j?3.5:i,j>0);
          if(j>1){lens.enlarge(.5);lens.turn(j===2?-.4:.4,j===2?.66:-.45,true)}
          lens.apply(camera,h);
          const b=lens.touchBounds(i,w,h);
          if(!b)throw Error("Lost "+i+" at "+w);
          if(w===568||w===391||w===1412){
            const answer=lens.pick(b.x/w,b.y/h);
            expect(answer===-1||answer===i).toBe(true);
          }
          for(const v of specimen[i]){
            q.copy(v).project(camera);
            const x=w*(1+q.x)/2,y=h*(1-q.y)/2;
            margin=Math.min(margin,y-topRail,lower-y,x,w-x);
            if(Math.abs(x-b.x)<b.width*.5&&Math.abs(y-b.y)<b.height*.5)inRect++;
            total++;
          }
        }
        expect(margin,"occlusion at "+w+"/"+j).toBeGreaterThan(0);
        expect(inRect/total).toBeGreaterThan(j<2?.999:.995);
      }
    }
  }finally{release()}
});

it("uses the sculpted outline when a raised fin or a horn spills outside the touch rectangle",()=>{
  const {row,specimen,release}=assembly();
  try{
    const lens=new EaveLens(row,new EaveChorus(),true,"autumn");
    const camera=new PerspectiveCamera(38,1412/788,.05,386);
    lens.apply(camera,788);
    let extra=0;
    for(let i=0;i<8;i++){
      lens.mark(i,true);lens.turn(-.4,.66,true);lens.enlarge(.5);
      lens.apply(camera,788);
      const b=lens.touchBounds(i,1412,788)!;
      const q=new Vector3();
      let rays=0;
      for(const v of specimen[i]){
        q.copy(v).lerp(row.guides[i],.001).project(camera);
        const x=(1+q.x)*.5,y=(1-q.y)*.5;
        if(Math.abs(x*1412-b.x)<=b.width*.5&&Math.abs(y*788-b.y)<=b.height*.5)continue;
        if(lens.pick(x,y)===i){extra++;break}
        if(++rays>14)break;
      }
    }
    expect(extra).toBeGreaterThanOrEqual(2);
  }finally{release()}
});

it("traverses the hip at a bounded speed and returns to a selected animal from any photograph",()=>{
  const {row,release}=assembly();
  try{
    for(const hz of [15,24,30,60,90,120,144]){
      const hunt=new EaveChorus();hunt.tap(3);hunt.next();
      const lens=new EaveLens(row,hunt,false,"winter");
      const camera=new PerspectiveCamera(38,391/844,.05,386);
      lens.apply(camera,844);
      lens.mark(0,true);
      for(let i=0;i<2*hz;i++)lens.advance(1/hz);
      lens.mark(7,true);
      let prior=0;
      for(let i=0;i<3*hz;i++){
        lens.advance(1/hz);lens.apply(camera,844);
        const t=lens["along"];
        if(t+1e-8<prior||(t-prior)*hz>6.831)throw Error("drift at "+hz);
        prior=t;
      }
      expect(prior).toBeCloseTo(7,4);
      const last=camera.position.clone();
      for(let j=0;j<vistas.length;j++){
        lens.look(j);lens.apply(camera,844);
        expect(lens.title).toBe(vistas[j].name);
        expect(lens.pick(.5,.5)).toBe(-1);
        for(let k=0;k<skies.length;k++)lens.nextLight();
        expect(lens.chapter).toBe(skies[0]);
        lens.look(-1);lens.apply(camera,844);
        expect(last.distanceTo(camera.position)).toBeLessThan(.0001);
      }
    }
  }finally{release()}
});
