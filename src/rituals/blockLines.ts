// A row can include pencil-grey edges. Preserve every alpha value,
// including isolated strokes, along with runs of clear or solid ink.
export const leafWidth=458,leafHeight=687;
export function openBlocks(data:Uint8Array){
  const view=new DataView(data.buffer,data.byteOffset,data.byteLength);
  if(data.length<56||view.getUint32(0)!==0x494e4b31||
    view.getUint16(4,true)!==leafWidth||view.getUint16(6,true)!==leafHeight)
    throw Error("Invalid woodcut header");
  let offset=56;
  const lines:Uint8Array[]=[];
  for(let i=0;i<4;i++){
    const end=offset+view.getUint32(40+4*i,true);
    if(end>data.length)throw Error("Truncated woodcut");
    const plate=new Uint8Array(leafWidth*leafHeight);
    let at=0;
    while(offset<end){
      const tag=data[offset++];
      const n=tag<128?tag+1:(tag&63)+2;
      if(at+n>plate.length)throw Error("Invalid coverage span");
      if(tag<128){
        if(offset+n>end)throw Error("Truncated edge");
        plate.set(data.subarray(offset,offset+n),at);
        offset+=n;
      }else if(tag>=192)plate.fill(255,at,at+n);
      at+=n;
    }
    if(at!==plate.length)throw Error("Incomplete woodcut");
    lines.push(plate);
  }
  if(offset!==data.length)throw Error("Extra woodcut");
  return lines;
}
