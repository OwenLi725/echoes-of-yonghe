import {describe,expect,it} from "vitest";
import {Vector3} from "three";
import {tablet,moulding,cellW,cellH,columns,rows} from "../../src/scene/atelier/signboard";
import ink from "../../src/assets/palace/gilded.json";

const inscriptions=[
  "寰海尊親","群生仁壽","松風茶亭","昭泰門","雍和門","鼓樓","鐘樓","天機閣","御碑亭","永佑殿",
  "法輪殿","萬福閣","照佛樓","五百羅漢山","雍和宮","福慧雙修","淨域慧因","圓觀並應","永康閣","延綏閣"
];

describe("lacquer and gold",()=>{
  it("uses only the complete outlines on the twenty inscriptions",()=>{
    const expected=new Set(inscriptions.join(""));
    expect(expected.size).toBe(53);
    expect(new Set(Object.keys(ink))).toEqual(expected);
    expect(new Set(Object.values(ink).map(g=>g.d)).size).toBe(expected.size);
    for(const g of Object.values(ink)){
      expect(g.d).toMatch(/^M[MLQCZ0-9 -]+Z$/);
      expect(g.d.split("M")).toHaveLength(g.d.split("Z").length);
      expect(Math.min(g.w,g.h)).toBeGreaterThan(350);
      expect(Math.max(g.w,g.h)).toBeLessThan(535);
      expect(Number.isFinite(g.x+g.y)).toBe(true);
    }
    expect(columns*rows).toBeGreaterThanOrEqual(inscriptions.length);
    for(const bad of [-1,columns*rows,.5,NaN])expect(()=>tablet(3,1,bad)).toThrow();
  });

  it("keeps inscriptions on the front and reverses the packing rotation on the narrow tablet",()=>{
    for(const [slot,text] of inscriptions.entries()){
      const tall=text==="雍和門";
      const board=tablet(tall ? .681 : 3.64,1.134,slot);
      const {normal,position,uv}=board.attributes;
      let faces=0;
      for(let i=0;i<position.count;i++){
        const u=uv.getX(i)*cellW*columns-slot%columns*cellW;
        const v=(1-uv.getY(i))*cellH*rows-Math.floor(slot/columns)*cellH;
        if(normal.getZ(i)>.9){
          const right=position.getX(i)>0,top=position.getY(i)>0;
          expect(u).toBeCloseTo((tall?top:right)?cellW-2:2,3);
          expect(v).toBeCloseTo((tall?right:!top)?cellH-2:2,3);
          faces++;
        }else{
          expect(u).toBeCloseTo(4,3);
          expect(v).toBeCloseTo(4,3);
        }
      }
      expect(faces).toBe(4);
      board.dispose();
    }
  });

  it("closes every joint of the gold frame with the relief facing out",()=>{
    for(const [width,height] of [[.681,1.134],[2.497,.576],[3.8,1.18],[1.609,.648]]){
      const frame=moulding(width,height),index=frame.index!.array,pos=frame.attributes.position;
      const a=new Vector3(),b=new Vector3(),c=new Vector3(),normal=new Vector3();
      const edges=new Set<number>();
      let volume=0,smallest=Infinity;
      const join=(i:number,j:number)=>{
        if(edges.delete(j*pos.count+i))return;
        if(edges.has(i*pos.count+j))throw Error("Non-manifold frame");
        edges.add(i*pos.count+j);
      };
      for(let i=0;i<index.length;i+=3){
        const x=index[i],y=index[i+1],z=index[i+2];
        a.fromBufferAttribute(pos,x);b.fromBufferAttribute(pos,y);c.fromBufferAttribute(pos,z);
        normal.crossVectors(b.sub(a),c.sub(a));
        smallest=Math.min(smallest,normal.length());
        volume+=a.dot(normal)/6;
        join(x,y);join(y,z);join(z,x);
      }
      expect(edges.size).toBe(0);
      expect(smallest).toBeGreaterThan(1e-6);
      expect(volume).toBeGreaterThan(.001);
      frame.dispose();
    }
  });
});
