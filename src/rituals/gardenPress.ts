import {STELE_COMPLETE_RATIO,STELE_GRID_COLS,STELE_GRID_ROWS,pressInk,recoverPrint,restoreImpression,
  type SteleImpression} from "./tactileRituals";
import type {SanctuaryWorldState} from "../types/sanctuary";

// Each rubbing comes from a new wooden block in the game. The historic
// inscriptions and their orientation belong to the pavilion guide only.
export const plants=["orchid","bamboo","mum","plum"] as const;
export type Plant=typeof plants[number];
export const tones=["soot","indigo","pine","ochre"] as const;
export type Ink=typeof tones[number];
export const inks={
  soot:{name:"乌金",dark:"#151a1d",edge:"#403b31",dye:"#22252b"},
  indigo:{name:"花青",dark:"#142d51",edge:"#425f76",dye:"#224672"},
  pine:{name:"松绿",dark:"#0e3c35",edge:"#386250",dye:"#255448"},
  ochre:{name:"赭石",dark:"#702c24",edge:"#a45235",dye:"#953e30"}
} as const;
export const plates={
  orchid:{plant:"兰",season:"春",side:"东",script:"蒙古文",lens:"inkEast",title:"幽兰出谷",mark:"兰心",
    verse:["空山雨歇","一径兰香"],hint:"春雨一停，石缝里先长出两片细叶。",tone:"pine"},
  bamboo:{plant:"竹",season:"夏",side:"南",script:"满文",lens:"inkSouth",title:"清风明月",mark:"听竹",
    verse:["清风入怀","明月在心"],hint:"听见竹子响，才发现枝头停着一只鸟。",tone:"soot"},
  mum:{plant:"菊",season:"秋",side:"西",script:"藏文",lens:"inkWest",title:"篱边晚照",mark:"秋篱",
    verse:["西风过槛","篱下留香"],hint:"菊影挪过石头，一只蝴蝶还没有走。",tone:"ochre"},
  plum:{plant:"梅",season:"冬",side:"北",script:"汉文",lens:"inkNorth",title:"雪里寻梅",mark:"初雪",
    verse:["雪落无声","梅开一树"],hint:"枝上薄薄一层雪，藏不住新开的花。",tone:"indigo"}
} as const;
export type TabletLens=typeof plates[Plant]["lens"];
export type PressLens=TabletLens|"printDesk"|"inkAlbum";
export const isTablet=(v:unknown):v is TabletLens=>plants.some(k=>plates[k].lens===v);
export type Chop="square"|"round"|"leaf";
const seals:Chop[]=["square","round","leaf"];
export interface PrintState {
  progress:number;
  ink:Ink;
  stamp:Chop;
  strokes?:SteleImpression;
}
export interface PrintBook {
  open:Plant;
  sheets:Record<Plant,PrintState>;
  original:boolean;
}
export type PrintReason="turn"|"dab"|"colour"|"chop"|"finish";
export type InkChange=(book:PrintBook,reason:PrintReason)=>void;
const empty=(k:Plant):PrintState=>({progress:0,ink:plates[k].tone,stamp:"square"});

function normal(page:unknown,k:Plant){
  const data=empty(k);
  if(!page||typeof page!=="object")return data;
  const p=page as Partial<PrintState>;
  if(p.ink&&tones.includes(p.ink))data.ink=p.ink;
  if(p.stamp&&seals.includes(p.stamp))data.stamp=p.stamp;
  const a=p.progress;
  if(typeof a!=="number"||!Number.isFinite(a)||a<=0||a>1)return data;
  data.progress=a>=STELE_COMPLETE_RATIO?1:a;
  if(data.progress<1){
    const marks=restoreImpression(p.strokes);
    if(marks&&marks.marks.length<=3*STELE_GRID_COLS*STELE_GRID_ROWS){
      data.strokes=recoverPrint(data.progress,marks).impression;
    }
  }
  return data;
}

