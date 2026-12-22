import {describe,expect,it} from "vitest";
import * as T from "three";
import {WaterMusic,RainSong,airs,marks,pitches,pitchOf,song} from "../../src/rituals/waterMusic";
import {makeBowl,radius,base,lip,reachOfWater,waterline} from "../../src/scene/atelier/yue";
import {rainStation} from "../../src/scene/atelier/ouLens";
import {rainWave} from "../../src/audio/china";

function until(s:WaterMusic,condition:()=>boolean,hz=60){
  const limit=s.clock+5;
  while(s.clock<limit&&!condition())s.step(1/hz);
  expect(condition()).toBe(true);
}

describe("tuning five porcelain bowls",()=>{
  it("lowers each note monotonically to the five different engraved waterlines",()=>{
    for(let i=0;i<5;i++){
      let last=Infinity;
      for(let j=0;j<=200;j++){
        const f=pitchOf(i,j*marks[i]/200);
        expect(f).toBeLessThan(last);
        last=f;
      }
      expect(last).toBeCloseTo(pitches[i],6);
      expect(pitchOf(i,0)).toBeGreaterThan(last*1.013);
    }
  });
  it.each([12,24,30,60,90,120,144])("reaches each pitch, rings once and returns at %s Hz",hz=>{
    const notes:number[]=[],arrivals:number[]=[],taps:number[]=[];
    const s=new WaterMusic(false,(i,d,_,kind)=>{
      if(kind==="mark"){notes.push(i);arrivals.push(d)}
      if(kind==="tap")taps.push(i);
    });
    let worst=0;
    for(const i of [1,0,3,4,2]){
      s.hold(i);
      const start=s.clock;
      until(s,()=>s.filled[i]===marks[i],hz);
      worst=Math.max(worst,Math.abs(s.clock-start-.176-.394-marks[i]/.526));
      expect(s.distance).toBe(1);
      expect(s.filled.filter(d=>d>0)).toHaveLength(notes.length);
      until(s,()=>s.active===-1,hz);
    }
    expect(worst).toBeLessThan(1/hz+.0001);
    expect(notes).toEqual([1,0,3,4,2]);expect(taps).toEqual(notes);
    expect(arrivals).toEqual(notes.map(i=>marks[i]));
    expect(s.tuned).toBe(true);
    s.hold(0);expect(s.lift).toBeUndefined();
    s.startOver();
    expect(s.filled).toEqual([0,0,0,0,0]);expect(s.last).toBe(-1);
  });
  it("retains a partial fill, rejects competing hands and never crosses the tray on a tap",()=>{
    const s=new WaterMusic();
    s.hold(0);s.step(.113);s.release(0);
    expect(s.lift).toBeUndefined();expect(s.distance).toBe(0);
    s.hold(1);s.step(.302);const a=s.distance;
    s.release(1);expect(s.distance).toBe(a);
    s.step(.05);expect(s.distance).toBeLessThan(a);
    until(s,()=>s.active<0);expect(s.filled[1]).toBe(0);
    s.hold(0);s.step(.913);s.hold(2);s.release(2);s.tune();
    expect(s.active).toBe(0);expect(s.matched).toBe(0);expect(s.filled[2]).toBe(0);
    const level=s.filled[0];
    s.release(0);s.step(.72);expect(s.filled[0]).toBe(level);
    s.hold(0);s.step(.738);expect(s.filled[0]).toBeGreaterThan(level);
    s.stop();s.step(1);expect(s.active).toBe(-1);
    for(const invalid of [-1,5,NaN,.7]){s.hold(invalid);s.step(invalid)}
    expect(s.active).toBe(-1);
  });
  it("supports switch control, interruption and reduced movement without losing pitch",()=>{
    for(const reduced of [true,false]){
      const s=new WaterMusic(reduced);
      s.hold(2,true);s.step(.24);s.release(2);
      expect(s.active).toBe(2);
      expect(s.distance===1).toBe(reduced);
      s.stop();s.step(.44);expect(s.lift).toBeUndefined();
      s.hold(2,true);until(s,()=>s.active===-1);
      expect(s.filled[2]).toBe(marks[2]);
    }
  });
  it("keeps all moving rims clear of the other bowls on a radial lift",()=>{
    let gap=1;
    for(let i=0;i<5;i++)for(let j=0;j<5;j++)if(i!==j){
      const p=base(i),q=base(j);
      for(let k=0;k<=200;k++){
        gap=Math.min(gap,Math.hypot(p.x*k/200-q.x,p.z*k/200-q.z)-(radius[i]+radius[j])*1.027);
      }
    }
    expect(gap).toBeGreaterThan(.041);
  });
  it("submerges the water's edge in the actual clay at all five fill levels and on the way up",()=>{
    const texture=new T.Texture();
    let margin=1,floor=0;
    for(let i=0;i<5;i++){
      const {pot,water}=makeBowl(i,texture);
      const {position:p,surface:a}=pot.geometry.attributes;
      const lines=new Map<number,number[][]>();
      for(let j=0;j<p.count;j++){
        // The circular medallion uses flat image coordinates.
        if(a.getZ(j)===4)continue;
        const u=Math.round(a.getX(j)*120);
        const line=lines.get(u)??[];
        line.push([p.getY(j),Math.hypot(p.getX(j),p.getZ(j)),a.getZ(j)]);
        lines.set(u,line);
      }
      expect(lines.size).toBe(121);
      expect(lip(i)-waterline(i,marks[i])).toBeGreaterThan(.016);
      for(let k=1;k<=128;k++){
        const v=marks[i]*k/128,h=waterline(i,v),r=radius[i]*reachOfWater(v);
        for(const row of lines.values()){
          let inner=0,outer=0;
          for(let j=1;j<row.length;j++){
            const [y0,r0,k0]=row[j-1],[y1,r1,k1]=row[j];
            if(y0===y1||h<Math.min(y0,y1)||h>Math.max(y0,y1))continue;
            const d=r0+(r1-r0)*(h-y0)/(y1-y0);
            if(k0===3&&k1===3)inner=Math.max(inner,d);
            outer=Math.max(outer,d);
          }
          margin=Math.min(margin,r-inner,outer-r);
          floor+=Number(inner===0);
        }
      }
      for(const m of [pot,water]){m.geometry.dispose();m.material.dispose()}
    }
    texture.dispose();
    expect(floor).toBe(0);
    expect(margin).toBeGreaterThan(.0005);
  });
});

