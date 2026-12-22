import {describe,it,expect} from "vitest";
import {PerspectiveCamera,Vector3} from "three";
import {RitualView} from "../../src/scene/ritualView";
import {atDesk,stele} from "../../src/world/pressPlan";
import {bookFrom,collected,filePrint,InkSheet,plants,plates,restoreBook} from "../../src/rituals/gardenPress";
import {recoverPrint,MAX_IMPRESSIONS,pressInk,createSteleRubbingGrid} from "../../src/rituals/tactileRituals";
import {createDefaultWorldState,sanitizeWorldState,unlockDiscovery} from "../../src/state/sanctuaryStore";

const today="2026-12-15";
const fresh=()=>createDefaultWorldState(today,Date.now());
const finish=(s:InkSheet)=>{
  let j=0;
  while(!s.done&&j++<34)s.dab(...s.lightest());
  expect(s.done).toBe(true);
};

describe("Four seasonal impressions",()=>{
  it("retains all delivered impressions and the angle of every mark on a single-sheet save",()=>{
    const grid=createSteleRubbingGrid(.07);
    const marks=[0x1234,0xf921,0x45ec,0x8b41,0x77de,0x4113,0xd8ea];
    let p=0;
    for(const k of marks)p=pressInk(grid,k).ratio;
    const w=sanitizeWorldState({...fresh(),steleRubProgress:p,steleImpression:{base:.07,marks}},Date.now());
    expect(w.printBook?.open).toBe("bamboo");
    const book=bookFrom(w),sheet=new InkSheet(book);
    expect(book.original).toBe(true);
    expect(sheet.lines).toEqual({base:.07,marks});
    expect(sheet.lines.marks).not.toBe(marks);
    expect(sheet.amount).toBeGreaterThan(0);
    expect(collected(book)).toBe(0);
    expect(recoverPrint(p,sheet.lines).grid).toEqual(grid);
    const rolled=restoreBook(undefined,1);
    expect(collected(rolled)).toBe(1);
    expect(new InkSheet(rolled).done).toBe(true);
  });
  it("keeps each sheet separate, including unfinished corners, colour, and seal",()=>{
    let w=fresh();
    const book=bookFrom(w);
    for(const [i,k] of plants.entries()){
      book.open=k;
      const sheet=new InkSheet(book);
      sheet.page.stamp=i%2?"round":"leaf";
      expect(sheet.page.ink).toBe(plates[k].tone);
      sheet.dab(.179+i*.211,.75-i*.157);
      expect(filePrint(w,book,"dab")).toBe(false);
      sheet.dab(.17,.132);
      expect(w.printBook!.sheets[k].strokes!.marks.length).toBe(1);
      filePrint(w,book,"dab");
    }
    w=sanitizeWorldState(JSON.parse(JSON.stringify(w)),Date.now());
    expect(bookFrom(w)).toEqual(book);
    expect(w.steleImpression).toEqual(book.sheets.bamboo.strokes);
    expect(new Set(plants.map(k=>book.sheets[k].strokes!.marks[0])).size).toBe(4);
    expect(w.printBook!.open).toBe("plum");
    expect(collected(book)).toBe(0);
  });
  it("rewards a first impression only and preserves the signed print while practising",()=>{
    const w=fresh(),book=bookFrom(w);
    for(const k of plants){
      book.open=k;
      const sheet=new InkSheet(book);
      finish(sheet);
      expect(filePrint(w,book,"finish")).toBe(true);
      const source=JSON.stringify(w.printBook);
      sheet.reset();
      expect(sheet.dab(NaN,.5)).toBeUndefined();
      expect(sheet.dab(.347,.227)).toBeTruthy();
      expect(sheet.practice).toBe(true);
      sheet.page.ink=sheet.page.ink==="pine"?"indigo":"pine";
      sheet.page.stamp="leaf";
      expect(JSON.stringify(book)).toEqual(source);
      finish(sheet);
      expect(filePrint(w,book,"finish")).toBe(false);
      expect(JSON.stringify(w.printBook)).toEqual(source);
      expect(w.printBook?.sheets[k].strokes).toBeUndefined();
    }
    expect(collected(book)).toBe(4);
    expect(w.steleCompletedCount).toBe(4);
    expect(unlockDiscovery(w,"garden_blocks",Date.now()).unlocked).toBe(true);
    expect(unlockDiscovery(sanitizeWorldState(w,Date.now()),"garden_blocks",Date.now()).unlocked).toBe(false);
  });
  it("ignores hostile values and treats the four engraved faces as separate commissions",()=>{
    const bad=restoreBook({open:"__proto__",sheets:{orchid:{ink:"constructor",stamp:[],progress:6},
      bamboo:{ink:"#132",stamp:"ink",progress:.51,strokes:{base:0,marks:[-1]}},
      plum:{progress:.19,strokes:{base:.19,marks:Array(MAX_IMPRESSIONS+1).fill(0)}},
      mum:{progress:NaN},foreign:"a"}});
    expect(Object.keys(bad.sheets)).toEqual([...plants]);
    expect(bad.open).toBe("bamboo");
    expect(bad.sheets.orchid).toEqual({ink:"pine",stamp:"square",progress:0});
    expect(bad.sheets.bamboo).toEqual({ink:"soot",stamp:"square",progress:.51});
    expect(bad.sheets.plum.strokes).toBeUndefined();
    expect(bad.sheets.mum.progress).toBe(0);
    for(const key of ["lens","side","script","title","mark","plant","season"] as const)
      expect(new Set(plants.map(k=>plates[k][key])).size).toBe(4);
  });
  it("fits even a dense scribble into a bounded local save",()=>{
    const book=restoreBook(),s=new InkSheet(book);
    for(let i=0;i<2400;i++)s.dab(.5+.513*Math.sin(i*.007769),.17+.41*Math.cos(i*.019));
    expect(s.lines.marks.length).toBeLessThan(MAX_IMPRESSIONS);
    expect(bookFrom({printBook:book,steleRubProgress:0}).sheets.bamboo).toEqual(s.page);
    finish(s);
    expect(s.amount).toBe(100);
  });
});

