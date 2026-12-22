import * as T from "three";
import {describe,expect,it} from "vitest";
import {Model} from "../../src/scene/atelier/studio";
import {joinery} from "../../src/scene/atelier/cloudJoinery";
import {fireLight} from "../../src/scene/atelier/woodFlame";
import {dragons,forms,miniature,placePoint,principal,shapes,type Point} from "../../src/rituals/cloudScroll";

// Index the probes by projected position, then intersect just those
// rays that can cross each triangle. Both sides of every rail count.
function hidden(simple:boolean){
  const wood=new Model(false,simple);
  joinery(wood);
  fireLight(wood);
  const grid=new Map<number,{label:string,ray:T.Ray}[]>();
  const bucket=(x:number,y:number)=>x*256+y;
  const pixel=(x:number)=>Math.floor(x*4);
  const behind=new T.Vector3(0,0,-1);
  for(const [i,m] of dragons.entries()){
    const tryPoint=(part:string,v:Point)=>{
      const [x,y,z]=placePoint(m,v);
      const key=bucket(pixel(x),pixel(y));
      const entries=grid.get(key)??[];
      entries.push({label:m.style+" "+i+" "+part,ray:new T.Ray(new T.Vector3(x,y,z+2),behind)});
      grid.set(key,entries);
    };
    const figure=m.style==="small"?miniature:shapes[m.style];
    const face=(point:Point):Point=>new T.Vector3(...point)
      .applyEuler(new T.Euler(figure.tilt,figure.face,figure.roll,"YXZ")).multiplyScalar(figure.size)
      .add(new T.Vector3(...figure.neck)).toArray();
    tryPoint("eye",face([-.124,.061,.194]));
    tryPoint("muzzle",face([0,-.014,.291]));
    if(m.style==="small"){
      tryPoint("middle",[.085,-.093,.068]);
      tryPoint("tail",[-.345,-.056,.048]);
      tryPoint("distant eye",[.243,.062,.174]);
    }else{
      tryPoint("pearl",shapes[m.style].light);
      if(m.style==="front")tryPoint("other eye",face([.124,.061,.194]));
    }
  }
  const a=new T.Vector3(),b=a.clone(),c=a.clone(),out=a.clone();
  const failure=new Set<string>();
  for(let j=0;j<wood.index.length;j+=3){
    a.fromArray(wood.positions,3*wood.index[j]);
    b.fromArray(wood.positions,3*wood.index[j+1]);
    c.fromArray(wood.positions,3*wood.index[j+2]);
    const r=pixel(Math.max(a.x,b.x,c.x)),h=pixel(Math.max(a.y,b.y,c.y));
    for(let x=pixel(Math.min(a.x,b.x,c.x));x<=r;x++){
      for(let y=pixel(Math.min(a.y,b.y,c.y));y<=h;y++){
        const tests=grid.get(bucket(x,y));
        if(!tests)continue;
        for(const {label,ray} of tests){
          if(ray.intersectTriangle(a,b,c,false,out)&&out.z>ray.origin.z-1.999)failure.add(label);
        }
      }
    }
  }
  return [...failure];
}

describe("carved nanmu and standing figures",()=>{
  it("keeps one head per mounting and all six different forms",()=>{
    expect(principal).toHaveLength(9);
    expect(dragons).toHaveLength(99);
    expect(new Set(dragons.map(m=>m.at.join(","))).size).toBe(99);
    expect(new Set(principal.map(p=>p.style))).toEqual(new Set(forms));
  });
  it.each([false,true])("leaves the faces visible between the rails, coarse joinery %s",simple=>{
    expect(hidden(simple)).toEqual([]);
  });
});
