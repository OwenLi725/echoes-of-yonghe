import {TextureSource,Texture,type WebGLRenderer} from "three";

type Art=ImageBitmap|HTMLImageElement;
interface Sheet{
  source:TextureSource<Art|null>;
  views:Set<Texture>;
  loaded:Promise<void>;
}

function bytes(base64:string){
  const typed=Uint8Array as typeof Uint8Array&{fromBase64?:(s:string)=>Uint8Array<ArrayBuffer>};
  if(typed.fromBase64)return typed.fromBase64(base64);
  const binary=atob(base64);
  const raw=new Uint8Array(binary.length);
  for(let i=0;i<binary.length;i++)raw[i]=binary.charCodeAt(i);
  return raw;
}

async function unpack(url:string,flip:boolean):Promise<Art>{
  const prefix="data:image/webp;base64,";
  if(typeof createImageBitmap==="function"&&url.startsWith(prefix)){
    try{
      const blob=new Blob([bytes(url.slice(prefix.length))],{type:"image/webp"});
      return await createImageBitmap(blob,{
        imageOrientation:flip?"flipY":"none",
        premultiplyAlpha:"none",colorSpaceConversion:"none",
      });
    }catch{
      // Some browsers expose ImageBitmap without the WebP decoder.
    }
  }
  return new Promise((resolve,reject)=>{
    const image=new Image();
    image.decoding="async";
    image.onload=()=>resolve(image);
    image.onerror=()=>reject(new Error("Could not decode the embedded painting"));
    image.src=url;
  });
}

function release(image:Art|null){
  if(image&&"close" in image)image.close();
}

// Many buildings and costumes share a silk or a painted panel. The
// renderer can share one upload for equal settings on a shared TextureSource.
// Keep the decoded bitmap until its final owner has gone, including
// across WebGL context loss. Never fetch a data URL over the network.
const ordinary=new Map<string,Sheet>(),reversed=new Map<string,Sheet>();
export function embeddedArt(url:string,flip=false){
  const view=new Texture();
  view.flipY=flip;
  if(typeof document==="undefined")return view;
  const pool=flip?reversed:ordinary;
  let record=pool.get(url);
  if(!record){
    const sheet:Sheet={source:new TextureSource<Art|null>(null),views:new Set(),loaded:Promise.resolve()};
    sheet.loaded=unpack(url,flip).then(image=>{
      if(!sheet.views.size){release(image);return}
      sheet.source.data=image;
      for(const texture of sheet.views)texture.needsUpdate=true;
    },()=>{ /* Checked at the entrance, even on a late first visit. */ });
    record=sheet;
    pool.set(url,record);
  }
  const sheet=record;
  sheet.views.add(view);
  view.source=sheet.source;
  if(sheet.source.data)view.needsUpdate=true;
  const dispose=()=>{
    view.removeEventListener("dispose",dispose);
    sheet.views.delete(view);
    if(sheet.views.size)return;
    pool.delete(url);
    release(sheet.source.data);
    sheet.source.data=null;
  };
  view.addEventListener("dispose",dispose);
  return view;
}

export async function preparePaintings(renderer:Pick<WebGLRenderer,"initTexture">,step:()=>Promise<void>){
  const sheets=[...ordinary.values(),...reversed.values()];
  await Promise.all(sheets.map(sheet=>sheet.loaded));
  for(const sheet of sheets){
    if(!sheet.views.size)continue;
    if(!sheet.source.data)throw new Error("An embedded painting could not be opened");
    for(const texture of sheet.views){
      renderer.initTexture(texture);
      await step();
    }
  }
}
