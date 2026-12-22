// A print uses the lens aspect, independently of window density or
// automatic changes to the frame rate. Bound all temporary attachments.
export function plateSize(width:number,height:number,compact:boolean,limit:number){
  const w=Math.max(1,width),h=Math.max(1,height);
  const edge=Math.min(compact?2400:3200,limit);
  const factor=Math.min(edge/Math.max(w,h),Math.sqrt((compact?2530000:4320000)/(w*h)));
  return {width:Math.max(1,Math.floor(w*factor)),height:Math.max(1,Math.floor(h*factor))};
}

// WebGL rows start at the bottom, the print starts at the top.
// Reuse one scanline instead of allocating another photograph.
export function upright(bytes:Uint8Array,width:number,height:number){
  const row=width*4;
  const tmp=new Uint8Array(row);
  for(let y=0;y<Math.floor(height/2);y++){
    const a=y*row,b=(height-1-y)*row;
    tmp.set(bytes.subarray(a,a+row));
    bytes.copyWithin(a,b,b+row);
    bytes.set(tmp,b);
  }
}