describe("The tablet, its panels and the work surface",()=>{
  it("travels around the monument even when the visitor jumps halfway across or changes direction",()=>{
    const camera=new PerspectiveCamera(48,1.57,.25,170);
    const view=new RitualView();
    const {x,z}=stele;
    let least=4,maxVertical=0;
    for(const from of plants)for(const to of plants)for(const direction of [-1,1]){
      view.open(plates[from].lens,false,true);
      view.adjust(direction,direction,1.51);
      view.apply(camera,1/60,true);
      view.open(plates[to].lens,false,true);
      for(let j=0;j<51;j++){
        view.apply(camera,1/60,false);
        const p=camera.position;
        least=Math.min(least,Math.hypot(p.x-x,p.z-z));
        maxVertical=Math.max(maxVertical,p.y);
      }
      const bearing=Math.atan2(camera.position.x-x,camera.position.z-z);
      const angle=({orchid:1,bamboo:0,plum:2,mum:3})[to]*Math.PI/2;
      expect(Math.cos(bearing-angle)).toBeCloseTo(1,5);
    }
    expect(least).toBeGreaterThan(2.65);
    expect(maxVertical).toBeLessThan(3.84);
  });
  it("keeps the cloth aligned to the 3D desk, leaving the normal view exactly centred",()=>{
    for(const [w,h,l,t,r,b] of [[1310,816,60,54,435,50],[391,844,15,57,15,296],[568,320,12,32,269,8]]){
      const v=new RitualView(),eye=new PerspectiveCamera(48,w/h,.25,200);
      v.frame(t,b,h,false,(r-l)/w,1-(l+r)/w);
      v.open("printDesk",false,true);
      v.apply(eye,.043,true);eye.updateMatrixWorld(true);
      const p=new Vector3(...atDesk(0,.883,.043)).project(eye);
      expect((1+p.x)*w/2).toBeCloseTo((l+w-r)/2,3);
      expect((1-p.y)*h/2).toBeCloseTo((t+h-b)/2,3);
      v.frame(0,0,h);v.open(null);v.apply(eye,.041,false);
      expect(v.focus).toBeNull();
      expect(eye.projectionMatrix.elements[8]).toBe(0);
      expect(eye.projectionMatrix.elements[9]).toBe(0);
    }
  });
});
