import * as T from "three";
import {describe,expect,it,beforeAll,afterAll} from "vitest";
import {gardenField} from "../../src/audio/gardenAir";
import {OpenWorldNavGrid} from "../../src/world/navGrid";
import {NORTH} from "../../src/world/northPlan";
import {LIGHT_HALL} from "../../src/world/lightHall";
import {paving} from "../../src/world/footing";
import {createSharedAtmosphereUniforms} from "../../src/scene/celShaders";
import {Studio,Model} from "../../src/scene/atelier/studio";
import {PalaceWorkshop} from "../../src/scene/atelier/patina";
import {hallApproach} from "../../src/scene/atelier/terrace";
import {lightHall} from "../../src/scene/atelier/lightHall";
import {northernPrecinct} from "../../src/scene/atelier/northern";
import {cloudStones} from "../../src/scene/atelier/dragonStone";
import {bridgeStone} from "../../src/scene/atelier/lotusStone";
import {stoneRain,catchments} from "../../src/scene/atelier/stoneRain";

type Asset={dispose:()=>void};
const assets:Asset[]=[];
const track=<A extends Asset>(v:A)=>{assets.push(v);return v};
const sky=createSharedAtmosphereUniforms(),workshop=new PalaceWorkshop(sky,track);
const root=new T.Group(),studio=new Studio(root,workshop,track);
const estate=new OpenWorldNavGrid();
const rainfall="Rain from the dragon spouts";

// Read the pinched last ring of each bud from the finished meshes,
// including rotated steps and each translated northern hall.
function tips(label:string){
  const mesh=root.getObjectByName(label) as T.Mesh;
  mesh.updateWorldMatrix(true,false);
  const a=mesh.geometry.attributes.position;
  const near=new T.Vector3(),v=new T.Vector3(),rows:T.Vector3[]=[];
  let count=0;
  for(let i=0;i<a.count;i++){
    v.fromBufferAttribute(a,i);
    if(v.distanceToSquared(near)>.00003**2){
      count=0;near.copy(v);
    }
    if(++count===25)rows.push(near.clone().applyMatrix4(mesh.matrixWorld));
  }
  return rows;
}

