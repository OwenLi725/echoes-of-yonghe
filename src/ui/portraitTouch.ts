// The portrait has a transparent background and a square projected field.
// Keep forgiving edges around fur, hair ornaments and moving sleeves.
// Do not read the animated WebGL frame back to the CPU for pointer input.
export function portraitZone(cat:boolean,x:number,y:number){
  const within=(u:number,v:number,w:number,h:number)=>
    ((x-u)/w)**2+((y-v)/h)**2<=1;
  if(cat){
    if(within(.582,.312,.24,.222)||within(.509,.478,.19,.171))return "fur";
    if(within(.319,.276,.155,.192)||within(.504,.787,.335,.28))return "perch";
  }else if(within(.514,.284,.301,.302)||within(.491,.812,.3,.475))return "person";
  return "air";
}

export function portraitTouch(
  dialog:HTMLDialogElement,canvas:HTMLCanvasElement,cat:boolean,signal:AbortSignal,
  onPet:()=>void,onGaze:(x:number,y:number,near:boolean)=>void,leave:()=>void
){
  // Accept empty-space dismissal only after a new press starts and ends
  // on the portrait backdrop. A drag on an animal must never dismiss it.
  type Zone=ReturnType<typeof portraitZone>;
  let down:{id:number,x:number,y:number,zone:Zone}|undefined;
  let previous=0,travel=0,dismiss=false;
  const touch=(e:PointerEvent)=>{
    if(e.target!==dialog&&e.target!==canvas)return;
    const a=canvas.getBoundingClientRect();
    if(!a.width||!a.height)return;
    const u=(e.clientX-a.left)/a.width,v=(e.clientY-a.top)/a.height;
    const zone=portraitZone(cat,u,v);
    const near=zone==="person"||zone==="fur";
    const clamp=(x:number)=>Math.max(-1,Math.min(1,x));
    onGaze(clamp((u-(cat?.582:.513))*4.4),clamp((v-.292)*4.2),near);
    return zone;
  };
  const stop=()=>{
    down=undefined;
    onGaze(0,0,false);
  };
  dialog.addEventListener("pointerdown",e=>{
    dismiss=false;
    if(!e.isPrimary||e.button!==0){stop();return}
    const zone=touch(e);
    if(!zone)return;
    down={id:e.pointerId,x:e.clientX,y:e.clientY,zone};
    travel=0;
    if(zone==="fur"){
      previous=performance.now();onPet();
      canvas.setPointerCapture(e.pointerId);
    }
  },{signal});
  dialog.addEventListener("pointermove",e=>{
    if(!e.isPrimary)return;
    const zone=touch(e);
    if(!zone)onGaze(0,0,false);
    if(!down||down.id!==e.pointerId)return;
    const d=Math.hypot(e.clientX-down.x,e.clientY-down.y);
    if(down.zone==="air"&&d>9){down=undefined;return}
    if(down.zone==="fur"){
      travel+=d;down.x=e.clientX;down.y=e.clientY;
      if(zone==="fur"&&travel>28&&performance.now()-previous>1110){
        travel=0;previous=performance.now();onPet();
      }
    }
  },{signal});
  dialog.addEventListener("pointerup",e=>{
    dismiss=!!down&&down.id===e.pointerId&&down.zone==="air"&&
      Math.hypot(e.clientX-down.x,e.clientY-down.y)<=9&&touch(e)==="air";
    down=undefined;
    if(e.pointerType!=="mouse")stop();
  },{signal});
  dialog.addEventListener("pointercancel",stop,{signal});
  dialog.addEventListener("pointerleave",stop,{signal});
  dialog.addEventListener("click",e=>{
    if(dismiss&&(e.target===dialog||e.target===canvas))leave();
    dismiss=false;
  },{signal});
}
