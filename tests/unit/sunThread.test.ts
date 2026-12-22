import * as T from "three";
import {it,expect,describe,vi} from "vitest";
import {formText,forms,mainDragon,placePoint,shapes} from "../../src/rituals/cloudScroll";
import {SunThread,allLight,findThread,hasForm,lightCount,pathFor,pieces,threads} from "../../src/rituals/sunThread";
import {CloudLens} from "../../src/scene/CloudLens";
import {OpenWorldNavGrid} from "../../src/world/navGrid";
import {SCENIC_ZONES,WORLD_STATIONS} from "../../src/world/worldLayout";
import {LIGHT_HALL as h,towardLight} from "../../src/world/lightHall";
import {sanitizeWorldState,createDefaultWorldState} from "../../src/state/sanctuaryStore";
import {melody} from "../../src/audio/cloudChimes";

describe("The light follows the grain",()=>{
  it("keeps both members of each pair, with a single entry for each name",()=>{
    const book=new SunThread(0);
    expect(book.concert()).toBe(false);
    expect(threads).toHaveLength(9);
    const done=new Set<string>();
    for(const p of threads){
      const first=p.beads[0],last=p.beads.at(-1)!;
      expect(p.at(0)).toEqual(first);expect(p.at(1)).toEqual(last);
      expect(last).toEqual(placePoint(p.mount,shapes[p.form].light));
      expect(p.stops.length).toBe(pieces);
      expect(p.stops.at(-1)).toBe(p.beads.length-1);
      expect(melody[p.form]).toHaveLength(pieces);
      expect(formText[p.form].name.endsWith("龙")).toBe(true);
      expect(pathFor(p.form).mount).toBe(mainDragon(p.form));
      book.find(p);
      expect(book.mode).toBe(done.has(p.form)?"admire":"guide");
      const before=book.seen;
      book.find(p,true);
      expect(book.fraction).toBe(0);
      for(let i=0;i<pieces;i++){
        expect(book.seen).toBe(before);
        const start=book.fraction;
        expect(book.advance()).toBe(true);
        expect(book.fraction).toBeGreaterThan(start);
      }
      done.add(p.form);
      expect(book.mode).toBe("admire");
      expect(book.advance()).toBe(false);
      expect(hasForm(book.seen,p.form)).toBe(true);
      expect(lightCount(book.seen)).toBe(done.size);
      book.choose();
    }
    expect(book.seen).toBe(allLight);
    expect(book.concert()).toBe(true);
    expect(book.mode).toBe("festival");
    expect(book.next).toBeUndefined();
  });
  it("keeps all 64 local combinations, including interrupted and repeated visits, without changing merit",()=>{
    const t=Date.now(),world=createDefaultWorldState("2026-12-16",t);
    for(let i=0;i<=allLight;i++){
      const state=sanitizeWorldState({...world,cloudLight:i,hillLights:31},t);
      expect(state.cloudLight).toBe(i);
      expect(lightCount(state.cloudLight!)).toBe(i.toString(2).replaceAll("0","").length);
      expect(state.hillLights).toBe(31);
      expect(state.merit).toBe(world.merit);
      expect(state.discoveries).toEqual(world.discoveries);
      const book=new SunThread(state.cloudLight);
      expect(book.complete).toBe(i===allLight);
      if(!book.complete){
        expect(hasForm(i,book.suggested)).toBe(false);
        book.find();book.advance();book.lift();book.advance();
        expect(book.step).toBe(2);
        book.choose();
        expect(book.seen).toBe(i);
      }
    }
    for(const value of [-1,Infinity,.5,NaN,64,null,"63",undefined,{}]){
      expect(sanitizeWorldState({...world,cloudLight:value},t).cloudLight).toBe(0);
    }
  });
  it("does not skip a pearl at low frame rate or join two different fingers through a lift",()=>{
    const b=new SunThread(0);
    const target=()=>({x:80,y:40});
    b.find();
    expect(b.draw(20,40,target,15)).toBe(false);b.lift();
    expect(b.draw(143,40,target,15)).toBe(false);
    expect(b.draw(30,42,target,15)).toBe(true);
    expect(b.step).toBe(1);b.lift();
    expect(b.draw(79,56,target,15)).toBe(false);
    expect(b.draw(79,52,target,15)).toBe(true);
    expect(b.step).toBe(2);
  });
  it("only enters through the front of the pavilion, from every map stop",()=>{
    const place=WORLD_STATIONS.find(s=>s.kind==="cloud_light")!;
    const nav=new OpenWorldNavGrid();
    for(const node of Object.values(SCENIC_ZONES)){
      const route=nav.findPath(node.spawnX,node.spawnZ,place.x,place.z);
      expect(route.length).toBeGreaterThan(0);
      expect(route.at(-1)!.z).toBeCloseTo(h.z,1);
      expect(route.at(-1)!.x).toBeCloseTo(h.stand,1);
    }
    const east={x:1,y:0,z:0},o={x:12.3,y:1.57,z:h.z};
    expect(towardLight(o,east)).toBe(true);
    expect(towardLight(o,{...east,x:-1})).toBe(false);
    for(const k of [-4.431,4.431,7.5])expect(towardLight({...o,z:h.z+k},east)).toBe(false);
    expect(towardLight({...o,y:h.eaves-1.164},east)).toBe(true);
    expect(towardLight({...o,y:h.loft},east)).toBe(false);
    expect(towardLight({...o,x:25,z:h.z-3.1},east)).toBe(true);
  });
  for(const [w,t,left,top,width,height] of [[1280,780,0,0,946,780],[390,844,0,66,390,482],
    [568,320,0,49,327,271],[320,568,0,60,320,251],[844,390,0,49,537,341],[768,1024,0,64,768,609]]){
    it("keeps every visible relief and touch target in the opening at "+w+" by "+t,()=>{
      const book=new SunThread(0),camera=new T.PerspectiveCamera(46,w/t,.25,400);
      const fx={draw:vi.fn(),clear:vi.fn(),root:new T.Group()};
      const lens=new CloudLens(book,fx,camera);
      lens.frame(w,t,{left,top,width,height});
      const apply=()=>lens.apply(camera,.016,true);
      apply();
      const edge=(p:{x:number,y:number})=>Math.min(p.x-left,left+width-p.x,p.y-top,top+height-p.y);
      for(const a of threads){
        const xy=lens.project(a.at(1));
        expect(edge(xy)).toBeGreaterThan(14);
        expect(findThread(xy.x,xy.y,lens.project,18)).toBe(a);
      }
      for(const a of threads){
        book.find(a,true);lens.center();apply();
        expect(camera.near).toBeLessThan(.05);
        expect(h.face-camera.position.x).toBeLessThan(3.72);
        const margins=a.beads.map(lens.project).map(edge);
        expect(Math.min(...margins)).toBeGreaterThan(17);
        for(const i of a.stops){
          const {x,y}=lens.project(a.beads[i]);
          expect(lens.trace(x,y,true)).toBe(true);book.lift();
          expect(lens.trace(x,y,true)).toBe(false);book.lift();
          apply();
        }
        expect(book.mode).toBe("admire");
        lens.center();apply();
        expect(edge(lens.project(a.at(1)))).toBeGreaterThan(24);
        for(const sign of [1,-1]){
          lens.spin(width*sign,height*sign);lens.zoomBy(sign>0?4:.003);apply();
          expect(camera.position.toArray().every(Number.isFinite)).toBe(true);
        }
      }
      expect(book.complete).toBe(true);
      lens.close();expect(fx.clear).toHaveBeenCalledOnce();
      expect(forms).toHaveLength(pieces);
    });
  }
});