export function restoreBook(raw?:unknown,progress?:unknown,strokes?:unknown):PrintBook{
  const value=raw&&typeof raw==="object"?raw as Partial<PrintBook>:undefined;
  const items=value?.sheets;
  const book:PrintBook={open:value?.open&&plants.includes(value.open)?value.open:"bamboo",
    original:value?.original===true,
    sheets:{orchid:normal(items?.orchid,"orchid"),bamboo:normal(items?.bamboo,"bamboo"),
      mum:normal(items?.mum,"mum"),plum:normal(items?.plum,"plum")}};
  if(!items?.bamboo){
    // A single-sheet save belongs to the bamboo verse. Keep the option
    // to print the old lettering as well, without charging or unlocking twice.
    book.sheets.bamboo=normal({progress,strokes},"bamboo");
    book.original=book.sheets.bamboo.progress>0;
  }
  return book;
}
export const collected=(book:PrintBook)=>plants.filter(k=>book.sheets[k].progress===1).length;
export const bookFrom=(state:Pick<SanctuaryWorldState,"printBook"|"steleRubProgress"|"steleImpression">)=>
  restoreBook(state.printBook,state.steleRubProgress,state.steleImpression);

export function filePrint(w:SanctuaryWorldState,next:PrintBook,reason:PrintReason){
  const sheet=next.open;
  const ready=next.sheets[sheet].progress===1;
  const last=w.printBook?.sheets[sheet]?.progress??(sheet==="bamboo"?w.steleRubProgress:0);
  const fresh=reason==="finish"&&ready&&last<STELE_COMPLETE_RATIO;
  // The live brush keeps moving after this callback. Never retain its
  // mutable marks or accidentally commit a discarded practice copy.
  w.printBook=restoreBook(next);
  const bamboo=w.printBook.sheets.bamboo;
  w.steleRubProgress=bamboo.progress;
  w.steleImpression=bamboo.strokes;
  if(fresh)w.steleCompletedCount=Math.min(99999,w.steleCompletedCount+1);
  return fresh;
}

// A rubbing uses the same coverage kernel with pointer, touch and keys.
// Re-inking a finished block is a scratch copy until another sheet opens.
export class InkSheet {
  private source;
  private proof?:PrintState;
  get practice(){return !!this.proof}
  readonly book:PrintBook;
  constructor(book:PrintBook){
    this.book=book;
    const p=this.page;
    this.source=recoverPrint(p.progress,p.strokes);
  }
  get page(){return this.proof??this.book.sheets[this.book.open]}
  get lines(){return this.source.impression}
  get done(){return this.source.grid.completed}
  get amount(){return this.done?100:Math.min(99,Math.floor(100*this.source.ratio/STELE_COMPLETE_RATIO))}
  reset(){
    if(!this.done)return;
    this.proof={...this.page,progress:0};
    this.source=recoverPrint(0);
  }
  dab(x:number,y:number){
    if(this.done||!Number.isFinite(x+y))return;
    const k=Math.round(255*Math.max(0,Math.min(1,x)))+(Math.round(255*Math.max(0,Math.min(1,y)))<<8);
    const {grid,impression,ratio}=this.source;
    const result=pressInk(grid,k);
    if(result.ratio<=ratio+1e-7)return;
    this.source.ratio=result.ratio;
    const i=impression.marks.length;
    // Each retained dab raises at least one cell, and each cell can
    // change at most three times (minimum non-saturating gain .39465).
    // An 8 by 10 sheet therefore fits below the 400-mark save limit.
    impression.marks.push(k);
    if(!this.practice){
      this.page.progress=this.done?1:result.ratio;
      this.page.strokes=this.done?undefined:impression;
    }
    return {k,i};
  }
  lightest(){
    const {grid}=this.source;
    let best=Infinity,px=0,py=0;
    for(let i=0;i<grid.cells.length;i++){
      const x=i%grid.cols,y=Math.floor(i/grid.cols);
      let score=grid.cells[i]*2;
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
        const cx=x+dx,cy=y+dy;
        score+=cx<0||cy<0||cx>=grid.cols||cy>=grid.rows?.67:grid.cells[cy*grid.cols+cx];
      }
      if(score<best){best=score;px=x;py=y}
    }
    return [(px+.5)/grid.cols,(py+.5)/grid.rows] as const;
  }
}
