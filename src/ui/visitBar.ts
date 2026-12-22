import type {SanctuaryStage} from "../scene/SanctuaryStage";

export const shutter='<svg width="21" height="21" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.6"><path d="M3 7h5l1-3h6l1 3h5v13H3Z"/><circle cx="12" cy="13.4" r="4.1"/></svg>';
export const exit='<svg width="21" height="21" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';
export const visitBar=`
  <div class="nv-actions">
    <button data-photo aria-label="拍照">${shutter}</button>
    <button data-exit aria-label="关闭">${exit}</button>
  </div>`;

// Frame the game between the measured controls. Landscape devices can
// have a safe area on either side and the dock may wrap after a zoom.
export function frameVisit(dlg:HTMLDialogElement,stage:SanctuaryStage,capture:()=>void){
  const find=(s:string)=>dlg.querySelector<HTMLElement>(s)!;
  const head=find(".nv-head"),dock=find(".nv-dock");
  const resize=()=>{
    if(dlg.open)stage.frameDetail(head.getBoundingClientRect().bottom+3,
      innerHeight-dock.getBoundingClientRect().top+7,innerHeight);
  };
  const observer=new ResizeObserver(resize);
  observer.observe(head);observer.observe(dock);
  window.addEventListener("resize",resize);
  find("[data-photo]").onclick=capture;
  find("[data-exit]").onclick=()=>dlg.close();
  dlg.addEventListener("close",()=>{
    window.removeEventListener("resize",resize);
    observer.disconnect();
  },{once:true});
  return resize;
}