describe("the carved approaches",()=>{
  beforeAll(async()=>{
    hallApproach(studio);
    await northernPrecinct(studio,()=>{},async()=>{});
    lightHall(studio,()=>{});
    stoneRain(studio,sky);
  });
  afterAll(()=>{for(const a of assets)a.dispose()});
  it("raises both stone dragons with opposing handedness and a lower central passage",()=>{
    const slab=new Model();
    cloudStones(slab,1.846);
    const n=slab.count/2,p=slab.positions;
    expect(n).toBeGreaterThan(8000);
    const pitch=Math.sqrt(n);
    let centre=0,edge=0,tall=0,error=0,mirrored=0,area=0;
    for(let i=0;i<n;i++){
      const x=p[3*i],y=p[3*i+1];
      if(Math.abs(x)<.23)centre=Math.max(centre,y);
      else edge=Math.max(edge,y);
      const j=i+(pitch-1-2*(i%pitch));
      error=Math.max(error,Math.abs(y-p[3*(n+j)+1]));
      if(y>.024)tall++;
      if(Math.abs(y-p[3*(n+i)+1])>.009)mirrored++;
      if(i%pitch&&Math.abs(y-p[3*i-2])>.002)area++;
    }
    expect(tall).toBeGreaterThan(470);
    expect(mirrored).toBeGreaterThan(860);
    expect(area).toBeGreaterThan(1700);
    expect(error).toBeLessThan(.0001);
    expect(centre).toBeGreaterThan(.023);
    expect(centre).toBeLessThan(.032);
    expect(edge).toBeGreaterThan(.035);
  });
  it("leaves a single newel at each return and clears the three timber piers on either side",()=>{
    const main=tips("Jade dragon ramp and white marble stair");
    expect(main).toHaveLength(38);
    for(const a of main){
      for(const x of [5.594,8.937,12.28])expect(Math.hypot(Math.abs(a.x)-x,a.z+28.226)).toBeGreaterThan(.636);
    }
    for(const [i,h] of NORTH.entries()){
      const posts=tips(h.id+" / five bays");
      expect(posts).toHaveLength(i===0?18:16);
      for(const a of posts)for(const b of posts)if(a!==b)expect(a.distanceTo(b)).toBeGreaterThan(.748);
    }
  });
  it("seats both descending rails against the west-facing curb of the light hall",()=>{
    const posts=tips("Pavilion / open doors"),h=LIGHT_HALL;
    expect(posts).toHaveLength(12);
    for(const s of [-1,1]){
      const row=posts.filter(a=>Math.abs(a.z-h.z-s*(h.stair+.016))<.021).sort((a,b)=>a.x-b.x);
      expect(row).toHaveLength(3);
      expect(row[0].x).toBeCloseTo(h.x-h.front-h.run,3);
      expect(row[2].x).toBeCloseTo(h.x-h.front+.097,3);
      expect(row[2].y-row[0].y).toBeCloseTo(h.floor,4);
      expect(row[1].y).toBeCloseTo((row[2].y+row[0].y)/2,4);
    }
    const post=new Model();bridgeStone(post);
    const g=track(post.geometry(true));
    expect(g.boundingSphere!.radius).toBeLessThan(.701);
    expect(g.attributes.position.count).toBeLessThan(2200);
  });
  it("lines up all 26 streams and landings with the actual stone, out of the walking lane",()=>{
    const {sites,landings}=catchments(root);
    expect(sites).toHaveLength(104);
    const groups=new Map<number,number>();
    for(let i=0;i<26;i++){
      const [x,y,z,s]=sites.slice(i*4,i*4+4),[base,flight]=landings.slice(i*3,i*3+2);
      const k=Math.round(z);
      groups.set(k,(groups.get(k)??0)+1);
      expect(s).toBeCloseTo(z> -40?1:.811,3);
      expect(y-4.905*flight**2).toBeCloseTo(base,5);
      for(const speed of [.568,.804]){
        const end=z+speed*Math.sqrt(s)*flight;
        expect(base).toBeCloseTo(paving(x,end)+.013,5);
      }
      expect(estate.isWalkable(x,z+.413)).toBe(false);
      expect(sites.some((a,j)=>j%4===0&&Math.abs(a+x)<.0001&&Math.abs(sites[j+2]-z)<.0001)).toBe(true);
    }
    expect([...groups.values()].sort()).toEqual([6,6,6,8]);
    expect(studio.rainSites).toEqual(sites);
    const stream=root.getObjectByName(rainfall) as T.Mesh<T.InstancedBufferGeometry,T.ShaderMaterial>;
    expect(stream.geometry.instanceCount).toBe(26);
    expect(stream.material.forceSinglePass).toBe(true);
    expect(stream.material.uniforms.time).toBe(sky.uTime);
    for(const [rain,motion,z,show] of [[0,1,-27,0],[1,1,-27,1],[1,0,-27,0],[1,1,39,0],[1,1,-66,1],[1,1,-148,1]]){
      sky.uClimate.value.set(rain,0,0);
      studio.update(9.12,z,0,motion);
      expect(stream.visible).toBe(Boolean(show));
      const far=catchments(root).sites;
      expect(far).toHaveLength(sites.length);
      expect(Math.max(...far.map((v,i)=>Math.abs(v-sites[i])))).toBeLessThan(.0001);
    }
  });
  it("tracks the rain by ear, fading over the crossing between two stone mouths",()=>{
    const listen=(x:number,sign:number,sky:"sunny"|"rain"="rain")=>gardenField({
      x,z:-26.74,rightX:sign,rightZ:0,sky,roof:.135,season:"spring",day:"noon",drains:studio.rainSites
    });
    let jump=0,delta=0,last=listen(3,1),peak=0;
    for(let i=1;i<=1800;i++){
      const x=3+i*.01;
      const frame=listen(x,1),flip=listen(x,-1);
      peak=Math.max(peak,frame.spray);
      jump=Math.max(jump,Math.abs(frame.spray-last.spray));
      delta=Math.max(delta,Math.abs(frame.current-last.current),Math.abs(frame.current+flip.current));
      last=frame;
    }
    expect(peak).toBeGreaterThan(.59);
    expect(listen(6,1).current).toBeGreaterThan(.513);
    expect(listen(6,-1).current).toBeLessThan(-.513);
    expect(listen(8,1,"sunny").spray).toBe(0);
    expect(last.flow).toBe(0);
    expect(jump).toBeLessThan(.006);
    expect(delta).toBeLessThan(.009);
  });
});
