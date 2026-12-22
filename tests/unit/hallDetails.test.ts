import {describe,it,expect} from "vitest";
import * as T from "three";
import {crossHall,details,locate,pickAt,scenePose} from "../../src/scene/atelier/hallDetails";
import {palaceDragon} from "../../src/scene/atelier/palaceDragon";
import {Model} from "../../src/scene/atelier/studio";
import {crown,caisson} from "../../src/scene/atelier/skyWell";
import {patinated} from "../../src/scene/atelier/innerPaint";
import {scroll,carvedArms} from "../../src/scene/atelier/hallTimbers";
import {hallColumn} from "../../src/scene/atelier/hallPosts";
import {HALL_COLUMNS,MAIN_HALL_TERRACE} from "../../src/world/worldLayout";

describe("The six discoveries under the caisson",()=>{
  const sizes=[[320,568],[360,800],[390,844],[393,852],[412,915],[430,932],[590,910],[568,320],[667,375],
    [720,360],[844,390],[932,430],[768,1024],[1180,820],[1280,720],[1366,768],[1600,900],[1920,1080],[2154,768]];
  it("can pick the six details at the real optical centre and either limit of the lamp's travel",()=>{
    let checks=0,poses=0;
    for(const [w,h] of sizes)for(const bay of [0,1,2] as const)for(const sway of [-.4,0,.4]){
      const c=new T.PerspectiveCamera(54,w/h,.05,110);
      const top=w<761||h<531?65:77,bottom=h-(h<496?88:w<761?112:135);
      const paper={w,h,top,bottom};
      const pair=locate.bind(null,c,bay,paper);
      for(const z of [0,.25,.5,.75,1]){
        const shift=scenePose(c,bay,z,paper,sway);
        c.updateProjectionMatrix();c.projectionMatrix.elements[9]=shift;
        c.updateMatrixWorld(true);
        const picks=pair();
        poses++;
        expect(picks.length).toBeGreaterThan(0);
        if(z===0){
          for(let index=0;index<2;index++){
            const valid=picks.some(p=>p.index===index&&p.u>=20&&p.u<w-20&&p.v>=top&&p.v<bottom);
            if(!valid)throw Error([w,h,bay,index,sway].join("/"));
          }
        }
        for(const target of picks){
          const x=target.u,y=target.v;
          const expected=target.index;
          if(pickAt(picks,x,y)?.index!==expected||pickAt(picks,Math.round(x),Math.round(y))?.index!==expected)
            throw Error([w,h,bay,z,sway,x,y].join("/"));
          checks++;
        }
        expect(pickAt(picks,-60,-60)).toBeUndefined();
      }
    }
    expect(poses).toBe(855);
    expect(checks).toBeGreaterThan(9000);
  });

  it("retraces a clear aisle between the hanging lamps and the offering tables",()=>{
    const V=T.Vector3;
    const cases=[
      // A low oblique view from the hand, the far lotus, and both
      // ends of the ring of hanging lanterns. All values in hall metres.
      new V(-5.44,3.37,-40.81),new V(-4.45,3.39,-40.64),
      new V(6.94,3.97,-38.79),new V(-6.94,3.51,-38.79),
      new V(4.93,5.63,-39.33),new V(4.54,5.81,-40.69),
      new V(5.65,5.7,-41.4),new V(0,3.71,-32.79),
      ...details.map(d=>d.eye)
    ];
    const pendants=[5.56,8.18].flatMap(x=>[
      new T.Box3(new V(x-.43,5.55,-38.65),new V(x+.43,6.65,-37.79)), // Silk body
      // 6.62 m suspension minus the longer 0.90-scale silk and fringe.
      new T.Box3(new V(x-.19,4.96,-38.41),new V(x+.19,5.61,-38.03)) // Foot and tassel
    ]);
    const tray=new T.Box3(new V(-5.86,1,-41.963),new V(5.86,2.52,-40.596));
    const a=new V(),b=new V();
    for(const start of cases)for(const {eye} of details)for(let i=0;i<=120;i++){
      crossHall(a,start,eye,i/120);
      crossHall(b,eye,start,1-i/120);
      if(a.distanceTo(b)>1e-10||!i&&a.distanceTo(start)>1e-10||i===120&&a.distanceTo(eye)>1e-10)
        throw Error("Asymmetric gallery route");
      const d=Math.min(tray.distanceToPoint(a),...pendants.map(box=>box.distanceToPoint(a)));
      if(!(d>.26))throw Error([start.toArray(),eye.toArray(),i,a.toArray(),d].join("/"));
    }
  });

  it("places every selectable tip on the actual carving even at the edge of a visible arc",()=>{
    const r=new T.Raycaster(),v=new T.Vector3(),floor=MAIN_HALL_TERRACE.elevation;
    const painted=new T.MeshBasicMaterial({side:T.DoubleSide});
    const group=new T.Group();
    group.position.y=floor;
    const drum=hallColumn("foot"),column=hallColumn("post");
    for(const [x,z] of HALL_COLUMNS)for(const geometry of [drum,column]){
      const piece=new T.Mesh(geometry,painted);
      piece.position.set(x,0,z);group.add(piece);
    }
    const model=new Model(),carving=new Model(),frame=new Model();
    scroll(model);caisson(frame);
    carving.place([0,6.854,0],0,()=>palaceDragon(carving),1,Math.PI*.5);
    const relief=patinated(model,"scroll");
    const bronze=patinated(carving,"dragon"),cove=frame.geometry(true);
    for(const site of carvedArms()){
      const bracket=new T.Mesh(relief,painted);
      bracket.applyMatrix4(site);group.add(bracket);
    }
    for(const geo of [bronze,cove]){
      const well=new T.Mesh(geo,painted);
      well.position.z=crown.z;group.add(well);
    }
    group.updateMatrixWorld(true);
    const fixtures=[drum,drum,relief,column,cove,bronze];
    let worst=0,checks=0;
    for(const [i,d] of details.entries())for(const [j,feature] of d.details.entries()){
      for(const p of feature.anchors){
        r.set(d.eye,v.subVectors(p.at,d.eye).normalize());
        const first=r.intersectObject(group,true)[0];
        if(!first||(first.object as T.Mesh).geometry!==fixtures[i*2+j])throw Error(feature.name);
        worst=Math.max(worst,first.point.distanceTo(p.at));
        checks++;
      }
    }
    expect(checks).toBe(60);
    expect(worst).toBeLessThan(.008);
    for(const geo of new Set(fixtures))geo.dispose();
    painted.dispose();
  });
  it("rejects a stale shadow before it can describe the wrong surface",()=>{
    const m=new Model();scroll(m);
    expect(()=>patinated(m,"dragon")).toThrow("Stale ceiling cast");
    const before=m.surface.slice();
    const geometry=patinated(m,"scroll");
    expect(m.surface).toEqual(before);
    const surface=geometry.getAttribute("surface");
    let range=0;
    for(let i=0;i<surface.count;i++){
      const dz=surface.getZ(i)-m.surface[i*3+2];
      if(!(dz>=0&&dz<=.25))throw Error("Invalid cavity");
      range=Math.max(range,dz);
    }
    expect(range).toBeGreaterThan(.12);
    geometry.dispose();
  });
});
