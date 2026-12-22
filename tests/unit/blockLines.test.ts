import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {describe,it,expect} from "vitest";
import {openBlocks,leafWidth,leafHeight} from "../../src/rituals/blockLines";

const art="src/assets/palace/";
const compressed=readFileSync(art+"blockInk.bin");
const hash=(raw:Uint8Array)=>createHash("sha256").update(raw).digest("hex");

describe("woodcut coverage",()=>{
  it("preserves every line, in seasonal order, from the four individual stencils",()=>{
    expect(compressed.subarray(8,40).toString("hex")).toBe(hash(readFileSync(art+"gardenBlocks.webp")));
    const blocks=openBlocks(compressed);
    expect(blocks.map(q=>q.length)).toEqual(Array(4).fill(leafWidth*leafHeight));
    expect(blocks.map(hash)).toEqual([
      "6a5afcd91cdf220e04843c40c2812bfc22496457caf229257b65b0a3f380dd60",
      "4ebd9924ba87e8f829b1fd58bcd8551ee5f5c859429d06f2dee57b08470f813a",
      "420c8840120d31c65d013c90b701e7debe86538e224f093a51e39c47a069266a",
      "53688074b0f07137b112fb56a31841539666fa7d0d7dd8f1e40a7b49a6e75cba"
    ]);
  });
  it("rejects a short or mixed-up sheet before it can spill into the next",()=>{
    for(const n of [0,55,56,1234,compressed.length-1]){
      expect(()=>openBlocks(compressed.subarray(0,n))).toThrow();
    }
    const change=Buffer.from(compressed);
    change.writeUInt32LE(1,40);
    expect(()=>openBlocks(change)).toThrow();
    expect(()=>openBlocks(Buffer.concat([compressed,Buffer.from([1])]))).toThrow();
    const wrong=Buffer.from(compressed);
    wrong.writeUInt16LE(0,4);
    expect(()=>openBlocks(wrong)).toThrow();
  });
});
