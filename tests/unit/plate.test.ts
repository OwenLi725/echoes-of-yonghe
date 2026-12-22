import {test,expect} from "vitest";
import {plateSize,upright} from "../../src/scene/plateSize";

test("expose a print independently of density without exceeding the GPU budget",()=>{
  for(const [w,h] of [[320,568],[3840,2160],[1024,1024],[1280,800],[360,1040],[1330,297],[430,932]]){
    for(const compact of [false,true])for(const cap of [2048,4096,8192]){
      const {width,height}=plateSize(w,h,compact,cap);
      expect(Math.max(width,height)).toBeLessThanOrEqual(Math.min(cap,compact?2400:3200));
      expect(Math.max(width,height)).toBeGreaterThanOrEqual(compact?1588:2048);
      expect(width*height).toBeLessThanOrEqual(compact?2530000:4320000);
      expect(Math.abs(width*h-height*w)).toBeLessThan(Math.max(w,h)+.1);
    }
  }
});

test("the sky and paving are the right way up on odd and even scans",()=>{
  for(const h of [1,2,3,17,30]){
    const bytes=Uint8Array.from({length:80*h},(_,i)=>(i*47)%251);
    const saved=bytes.slice();
    upright(bytes,20,h);
    for(let i=0;i<h;i++){
      expect([...bytes.slice(i*80,i*80+80)]).toEqual([...saved.slice((h-i-1)*80,(h-i)*80)]);
    }
    upright(bytes,20,h);
    expect([...bytes]).toEqual([...saved]);
  }
});
