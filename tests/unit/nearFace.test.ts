import {describe,expect,it} from "vitest";
import {insideFace} from "../../src/world/sightline";

describe("Heads entering the foreground under a lintel",()=>{
  it("stays clear of a cheek that could fill the short axis",()=>{
    for(const aspect of [320/568,391/844,844/390,1260/795,568/320]){
      for(const size of [.907,1,1.02,1.07]){
        for(const half of [.391,.55,.647,.819]){
          for(const d of [.07,.43,.63,.717,.841]){
            expect(insideFace(d*size,.019,.013,half,aspect,size,false)).toBe(true);
          }
          expect(insideFace(8.47,0,0,half,aspect,size,true)).toBe(false);
        }
      }
    }
  });
  it("keeps a passing shoulder at the edge, including the bell court",()=>{
    for(const aspect of [1260/795,844/390,568/320]){
      for(const was of [true,false]){
        expect(insideFace(1.742,.138,-1.31,.647,aspect,1.07,was)).toBe(false);
        expect(insideFace(2.441,-.07,1.273,.431,aspect,.907,was)).toBe(false);
      }
    }
  });
  it("leaves a dead band and clears the central sightline for every body",()=>{
    for(const aspect of [320/568,391/844,844/390,1260/795,568/320]){
      for(const size of [.907,1,1.02,1.07]){
        let edges=0,dead=0,old=true;
        for(let i=1;i<2400;i++){
          const depth=i/200;
          const enter=insideFace(depth,.016,.034,.436,aspect,size,false);
          const leave=insideFace(depth,.016,.034,.436,aspect,size,true);
          if(enter!==old)edges++;
          if(enter!==leave)dead++;
          if(enter&&!leave)throw Error("reversed return");
          old=enter;
        }
        expect(edges).toBe(1);expect(dead).toBeGreaterThan(15);
      }
    }
  });
});
