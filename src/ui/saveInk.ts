export function saveInk(blob:Blob,name:string){
  const a=document.createElement("a");
  a.download="雍和拾音 · "+name;
  a.href=URL.createObjectURL(blob);
  a.click();
  window.setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
