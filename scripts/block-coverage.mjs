// Precompute the red-to-coverage conversion once for all impressions.
// The source painting, the poems and the cinnabar signatures stay separate.
import {strict as assert} from "node:assert";
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync} from "node:fs";
import {chromium} from "playwright";

const art="src/assets/palace/";
const original=readFileSync(art+"gardenBlocks.webp");
const path=art+"blockInk.bin";
const width=458,height=687;
const digest=createHash("sha256").update(original).digest();
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
try{
  const p=await browser.newPage();
  const lines=await p.evaluate(async({data,width,height})=>{
    const f=new Image();
    f.src=data;
    await f.decode();
    const w=f.naturalWidth/2,h=f.naturalHeight/2;
    return [0,1,2,3].map(i=>{
      // The four source stencils have separate canvases. Reusing the
      // first canvas changes the sampler after a series of readbacks.
      const c=document.createElement("canvas");
      c.width=512;
      c.height=940;
      const ctx=c.getContext("2d");
      ctx.drawImage(f,(i%2)*w+2,(i>>1)*h+2,w-4,h-4,27,221,width,height);
      const pixels=ctx.getImageData(27,221,width,height).data;
      const a=new Uint8ClampedArray(width*height);
      for(let j=0;j<a.length;j++)a[j]=(251-pixels[4*j])*1.08;
      let part="";
      for(let j=0;j<a.length;j+=8192)part+=String.fromCharCode(...a.subarray(j,j+8192));
      return btoa(part);
    });
  },{data:"data:image/webp;base64,"+original.toString("base64"),width,height});

  const blocks=lines.map(s=>Buffer.from(s,"base64"));
  function compress(bytes){
    // Leave isolated grey edges as literal coverage. The large areas
    // of blank paper and solid ink fit in single-byte spans.
    const out=[];
    const run=i=>{
      const k=bytes[i];if(k!==0&&k!==255)return 0;
      let n=1;
      while(n<65&&bytes[i+n]===k)n++;
      return n;
    };
    for(let i=0;i<bytes.length;){
      const n=run(i);
      if(n>=2){
        out.push((bytes[i]===0?128:192)+n-2);
        i+=n;
      }else{
        const start=i++;
        while(i<bytes.length&&i-start<128&&run(i)<3)i++;
        out.push(i-start-1,...bytes.subarray(start,i));
      }
    }
    return Buffer.from(out);
  }
  const header=Buffer.alloc(56);
  header.write("INK1");header.writeUInt16LE(width,4);header.writeUInt16LE(height,6);
  digest.copy(header,8);
  const compiled=blocks.map((raw,i)=>{
    const data=compress(raw);
    header.writeUInt32LE(data.length,40+i*4);
    return data;
  });
  const image=Buffer.concat([header,...compiled]);
  if(process.argv.includes("--check")){
    const saved=readFileSync(path);
    assert(saved.subarray(0,40).equals(header.subarray(0,40)),"Blocks have changed");
    assert(saved.equals(image),"Recheck the source and compare each impression");
  }else writeFileSync(path,image);
  console.log("Garden",image.length,"bytes from",blocks.length*width*height,"samples",createHash("sha256").update(image).digest("hex"));
}finally{await browser.close()}