describe("the four scores",()=>{
  it("recognises the drops from the front only, and the mouth with or without rain",()=>{
    const sites=airs.flatMap(a=>[a.x,.863,a.z,1]);
    for(const a of airs){
      const {x,z,zone}=a;
      expect(rainStation(sites,x,z-.1,true)).toBeNull();
      expect(rainStation(sites,x,z+2.31,false)).toBeNull();
      expect(rainStation(sites,x,z+2.31,true)?.zone).toBe(zone);
      const from=new T.Vector3(x,1.04,z+3.46);
      const to=(p:T.Vector3)=>new T.Ray(from,p.sub(from).normalize());
      const head=to(new T.Vector3(x,.882,z));
      const water=to(new T.Vector3(x,.239,z+.25));
      expect(rainStation(sites,x,z+3.46,false,head)?.zone).toBe(zone);
      expect(rainStation(sites,x,z+3.46,true,water)?.zone).toBe(zone);
      expect(rainStation(sites,x,z+3.46,false,water)).toBeNull();
      expect(rainStation(sites,x,z+4.81,true,water)).toBeNull();
    }
  });
  it("offers a keyboard action across flower beds only when the water is in view",()=>{
    const sites=airs.flatMap(a=>[a.x,.863,a.z,1]);
    let views=0;
    for(const a of airs)for(const aspect of [1432/846,391/844,568/320,320/568]){
      const {x,z,zone}=a;
      const eye=new T.PerspectiveCamera(54,aspect,.17,200);
      const look=(dx:number,dz:number,wet=true,reverse=false,offset=0)=>{
        eye.position.set(x+dx,1.688,z+dz);
        eye.lookAt(x+offset,.63,reverse?z+dz+3:z+.11);
        eye.updateMatrixWorld(true);
        return rainStation(sites,x+dx,z+dz,wet,undefined,eye);
      };
      for(const gap of [2.713,2.994,3.546,4.632]){
        expect(look(.15,gap)?.zone).toBe(zone);
        expect(look(.15,gap,false)).toBeNull();
        expect(look(.15,gap,true,true)).toBeNull();
        expect(look(.15,gap,true,false,-17)).toBeNull();
        views++;
      }
      expect(look(0,-.441)).toBeNull();
      expect(look(0,4.651)).toBeNull();
      expect(look(3.88,.15)).toBeNull();
    }
    expect(views).toBe(64);
  });
  it("allows another try, plays four distinct motifs and keeps free play separate",()=>{
    const s=new WaterMusic(),book=new RainSong(s);s.tune();
    expect(new Set(airs.map(a=>a.zone)).size).toBe(4);
    for(const [i,a] of airs.entries()){
      s.index=i;book.page();
      const seq=song(a);
      expect(seq.length).toBeGreaterThan(7);
      expect(seq[0].at).toBe(0);
      book.press((book.next+1)%5);expect(book.progress[i]).toBe(0);
      book.write();book.press(book.motif[0][0]);book.finish();
      expect(book.next).toBe(-1);
      for(const n of seq)book.press(n.note);
      expect(book.progress[i]).toBe(0);
      expect(book.custom.length).toBe(1);
      book.fresh=false;
      for(const [j,n] of seq.entries()){
        if(j>0)expect(n.at).toBeGreaterThan(seq[j-1].at);
        expect(book.next).toBe(n.note);book.press(n.note);
      }
      expect(book.found).toBe(i+1);expect(book.next).toBe(-1);
    }
    expect(new RainSong(s).pages.every(p=>!p.length)).toBe(true);
  });
  it("preserves chords, phrase timing and earlier takes when recording is cancelled",()=>{
    let clock=30;
    const s=new WaterMusic(),book=new RainSong(s,()=>clock);
    book.write();expect(book.recording).toBe(false);s.tune();
    book.write();clock+=7;expect(book.seconds).toBe(0);
    book.press(2);book.press(1);book.press(2);
    clock+=.5;book.press(2);
    clock+=.25;book.press(4);book.finish();
    expect(book.custom.map(n=>[n.note,n.at])).toEqual([[2,0],[1,0],[2,.5],[4,.75]]);
    book.write();book.finish();expect(book.custom).toHaveLength(4);expect(book.fresh).toBe(true);
    s.index=1;book.page();expect(book.custom).toEqual([]);
    book.write();book.press(3);clock+=24.1;book.press(4);
    expect(book.recording).toBe(false);expect(book.custom.length).toBe(1);
    s.index=2;book.page();book.write();
    for(let j=0;j<110;j++){clock+=.145;book.press(j%5)}
    expect(book.recording).toBe(false);expect(book.custom.length).toBe(96);
  });
  it("refuses a missing, invalid or unbounded score before allocating an offline context",async()=>{
    for(const phrase of [[],[{at:-1,note:3,force:.6}],[{at:0,note:NaN,force:1}],
       [{at:26,note:1,force:.7}],[{at:0,note:3,force:Infinity}],Array(97).fill({note:2,at:0,force:.7})]){
      await expect(rainWave(phrase)).rejects.toThrow("Invalid rain phrase");
    }
  });
});
