import {describe,it,expect} from "vitest";
import {planMount,screenCuts,sequence,mounts,type Mount} from "../../src/ui/fourPrint";
import {inscription} from "../../src/ui/lotCard";

describe("four seasons from one viewpoint",()=>{
  it("counts a Beijing date even on the night between two years",()=>{
    expect(inscription(new Date("2026-12-31T15:59:59Z"))).toBe("二〇二六年十二月三十一日");
    expect(inscription(new Date("2026-12-31T16:00:00Z"))).toBe("二〇二七年一月一日");
    expect(sequence).toEqual(["spring","summer","autumn","winter"]);
  });
  it("contains four unwarped images and leaves a safe border at each scale",()=>{
    for(const style of Object.keys(mounts) as Mount[]){
      for(const compact of [false,true])for(const [w,h] of [
        [320,568],[391,844],[428,932],[720,720],[1024,768],[1600,900],[2560,1080],[3456,960]
      ]){
        const {scale,unit,x,y,width,height,contentH,contentW,boxes}=planMount(w,h,style,compact);
        expect(boxes).toHaveLength(4);
        const size=Math.max(width,height)*scale;
        expect(size).toBeLessThanOrEqual((compact?2480:3296)+.01);
        expect(width*height*scale**2).toBeLessThanOrEqual((compact?3570000:7070000)+1);
        for(const [i,b] of boxes.entries()){
          expect(b.w/b.h).toBeCloseTo(style==="screen"?Math.min(.53,w/h):w/h,7);
          expect(b.x).toBeGreaterThanOrEqual(x);
          expect(b.y).toBeGreaterThanOrEqual(y);
          expect(b.x+b.w).toBeLessThanOrEqual(x+contentW+.0001);
          expect(b.y+b.h).toBeLessThanOrEqual(y+contentH+.0001);
          expect(width-b.x-b.w).toBeGreaterThan(.06*unit);
          expect(height-b.y-b.h).toBeGreaterThan(.15*unit);
          if(style==="scroll")expect(b).toEqual(boxes[0]);
          else for(let j=0;j<i;j++){
            const o=boxes[j];
            expect(o.x+o.w<b.x||o.y+o.h<b.y).toBe(true);
          }
        }
      }
    }
  });
  it("keeps a face out of a screen's cut line when there is room",()=>{
    for(const ratio of [.449,.504,.67,1.3,1.5,1.77,1.9,2.4,3.8]){
      const bands=[{left:.482,right:.56},{left:.244,right:.325},{left:.844,right:.893}];
      const cuts=screenCuts(ratio,bands);
      expect(cuts.length).toBe(4);
      for(const {at,cover} of cuts){
        expect(at).toBeGreaterThanOrEqual(0);
        expect(cover).toBeCloseTo(Math.min(1,.53/ratio),7);
        expect(at+cover).toBeLessThanOrEqual(1+.00001);
        for(const b of bands)for(const edge of [at,at+cover]){
          expect(b.left>=edge||b.right<=edge).toBe(true);
        }
      }
    }
  });
});
