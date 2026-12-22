import {afterEach,beforeEach,expect,test,vi} from "vitest";
import {embeddedArt,preparePaintings} from "../../src/scene/embeddedArt";

const data="data:image/webp;base64,UklGRg==";
beforeEach(()=>vi.stubGlobal("document",{}));
afterEach(()=>vi.unstubAllGlobals());

test("share equal silk sources, keep the inverted copy separate, release each one once",async()=>{
  const close=vi.fn(),decode=vi.fn(async()=>({width:1,height:1,close}));
  vi.stubGlobal("createImageBitmap",decode);
  const a=embeddedArt(data),b=embeddedArt(data),c=embeddedArt(data,true);
  const initTexture=vi.fn();
  await preparePaintings({initTexture},async()=>{});
  expect(initTexture).toHaveBeenCalledTimes(3);
  expect(a.source).toBe(b.source);
  expect(c.source).not.toBe(a.source);
  expect(decode).toHaveBeenCalledTimes(2);
  expect(decode).toHaveBeenLastCalledWith(expect.any(Blob),{
    imageOrientation:"flipY",premultiplyAlpha:"none",colorSpaceConversion:"none"
  });
  a.dispose();a.dispose();
  expect(close).not.toHaveBeenCalled();
  b.dispose();
  expect(close).toHaveBeenCalledTimes(1);
  c.dispose();
  expect(close).toHaveBeenCalledTimes(2);
});

test("late bitmaps are released even after a failed start",async()=>{
  const close=vi.fn();
  let finish!:(v:unknown)=>void;
  vi.stubGlobal("createImageBitmap",()=>new Promise(resolve=>{finish=resolve}));
  const texture=embeddedArt(data),initTexture=vi.fn();
  const loading=preparePaintings({initTexture},async()=>{});
  texture.dispose();
  finish({width:1,height:1,close});
  await loading;
  expect(initTexture).not.toHaveBeenCalled();
  expect(close).toHaveBeenCalledTimes(1);
});

test("a rejected bitmap falls back to the original embedded image and its orientation",async()=>{
  vi.stubGlobal("createImageBitmap",vi.fn().mockRejectedValue(new Error("Unsupported")));
  class Image {
    onload!:()=>void;
    set src(s:string){expect(s).toBe(data);this.onload()}
  }
  vi.stubGlobal("Image",Image);
  const t=embeddedArt(data,true);
  const initTexture=vi.fn();
  await preparePaintings({initTexture},async()=>{});
  expect(t.image).toBeInstanceOf(Image);
  expect(t.flipY).toBe(true);
  expect(initTexture).toHaveBeenCalledTimes(1);
  t.dispose();
});

test("an unreadable picture leads to a retry before showing bare surfaces",async()=>{
  vi.stubGlobal("createImageBitmap",undefined);
  vi.stubGlobal("Image",class {onerror!:()=>void;set src(_:string){this.onerror()}});
  const t=embeddedArt(data);
  const initTexture=vi.fn();
  await expect(preparePaintings({initTexture},async()=>{})).rejects.toThrow("embedded painting");
  expect(initTexture).not.toHaveBeenCalled();
  t.dispose();
});
