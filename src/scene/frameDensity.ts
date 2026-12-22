import type {QualityTier} from "../types/sanctuary";

// An eyelid or the gold piping on a sleeve can be thinner than one
// screen pixel. Use a little of the available area for those contours
// when a window is small or the monitor has a low physical density.
// The ceiling still protects large displays and the lightest tier.
const limits={
  high:    {base:1920000,budget:2800000,max:2},
  balanced:{base:1344000,budget:1620000,max:1.5},
  mobile:  {base: 540000,budget: 960000,max:1.25}
};
export function frameDensity(w:number,h:number,dpr:number,tier:QualityTier,automatic:boolean){
  const pixels=Math.max(1,w*h);
  const {base,budget,max}=limits[tier];
  const target=Math.min(max,dpr||1);
  const samples=Math.min(tier==="mobile"?max:2,Math.sqrt(base/pixels));
  const ceiling=automatic?Math.max(.7,Math.sqrt(budget/pixels)):2;
  return Math.min(ceiling,Math.max(target,samples));
}

// Short walks on a busy display. Make room for overdraw in the trees
// without taking a phone below one sample per CSS pixel, or exceeding
// the cost of the normal picture on a small device.
export function travelDensity(w:number,h:number,regular:number){
  const floor=Math.min(w,h)<526?1:.59;
  return Math.min(regular,Math.max(floor,Math.sqrt(556000/Math.max(w*h,1))));
}
